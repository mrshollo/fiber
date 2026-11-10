"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X, Palette, ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  useMapEvents,
  CircleMarker,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useApp } from "@/context/AppContext";
import * as turf from "@turf/turf";
import { formatKm, formatM } from "@/lib/format";
import { getSegmentForDistance } from "@/lib/geo";
import MapTileLayerSwitcher from "@/components/map/MapTileLayerSwitcher";

// Fix Leaflet default icon issue with bundlers
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const ASSET_COLORS: Record<string, { bg: string, border: string, shadow: string }> = {
  PoP: { bg: '#3b82f6', border: '#2563eb', shadow: 'rgba(59,130,246,0.5)' }, // Blue
  ODC: { bg: '#a855f7', border: '#9333ea', shadow: 'rgba(168,85,247,0.5)' }, // Purple
  ODP: { bg: '#10b981', border: '#059669', shadow: 'rgba(16,185,129,0.5)' }, // Emerald
  "Joint Closure": { bg: '#06b6d4', border: '#0891b2', shadow: 'rgba(6,182,212,0.5)' }, // Cyan
  "Slack Loop": { bg: '#f59e0b', border: '#d97706', shadow: 'rgba(245,158,11,0.5)' }, // Amber
  "Repair Splice": { bg: '#f43f5e', border: '#e11d48', shadow: 'rgba(244,63,94,0.5)' }, // Rose
};

// Custom icon for assets
function createAssetIcon(label: string, type: string): L.DivIcon {
  const colors = ASSET_COLORS[type] || ASSET_COLORS["Joint Closure"];
  const style = `--marker-bg: ${colors.bg}; --marker-border: ${colors.border}; --marker-shadow: ${colors.shadow};`;
  return L.divIcon({
    className: "",
    html: `<div class="asset-marker" style="${style}">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

// Custom icon for fault markers
const faultIcon = L.divIcon({
  className: "",
  html: `<div class="fault-marker"><div class="fault-marker-ring"></div><div class="fault-marker-inner"></div></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

// Asset type short labels
const ASSET_SHORT: Record<string, string> = {
  PoP: "P",
  ODC: "D",
  ODP: "O",
  "Joint Closure": "J",
  "Slack Loop": "S",
  "Repair Splice": "R",
};

/**
 * Map click handler component
 */
function MapClickHandler() {
  const {
    drawingMode,
    addDrawingPoint,
    pickingCoordinate,
    setPickedCoordinate,
    setPickingCoordinate,
    selectedRoute,
  } = useApp();

  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;

      if (drawingMode) {
        addDrawingPoint({ lat, lng });
        return;
      }

      if (pickingCoordinate && selectedRoute && selectedRoute.points.length >= 2) {
        // Snap to nearest point on the polyline
        const coords: [number, number][] = selectedRoute.points.map((p) => [
          p.lng,
          p.lat,
        ]);
        const line = turf.lineString(coords);
        const clickPt = turf.point([lng, lat]);
        const snapped = turf.nearestPointOnLine(line, clickPt);
        const [snappedLng, snappedLat] = snapped.geometry.coordinates;

        setPickedCoordinate({ lat: snappedLat, lng: snappedLng });
        setPickingCoordinate(false);
        return;
      }
    },
  });

  return null;
}

/**
 * Component to fit map bounds when a route is selected
 */
function MapBoundsManager() {
  const { selectedRoute } = useApp();
  const map = useMapEvents({});
  const lastRouteIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      selectedRoute &&
      selectedRoute.points.length >= 2 &&
      selectedRoute.id !== lastRouteIdRef.current
    ) {
      const bounds = L.latLngBounds(
        selectedRoute.points.map((p) => [p.lat, p.lng])
      );
      map.fitBounds(bounds, { padding: [60, 60] });
      lastRouteIdRef.current = selectedRoute.id;
    }
  }, [selectedRoute, map]);

  return null;
}

/**
 * Component to fly to specific coordinates
 */
function MapFlyToManager({ searchFlyTo }: { searchFlyTo: {lat: number, lng: number} | null }) {
  const { faultResult } = useApp();
  const map = useMapEvents({});

  useEffect(() => {
    if (faultResult) {
      map.flyTo([faultResult.lat, faultResult.lng], 16, { duration: 1.5 });
    }
  }, [faultResult, map]);

  useEffect(() => {
    if (searchFlyTo) {
      map.flyTo([searchFlyTo.lat, searchFlyTo.lng], 17, { duration: 1.5 });
    }
  }, [searchFlyTo, map]);

  return null;
}

