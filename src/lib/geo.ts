import * as turf from "@turf/turf";
import type { RoutePoint, FiberRoute, FiberAsset, FaultResult } from "./types";

/**
 * Calculate the geographic length of a route polyline using Turf.js.
 */
export function calculateGeoLength(points: RoutePoint[]): number {
  if (points.length < 2) return 0;
  const coords: [number, number][] = points.map((p) => [p.lng, p.lat]);
  const line = turf.lineString(coords);
  return turf.length(line, { units: "kilometers" });
}

/**
 * Calculate the actual cable length = geographic length + total extra cable from assets.
 */
export function calculateActualCableLength(
  route: FiberRoute,
  assets: FiberAsset[]
): number {
  const routeAssets = assets.filter((a) => a.routeId === route.id);
  const totalExtraKm =
    routeAssets.reduce((sum, a) => sum + a.extraCableM, 0) / 1000;
  return route.geoLengthKm + totalExtraKm;
}

/**
 * Calculate the total spare/slack cable in meters for a given route.
 */
export function calculateSlack(
  route: FiberRoute,
  assets: FiberAsset[]
): number {
  const routeAssets = assets.filter((a) => a.routeId === route.id);
  return routeAssets.reduce((sum, a) => sum + a.extraCableM, 0);
}

/**
 * Calculate how far along the polyline (in km) a given lat/lng sits.
 */
export function distanceAlongRoute(
  route: FiberRoute,
  lat: number,
  lng: number
): number {
  if (route.points.length < 2) return 0;
  const coords: [number, number][] = route.points.map((p) => [p.lng, p.lat]);
  const line = turf.lineString(coords);
  const pt = turf.point([lng, lat]);
  const snapped = turf.nearestPointOnLine(line, pt);
  return snapped.properties.location ?? 0;
}

/**
 * Calculate distance between two assets along the route polyline.
 */
export function distanceBetweenAssets(
  assetA: FiberAsset,
  assetB: FiberAsset
): number {
  return Math.abs(assetA.distanceAlongKm - assetB.distanceAlongKm);
}

/**
 * Find the nearest upstream and downstream assets relative to a point along the route.
 */
export function findNearestAssets(
  faultDistanceKm: number,
  route: FiberRoute,
  assets: FiberAsset[]
): {
  upstream: FiberAsset | null;
  downstream: FiberAsset | null;
  distToUpstreamKm: number;
  distToDownstreamKm: number;
} {
  const routeAssets = assets
    .filter((a) => a.routeId === route.id)
    .sort((a, b) => a.distanceAlongKm - b.distanceAlongKm);

  let upstream: FiberAsset | null = null;
  let downstream: FiberAsset | null = null;

  for (const asset of routeAssets) {
    if (asset.distanceAlongKm <= faultDistanceKm) {
      upstream = asset;
    } else {
      if (!downstream) {
        downstream = asset;
      }
    }
  }

  const distToUpstreamKm = upstream
    ? faultDistanceKm - upstream.distanceAlongKm
    : faultDistanceKm;
  const distToDownstreamKm = downstream
    ? downstream.distanceAlongKm - faultDistanceKm
    : route.geoLengthKm - faultDistanceKm;

  return { upstream, downstream, distToUpstreamKm, distToDownstreamKm };
}

/**
 * Automated cable requirement calculation for a fault repair.
 *
 * Given a fault location on the route, calculates:
 * - The segment affected (between which two assets)
 * - Exact cable length needed for repair
 * - Includes 10% safety margin
 * - Splice points needed
 */
export interface CableEstimate {
  /** Name of the upstream asset (marker A) */
  upstreamAssetName: string;
  /** Name of the downstream asset (marker B) */
  downstreamAssetName: string;
  /** Distance from upstream asset to fault in meters */
  distFromUpstreamM: number;
  /** Distance from fault to downstream asset in meters */
  distToDownstreamM: number;
  /** Total segment length (A to B) in meters */
  segmentLengthM: number;
  
