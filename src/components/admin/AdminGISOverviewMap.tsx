"use client";

import { useEffect, useRef } from "react";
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
import type { FiberRoute, FiberAsset } from "@/lib/types";
import { formatKm } from "@/lib/format";
import MapTileLayerSwitcher from "@/components/map/MapTileLayerSwitcher";

// Fix Leaflet default icon issue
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
        width: 24px;
        height: 24px;
        background: ${c.bg};
        border: 2px solid #ffffff;
        box-shadow: 0 0 8px ${c.border};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 10px;
      ">
        ${label}
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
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

function RouteZoomManager({
  selectedRouteId,
  routes,
}: {
  selectedRouteId?: string | null;
  routes: FiberRoute[];
}) {
  const map = useMapEvents({});
  const lastIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (selectedRouteId && selectedRouteId !== lastIdRef.current) {
      const r = routes.find((route) => route.id === selectedRouteId);
      if (r && r.points.length >= 2) {
        const bounds = L.latLngBounds(r.points.map((p) => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });
        lastIdRef.current = selectedRouteId;
      }
    }
  }, [selectedRouteId, routes, map]);

  return null;
}

export interface AdminGISOverviewMapProps {
  routes: FiberRoute[];
  assets: FiberAsset[];
  selectedRouteId?: string | null;
  selectedAssetId?: string | null;
  onSelectRoute?: (routeId: string) => void;
  height?: string;
  isDarkMode?: boolean;
}

export default function AdminGISOverviewMap({
  routes,
  assets,
  selectedRouteId,
  onSelectRoute,
  height = "340px",
  isDarkMode = true,
}: AdminGISOverviewMapProps) {
  // Center of Kabupaten Bekasi (Cikarang Pusat)
  const defaultCenter: [number, number] = [-6.3685, 107.1712];

  return (
    <div className="relative isolate z-0 w-full rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-800 shadow-xl bg-slate-100 dark:bg-[#090d18]">
      {/* Top Floating Mini Header (offset from Leaflet zoom controls on left-3) */}
      <div className="absolute top-3 left-14 right-3 sm:right-auto z-[1000] flex items-center gap-2 pointer-events-none">
        <div className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-slate-300 dark:border-slate-700/80 shadow-lg flex items-center gap-1.5 sm:gap-2 pointer-events-auto max-w-full">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider font-mono truncate">
            Peta Geospasial Bekasi
          </span>
          <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 font-mono shrink-0">
            ({routes.length} Rute · {assets.length} Aset)
          </span>
        </div>
      </div>

      <MapContainer
        center={defaultCenter}
        zoom={12}
        zoomControl={true}
        style={{ height, width: "100%" }}
      >
        <MapTileLayerSwitcher isDarkMode={isDarkMode} />

        <InvalidateSizeManager />
        <RouteZoomManager selectedRouteId={selectedRouteId} routes={routes} />

        {/* Saved Polylines */}
        {routes.map((r) => {
          const isSelected = r.id === selectedRouteId;
          const rColor = r.customColor || "#06b6d4";

          return (
            <Polyline
              key={r.id}
              positions={r.points.map((p) => [p.lat, p.lng])}
              pathOptions={{
                color: rColor,
                weight: isSelected ? 6 : 4,
                opacity: isSelected ? 1 : 0.75,
                dashArray: r.installationType === "underground" ? "8, 8" : undefined,
              }}
              eventHandlers={{
                click: () => {
                  if (onSelectRoute) onSelectRoute(r.id);
                },
              }}
            >
              <Popup className="text-xs">
                <div className="font-sans font-bold text-slate-900">{r.name}</div>
                <div className="text-[11px] text-slate-600 font-mono mt-0.5">
                  Kode: {r.code} | {r.fiberCount} Core | {formatKm(r.geoLengthKm || 0)}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Tipe: {r.installationType === "underground" ? "Bawah Tanah (Duct)" : "Kabel Udara"}
                </div>
              </Popup>
            </Polyline>
          );
        })}

        {/* Asset Markers */}
        {assets.map((a) => {
          return (
            <Marker
              key={a.id}
              position={[a.lat, a.lng]}
              icon={createAssetIcon(a.type)}
            >
              <Popup className="text-xs">
                <div className="font-sans font-bold text-slate-900">{a.name}</div>
                <div className="text-[10px] text-slate-600 font-mono">
                  Tipe: {a.type} | Slack: +{a.extraCableM}m
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Bottom Info bar */}
      <div className="px-3.5 py-1.5 bg-white/95 dark:bg-slate-950/90 border-t border-slate-300 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-1 bg-cyan-400 rounded-full" />
            <span>Kabel Udara</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-1 border-t-2 border-dashed border-purple-400 inline-block" />
            <span>Bawah Tanah (Duct)</span>
          </span>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">
          Klik rute pada tabel di bawah untuk memperbesar ke jalur tersebut
        </span>
      </div>
    </div>
  );
}
