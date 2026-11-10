"use client";

import { useApp } from "@/context/AppContext";
import { calculateActualCableLength, calculateSlack } from "@/lib/geo";
import { formatKm, formatM } from "@/lib/format";
import { Map, Zap, Archive } from "lucide-react";

export default function StatsBar() {
  const { selectedRoute, assets, isDarkMode } = useApp();

  const geoLength = selectedRoute?.geoLengthKm ?? 0;
  const actualLength = selectedRoute
    ? calculateActualCableLength(selectedRoute, assets)
    : 0;
  const slack = selectedRoute ? calculateSlack(selectedRoute, assets) : 0;

  const stats = [
    {
      label: "Geographic",
      value: formatKm(geoLength),
      icon: Map,
      color: isDarkMode ? "text-cyan-300" : "text-cyan-700",
      bg: isDarkMode ? "bg-cyan-500/15" : "bg-cyan-50",
      border: isDarkMode ? "border-cyan-500/30" : "border-cyan-200",
    },
    {
      label: "Actual Cable",
      value: formatKm(actualLength),
      icon: Zap,
      color: isDarkMode ? "text-emerald-300" : "text-emerald-700",
      bg: isDarkMode ? "bg-emerald-500/15" : "bg-emerald-50",
      border: isDarkMode ? "border-emerald-500/30" : "border-emerald-200",
    },
    {
      label: "Spare / Slack",
      value: `+${formatM(slack)}`,
      icon: Archive,
      color: isDarkMode ? "text-amber-300" : "text-amber-700",
      bg: isDarkMode ? "bg-amber-500/15" : "bg-amber-50",
      border: isDarkMode ? "border-amber-500/30" : "border-amber-200",
    },
  ];

  return (
    <div className="absolute top-14 sm:top-3 right-3 z-[1000] flex items-center gap-2 max-w-[calc(100vw-24px)] sm:max-w-none overflow-x-auto pb-1 scrollbar-none pointer-events-auto">
      {stats.map((s) => (
        <div
          key={s.label}
          className={`px-3 py-1.5 rounded-xl border backdrop-blur-md shadow-md transition-all shrink-0 flex items-center gap-2.5 ${
            isDarkMode
              ? "bg-slate-900/90 border-slate-800 text-white"
              : "bg-white/95 border-slate-200 text-slate-800 shadow-sm"
          }`}
        >
          <div className={`p-1.5 rounded-lg border ${s.bg} ${s.border} shrink-0`}>
            <s.icon className={`w-3.5 h-3.5 ${s.color}`} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
              {s.label}
            </span>
            <span className={`text-xs sm:text-sm font-extrabold font-mono tracking-tight ${s.color}`}>
              {s.value}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
