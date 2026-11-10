import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  if (!token || !verifyToken(token)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const routeId = req.nextUrl.searchParams.get("routeId");
    let result;
    if (routeId) {
      result = await query(
        "SELECT * FROM incidents WHERE route_id = $1 ORDER BY created_at DESC",
        [routeId]
      );
    } else {
      result = await query("SELECT * FROM incidents ORDER BY created_at DESC");
    }

    const incidents = result.rows.map((i) => ({
      id: i.id,
      routeId: i.route_id,
      fault: {
        otdrDistanceKm: parseFloat(i.otdr_distance_km),
        slackSubtractedM: parseFloat(i.slack_subtracted_m),
        correctedMapDistanceKm: parseFloat(i.corrected_distance_km),
        lat: parseFloat(i.fault_lat),
        lng: parseFloat(i.fault_lng),
      },
      cableNeededM: parseFloat(i.cable_needed_m),
      upstreamAssetName: i.upstream_asset_name,
      downstreamAssetName: i.downstream_asset_name,
      status: i.status,
      timestamp: i.created_at,
    }));

    return NextResponse.json({ success: true, incidents });
  } catch (error) {
    console.error("[INCIDENTS] GET error:", error);
    return NextResponse.json({ error: "Gagal memuat incidents" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  if (!token || !verifyToken(token)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const {
      id,
      routeId,
      otdrDistanceKm,
      slackSubtractedM,
      correctedDistanceKm,
      faultLat,
      faultLng,
      cableNeededM,
      upstreamAssetName,
      downstreamAssetName,
    } = await req.json();

    await query(
      `INSERT INTO incidents (id, route_id, otdr_distance_km, slack_subtracted_m, corrected_distance_km,
        fault_lat, fault_lng, cable_needed_m, upstream_asset_name, downstream_asset_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        routeId,
        otdrDistanceKm,
        slackSubtractedM,
        correctedDistanceKm,
        faultLat,
        faultLng,
        cableNeededM || 0,
        upstreamAssetName || "",
        downstreamAssetName || "",
      ]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[INCIDENTS] POST error:", error);
    return NextResponse.json({ error: "Gagal menyimpan incident" }, { status: 500 });
  }
}