  // Options for pulling cable
  optionA: {
    assetName: string;
    cableM: number;
    cableWithMarginM: number;
  };
  optionB: {
    assetName: string;
    cableM: number;
    cableWithMarginM: number;
  };
  
  /** Number of splice points needed (typically 2 for a patch repair) */
  splicePointsNeeded: number;
}

export function calculateCableNeeded(
  faultDistanceKm: number,
  route: FiberRoute,
  assets: FiberAsset[]
): CableEstimate {
  const { upstream, downstream, distToUpstreamKm, distToDownstreamKm } =
    findNearestAssets(faultDistanceKm, route, assets);

  const distFromUpstreamM = Math.round(distToUpstreamKm * 1000 * 10) / 10;
  const distToDownstreamM = Math.round(distToDownstreamKm * 1000 * 10) / 10;
  const segmentLengthM = Math.round((distFromUpstreamM + distToDownstreamM) * 10) / 10;

  const upstreamName = upstream?.name || "Route Start";
  const downstreamName = downstream?.name || "Route End";

  const optionA = {
    assetName: upstreamName,
    cableM: distFromUpstreamM,
    cableWithMarginM: Math.ceil(distFromUpstreamM * 1.05),
  };

  const optionB = {
    assetName: downstreamName,
    cableM: distToDownstreamM,
    cableWithMarginM: Math.ceil(distToDownstreamM * 1.05),
  };

  return {
    upstreamAssetName: upstreamName,
    downstreamAssetName: downstreamName,
    distFromUpstreamM,
    distToDownstreamM,
    segmentLengthM,
    optionA,
    optionB,
    splicePointsNeeded: 2,
  };
}

/**
 * OTDR Fault Localization Algorithm.
 *
 * Given an OTDR optical distance reading, walks along the route polyline.
 * At each asset with extra cable length, subtracts the slack from the
 * remaining optical distance. The result is the corrected geographic
 * coordinate of the fault.
 */
export function traceFault(
  otdrKm: number,
  route: FiberRoute,
  assets: FiberAsset[]
): FaultResult | null {
  if (route.points.length < 2 || typeof otdrKm !== 'number' || isNaN(otdrKm) || otdrKm <= 0) return null;

  const coords: [number, number][] = route.points.map((p) => [p.lng, p.lat]);
  const line = turf.lineString(coords);
  const routeLength = turf.length(line, { units: "kilometers" });

  // Get assets for this route sorted by their distance along the route
  const routeAssets = assets
    .filter((a) => a.routeId === route.id && a.extraCableM > 0)
    .sort((a, b) => a.distanceAlongKm - b.distanceAlongKm);

  let remainingOpticalKm = otdrKm;
  let slackSubtractedM = 0;
  let currentGeoKm = 0;
  const details: { assetName: string; slackM: number }[] = [];

  for (const asset of routeAssets) {
    const segmentGeoKm = asset.distanceAlongKm - currentGeoKm;
    const slackKm = asset.extraCableM / 1000;

    if (remainingOpticalKm <= segmentGeoKm) {
      // Fault is in the cable before reaching this asset
      const faultGeoKm = currentGeoKm + remainingOpticalKm;
      const clampedKm = Math.max(0, Math.min(faultGeoKm, routeLength));
      const faultPoint = turf.along(line, clampedKm, { units: "kilometers" });
      const [lng, lat] = faultPoint.geometry.coordinates;
      return {
        otdrDistanceKm: otdrKm,
        slackSubtractedM,
        correctedMapDistanceKm: clampedKm,
        lat,
        lng,
        details,
      };
    } else if (remainingOpticalKm <= segmentGeoKm + slackKm) {
      // Fault is INSIDE the extra cable (slack/spare) of this asset!
      // Geographically, the fault is exactly at the asset's location.
      details.push({ assetName: asset.name, slackM: (remainingOpticalKm - segmentGeoKm) * 1000 });
      slackSubtractedM += (remainingOpticalKm - segmentGeoKm) * 1000;
      return {
        otdrDistanceKm: otdrKm,
        slackSubtractedM,
        correctedMapDistanceKm: asset.distanceAlongKm,
        lat: asset.lat,
        lng: asset.lng,
        details,
        faultInSlackOf: asset.name,
      };
    }

    // Pass through the asset, subtract full segment and full slack
    remainingOpticalKm -= segmentGeoKm + slackKm;
    slackSubtractedM += asset.extraCableM;
    currentGeoKm = asset.distanceAlongKm;
    details.push({ assetName: asset.name, slackM: asset.extraCableM });
  }

  // After passing all assets
  const faultGeoKm = currentGeoKm + remainingOpticalKm;
  const clampedKm = Math.max(0, Math.min(faultGeoKm, routeLength));
  const faultPoint = turf.along(line, clampedKm, { units: "kilometers" });
  const [lng, lat] = faultPoint.geometry.coordinates;

  return {
    otdrDistanceKm: otdrKm,
    slackSubtractedM,
    correctedMapDistanceKm: clampedKm,
    lat,
    lng,
    details,
  };
}

