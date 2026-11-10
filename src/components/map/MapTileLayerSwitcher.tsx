"use client";

import { useState, useEffect } from "react";
import { TileLayer } from "react-leaflet";
import { Moon, Sun, Compass, Globe, Map as MapIcon } from "lucide-react";

export type BasemapType =
  | "carto-dark"
  | "carto-light"
  | "esri-street"
  | "esri-sat"
  | "osm"
  | "esri-dark"
  | "esri-light";

interface BasemapConfig {
  id: BasemapType;
  label: string;
  shortLabel: string;
  icon: typeof Moon;
  url: string;
  attribution: string;
  subdomains?: string[];
  maxZoom: number;
  maxNativeZoom?: number;
}

export const BASEMAPS: Record<BasemapType, BasemapConfig> = {
  "carto-dark": {
    id: "carto-dark",
    label: "Canvas Gelap (Dark Mode)",
    shortLabel: "Gelap",
    icon: Moon,
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: ["a", "b", "c", "d"],
    maxZoom: 20,
    maxNativeZoom: 20,
  },
  "carto-light": {
    id: "carto-light",
    label: "Canvas Terang (Light Mode)",
    shortLabel: "Terang",
    icon: Sun,
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: ["a", "b", "c", "d"],
    maxZoom: 20,
    maxNativeZoom: 20,
  },
  "esri-street": {
    id: "esri-street",
    label: "Peta Jalan (Streets)",
    shortLabel: "Jalan",
    icon: Compass,
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ",
    subdomains: ["a", "b", "c"],
    maxZoom: 20,
    maxNativeZoom: 19,
  },
  "esri-sat": {
    id: "esri-sat",
    label: "Citra Satelit (Aerial)",
    shortLabel: "Satelit",
    icon: Globe,
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar",
    subdomains: ["a", "b", "c"],
    maxZoom: 20,
    maxNativeZoom: 19,
  },
  osm: {
    id: "osm",
    label: "OpenStreetMap",
    shortLabel: "OSM",
    icon: MapIcon,
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    subdomains: ["a", "b", "c"],
    maxZoom: 20,
    maxNativeZoom: 19,
  },
  "esri-dark": {
    id: "esri-dark",
    label: "ESRI Canvas Gelap",
    shortLabel: "ESRI Gelap",
    icon: Moon,
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
    subdomains: ["a", "b", "c"],
    maxZoom: 20,
    maxNativeZoom: 16,
  },
  "esri-light": {
    id: "esri-light",
    label: "ESRI Canvas Terang",
    shortLabel: "ESRI Terang",
    icon: Sun,
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
    subdomains: ["a", "b", "c"],
    maxZoom: 20,
    maxNativeZoom: 16,
  },
};

const VISIBLE_BASEMAPS: BasemapType[] = [
  "carto-dark",
  "carto-light",
  "esri-street",
  "esri-sat",
  "osm",
];

interface MapTileLayerSwitcherProps {
  initialBasemap?: BasemapType;
  isDarkMode?: boolean;
  onBasemapChange?: (type: BasemapType) => void;
  showControl?: boolean;
}

export default function MapTileLayerSwitcher({
  initialBasemap,
  isDarkMode = true,
  onBasemapChange,
  showControl = true,
}: MapTileLayerSwitcherProps) {
  const defaultMap: BasemapType = isDarkMode ? "carto-dark" : "carto-light";
  const [currentBasemap, setCurrentBasemap] = useState<BasemapType>(
    initialBasemap || defaultMap
  );

  useEffect(() => {
    if (!initialBasemap) {
      const syncMap: BasemapType = isDarkMode ? "carto-dark" : "carto-light";
      setCurrentBasemap(syncMap);
      if (onBasemapChange) onBasemapChange(syncMap);
    }
  }, [isDarkMode, initialBasemap, onBasemapChange]);

  const handleSelect = (id: BasemapType) => {
    setCurrentBasemap(id);
    if (onBasemapChange) onBasemapChange(id);
  };

  const activeConfig = BASEMAPS[currentBasemap] || BASEMAPS["carto-dark"];

  return (
    <>
      <TileLayer
        key={activeConfig.id}
        url={activeConfig.url}
        attribution={activeConfig.attribution}
        subdomains={activeConfig.subdomains || "abc"}
        maxZoom={activeConfig.maxZoom || 20}
        maxNativeZoom={activeConfig.maxNativeZoom || 19}
      />

      {showControl && (
        <div
          className="leaflet-top leaflet-right pointer-events-none !top-3 !right-3 z-[1000]"
          style={{ position: "absolute" }}
        >
          <div
            className={`leaflet-control flex items-center p-1 rounded-xl backdrop-blur-md shadow-lg pointer-events-auto gap-1 border transition-all ${
              isDarkMode
                ? "bg-slate-900/95 border-slate-700/80 text-white"
                : "bg-white/95 border-slate-200 text-slate-800 shadow-md"
            }`}
          >
            {VISIBLE_BASEMAPS.map((key) => {
              const item = BASEMAPS[key];
              const Icon = item.icon;
              const isActive =
                currentBasemap === key ||
                (key === "carto-dark" && currentBasemap === "esri-dark") ||
                (key === "carto-light" && currentBasemap === "esri-light");

              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => handleSelect(key)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    isActive
                      ? "bg-purple-600 text-white shadow-md ring-1 ring-purple-400"
                      : isDarkMode
                      ? "text-slate-400 hover:text-white hover:bg-slate-800"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                  title={item.label}
                >
                  <Icon className="w-3 h-3" />
                  <span className="hidden sm:inline">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