function MapSearchOverlay({ onFlyTo }: { onFlyTo: (coord: {lat: number, lng: number}) => void }) {
  const { incidents, assets, setFaultResult } = useApp();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  // Combine incidents and assets
  const searchData = [
    ...incidents.map(inc => ({
      id: inc.id,
      title: inc.id,
      subtitle: `Route: ${inc.routeId}`,
      type: 'gangguan',
      lat: inc.fault.lat,
      lng: inc.fault.lng,
      fault: inc.fault,
      badge: formatKm(inc.fault.otdrDistanceKm)
    })),
    ...assets.map(a => ({
      id: a.id,
      title: a.name,
      subtitle: `Asset: ${a.type}`,
      type: 'asset',
      lat: a.lat,
      lng: a.lng,
      fault: null,
      badge: formatKm(a.distanceAlongKm)
    }))
  ];

  const filtered = searchData.filter((item) => 
    item.title.toLowerCase().includes(query.toLowerCase()) || 
    item.subtitle.toLowerCase().includes(query.toLowerCase())
  );

  const displayResults = filtered.slice(0, 5);

  return (
    <div className="absolute top-3 left-14 sm:left-16 z-[1000] w-[calc(100vw-76px)] sm:w-72">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Cari insiden atau aset..."
          className="w-full bg-noc-panel/90 backdrop-blur-md border border-noc-border/50 text-foreground text-sm rounded-lg pl-10 pr-4 py-2.5 shadow-xl focus:outline-none focus:border-noc-cyan/50"
        />
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-noc-text-secondary" />
        {query && (
          <button onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2">
            <X className="w-3.5 h-3.5 text-noc-text-secondary hover:text-foreground" />
          </button>
        )}
      </div>

      {isOpen && (query || displayResults.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-noc-panel/95 backdrop-blur-xl border border-noc-border/50 rounded-lg shadow-xl max-h-80 overflow-y-auto">
          {displayResults.length === 0 ? (
            <div className="p-3 text-xs text-noc-text-secondary text-center">Tidak ada hasil ditemukan.</div>
          ) : (
            <div className="p-1">
              {displayResults.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.fault) {
                      setFaultResult(item.fault);
                    }
                    onFlyTo({ lat: item.lat, lng: item.lng });
                    setIsOpen(false);
                    setQuery(item.title);
                  }}
                  className="w-full text-left p-2.5 hover:bg-noc-dark rounded-md transition-colors flex items-center justify-between"
                >
                  <div>
                    <div className={`text-xs font-bold ${item.type === 'gangguan' ? 'text-red-500' : 'text-noc-cyan'}`}>
                      {item.title}
                    </div>
                    <div className="text-[10px] text-noc-text-secondary mt-0.5">{item.subtitle}</div>
                  </div>
                  <div className="text-[10px] text-noc-text-secondary bg-noc-dark px-1.5 py-0.5 rounded">
                    {item.badge}
                  </div>
                </button>
              ))}
              {filtered.length > 5 && (
                <div className="p-2 text-center text-[10px] text-noc-text-secondary border-t border-noc-border/50">
                  +{filtered.length - 5} hasil lainnya. Ketik untuk lebih spesifik.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MapResizeManager() {
  const map = useMapEvents({});
  useEffect(() => {
    // Initial invalidate to ensure container size is caught after layout
    const timeout = setTimeout(() => {
      map.invalidateSize();
    }, 250);

    // Watch for container resizes
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    
    resizeObserver.observe(map.getContainer());
    
    return () => {
      clearTimeout(timeout);
      resizeObserver.disconnect();
    };
  }, [map]);
  return null;
}

/**
 * On-Map Cable Legend with Live Color Adjustment
 */
function MapCableLegend() {
  const { cableColors, setCableColors } = useApp();
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="absolute bottom-18 md:bottom-6 left-4 z-[990] animate-fade-in pointer-events-auto">
      <div className="bg-noc-panel/95 backdrop-blur-md border border-noc-border/80 rounded-xl shadow-2xl overflow-hidden min-w-[200px] max-w-[240px]">
        {/* Header */}
        <div
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-2.5 px-3 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors border-b border-noc-border/50"
        >
          <div className="flex items-center gap-2">
            <Palette className="w-3.5 h-3.5 text-noc-cyan" />
            <span className="text-[10px] font-bold text-foreground uppercase tracking-widest">
              Warna Kabel Jaringan
            </span>
          </div>
          <button className="text-noc-text-secondary hover:text-foreground">
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {isExpanded && (
          <div className="p-3 space-y-2.5 text-xs">
            {/* Aerial Cable */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className="w-4 h-1.5 rounded-full inline-block shadow-sm"
                  style={{ backgroundColor: cableColors.aerial }}
                />
                <span className="text-[11px] font-medium text-foreground">
                  Kabel Atas (Udara)
                </span>
              </div>
              <input
                type="color"
                value={cableColors.aerial}
                onChange={(e) => setCableColors({ aerial: e.target.value })}
                className="w-5 h-5 rounded cursor-pointer border border-white/20 bg-transparent p-0"
                title="Ubah warna kabel atas"
                id="legend-color-aerial"
              />
            </div>

            {/* Underground Cable */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className="w-4 h-1.5 rounded-full inline-block border border-dashed border-white/40 shadow-sm"
                  style={{ backgroundColor: cableColors.underground }}
                />
                <span className="text-[11px] font-medium text-foreground">
                  Bawah Tanah (Duct)
                </span>
              </div>
              <input
                type="color"
                value={cableColors.underground}
                onChange={(e) => setCableColors({ underground: e.target.value })}
                className="w-5 h-5 rounded cursor-pointer border border-white/20 bg-transparent p-0"
                title="Ubah warna kabel bawah tanah"
                id="legend-color-underground"
              />
            </div>

            <div className="pt-2 border-t border-noc-border/50 flex items-center justify-between text-[9px] text-noc-text-secondary">
              <span>Klik swatch untuk atur</span>
              <button
                onClick={() =>
                  setCableColors({ aerial: "#06b6d4", underground: "#f97316" })
                }
                className="hover:text-noc-cyan flex items-center gap-1 transition-colors"
                title="Reset warna standar"
              >
                <RotateCcw className="w-2.5 h-2.5" /> Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MapView() {
  const {
    routes,
    selectedRouteId,
    currentDrawingPoints,
    drawingMode,
    assets,
    faultResult,
    pickingCoordinate,
    cableColors,
    isDarkMode,
  } = useApp();

  const [searchFlyTo, setSearchFlyTo] = useState<{lat: number, lng: number} | null>(null);

  // Pemda Kabupaten Bekasi area center (Cikarang Pusat)
  const center: [number, number] = [-6.3685, 107.1712];

  return (
    <div className="relative w-full h-full">
      <MapSearchOverlay onFlyTo={(coord) => setSearchFlyTo(coord)} />
      <MapCableLegend />
      <MapContainer
        center={center}
        zoom={14}
        className={`w-full h-full ${pickingCoordinate ? "cursor-crosshair" : ""}`}
        zoomControl={true}
        attributionControl={true}
      >
      {/* Modern High-Performance Basemap Switcher (Dark Matter / Positron Light / Voyager / OSM) */}
      <MapTileLayerSwitcher isDarkMode={isDarkMode} />

      <MapResizeManager />
      <MapClickHandler />
      <MapBoundsManager />
      <MapFlyToManager searchFlyTo={searchFlyTo} />

      {/* ===== Saved Routes ===== */}
      {routes.map((route) => {
        const isSelected = route.id === selectedRouteId;
        const isUnderground = route.installationType === "underground";
        const routeColor =
          route.customColor ||
          (isUnderground ? cableColors.underground : cableColors.aerial);

        return (
          <div key={route.id}>
            {/* If underground, render dark casing stroke underneath for clear distinction */}
            {isUnderground && (
              <Polyline
                positions={route.points.map((p) => [p.lat, p.lng])}
                pathOptions={{
                  color: "#020617",
                  weight: isSelected ? 8 : 5.5,
                  opacity: 0.9,
                }}
              />
            )}

            {/* Main Polyline with distinctive color & style */}
            <Polyline
              positions={route.points.map((p) => [p.lat, p.lng])}
              pathOptions={{
                color: routeColor,
                weight: isSelected ? 4.5 : 2.8,
                opacity: isSelected ? 1 : 0.75,
                dashArray: isUnderground ? (isSelected ? "10 5" : "7 4") : undefined,
              }}
            >
              <Popup>
                <div className="text-sm">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block shrink-0 shadow-sm"
                      style={{ backgroundColor: routeColor }}
                    />
                    <strong>{route.name}</strong>
                  </div>
                  <div className="mb-2">
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border inline-block ${
                        isUnderground
                          ? "bg-orange-500/10 text-orange-400 border-orange-500/30"
                          : "bg-cyan-500/10 text-cyan-400 border-cyan-500/30"
                      }`}
                    >
                      {isUnderground ? "🕳️ Kabel Bawah Tanah" : "🗼 Kabel Jaringan Atas"}
                    </span>
                  </div>
                  <span className="text-xs opacity-80">
                    {route.code} · {route.fiberCount}F · {formatKm(route.geoLengthKm)}
                  </span>
                </div>
              </Popup>
            </Polyline>

            {/* Render individual points/vertices for the selected route */}
            {isSelected && !drawingMode &&
              route.points.map((p, i) => (
                <Marker
                  key={`route-pt-${route.id}-${i}`}
                  position={[p.lat, p.lng]}
                  icon={L.divIcon({
                    className: "",
                    html: `<div style="
                      background: ${i === 0 ? '#10b981' : i === route.points.length - 1 ? '#ef4444' : routeColor};
                      color: white;
                      border: 2px solid #fff;
                      border-radius: 50%;
                      width: 20px;
                      height: 20px;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      font-size: 10px;
                      font-weight: bold;
                      box-shadow: 0 2px 4px rgba(0,0,0,0.4);
                    ">${i + 1}</div>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10],
                  })}
                >
                  <Popup>
                    <div className="text-xs font-mono">
                      <strong>Titik Jalur ke-{i + 1}</strong><br/>
                      {p.lat.toFixed(6)}, {p.lng.toFixed(6)}
                    </div>
                  </Popup>
                </Marker>
              ))}
          </div>
        );
      })}

      {/* ===== Drawing Preview ===== */}
      {drawingMode && currentDrawingPoints.length >= 2 && (
        <Polyline
          positions={currentDrawingPoints.map((p) => [p.lat, p.lng])}
          pathOptions={{
            color: cableColors.aerial,
            weight: 3.5,
            opacity: 0.85,
            dashArray: "6 6",
          }}
        />
      )}

      {/* Drawing Points */}
      {drawingMode &&
        currentDrawingPoints.map((p, i) => (
          <CircleMarker
            key={`draw-${i}`}
            center={[p.lat, p.lng]}
            radius={5}
            pathOptions={{
              color: "#06b6d4",
              fillColor: i === 0 ? "#14b8a6" : "#06b6d4",
              fillOpacity: 1,
              weight: 2,
            }}
          >
            <Popup>
              <span className="text-xs font-mono">
                Point {i + 1}: {p.lat.toFixed(6)}, {p.lng.toFixed(6)}
              </span>
            </Popup>
          </CircleMarker>
        ))}

      {/* ===== Asset Markers ===== */}
      {assets.map((asset) => {
        // Temukan rute dan aset-aset di rute ini untuk menghitung jarak ke aset sebelumnya
        const routeAssets = assets
          .filter((a) => a.routeId === asset.routeId)
          .sort((a, b) => a.distanceAlongKm - b.distanceAlongKm);
        
        const currentIndex = routeAssets.findIndex((a) => a.id === asset.id);
        const prevAsset = currentIndex > 0 ? routeAssets[currentIndex - 1] : null;
        const distToPrevKm = prevAsset ? asset.distanceAlongKm - prevAsset.distanceAlongKm : 0;
        
        const routeObj = routes.find((r) => r.id === asset.routeId);
        const segmentInfo = routeObj ? getSegmentForDistance(routeObj, asset.distanceAlongKm) : null;

        return (
          <Marker
            key={asset.id}
            position={[asset.lat, asset.lng]}
            icon={createAssetIcon(ASSET_SHORT[asset.type] || "?", asset.type)}
          >
            <Popup>
              <div className="text-sm">
                <strong>{asset.name}</strong>
                <br />
                <span className="text-xs font-semibold text-noc-cyan">{asset.type}</span>
                <div className="mt-2 space-y-1">
                  <div className="text-[10px] text-noc-text-secondary">
                    Jarak dari awal rute: <strong className="text-foreground">{formatKm(asset.distanceAlongKm)}</strong>
                  </div>
                  
                  {segmentInfo && (
                    <>
                      <div className="text-[10px] text-noc-text-secondary border-t border-noc-border/50 pt-1 mt-1">
                        Segmen: <strong className="text-noc-cyan">Titik {segmentInfo.segmentStartIndex + 1} ➔ Titik {segmentInfo.segmentEndIndex + 1}</strong>
                      </div>
                      <div className="text-[10px] text-noc-text-secondary">
                        Dari Titik {segmentInfo.segmentStartIndex + 1}: <strong className="text-noc-teal">{formatM(segmentInfo.distFromSegmentStartKm * 1000)}</strong>
                      </div>
                      <div className="text-[10px] text-noc-text-secondary">
                        Sisa ke Titik {segmentInfo.segmentEndIndex + 1}: <strong className="text-noc-teal">{formatM(segmentInfo.distToSegmentEndKm * 1000)}</strong>
                      </div>
                      <div className="text-[10px] text-noc-text-secondary border-t border-noc-border/50 pt-1 mt-1">
                        Sisa ke ujung rute: <strong className="text-amber-500">{formatKm(segmentInfo.distFromRouteEndKm)}</strong>
                      </div>
                    </>
                  )}

                  {prevAsset && (
                    <div className="text-[10px] text-noc-text-secondary border-t border-noc-border/50 pt-1 mt-1">
                      Jarak dari aset {prevAsset.name}: <strong className="text-foreground">{formatM(distToPrevKm * 1000)}</strong>
                    </div>
                  )}
                </div>
                {asset.extraCableM > 0 && (
                  <div className="mt-2 pt-1 border-t border-noc-border/50 text-[10px] text-amber-600 font-semibold">
                    +{formatM(asset.extraCableM)} extra cable (slack/spare)
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}

      {/* ===== Fault Marker ===== */}
      {faultResult && (
        (() => {
          const currentRoute = routes.find((r) => r.id === selectedRouteId);
          const faultSegmentInfo = currentRoute ? getSegmentForDistance(currentRoute, faultResult.correctedMapDistanceKm) : null;

          return (
            <Marker
              position={[faultResult.lat, faultResult.lng]}
              icon={faultIcon}
            >
              <Popup>
                <div className="text-sm">
                  <strong className="text-red-600">⚠ FAULT DETECTED</strong>
                  {faultResult.faultInSlackOf && (
                    <div className="text-[10px] bg-amber-500/10 text-amber-600 p-1 mt-1 rounded border border-amber-500/20 font-bold">
                      TERJADI DI DALAM SLACK/SPARE: {faultResult.faultInSlackOf}
                    </div>
                  )}
                  <div className="mt-2 space-y-1">
                    <div className="text-xs">
                      <span className="text-noc-text-secondary">OTDR:</span> {formatKm(faultResult.otdrDistanceKm)}
                    </div>
                    <div className="text-xs">
                      <span className="text-noc-text-secondary">Corrected:</span> {formatKm(faultResult.correctedMapDistanceKm)}
                    </div>
                    
                    {faultSegmentInfo && (
                      <div className="mt-2 pt-2 border-t border-noc-border/50">
                        <div className="text-[10px] text-noc-text-secondary">
                          Posisi: <strong className="text-red-400">Titik {faultSegmentInfo.segmentStartIndex + 1} ➔ Titik {faultSegmentInfo.segmentEndIndex + 1}</strong>
                        </div>
                        <div className="text-[10px] text-noc-text-secondary">
                          Dari awal rute: <strong className="text-foreground">{formatKm(faultResult.correctedMapDistanceKm)}</strong>
                        </div>
                        <div className="text-[10px] text-noc-text-secondary">
                          Dari Titik {faultSegmentInfo.segmentStartIndex + 1}: <strong className="text-foreground">{formatM(faultSegmentInfo.distFromSegmentStartKm * 1000)}</strong>
                        </div>
                        <div className="text-[10px] text-noc-text-secondary">
                          Sisa ke ujung rute: <strong className="text-amber-500">{formatKm(faultSegmentInfo.distFromRouteEndKm)}</strong>
                        </div>
                      </div>
                    )}

                    {faultResult.slackSubtractedM > 0 && (
                      <div className="text-xs opacity-80 border-t border-noc-border/50 pt-1 mt-1">
                        Slack: −{formatM(faultResult.slackSubtractedM)}
                        {faultResult.details && faultResult.details.length > 0 && (
                          <div className="text-[9px] text-noc-text-secondary ml-2 mt-0.5 border-l-2 border-noc-border pl-1">
                            {faultResult.details.map((d, i) => (
                              <div key={i}>{d.assetName}: −{formatM(d.slackM)}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })()
      )}
    </MapContainer>
    </div>
  );
}
