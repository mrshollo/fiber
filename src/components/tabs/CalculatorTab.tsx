"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { distanceBetweenAssets } from "@/lib/geo";
import { formatKm, formatM } from "@/lib/format";
import { Calculator, Cable, Route } from "lucide-react";

export default function CalculatorTab() {
  const { selectedRoute, assets, isDarkMode } = useApp();

  const [assetAId, setAssetAId] = useState<string>("");
  const [assetBId, setAssetBId] = useState<string>("");

  if (!selectedRoute) {
    return (
      <div className="p-4 text-center py-12 flex flex-col items-center">
        <Calculator className="w-8 h-8 text-noc-text-secondary/50 mb-3" />
        <p className="text-xs text-noc-text-secondary">
          Pilih rute backbone terlebih dahulu untuk menghitung jarak antar aset.
        </p>
      </div>
    );
  }

  const routeAssets = assets
    .filter((a) => a.routeId === selectedRoute.id)
    .sort((a, b) => a.distanceAlongKm - b.distanceAlongKm);

  let distanceKm = 0;
  let distanceM = 0;
  let cableNeededM = 0;

  if (assetAId && assetBId) {
    const assetA = routeAssets.find((a) => a.id === assetAId);
    const assetB = routeAssets.find((a) => a.id === assetBId);

    if (assetA && assetB) {
      distanceKm = distanceBetweenAssets(assetA, assetB);
      distanceM = distanceKm * 1000;
      cableNeededM = Math.ceil(distanceM * 1.05); // + 5% safety margin
    }
  }

  return (
    <div className="p-4 space-y-5">
      <div className="p-3 rounded-lg bg-noc-cyan/5 border border-noc-cyan/20">
        <p className="text-xs text-noc-text-secondary leading-relaxed">
          Pilih dua penanda (aset) pada rute untuk menghitung jarak otomatis dan
          estimasi kabel perbaikan yang dibutuhkan (termasuk margin 5%).
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1.5 font-medium">
            Titik Penanda A
          </label>
          <select
            value={assetAId}
            onChange={(e) => setAssetAId(e.target.value)}
            className="noc-select text-xs"
          >
            <option value="">— Pilih Aset A —</option>
            {routeAssets.map((a) => (
              <option key={a.id} value={a.id} disabled={a.id === assetBId}>
                {a.name} ({a.type})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1.5 font-medium">
            Titik Penanda B
          </label>
          <select
            value={assetBId}
            onChange={(e) => setAssetBId(e.target.value)}
            className="noc-select text-xs"
          >
            <option value="">— Pilih Aset B —</option>
            {routeAssets.map((a) => (
              <option key={a.id} value={a.id} disabled={a.id === assetAId}>
                {a.name} ({a.type})
              </option>
            ))}
          </select>
        </div>
      </div>

      {assetAId && assetBId && (
        <div className="space-y-3 animate-fade-in mt-6">
          <h3 className="text-[10px] text-noc-text-secondary uppercase tracking-widest font-medium flex items-center gap-2">
            <Route className="w-3.5 h-3.5" /> Hasil Perhitungan Jarak
          </h3>

          <div className="p-4 rounded-lg bg-noc-dark/60 border border-noc-teal/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                Jarak Fisik
              </span>
              <span className="text-sm font-mono font-bold text-foreground">
                {formatM(distanceM)}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                (Dalam Kilometer)
              </span>
              <span className="text-xs font-mono text-noc-text-secondary">
                {formatKm(distanceKm)}
              </span>
            </div>

            <div className="border-t border-noc-border/50" />

            <div className={`flex items-center justify-between rounded-xl p-2.5 -mx-1 border ${
              isDarkMode
                ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-300"
                : "bg-cyan-50 border-cyan-200 text-cyan-800"
            }`}>
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Cable className="w-4 h-4 text-cyan-500" /> Kabel Dibutuhkan (+5%)
              </span>
              <span className={`text-lg font-mono font-black ${isDarkMode ? "text-cyan-300" : "text-cyan-800"}`}>
                {formatM(cableNeededM)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