/**
 * Get the coordinate at a specific distance along a route.
 */
export function getPointAtDistance(
  route: FiberRoute,
  distanceKm: number
): { lat: number; lng: number } | null {
  if (route.points.length < 2) return null;
  const coords: [number, number][] = route.points.map((p) => [p.lng, p.lat]);
  const line = turf.lineString(coords);
  const routeLength = turf.length(line, { units: "kilometers" });
  const clampedKm = Math.min(distanceKm, routeLength);
  const point = turf.along(line, clampedKm, { units: "kilometers" });
  const [lng, lat] = point.geometry.coordinates;
  return { lat, lng };
}

/**
 * Mendapatkan array jarak masing-masing vertex (titik belokan) dari titik awal rute.
 */
export function getVertexDistances(route: FiberRoute): number[] {
  if (route.points.length < 2) return [];
  const coords: [number, number][] = route.points.map((p) => [p.lng, p.lat]);

  
  const distances = [0];
  for (let i = 1; i < coords.length; i++) {
    const segment = turf.lineString(coords.slice(0, i + 1));
    distances.push(turf.length(segment, { units: "kilometers" }));
  }
  return distances;
}

/**
 * Menemukan informasi segmen (antar Titik X dan Titik X+1) berdasarkan jarak km dari awal.
 */
export function getSegmentForDistance(
  route: FiberRoute,
  distanceKm: number
): { segmentStartIndex: number; segmentEndIndex: number; distFromSegmentStartKm: number; distToSegmentEndKm: number; distFromRouteEndKm: number } | null {
  if (route.points.length < 2) return null;
  
  const vertexDistances = getVertexDistances(route);
  const routeLength = vertexDistances[vertexDistances.length - 1];
  const clampedKm = Math.max(0, Math.min(distanceKm, routeLength));
  
  for (let i = 0; i < vertexDistances.length - 1; i++) {
    const isLastSegment = i === vertexDistances.length - 2;
    const condition = isLastSegment 
      ? clampedKm <= vertexDistances[i + 1] 
      : clampedKm < vertexDistances[i + 1];

    if (clampedKm >= vertexDistances[i] && condition) {
      return {
        segmentStartIndex: i,
        segmentEndIndex: i + 1,
        distFromSegmentStartKm: clampedKm - vertexDistances[i],
        distToSegmentEndKm: vertexDistances[i + 1] - clampedKm,
        distFromRouteEndKm: routeLength - clampedKm,
      };
    }
  }
  
  // Fallback untuk edge cases pembulatan
  return {
    segmentStartIndex: vertexDistances.length - 2,
    segmentEndIndex: vertexDistances.length - 1,
    distFromSegmentStartKm: clampedKm - vertexDistances[vertexDistances.length - 2],
    distToSegmentEndKm: vertexDistances[vertexDistances.length - 1] - clampedKm,
    distFromRouteEndKm: routeLength - clampedKm,
  };
}
