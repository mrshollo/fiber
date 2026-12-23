"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { formatKm } from "@/lib/format";
import type { FiberRoute, InstallationType } from "@/lib/types";
import type { RouteVersion } from "@/lib/types";
import {
  Pencil,
  X,
  Undo2,
  Save,
  Route as RouteIcon,
  MapPin,
  Waypoints,
  Palette,
  RotateCcw,
  Edit2,
  Check,
  Shield,
  Clock,
  Trash2,
  Search,
  History,
  RotateCcw as RestoreIcon,
} from "lucide-react";

const PRESET_COLORS = [
  "#06b6d4", // Cyan
  "#0284c7", // Sky
  "#3b82f6", // Blue
  "#6366f1", // Indigo
  "#a855f7", // Purple
  "#ec4899", // Pink
  "#f43f5e", // Rose
  "#ef4444", // Red
  "#f97316", // Orange
  "#f59e0b", // Amber
  "#eab308", // Yellow
  "#10b981", // Emerald
  "#14b8a6", // Teal
  "#84cc16", // Lime
];

export default function RoutesTab() {
  const {
    routes,
    drawingMode,
    setDrawingMode,
    currentDrawingPoints,
    undoDrawingPoint,
    clearDrawing,
    addRoute,
    updateRoute,
    deleteRoute,
    requestDeleteRoute,
    cancelDeleteRoute,
    setSelectedRouteId,
    cableColors,
    setCableColors,
    userRole,
    isRouteOwner,
    loadRouteVersions,
    restoreRouteVersion,
    isDarkMode,
  } = useApp();

  const isSuperAdmin = userRole === "SUPER ADMIN";

  const [routeQuery, setRouteQuery] = useState("");

  // Version History State
  const [historyRoute, setHistoryRoute] = useState<FiberRoute | null>(null);
  const [historyVersions, setHistoryVersions] = useState<RouteVersion[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [restoringVersionId, setRestoringVersionId] = useState<number | null>(null);

  const openHistory = async (route: FiberRoute) => {
    setHistoryRoute(route);
    setIsHistoryLoading(true);
    const versions = await loadRouteVersions(route.id);
    setHistoryVersions(versions);
    setIsHistoryLoading(false);
  };

  const handleRestoreVersion = async (versionId: number) => {
    if (!historyRoute) return;
    setRestoringVersionId(versionId);
    const res = await restoreRouteVersion(historyRoute.id, versionId);
    setRestoringVersionId(null);
    if (res.success) {
      setHistoryRoute(null);
      setHistoryVersions([]);
    }
  };
  const filteredRoutes = routes.filter((r) => {
    const q = routeQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      r.code.toLowerCase().includes(q) ||
      (r.installationType === "underground" ? "bawah tanah duct" : "kabel atas aerial").includes(q)
    );
  });

  const [routeName, setRouteName] = useState("");
  const [routeCode, setRouteCode] = useState("");
  const [fiberCount, setFiberCount] = useState(48);
  const [installationType, setInstallationType] = useState<InstallationType>("aerial");
  const [customColor, setCustomColor] = useState("");

  // Global Color Settings Panel toggle
  const [showColorSettings, setShowColorSettings] = useState(false);

  // Edit Route State
  const [editingRoute, setEditingRoute] = useState<FiberRoute | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editFiberCount, setEditFiberCount] = useState(48);
  const [editInstallType, setEditInstallType] = useState<InstallationType>("aerial");
  const [editCustomColor, setEditCustomColor] = useState("");

  const handleSaveRoute = () => {
    if (!routeName.trim() || currentDrawingPoints.length < 2) return;
    addRoute(
      routeName.trim(),
      routeCode.trim(),
      fiberCount,
      currentDrawingPoints,
      installationType,
      customColor ? customColor.trim() : null
    );
    setRouteName("");
    setRouteCode("");
    setFiberCount(48);
    setInstallationType("aerial");
    setCustomColor("");
    clearDrawing();
    setDrawingMode(false);
  };

  const openEditModal = (r: FiberRoute) => {
    setEditingRoute(r);
    setEditName(r.name);
    setEditCode(r.code);
    setEditFiberCount(r.fiberCount);
    setEditInstallType(r.installationType || "aerial");
    setEditCustomColor(r.customColor || "");
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoute) return;

    await updateRoute(editingRoute.id, {
      name: editName.trim(),
      code: editCode.trim(),
      fiberCount: editFiberCount,
      installationType: editInstallType,
      customColor: editCustomColor ? editCustomColor.trim() : null,
    });

    setEditingRoute(null);
  };

  const getEffectiveRouteColor = (r: FiberRoute) => {
    if (r.customColor) return r.customColor;
    return r.installationType === "underground"
      ? cableColors.underground
      : cableColors.aerial;
  };

  return (
    <div className="p-4 space-y-4">
      {/* ===== Header & Color Settings Toggle ===== */}
      <div className="flex items-center justify-between pb-2 border-b border-noc-border">
        <div>
          <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">
            Backbone Routes
          </h2>
          <p className="text-[10px] text-noc-text-secondary">
            Kabel Jaringan Atas & Bawah Tanah
          </p>
        </div>
        <button
          onClick={() => setShowColorSettings(!showColorSettings)}
          className={`text-xs px-2.5 py-1.5 rounded flex items-center gap-1.5 transition-colors border ${
            showColorSettings
              ? "bg-noc-cyan/15 text-noc-cyan border-noc-cyan/40"
              : "bg-noc-dark text-noc-text-secondary hover:text-foreground border-noc-border/60"
          }`}
          title="Atur Warna Kabel Atas & Bawah Tanah"
          id="btn-toggle-color-settings"
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Atur Warna</span>
        </button>
      </div>

      {/* ===== COLOR SETTINGS PANEL (Bisa diatur) ===== */}
      {showColorSettings && (
        <div className="p-3.5 rounded-xl bg-noc-panel border border-noc-cyan/30 shadow-lg space-y-3 animate-fade-in">
          <div className="flex items-center justify-between border-b border-noc-border/50 pb-2">
            <span className="text-xs font-bold text-noc-cyan flex items-center gap-1.5 uppercase tracking-wide">
              <Palette className="w-3.5 h-3.5" /> Kustomisasi Warna Kabel
            </span>
            <button
              onClick={() => {
                setCableColors({ aerial: "#06b6d4", underground: "#f97316" });
              }}
              className="text-[10px] text-noc-text-secondary hover:text-foreground flex items-center gap-1"
              title="Reset ke warna standar"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          {/* Aerial Color Setting */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-full border border-white/20 inline-block"
                  style={{ backgroundColor: cableColors.aerial }}
                />
                Kabel Atas / Udara (Aerial)
              </label>
              <span className="text-[10px] font-mono text-noc-text-secondary">
                {cableColors.aerial}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={cableColors.aerial}
                onChange={(e) => setCableColors({ aerial: e.target.value })}
                className="w-8 h-8 rounded border border-noc-border/60 cursor-pointer bg-transparent"
                id="color-picker-aerial"
              />
              <div className="flex flex-wrap gap-1 flex-1">
                {PRESET_COLORS.slice(0, 7).map((color) => (
                  <button
                    key={`aerial-${color}`}
                    type="button"
                    onClick={() => setCableColors({ aerial: color })}
                    className="w-5 h-5 rounded-full border border-white/20 transition-transform hover:scale-110 flex items-center justify-center"
                    style={{ backgroundColor: color }}
                    title={color}
                  >
                    {cableColors.aerial.toLowerCase() === color.toLowerCase() && (
                      <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Underground Color Setting */}
          <div className="space-y-1.5 pt-2 border-t border-noc-border/40">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-full border border-white/20 inline-block"
                  style={{ backgroundColor: cableColors.underground }}
                />
                Kabel Bawah Tanah (Underground)
              </label>
              <span className="text-[10px] font-mono text-noc-text-secondary">
                {cableColors.underground}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={cableColors.underground}
                onChange={(e) => setCableColors({ underground: e.target.value })}
                className="w-8 h-8 rounded border border-noc-border/60 cursor-pointer bg-transparent"
                id="color-picker-underground"
              />
              <div className="flex flex-wrap gap-1 flex-1">
                {PRESET_COLORS.slice(7).map((color) => (
                  <button
                    key={`underground-${color}`}
                    type="button"
                    onClick={() => setCableColors({ underground: color })}
                    className="w-5 h-5 rounded-full border border-white/20 transition-transform hover:scale-110 flex items-center justify-center"
                    style={{ backgroundColor: color }}
                    title={color}
                  >
                    {cableColors.underground.toLowerCase() === color.toLowerCase() && (
                      <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== Drawing Controls ===== */}
      <div>
        <div className="p-3 mb-3 rounded-lg bg-noc-cyan/5 border border-noc-cyan/20 text-xs text-noc-text-secondary flex items-center gap-2.5">
          <Shield className="w-4 h-4 text-noc-cyan shrink-0" />
          <span>
            <strong className="text-foreground">
              {isSuperAdmin ? "Mode Super Admin:" : "Mode User:"}
            </strong>{" "}
            {isSuperAdmin
              ? "Akses penuh ke semua rute FO milik seluruh pengguna, termasuk persetujuan permintaan hapus."
              : "Anda dapat membuat dan mengelola rute FO milik Anda sendiri. Penghapusan rute menunggu persetujuan Super Admin."}
          </span>
        </div>
        <div>
          <div className="flex items-center gap-2 mb-3">
            <button
              onClick={() => {
                if (drawingMode) {
                  setDrawingMode(false);
                  clearDrawing();
                } else {
                  setDrawingMode(true);
                }
              }}
              className={
                drawingMode
                  ? "btn-danger text-xs py-2 flex-1 flex items-center justify-center gap-1.5"
                  : "btn-cyan text-xs py-2 flex-1 flex items-center justify-center gap-1.5"
              }
              id="btn-draw-toggle"
            >
              {drawingMode ? (
                <>
                  <X className="w-3.5 h-3.5" /> Batal Menggambar
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5" /> Gambar Jalur Baru
                </>
              )}
            </button>

            {drawingMode && (
              <button
                onClick={undoDrawingPoint}
                disabled={currentDrawingPoints.length === 0}
                className="btn-outline text-xs py-2 px-3 disabled:opacity-30 flex items-center justify-center gap-1.5"
                id="btn-undo"
              >
                <Undo2 className="w-3.5 h-3.5" /> Undo
              </button>
            )}
          </div>

          {drawingMode && (
            <div className="flex items-center gap-2 text-xs text-noc-text-secondary mb-3">
              <div className="w-2 h-2 rounded-full bg-noc-cyan animate-pulse" />
              <span>
                Klik pada peta untuk menambah titik ·{" "}
                <span className="text-noc-cyan font-mono font-bold">
                  {currentDrawingPoints.length}
                </span>{" "}
                titik
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ===== Route Form when Drawing ===== */}
      {drawingMode && (
        <div className="space-y-3 p-3.5 rounded-lg bg-noc-dark/60 border border-noc-border/60 animate-fade-in">
          <div>
            <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
              Nama Jalur
            </label>
            <input
              type="text"
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              placeholder="Backbone Cikarang Pusat - Delta Silicon"
              className="noc-input text-xs"
              id="input-route-name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                Kode Rute
              </label>
              <input
                type="text"
                value={routeCode}
                onChange={(e) => setRouteCode(e.target.value)}
                placeholder="BKS-CKR-01"
                className="noc-input text-xs"
                id="input-route-code"
              />
            </div>
            <div>
              <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                Kapasitas Fiber
              </label>
              <input
                type="number"
                value={fiberCount}
                onChange={(e) => setFiberCount(Number(e.target.value))}
                min={1}
                className="noc-input text-xs"
                id="input-fiber-count"
              />
            </div>
          </div>

          {/* Installation Type Selection */}
          <div>
            <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1.5 font-medium">
              Tipe Instalasi Kabel
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setInstallationType("aerial")}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                  installationType === "aerial"
                    ? "bg-noc-panel border-cyan-500 text-cyan-400 shadow-md ring-1 ring-cyan-500/50"
                    : "bg-noc-dark/40 border-noc-border/60 text-noc-text-secondary hover:text-foreground"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: cableColors.aerial }}
                />
                Kabel Atas (Aerial)
              </button>

              <button
                type="button"
                onClick={() => setInstallationType("underground")}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                  installationType === "underground"
                    ? "bg-noc-panel border-orange-500 text-orange-400 shadow-md ring-1 ring-orange-500/50"
                    : "bg-noc-dark/40 border-noc-border/60 text-noc-text-secondary hover:text-foreground"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: cableColors.underground }}
                />
                Bawah Tanah
              </button>
            </div>
          </div>

          {/* Optional Custom Color Override */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-noc-text-secondary uppercase tracking-widest font-medium">
                Warna Kustom (Opsional)
              </label>
              {customColor && (
                <button
                  type="button"
                  onClick={() => setCustomColor("")}
                  className="text-[9px] text-noc-text-secondary hover:text-foreground"
                >
                  Gunakan Warna Standar
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={
                  customColor ||
                  (installationType === "underground"
                    ? cableColors.underground
                    : cableColors.aerial)
                }
                onChange={(e) => setCustomColor(e.target.value)}
                className="w-7 h-7 rounded border border-noc-border/60 cursor-pointer bg-transparent"
              />
              <span className="text-[11px] font-mono text-noc-text-secondary">
                {customColor
                  ? `${customColor} (Kustom)`
                  : `Standar: ${
                      installationType === "underground"
                        ? cableColors.underground
                        : cableColors.aerial
                    }`}
              </span>
            </div>
          </div>

          <button
            onClick={handleSaveRoute}
            disabled={currentDrawingPoints.length < 2 || !routeName.trim()}
            className="btn-cyan w-full py-2.5 text-xs disabled:opacity-40 flex items-center justify-center gap-2"
            id="btn-save-route"
          >
            <Save className="w-4 h-4" /> Simpan Jalur Rute
          </button>
        </div>
      )}

      {/* ===== All Routes List ===== */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-[10px] text-noc-text-secondary uppercase tracking-widest font-medium">
            Daftar Jalur Rute ({filteredRoutes.length}
            {routeQuery ? ` / ${routes.length}` : ""})
          </h3>
          {routeQuery && (
            <button
              onClick={() => setRouteQuery("")}
              className="text-[10px] text-noc-cyan hover:underline flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Reset
            </button>
          )}
        </div>

        <div className="relative mb-3">
          <Search className="w-3.5 h-3.5 text-noc-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={routeQuery}
            onChange={(e) => setRouteQuery(e.target.value)}
            placeholder="Cari rute: nama, kode, atau tipe..."
            className="noc-input text-xs pl-9 pr-8"
            id="input-route-search"
          />
          {routeQuery && (
            <button
              onClick={() => setRouteQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-noc-text-secondary hover:text-foreground p-0.5"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {routes.length === 0 ? (
          <div className="text-center py-8 text-xs text-noc-text-secondary/60 flex flex-col items-center">
            <RouteIcon className="w-8 h-8 text-noc-text-secondary/50 mb-3" />
            <p>Belum ada rute tersimpan.</p>
            <p>Klik &quot;Gambar Jalur Baru&quot; untuk mulai memetakan jaringan.</p>
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div className="text-center py-8 text-xs text-noc-text-secondary/60 flex flex-col items-center">
            <Search className="w-8 h-8 text-noc-text-secondary/50 mb-3" />
            <p>Tidak ada rute yang cocok dengan &quot;{routeQuery}&quot;.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredRoutes.map((route) => {
              const routeColor = getEffectiveRouteColor(route);
              const isUnderground = route.installationType === "underground";
              const canManage = isSuperAdmin || isRouteOwner(route);

              return (
                <div
                  key={route.id}
                  className="p-3 rounded-lg bg-noc-dark/50 border border-noc-border/50 hover:border-noc-cyan/40 transition-colors cursor-pointer group"
                  onClick={() => setSelectedRouteId(route.id)}
                >
                  <div className="flex items-start justify-between mb-1.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                          style={{ backgroundColor: routeColor }}
                        />
                        <h4 className="text-xs font-semibold text-foreground truncate group-hover:text-noc-cyan transition-colors">
                          {route.name}
                        </h4>
                      </div>
                      <p className="text-[11px] text-noc-text-secondary font-mono ml-4.5">
                        {route.code}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 ml-2">
                      {!canManage && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-slate-500/10 text-noc-text-secondary border border-slate-500/20 flex items-center gap-1"
                          title="Rute milik pengguna lain"
                        >
                          <Shield className="w-2.5 h-2.5" />
                          Read-only
                        </span>
                      )}

                      {route.deleteStatus === "PENDING" && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center gap-1"
                          title="Menunggu persetujuan Super Admin"
                        >
                          <Clock className="w-2.5 h-2.5" />
                          Pending
                        </span>
                      )}

                      {canManage && (
                        <>
                          {/* Version history */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openHistory(route);
                            }}
                            className="text-noc-text-secondary/60 hover:text-emerald-400 transition-colors p-1 rounded"
                            title="Riwayat versi & pulihkan data lama"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit Route Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(route);
                            }}
                            className="text-noc-text-secondary/60 hover:text-noc-cyan transition-colors p-1 rounded"
                            title="Edit rute"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete / Approval Button */}
                          {isSuperAdmin ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteRoute(route.id);
                              }}
                              className={`transition-colors p-1 rounded ${
                                route.deleteStatus === "PENDING"
                                  ? "text-amber-500 hover:text-emerald-400"
                                  : "text-noc-text-secondary/60 hover:text-red-400"
                              }`}
                              title={
                                route.deleteStatus === "PENDING"
                                  ? "Setujui permintaan hapus & hapus rute"
                                  : "Hapus rute"
                              }
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : route.deleteStatus === "PENDING" ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                cancelDeleteRoute(route.id);
                              }}
                              className="text-amber-500 hover:text-slate-400 transition-colors p-1 rounded"
                              title="Batalkan permintaan hapus"
                            >
                              ✕
                            </button>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                requestDeleteRoute(route.id);
                              }}
                              className="text-noc-text-secondary/60 hover:text-red-400 transition-colors p-1 rounded"
                              title="Ajukan hapus rute (perlu persetujuan Super Admin)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Route metadata & Type Badge */}
                  <div className="flex items-center gap-2 text-[11px] flex-wrap mt-2">
                    {/* Cable Type Badge */}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border flex items-center gap-1 ${
                        isUnderground
                          ? isDarkMode
                            ? "bg-orange-500/15 text-orange-300 border-orange-500/30"
                            : "bg-orange-100 text-orange-800 border-orange-300"
                          : isDarkMode
                          ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
                          : "bg-cyan-100 text-cyan-800 border-cyan-300"
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: routeColor }}
                      />
                      {isUnderground ? "Bawah Tanah" : "Kabel Atas"}
                    </span>

                    <span
                      className={`px-1.5 py-0.5 rounded font-bold font-mono text-[10px] ${
                        isDarkMode
                          ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                          : "bg-cyan-100 text-cyan-800 border border-cyan-200"
                      }`}
                    >
                      {route.fiberCount}F
                    </span>
                    <span className="text-noc-text-secondary flex items-center gap-1">
                      <Waypoints className="w-3 h-3" /> {formatKm(route.geoLengthKm)}
                    </span>
                    <span className="text-noc-text-secondary flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {route.points.length} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ===== EDIT ROUTE MODAL ===== */}
      {editingRoute && (
        <div className="fixed inset-0 z-[2000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-noc-panel border border-noc-border shadow-2xl p-5 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-noc-border pb-3">
              <h3 className="text-xs font-bold text-foreground flex items-center gap-2 uppercase tracking-wider">
                <Edit2 className="w-4 h-4 text-noc-cyan" /> Edit Jalur Rute
              </h3>
              <button
                onClick={() => setEditingRoute(null)}
                className="text-noc-text-secondary hover:text-foreground text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Nama Jalur
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="noc-input text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                    Kode Rute
                  </label>
                  <input
                    type="text"
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value)}
                    className="noc-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                    Kapasitas Fiber
                  </label>
                  <input
                    type="number"
                    value={editFiberCount}
                    onChange={(e) => setEditFiberCount(Number(e.target.value))}
                    min={1}
                    className="noc-input text-xs"
                    required
                  />
                </div>
              </div>

              {/* Tipe Instalasi */}
              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1.5 font-medium">
                  Tipe Instalasi Kabel
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditInstallType("aerial")}
                    className={`py-2 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                      editInstallType === "aerial"
                        ? "bg-noc-panel border-cyan-500 text-cyan-400 shadow-md ring-1 ring-cyan-500/50"
                        : "bg-noc-dark/40 border-noc-border/60 text-noc-text-secondary hover:text-foreground"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: cableColors.aerial }}
                    />
                    Kabel Atas (Aerial)
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditInstallType("underground")}
                    className={`py-2 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                      editInstallType === "underground"
                        ? "bg-noc-panel border-orange-500 text-orange-400 shadow-md ring-1 ring-orange-500/50"
                        : "bg-noc-dark/40 border-noc-border/60 text-noc-text-secondary hover:text-foreground"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: cableColors.underground }}
                    />
                    Bawah Tanah
                  </button>
                </div>
              </div>

              {/* Custom Color Override */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] text-noc-text-secondary uppercase tracking-widest font-medium">
                    Warna Kustom
                  </label>
                  {editCustomColor && (
                    <button
                      type="button"
                      onClick={() => setEditCustomColor("")}
                      className="text-[9px] text-noc-text-secondary hover:text-foreground"
                    >
                      Reset ke Standar
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={
                      editCustomColor ||
                      (editInstallType === "underground"
                        ? cableColors.underground
                        : cableColors.aerial)
                    }
                    onChange={(e) => setEditCustomColor(e.target.value)}
                    className="w-7 h-7 rounded border border-noc-border/60 cursor-pointer bg-transparent"
                  />
                  <span className="text-[11px] font-mono text-noc-text-secondary">
                    {editCustomColor
                      ? `${editCustomColor} (Kustom)`
                      : `Standar: ${
                          editInstallType === "underground"
                            ? cableColors.underground
                            : cableColors.aerial
                        }`}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRoute(null)}
                  className="btn-outline text-xs py-2 px-3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-cyan text-xs py-2 px-4 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Version History Modal ===== */}
      {historyRoute && (
        <div className="fixed inset-0 bg-black/70 z-[1500] flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-noc-panel border border-noc-border rounded-xl shadow-2xl flex flex-col max-h-[80vh]">
            <div className="flex items-start justify-between gap-3 p-4 border-b border-noc-border">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-400" />
                  Riwayat Versi
                </h3>
                <p className="text-[11px] text-noc-text-secondary truncate mt-0.5">
                  {historyRoute.name} · {historyRoute.code}
                </p>
              </div>
              <button
                onClick={() => {
                  setHistoryRoute(null);
                  setHistoryVersions([]);
                }}
                className="text-noc-text-secondary hover:text-foreground p-1"
                aria-label="Tutup riwayat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {isHistoryLoading ? (
                <div className="text-center py-8 text-xs text-noc-text-secondary">
                  Memuat riwayat...
                </div>
              ) : historyVersions.length === 0 ? (
                <div className="text-center py-8 text-xs text-noc-text-secondary/70">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  Belum ada versi tersimpan. Snapshot dibuat otomatis setiap rute diedit atau dihapus.
                </div>
              ) : (
                historyVersions.map((v) => (
                  <div
                    key={v.id}
                    className="p-2.5 rounded-lg bg-noc-dark/50 border border-noc-border/50 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                            v.action === "DELETE"
                              ? "bg-red-500/15 text-red-400 border border-red-500/30"
                              : v.action === "BEFORE_RESTORE"
                              ? "bg-purple-500/15 text-purple-400 border border-purple-500/30"
                              : "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                          }`}
                        >
                          {v.action === "DELETE" ? "Dihapus" : v.action === "BEFORE_RESTORE" ? "Sebelum Restore" : "Edit"}
                        </span>
                        <span className="text-[11px] font-semibold text-foreground truncate">
                          {v.snapshot.name}
                        </span>
                      </div>
                      <p className="text-[10px] text-noc-text-secondary mt-0.5">
                        {new Date(v.createdAt).toLocaleString("id-ID")} · {v.changedByName || "-"} ·{" "}
                        {v.snapshot.fiberCount}F · {formatKm(v.snapshot.geoLengthKm)} ·{" "}
                        {v.snapshot.points?.length || 0} pts
                      </p>
                    </div>
                    <button
                      onClick={() => handleRestoreVersion(v.id)}
                      disabled={restoringVersionId !== null}
                      className="btn-outline text-[10px] py-1 px-2 disabled:opacity-40 flex items-center gap-1 shrink-0"
                      title="Kembalikan rute ke versi ini"
                    >
                      <RestoreIcon
                        className={`w-3 h-3 ${restoringVersionId === v.id ? "animate-spin" : ""}`}
                      />
                      Pulihkan
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
