"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { formatKm, formatM } from "@/lib/format";
import { traceFault, calculateCableNeeded, getSegmentForDistance, type CableEstimate } from "@/lib/geo";
import { Activity, Search, MapPin, Wrench, AlertTriangle, History, Zap, ArrowRight } from "lucide-react";

export default function OTDRTab() {
  const {
    selectedRoute,
    assets,
    faultResult,
    setFaultResult,
    addIncident,
    incidents,
    isDarkMode,
  } = useApp();

  const [otdrReading, setOtdrReading] = useState("");
  const [cableEstimate, setCableEstimate] = useState<CableEstimate | null>(null);

  const handleTrace = () => {
    const km = parseFloat(otdrReading);
    if (!selectedRoute || isNaN(km) || km <= 0) return;

    // Run OTDR fault localization
    const result = traceFault(km, selectedRoute, assets);
    setFaultResult(result);

    // Auto-calculate cable needs
    if (result) {
      const estimate = calculateCableNeeded(
        result.correctedMapDistanceKm,
        selectedRoute,
        assets
      );
      setCableEstimate(estimate);
    }
  };

  const handleRecordIncident = () => {
    if (!faultResult) return;
    addIncident(
      faultResult,
      cableEstimate ? Math.min(cableEstimate.optionA.cableWithMarginM, cableEstimate.optionB.cableWithMarginM) : 0,
      cableEstimate?.upstreamAssetName || "Route Start",
      cableEstimate?.downstreamAssetName || "Route End"
    );
  };

  const handleClear = () => {
    setFaultResult(null);
    setCableEstimate(null);
    setOtdrReading("");
  };

  if (!selectedRoute) {
    return (
      <div className="p-4 text-center py-12 flex flex-col items-center">
        <Activity className="w-8 h-8 text-noc-text-secondary/50 mb-3" />
        <p className="text-xs text-noc-text-secondary">
          Select a backbone route first to run OTDR traces.
        </p>
      </div>
    );
  }

  const routeIncidents = incidents.filter(
    (i) => i.routeId === selectedRoute.id
  );

  return (
    <div className="p-4 space-y-5">
      {/* ===== Instructions ===== */}
      <div className="p-3 rounded-lg bg-noc-cyan/5 border border-noc-cyan/20">
        <p className="text-xs text-noc-text-secondary leading-relaxed">
          Masukkan jarak optik dari instrumen OTDR. Sistem akan menelusuri
          sepanjang rute, mengurangi kabel ekstra (slack/spare) di setiap asset
          yang dilewati, dan menentukan{" "}
          <span className="text-red-400 font-semibold">
            lokasi gangguan yang tepat
          </span>{" "}
          di peta. Kebutuhan kabel untuk perbaikan dihitung{" "}
          <span className="text-noc-cyan font-semibold">otomatis</span>.
        </p>
      </div>

      {/* ===== OTDR Input ===== */}
      <div>
        <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1.5 font-medium">
          OTDR Reading (km)
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            value={otdrReading}
            onChange={(e) => setOtdrReading(e.target.value)}
            placeholder="contoh: 2.500"
            step={0.001}
            min={0}
            className="noc-input text-xs flex-1 font-mono"
            id="input-otdr-reading"
          />
          <button
            onClick={handleTrace}
            disabled={!otdrReading || parseFloat(otdrReading) <= 0}
            className="btn-cyan text-xs py-2 px-4 disabled:opacity-40 whitespace-nowrap flex items-center justify-center gap-1.5"
            id="btn-trace"
          >
            <Search className="w-3.5 h-3.5" /> Trace
          </button>
        </div>
      </div>

      {/* ===== Fault Results ===== */}
      {faultResult && (
        <div className="space-y-3 animate-fade-in">
          <h3 className="text-[10px] text-noc-text-secondary uppercase tracking-widest font-medium flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> Hasil Pelacakan
          </h3>

          <div className="p-4 rounded-lg bg-noc-dark/60 border border-red-500/30 space-y-3">
            {selectedRoute && (
              (() => {
                const segmentInfo = getSegmentForDistance(selectedRoute, faultResult.correctedMapDistanceKm);
                if (!segmentInfo) return null;
                return (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg space-y-2 mb-3">
                    <div className="flex justify-between items-center pb-2 border-b border-red-500/20 border-dashed">
                      <span className="text-[10px] text-noc-text-secondary uppercase tracking-wider">Posisi Segmen Titik</span>
                      <span className="text-xs font-mono font-bold text-red-400">
                        Titik {segmentInfo.segmentStartIndex + 1} ➔ Titik {segmentInfo.segmentEndIndex + 1}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b border-red-500/20 border-dashed">
                      <span className="text-[10px] text-noc-text-secondary uppercase tracking-wider">Dari Titik {segmentInfo.segmentStartIndex + 1}</span>
                      <span className="text-xs font-mono font-bold text-red-400">
                        {formatM(segmentInfo.distFromSegmentStartKm * 1000)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-noc-text-secondary uppercase tracking-wider">Sisa ke Akhir Rute</span>
                      <span className="text-xs font-mono font-bold text-amber-500">
                        {formatKm(segmentInfo.distFromRouteEndKm)}
                      </span>
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          {faultResult.faultInSlackOf && (
            <div className="p-3 mb-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
              <h4 className="text-xs font-bold text-amber-500 flex items-center gap-1.5 mb-1">
                <AlertTriangle className="w-4 h-4" /> FAULT DI DALAM ASSET
              </h4>
              <p className="text-[10px] text-amber-600/90 leading-relaxed">
                Jarak optik jatuh tepat di dalam extra cable (slack/spare) milik <strong>{faultResult.faultInSlackOf}</strong>. Kemungkinan besar kerusakan berada di dalam perangkat/penutup sambungan tersebut.
              </p>
            </div>
          )}

          <div className="p-4 rounded-lg bg-noc-dark/60 border border-noc-cyan/20 space-y-3">
            {/* ... keeping the rest inside ... */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                OTDR (optical) distance
              </span>
              <span className="text-sm font-mono font-bold text-foreground">
                {formatKm(faultResult.otdrDistanceKm)}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-noc-text-secondary">
                  Slack dikurangi
                </span>
                <span className="text-sm font-mono font-bold text-amber-400">
                  −{formatM(faultResult.slackSubtractedM)}
                </span>
              </div>
              {faultResult.details && faultResult.details.length > 0 && (
                <div className="text-[10px] text-noc-text-secondary border-l-2 border-noc-border pl-2 ml-2 mt-1 space-y-1">
                  {faultResult.details.map((d, i) => (
                    <div key={i} className="flex justify-between">
                      <span>{d.assetName}</span>
                      <span className="font-mono text-amber-500/80">−{formatM(d.slackM)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-noc-border/50" />

            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                Jarak peta terkoreksi
              </span>
              <span className="text-sm font-mono font-bold text-noc-cyan">
                {formatKm(faultResult.correctedMapDistanceKm)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                Koordinat tepat
              </span>
              <span className="text-xs font-mono text-noc-cyan">
                {faultResult.lat.toFixed(6)}, {faultResult.lng.toFixed(6)}
              </span>
            </div>
          </div>

          {/* Fault pin indicator */}
          <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30">
            <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs text-red-400 font-semibold">
              Pin gangguan ditempatkan di peta
            </span>
          </div>
        </div>
      )}

      {/* ===== Cable Estimation (Automated) ===== */}
      {cableEstimate && (
        <div className="space-y-3 animate-fade-in">
          <h3 className="text-[10px] text-noc-text-secondary uppercase tracking-widest font-medium flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" /> Estimasi Kabel Perbaikan (Otomatis)
          </h3>

          <div className="p-4 rounded-lg bg-noc-dark/60 border border-noc-teal/30 space-y-3">
            {/* Segment info */}
            <div className="p-2.5 rounded bg-noc-surface/50 text-xs">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-noc-teal font-bold">Segmen Terdampak:</span>
              </div>
              <div className="flex items-center gap-1 text-noc-text-secondary font-mono">
                <span className="px-1.5 py-0.5 rounded bg-noc-teal/10 text-noc-teal font-bold">
                  {cableEstimate.upstreamAssetName}
                </span>
                <span>→</span>
                <span className="text-red-400">⚡ FAULT</span>
                <span>→</span>
                <span className="px-1.5 py-0.5 rounded bg-noc-teal/10 text-noc-teal font-bold">
                  {cableEstimate.downstreamAssetName}
                </span>
              </div>
            </div>

            {/* Distances */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                Jarak dari {cableEstimate.upstreamAssetName}
              </span>
              <span className="text-sm font-mono font-bold text-foreground">
                {formatM(cableEstimate.distFromUpstreamM)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                Jarak ke {cableEstimate.downstreamAssetName}
              </span>
              <span className="text-sm font-mono font-bold text-foreground">
                {formatM(cableEstimate.distToDownstreamM)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                Panjang segmen total
              </span>
              <span className="text-sm font-mono font-bold text-foreground">
                {formatM(cableEstimate.segmentLengthM)}
              </span>
            </div>

            <div className="border-t border-noc-border/50" />

            {/* Cable needed options */}
            <div className="pt-2 border-t border-noc-border/50 border-dashed">
              <span className="text-[10px] text-noc-text-secondary uppercase block mb-2 font-semibold">Opsi Gelar Kabel Baru (Rekomendasi):</span>
              
              <div className="space-y-2">
                <div className="bg-noc-dark/80 rounded p-2 border border-amber-500/30">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-amber-500 font-semibold flex items-center gap-1"><ArrowRight className="w-3 h-3" /> Opsi 1 (Tarik dari {cableEstimate.optionA.assetName})</span>
                    <span className="text-sm font-mono font-bold text-amber-500">{formatM(cableEstimate.optionA.cableWithMarginM)}</span>
                  </div>
                  <div className="text-[10px] text-noc-text-secondary">Jarak murni: {formatM(cableEstimate.optionA.cableM)} (+5% margin)</div>
                </div>
                
                <div className="bg-noc-dark/80 rounded p-2 border border-noc-teal/30">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-noc-teal font-semibold flex items-center gap-1"><ArrowRight className="w-3 h-3" /> Opsi 2 (Tarik dari {cableEstimate.optionB.assetName})</span>
                    <span className="text-sm font-mono font-bold text-noc-teal">{formatM(cableEstimate.optionB.cableWithMarginM)}</span>
                  </div>
                  <div className="text-[10px] text-noc-text-secondary">Jarak murni: {formatM(cableEstimate.optionB.cableM)} (+5% margin)</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-noc-text-secondary">
                Titik sambung (splice)
              </span>
              <span className="text-sm font-mono font-bold text-amber-400">
                {cableEstimate.splicePointsNeeded} titik
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ===== Action Buttons ===== */}
      {faultResult && (
        <div className="flex gap-2">
          <button
            onClick={handleRecordIncident}
            className="btn-danger flex-1 py-2.5 text-xs flex items-center justify-center gap-2"
            id="btn-record-incident"
          >
            <AlertTriangle className="w-4 h-4" /> Catat Insiden
          </button>
          <button
            onClick={handleClear}
            className="btn-outline py-2.5 text-xs px-4"
          >
            ✕ Clear
          </button>
        </div>
      )}

      {/* ===== Incident History ===== */}
      <div>
        <h3 className="text-[10px] text-noc-text-secondary uppercase tracking-widest mb-3 font-medium flex items-center gap-1.5">
          <History className="w-3.5 h-3.5" /> Log Insiden ({routeIncidents.length})
        </h3>

        {routeIncidents.length === 0 ? (
          <div className="text-center py-4 text-xs text-noc-text-secondary/60">
            Belum ada insiden tercatat.
          </div>
        ) : (
          <div className="space-y-2">
            {routeIncidents.map((inc) => (
              <div
                key={inc.id}
                onClick={() => setFaultResult(inc.fault)}
                className="p-3 rounded-lg bg-noc-dark/50 border border-red-500/20 text-xs cursor-pointer hover:border-red-500/50 transition-colors"
                title="Klik untuk melihat di Peta"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`font-semibold flex items-center gap-1.5 ${
                    isDarkMode ? "text-red-400" : "text-red-700 font-bold"
                  }`}>
                    <Zap className="w-3.5 h-3.5" /> Fault @ {formatKm(inc.fault.correctedMapDistanceKm)}
                  </span>
                  <span className="text-[10px] text-noc-text-secondary font-mono">
                    {new Date(inc.timestamp).toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-noc-text-secondary mt-2">
                  <span className="font-mono">
                    OTDR: {formatKm(inc.fault.otdrDistanceKm)}
                  </span>
                  <span className="font-mono">
                    Slack: −{formatM(inc.fault.slackSubtractedM)}
                  </span>
                  {inc.cableNeededM > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold font-mono ml-auto text-[10px] ${
                        isDarkMode
                          ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                          : "bg-cyan-100 text-cyan-800 border border-cyan-200"
                      }`}
                    >
                      {formatM(inc.cableNeededM)} kabel
                    </span>
                  )}
                </div>
                {inc.upstreamAssetName && (
                  <p className="text-[10px] text-noc-text-secondary/70 mt-1 font-mono">
                    Segmen: {inc.upstreamAssetName} → {inc.downstreamAssetName}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
