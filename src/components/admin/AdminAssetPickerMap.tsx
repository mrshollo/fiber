"use client";

import { useEffect, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  ZoomControl,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { FiberRoute, AssetType } from "@/lib/types";
import { MapPin, Search, Compass, Target, Crosshair } from "lucide-react";
import MapTileLayerSwitcher from "@/components/map/MapTileLayerSwitcher";
import nearestPointOnLine from "@turf/nearest-point-on-line";
import { lineString, point } from "@turf/helpers";
import { BEKASI_HOTSPOTS } from "./AdminRouteDrawerMap";

// Fix Leaflet icons
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const ASSET_COLORS: Record<string, { bg: string; border: string }> = {
  PoP: { bg: "#3b82f6", border: "#2563eb" },
  ODC: { bg: "#a855f7", border: "#9333ea" },
  ODP: { bg: "#10b981", border: "#059669" },
  "Joint Closure": { bg: "#06b6d4", border: "#0891b2" },
  "Slack Loop": { bg: "#f59e0b", border: "#d97706" },
  "Repair Splice": { bg: "#f43f5e", border: "#e11d48" },
};

function createAssetIcon(type: string): L.DivIcon {
  const c = ASSET_COLORS[type] || ASSET_COLORS.ODC;
  const label = type === "Joint Closure" ? "J" : type.slice(0, 1);
  return L.divIcon({
    className: "",
    html: `
      <div style="
        width: 28px;
        height: 28px;
        background: ${c.bg};
        border: 2px solid #ffffff;
        box-shadow: 0 0 10px ${c.border};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 11px;
        cursor: move;
      ">
        ${label}
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function MapClickHandler({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function InvalidateSizeManager() {
  const map = useMapEvents({});
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
}

function RouteBoundsManager({ route }: { route: FiberRoute | null }) {
  const map = useMapEvents({});
  const lastIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (route && route.points.length >= 2 && route.id !== lastIdRef.current) {
      const bounds = L.latLngBounds(route.points.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [50, 50] });
      lastIdRef.current = route.id;
    }
  }, [route, map]);

  return null;
}

function FlyToController({
  target,
}: {
  target: { lat: number; lng: number; zoom?: number } | null;
}) {
  const map = useMapEvents({});
  useEffect(() => {
    if (target) {
      map.flyTo([target.lat, target.lng], target.zoom || 15, {
        duration: 1.2,
      });
    }
  }, [target, map]);
  return null;
}

function MouseCoordTracker({
  onMouseMove,
}: {
  onMouseMove: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    mousemove(e) {
      onMouseMove(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export interface AdminAssetPickerMapProps {
  route: FiberRoute | null;
  lat: number;
  lng: number;
  onPickCoordinate: (lat: number, lng: number) => void;
  assetType: AssetType;
  assetName?: string;
  height?: string;
  isDarkMode?: boolean;
}

export default function AdminAssetPickerMap({
  route,
  lat,
  lng,
  onPickCoordinate,
  assetType = "ODC",
  assetName = "Aset Baru",
  height = "320px",
  isDarkMode = true,
}: AdminAssetPickerMapProps) {
  const hasCoord = lat !== 0 && lng !== 0;
  const initialCenter: [number, number] = hasCoord
    ? [lat, lng]
    : route && route.points.length > 0
    ? [route.points[0].lat, route.points[0].lng]
    : [-6.3685, 107.1712];

  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [hoverCoord, setHoverCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [snappedFeedback, setSnappedFeedback] = useState(false);

  const markerRef = useRef<L.Marker | null>(null);

  // Snap to nearest route cable coordinate
  const handleSnapToCable = () => {
    if (!route || route.points.length < 2) return;
    try {
      // Turf expects [lng, lat]
      const line = lineString(route.points.map((p) => [p.lng, p.lat]));
      const pt = point([lng, lat]);
      const snapped = nearestPointOnLine(line, pt);
      const [snapLng, snapLat] = snapped.geometry.coordinates;

      onPickCoordinate(snapLat, snapLng);
      setSnappedFeedback(true);
      setTimeout(() => setSnappedFeedback(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSearchLocation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    const match = BEKASI_HOTSPOTS.find((h) =>
      h.name.toLowerCase().includes(q.toLowerCase())
    );
    if (match) {
      setFlyTarget({ lat: match.lat, lng: match.lng, zoom: match.zoom });
      return;
    }

    try {
      setIsSearching(true);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          q + ", Bekasi, Jawa Barat"
        )}`
      );
      const data = await res.json();
      if (data && data.length > 0) {
        setFlyTarget({
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          zoom: 16,
        });
      }
    } catch {
      // ignore
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-2">
      {/* Search & Area Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div
          className={`flex-1 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 border transition-colors ${
            isDarkMode
              ? "bg-slate-950/90 border-slate-800"
              : "bg-slate-50 border-slate-300"
          }`}
        >
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                handleSearchLocation();
              }
            }}
            placeholder="Cari lokasi / jalan penempatan aset..."
            className={`w-full bg-transparent text-xs focus:outline-none ${
              isDarkMode
                ? "text-white placeholder-slate-500"
                : "text-slate-900 placeholder-slate-400"
            }`}
          />
          <button
            type="button"
            onClick={() => handleSearchLocation()}
            disabled={isSearching}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors shrink-0 cursor-pointer ${
              isDarkMode
                ? "bg-amber-600/30 hover:bg-amber-600/50 text-amber-300"
                : "bg-amber-500 hover:bg-amber-600 text-white shadow-sm"
            }`}
          >
            {isSearching ? "Mencari..." : "Lompat"}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <select
            onChange={(e) => {
              const spot = BEKASI_HOTSPOTS.find((h) => h.name === e.target.value);
              if (spot) setFlyTarget({ lat: spot.lat, lng: spot.lng, zoom: spot.zoom });
            }}
            className={`px-2 py-1.5 rounded-xl border text-[11px] focus:outline-none ${
              isDarkMode
                ? "bg-slate-950 border-slate-800 text-slate-300 focus:border-amber-500"
                : "bg-slate-50 border-slate-300 text-slate-700 focus:border-amber-600"
            }`}
          >
            <option value="">Lompat Area Bekasi...</option>
            {BEKASI_HOTSPOTS.map((h) => (
              <option key={h.name} value={h.name}>
                {h.name}
              </option>
            ))}
          </select>

          {/* Snap to cable button */}
          {route && route.points.length >= 2 && (
            <button
              type="button"
              onClick={handleSnapToCable}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                snappedFeedback
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                  : "bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border-cyan-500/40"
              }`}
              title="Otomatis menempelkan koordinat pin ke jalur kabel terdekat"
            >
              <Target className="w-3.5 h-3.5 text-cyan-400" />
              <span>{snappedFeedback ? "✓ Menempel di Kabel!" : "Snap ke Kabel"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Map Card */}
      <div
        className={`relative isolate z-0 w-full rounded-2xl overflow-hidden border shadow-xl transition-colors ${
          isDarkMode
            ? "border-slate-800 bg-[#090d18]"
            : "border-slate-300 bg-slate-100"
        }`}
      >
        {/* Top Floating Badge (offset from Leaflet zoom controls on left-3) */}
        <div className="absolute top-3 left-14 right-3 z-[1000] flex items-center justify-between gap-2 pointer-events-none">
          <div
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl backdrop-blur-md shadow-lg flex items-center gap-1.5 sm:gap-2 pointer-events-auto border transition-colors ${
              isDarkMode
                ? "bg-slate-900/95 border-slate-700/80 text-white"
                : "bg-white/95 border-slate-300 text-slate-800"
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="text-[11px] sm:text-xs font-mono font-bold">
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </span>
          </div>

          <div
            className={`hidden sm:flex px-2.5 py-1.5 rounded-xl backdrop-blur-md text-[10px] font-medium pointer-events-auto items-center gap-1 border transition-colors ${
              isDarkMode
                ? "bg-amber-950/85 border-amber-500/40 text-amber-200"
                : "bg-amber-50 border-amber-300 text-amber-800 shadow-sm"
            }`}
          >
            <Crosshair className="w-3 h-3 text-amber-500" />
            <span>Klik peta atau geser pin untuk mengubah posisi aset</span>
          </div>
        </div>

        <MapContainer
          center={initialCenter}
          zoom={14}
          zoomControl={true}
          style={{ height, width: "100%" }}
          className="cursor-crosshair"
        >
          <MapTileLayerSwitcher isDarkMode={isDarkMode} showControl={false} />

          <InvalidateSizeManager />
          <RouteBoundsManager route={route} />
          <FlyToController target={flyTarget} />
          <MouseCoordTracker
            onMouseMove={(lat, lng) => setHoverCoord({ lat, lng })}
          />
          <MapClickHandler
            onPick={(newLat, newLng) => onPickCoordinate(newLat, newLng)}
          />

          {/* Show Parent Route Cable */}
          {route && route.points.length >= 2 && (
            <Polyline
              positions={route.points.map((p) => [p.lat, p.lng])}
              pathOptions={{
                color: route.customColor || "#06b6d4",
                weight: 5,
                opacity: 0.9,
                dashArray:
                  route.installationType === "underground" ? "6, 8" : undefined,
              }}
            >
              <Popup className="text-xs">
                <span className="font-bold text-slate-900">Rute: {route.name}</span>
                <br />
                <span className="text-[10px] text-slate-600 font-mono">
                  {route.code} · {route.fiberCount} Core
                </span>
              </Popup>
            </Polyline>
          )}

          {/* Asset Marker (Draggable) */}
          {hasCoord && (
            <Marker
              ref={markerRef}
              position={[lat, lng]}
              icon={createAssetIcon(assetType)}
              draggable={true}
              eventHandlers={{
                dragend() {
                  const marker = markerRef.current;
                  if (marker) {
                    const pos = marker.getLatLng();
                    onPickCoordinate(pos.lat, pos.lng);
                  }
                },
              }}
            >
              <Popup className="text-xs font-sans">
                <div className="font-bold text-slate-900">{assetName || "Aset Baru"}</div>
                <div className="text-[10px] text-slate-600 font-mono mt-0.5">
                  Tipe: {assetType}
                  <br />
                  Posisi: {lat.toFixed(5)}, {lng.toFixed(5)}
                </div>
                <div className="text-[9px] text-amber-600 mt-1 font-semibold">
                  (Geser pin ini untuk memindahkan lokasi aset)
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {/* Bottom Status & Live Coordinate Tracker Bar */}
        <div className="px-3 py-1.5 bg-slate-950/95 border-t border-slate-800 text-[10px] text-slate-400 flex items-center justify-between font-mono">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
            {hoverCoord
              ? `Kursor: ${hoverCoord.lat.toFixed(5)}, ${hoverCoord.lng.toFixed(5)}`
              : "Arahkan kursor pada peta untuk membaca koordinat"}
          </span>
          <span className="text-slate-500 hidden sm:inline">
            Klik langsung pada jalur kabel untuk menempelkan aset
          </span>
        </div>
      </div>
    </div>
  );
}
