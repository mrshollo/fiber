"use client";

import { useEffect, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  CircleMarker,
  Popup,
  ZoomControl,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { RoutePoint, InstallationType } from "@/lib/types";
import { calculateGeoLength } from "@/lib/geo";
import { formatKm } from "@/lib/format";
import { Undo2, Trash2, MapPin, Search, Compass, Navigation } from "lucide-react";
import MapTileLayerSwitcher from "@/components/map/MapTileLayerSwitcher";

// Fix default leaflet icons
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

export const BEKASI_HOTSPOTS = [
  { name: "🏢 Pemda Cikarang Pusat", lat: -6.3685, lng: 107.1712, zoom: 15 },
  { name: "🏭 Kawasan Jababeka", lat: -6.2921, lng: 107.1524, zoom: 15 },
  { name: "🏬 Lippo Cikarang", lat: -6.3268, lng: 107.1352, zoom: 15 },
  { name: "🏙️ Tambun Selatan", lat: -6.2628, lng: 107.0583, zoom: 15 },
  { name: "🏗️ MM2100 Cibitung", lat: -6.2894, lng: 107.0984, zoom: 15 },
  { name: "📍 Cikarang Barat", lat: -6.2652, lng: 107.1121, zoom: 15 },
  { name: "🌳 Grand Wisata", lat: -6.2982, lng: 107.0421, zoom: 15 },
  { name: "🌾 Babelan / Utara", lat: -6.1824, lng: 107.0642, zoom: 14 },
];

function MapClickHandler({
  onAddPoint,
}: {
  onAddPoint: (pt: RoutePoint) => void;
}) {
  useMapEvents({
    click(e) {
      onAddPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

function MapAutoBounds({ points }: { points: RoutePoint[] }) {
  const map = useMapEvents({});
  const initialFitRef = useRef(false);

  useEffect(() => {
    if (!initialFitRef.current && points.length >= 2) {
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [40, 40] });
      initialFitRef.current = true;
    }
  }, [points, map]);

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

export interface AdminRouteDrawerMapProps {
  points: RoutePoint[];
  onChangePoints: (points: RoutePoint[]) => void;
  color?: string;
  installationType?: InstallationType;
  height?: string;
  isDarkMode?: boolean;
}

export default function AdminRouteDrawerMap({
  points,
  onChangePoints,
  color = "#06b6d4",
  installationType = "aerial",
  height = "320px",
  isDarkMode = true,
}: AdminRouteDrawerMapProps) {
  // Center of Kabupaten Bekasi (Cikarang Pusat / Pemkab)
  const defaultCenter: [number, number] = [-6.3685, 107.1712];
  const initialCenter: [number, number] =
    points.length > 0 ? [points[0].lat, points[0].lng] : defaultCenter;

  const lengthKm = calculateGeoLength(points);
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [hoverCoord, setHoverCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const handleAddPoint = (pt: RoutePoint) => {
    onChangePoints([...points, pt]);
  };

  const handleUndo = () => {
    if (points.length === 0) return;
    onChangePoints(points.slice(0, -1));
  };

  const handleClear = () => {
    onChangePoints([]);
  };

  const handleSearchLocation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    // Check if query matches local hotspot
    const match = BEKASI_HOTSPOTS.find((h) =>
      h.name.toLowerCase().includes(q.toLowerCase())
    );
    if (match) {
      setFlyTarget({ lat: match.lat, lng: match.lng, zoom: match.zoom });
      return;
    }

    // Otherwise, query OSM Nominatim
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
      {/* Quick Search & Hotspot Selector Bar */}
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
            placeholder="Cari lokasi / jalan di Bekasi (cth: Tambun, Lippo, MM2100)..."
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
                ? "bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300"
                : "bg-cyan-600 hover:bg-cyan-700 text-white shadow-sm"
            }`}
          >
            {isSearching ? "Mencari..." : "Lompat"}
          </button>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[10px] text-slate-500 shrink-0 flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-cyan-500" />
            Area:
          </span>
          <select
            onChange={(e) => {
              const spot = BEKASI_HOTSPOTS.find((h) => h.name === e.target.value);
              if (spot) setFlyTarget({ lat: spot.lat, lng: spot.lng, zoom: spot.zoom });
            }}
            className={`px-2 py-1.5 rounded-xl border text-[11px] focus:outline-none ${
              isDarkMode
                ? "bg-slate-950 border-slate-800 text-slate-300 focus:border-cyan-500"
                : "bg-slate-50 border-slate-300 text-slate-700 focus:border-cyan-600"
            }`}
          >
            <option value="">Pilih Area Bekasi...</option>
            {BEKASI_HOTSPOTS.map((h) => (
              <option key={h.name} value={h.name}>
                {h.name}
              </option>
            ))}
          </select>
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
        {/* Top Floating Info Bar (offset from Leaflet zoom controls on left-3) */}
        <div className="absolute top-3 left-14 right-3 z-[1000] flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <div
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl backdrop-blur-md shadow-lg flex items-center gap-1.5 sm:gap-2 border transition-colors ${
                isDarkMode
                  ? "bg-slate-900/95 border-slate-700/80 text-white"
                  : "bg-white/95 border-slate-300 text-slate-800"
              }`}
            >
              <span
                className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shadow-sm shrink-0"
                style={{ backgroundColor: color }}
              />
              <span className="text-[11px] sm:text-xs font-bold font-mono">
                {formatKm(lengthKm)}
              </span>
              <span className="text-[9px] sm:text-[10px] text-slate-400 font-mono">
                ({points.length} Titik)
              </span>
            </div>

            <div
              className={`hidden md:inline-flex px-2.5 py-1.5 rounded-xl backdrop-blur-md text-[10px] font-medium border transition-colors ${
                isDarkMode
                  ? "bg-cyan-950/80 border-cyan-500/40 text-cyan-200"
                  : "bg-cyan-50 border-cyan-300 text-cyan-800 shadow-sm"
              }`}
            >
              🖱️ Klik peta untuk menambah titik rute kabel
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={handleUndo}
              disabled={points.length === 0}
              className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl backdrop-blur-md text-[11px] sm:text-xs font-semibold flex items-center gap-1 shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer border ${
                isDarkMode
                  ? "bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-700/80"
                  : "bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-300"
              }`}
              title="Hapus titik terakhir"
            >
              <Undo2 className="w-3.5 h-3.5 text-cyan-500" />
              <span className="hidden sm:inline">Undo</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={points.length === 0}
              className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl backdrop-blur-md text-[11px] sm:text-xs font-semibold flex items-center gap-1 shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer border ${
                isDarkMode
                  ? "bg-red-950/80 hover:bg-red-900 text-red-300 hover:text-white border-red-500/40"
                  : "bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-900 border-red-300"
              }`}
              title="Hapus seluruh titik"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-500" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Leaflet Map Container */}
        <MapContainer
          center={initialCenter}
          zoom={14}
          zoomControl={true}
          style={{ height, width: "100%" }}
          className="cursor-crosshair"
        >
          <MapTileLayerSwitcher isDarkMode={isDarkMode} showControl={false} />

          <InvalidateSizeManager />
          <MapClickHandler onAddPoint={handleAddPoint} />
          <MapAutoBounds points={points} />
          <FlyToController target={flyTarget} />
          <MouseCoordTracker
            onMouseMove={(lat, lng) => setHoverCoord({ lat, lng })}
          />

          {/* Drawn Polyline */}
          {points.length >= 2 && (
            <Polyline
              positions={points.map((p) => [p.lat, p.lng])}
              pathOptions={{
                color,
                weight: 4,
                opacity: 0.95,
                dashArray: installationType === "underground" ? "6, 8" : undefined,
              }}
            />
          )}

          {/* Point Markers */}
          {points.map((p, idx) => {
            const isStart = idx === 0;
            const isEnd = idx === points.length - 1 && points.length > 1;

            if (isStart || isEnd) {
              return (
                <Marker
                  key={`pt-${idx}`}
                  position={[p.lat, p.lng]}
                  icon={L.divIcon({
                    className: "",
                    html: `
                      <div style="
                        width: 14px;
                        height: 14px;
                        background: ${isStart ? "#10b981" : "#ef4444"};
                        border: 2px solid #ffffff;
                        border-radius: 50%;
                        box-shadow: 0 0 8px ${isStart ? "#10b981" : "#ef4444"};
                      "></div>
                    `,
                    iconSize: [14, 14],
                    iconAnchor: [7, 7],
                  })}
                >
                  <Popup className="text-xs">
                    <span className="font-bold">
                      {isStart ? "Titik Awal (Start)" : "Titik Akhir (End)"}
                    </span>
                    <br />
                    <span className="font-mono text-[10px]">
                      {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
                    </span>
                  </Popup>
                </Marker>
              );
            }

            return (
              <CircleMarker
                key={`c-${idx}`}
                center={[p.lat, p.lng]}
                radius={3}
                pathOptions={{
                  color: "#ffffff",
                  fillColor: color,
                  fillOpacity: 1,
                  weight: 1,
                }}
              />
            );
          })}
        </MapContainer>

        {/* Bottom Status & Live Coordinate Tracker Bar */}
        <div className="px-3 py-1.5 bg-slate-950/95 border-t border-slate-800 text-[10px] text-slate-400 flex items-center justify-between font-mono">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            {hoverCoord
              ? `Kursor: ${hoverCoord.lat.toFixed(5)}, ${hoverCoord.lng.toFixed(5)}`
              : "Arahkan kursor pada peta untuk membaca koordinat"}
          </span>
          <span className="text-slate-500 hidden sm:inline">
            Klik pada jalan untuk menambah belokan kabel
          </span>
        </div>
      </div>
    </div>
  );
}
