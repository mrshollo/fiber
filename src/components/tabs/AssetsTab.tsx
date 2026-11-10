"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import type { AssetType } from "@/lib/types";
import { distanceAlongRoute, calculateCableNeeded, getSegmentForDistance } from "@/lib/geo";
import { formatKm, formatM } from "@/lib/format";
import { Building2, Box, RadioTower, Link, RotateCcw, Wrench, MapPin, X, Save, ArrowRight, Shield } from "lucide-react";

const ASSET_TYPES: AssetType[] = [
  "PoP",
  "ODC",
  "ODP",
  "Joint Closure",
  "Slack Loop",
  "Repair Splice",
];

const AssetIcon = ({ type, className }: { type: AssetType; className?: string }) => {
  switch (type) {
    case "PoP": return <Building2 className={className} />;
    case "ODC": return <Box className={className} />;
    case "ODP": return <RadioTower className={className} />;
    case "Joint Closure": return <Link className={className} />;
    case "Slack Loop": return <RotateCcw className={className} />;
    case "Repair Splice": return <Wrench className={className} />;
  }
};

export default function AssetsTab() {
  const {
    selectedRoute,
    selectedRouteId,
    assets,
    addAsset,
    deleteAsset,
    pickingCoordinate,
    setPickingCoordinate,
    pickedCoordinate,
    setPickedCoordinate,
    userRole,
    isDarkMode,
  } = useApp();

  const isSuperAdmin = userRole === "SUPER ADMIN";

  const [assetType, setAssetType] = useState<AssetType>("PoP");
  const [assetName, setAssetName] = useState("");
  const [extraCable, setExtraCable] = useState(0);

  const routeAssets = assets.filter(
    (a) => a.routeId === selectedRouteId
  );

  let pickedDistanceKm = 0;
  let cableEstimate = null;

  if (selectedRoute && pickedCoordinate) {
    pickedDistanceKm = distanceAlongRoute(selectedRoute, pickedCoordinate.lat, pickedCoordinate.lng);
    cableEstimate = calculateCableNeeded(pickedDistanceKm, selectedRoute, routeAssets);
  }

  const handleSaveAsset = () => {
    if (!selectedRouteId || !pickedCoordinate || !assetName.trim()) return;
    addAsset({
      routeId: selectedRouteId,
      type: assetType,
      name: assetName.trim(),
      lat: pickedCoordinate.lat,
      lng: pickedCoordinate.lng,
      extraCableM: extraCable,
    });
    setAssetName("");
    setExtraCable(0);
    setPickedCoordinate(null);
    setPickingCoordinate(false);
  };

  if (!selectedRoute) {
    return (
      <div className="p-4 text-center py-12 flex flex-col items-center">
        <MapPin className="w-8 h-8 text-noc-text-secondary/50 mb-3" />
        <p className="text-xs text-noc-text-secondary">
          Select a backbone route first to manage assets.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-5">
      {/* ===== Instructions ===== */}
      <div className="p-3 rounded-lg bg-noc-cyan/5 border border-noc-cyan/20">
        <p className="text-xs text-noc-text-secondary leading-relaxed">
          Pick a coordinate on the route, then store the extra cable length.
          Assets with extra cable increase the{" "}
          <span className="text-noc-cyan font-semibold">actual cable length</span>{" "}
          without changing the geographic map line.
        </p>
      </div>

      {/* ===== Coordinate Picker & Form (Super Admin Only) ===== */}
      {!isSuperAdmin ? (
        <div className="p-3 rounded-lg bg-noc-cyan/5 border border-noc-cyan/20 text-xs text-noc-text-secondary flex items-center gap-2.5">
          <Shield className="w-4 h-4 text-noc-cyan shrink-0" />
          <span>
            <strong className="text-foreground">Mode User:</strong> Akses read-only. Penambahan dan penghapusan aset kabel/ODC/ODP hanya dapat dilakukan oleh Super Admin.
          </span>
        </div>
      ) : (
        <>
          <div>
            <button
          onClick={() => {
            setPickingCoordinate(!pickingCoordinate);
            if (pickingCoordinate) setPickedCoordinate(null);
          }}
          className={
            pickingCoordinate
              ? "btn-danger w-full text-xs py-2.5 flex items-center justify-center gap-2"
              : "btn-outline w-full text-xs py-2.5 flex items-center justify-center gap-2"
          }
          id="btn-pick-coordinate"
        >
          {pickingCoordinate ? (
            <>
              <X className="w-4 h-4" /> Cancel picking
            </>
          ) : (
            <>
              <MapPin className="w-4 h-4" /> Pick coordinate on map
            </>
          )}
        </button>

        {pickedCoordinate && (
          <div className="mt-2 space-y-2 animate-fade-in">
            <div className="p-2 rounded bg-noc-dark/50 border border-noc-border/50 text-xs font-mono text-noc-cyan flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5" />
              {pickedCoordinate.lat.toFixed(6)}, {pickedCoordinate.lng.toFixed(6)}
            </div>
            
            {cableEstimate && (
              <div className="p-3 rounded-lg bg-noc-dark/60 border border-noc-teal/30 space-y-2">
                <div className="flex justify-between items-center py-2 border-b border-noc-border/50 border-dashed">
                  <span className="text-[10px] text-noc-text-secondary uppercase tracking-wider font-semibold">
                    Jarak dari Awal
                  </span>
                  <span className="text-xs font-mono font-bold text-foreground">{formatKm(pickedDistanceKm)}</span>
                </div>
                
                {selectedRoute && pickedDistanceKm > 0 && (
                  (() => {
                    const segmentInfo = getSegmentForDistance(selectedRoute, pickedDistanceKm);
                    if (!segmentInfo) return null;
                    return (
                      <>
                        <div className="flex justify-between items-center py-2 border-b border-noc-border/50 border-dashed">
                          <span className="text-[10px] text-noc-text-secondary uppercase tracking-wider font-semibold">
                            Posisi Segmen Titik
                          </span>
                          <span className="text-xs font-mono font-bold text-noc-cyan">
                            Titik {segmentInfo.segmentStartIndex + 1} ➔ Titik {segmentInfo.segmentEndIndex + 1}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-noc-border/50 border-dashed">
                          <span className="text-[10px] text-noc-text-secondary uppercase tracking-wider font-semibold">
                            Dari Titik {segmentInfo.segmentStartIndex + 1}
                          </span>
                          <span className="text-xs font-mono font-bold text-noc-teal">
                            {formatM(segmentInfo.distFromSegmentStartKm * 1000)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-noc-border/50 border-dashed">
                          <span className="text-[10px] text-noc-text-secondary uppercase tracking-wider font-semibold">
                            Sisa ke Titik {segmentInfo.segmentEndIndex + 1}
                          </span>
                          <span className="text-xs font-mono font-bold text-noc-teal">
                            {formatM(segmentInfo.distToSegmentEndKm * 1000)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-noc-border/50 border-dashed">
                          <span className="text-[10px] text-noc-text-secondary uppercase tracking-wider font-semibold">
                            Sisa ke Akhir Rute
                          </span>
                          <span className="text-xs font-mono font-bold text-amber-500">
                            {formatKm(segmentInfo.distFromRouteEndKm)}
                          </span>
                        </div>
                      </>
                    );
                  })()
                )}

                <div className="pt-2 border-t border-noc-border/50 border-dashed">
                  <span className="text-[10px] text-noc-text-secondary uppercase block mb-2 font-semibold">Opsi Gelar Kabel Baru:</span>
                  
                  <div className="space-y-2">
                    <div className="bg-noc-dark rounded p-2 border border-noc-border/30">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-amber-500 font-semibold flex items-center gap-1"><ArrowRight className="w-3 h-3" /> Opsi 1 (Dari {cableEstimate.optionA.assetName})</span>
                        <span className="text-xs font-mono font-bold text-amber-500">{formatM(cableEstimate.optionA.cableWithMarginM)}</span>
                      </div>
                      <div className="text-[9px] text-noc-text-secondary">Jarak murni: {formatM(cableEstimate.optionA.cableM)} (+5% margin)</div>
                    </div>
                    
                    <div className="bg-noc-dark rounded p-2 border border-noc-border/30">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-noc-teal font-semibold flex items-center gap-1"><ArrowRight className="w-3 h-3" /> Opsi 2 (Dari {cableEstimate.optionB.assetName})</span>
                        <span className="text-xs font-mono font-bold text-noc-teal">{formatM(cableEstimate.optionB.cableWithMarginM)}</span>
                      </div>
                      <div className="text-[9px] text-noc-text-secondary">Jarak murni: {formatM(cableEstimate.optionB.cableM)} (+5% margin)</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===== Asset Form ===== */}
      <div className="space-y-3">
        <div>
          <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
            Type
          </label>
          <select
            value={assetType}
            onChange={(e) => setAssetType(e.target.value as AssetType)}
            className="noc-select text-xs"
            id="select-asset-type"
          >
            {ASSET_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
                {(t === "Slack Loop" || t === "Repair Splice")
                  ? " (+ spare cable)"
                  : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
            Name
          </label>
          <input
            type="text"
            value={assetName}
            onChange={(e) => setAssetName(e.target.value)}
            placeholder="ODC-BKS-01"
            className="noc-input text-xs"
            id="input-asset-name"
          />
        </div>

        <div>
          <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
            Extra cable length (m)
          </label>
          <input
            type="number"
            value={extraCable}
            onChange={(e) => setExtraCable(Number(e.target.value))}
            min={0}
            step={0.5}
            placeholder="0"
            className="noc-input text-xs"
            id="input-extra-cable"
          />
        </div>

            <button
              onClick={handleSaveAsset}
              disabled={!pickedCoordinate || !assetName.trim()}
              className="btn-cyan w-full py-2.5 text-xs disabled:opacity-40 flex items-center justify-center gap-2"
              id="btn-save-asset"
            >
              <Save className="w-4 h-4" /> Save Asset
            </button>
          </div>
        </>
      )}

      {/* ===== Route Assets List ===== */}
      <div>
        <h3 className="text-[10px] text-noc-text-secondary uppercase tracking-widest mb-3 font-medium">
          Route Assets ({routeAssets.length})
        </h3>

        {routeAssets.length === 0 ? (
          <div className="text-center py-6 text-xs text-noc-text-secondary/60">
            <p>No assets placed on this route yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {routeAssets.map((asset) => (
              <div
                key={asset.id}
                className="p-3 rounded-lg bg-noc-dark/50 border border-noc-border/50 hover:border-noc-teal/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-semibold text-foreground flex items-center gap-2 truncate">
                      <AssetIcon type={asset.type} className="w-3.5 h-3.5 text-noc-teal" />
                      {asset.name}
                    </h4>
                    <p className="text-[10px] text-noc-text-secondary">
                      {asset.type}
                    </p>
                  </div>
                  {isSuperAdmin && (
                    <button
                      onClick={() => deleteAsset(asset.id)}
                      className="text-noc-text-secondary/40 hover:text-red-400 transition-colors text-xs ml-2"
                      title="Delete asset"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-noc-text-secondary mt-1">
                  <span
                    className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] ${
                      isDarkMode
                        ? "text-cyan-300 bg-cyan-500/15 border border-cyan-500/30"
                        : "text-cyan-800 bg-cyan-100 border border-cyan-200"
                    }`}
                  >
                    {formatKm(asset.distanceAlongKm)}
                  </span>
                  <span className="font-mono opacity-60 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {asset.lat.toFixed(4)}, {asset.lng.toFixed(4)}
                  </span>
                  {asset.extraCableM > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold font-mono ml-auto text-[10px] ${
                        isDarkMode
                          ? "bg-amber-400/15 text-amber-300 border border-amber-400/20"
                          : "bg-amber-100 text-amber-800 border border-amber-300"
                      }`}
                    >
                      +{formatM(asset.extraCableM)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
