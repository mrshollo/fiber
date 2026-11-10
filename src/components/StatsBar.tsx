"use client";

import { useApp } from "@/context/AppContext";
import { calculateActualCableLength, calculateSlack } from "@/lib/geo";
import { formatKm, formatM } from "@/lib/format";
import { Map, Zap, Archive } from "lucide-react";

export default function StatsBar() {
  const { selectedRoute, assets } = useApp();

  const geoLength = selectedRoute?.geoLengthKm ?? 0;
  const actualLength = selectedRoute
    ? calculateActualCableLength(selectedRoute, assets)
    : 0;
  const slack = selectedRoute ? calculateSlack(selectedRoute, assets) : 0;

  const stats = [
    {
      label: "GEOGRAPHIC LENGTH",
      value: formatKm(geoLength),
      icon: Map,
      color: "text-noc-cyan",
      bg: "bg-noc-cyan/10",
    },
    {
      label: "ACTUAL CABLE LENGTH",
      value: formatKm(actualLength),
      icon: Zap,
      color: "text-noc-teal",
      bg: "bg-noc-teal/10",
    },
    {
      label: "SPARE / SLACK",
      value: `+${formatM(slack)}`,
      icon: Archive,
      color: "text-amber-400",
      bg: "bg-amber-400/10",
    },
  ];

  return (
    <div className="absolute top-4 right-4 z-[1000] flex gap-3">
      {stats.map((s) => (
        <div
          key={s.label}
          className="glass rounded-xl p-3 min-w-[160px] flex flex-col hover:border-noc-cyan/40 transition-colors"
        >
          <div className="flex items-center gap-2 mb-2">
            <div className={`p-1.5 rounded-lg ${s.bg}`}>
              <s.icon className={`w-3.5 h-3.5 ${s.color}`} />
            </div>
            <p className="text-[9px] text-noc-text-secondary uppercase tracking-widest font-bold">
              {s.label}
            </p>
          </div>
          <span className={`text-lg font-bold font-mono pl-1 ${s.color}`}>
            {s.value}
          </span>
        </div>
      ))}
    </div>
  );
}
