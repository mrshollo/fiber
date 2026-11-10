"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import {
  History,
  Search,
  RotateCw,
  Network,
  Users,
  MapPin,
  Activity,
  Calendar,
  User as UserIcon,
  Tag,
  FileEdit,
  Trash2,
  PlusCircle,
  ShieldCheck,
  ShieldAlert,
  Clock,
} from "lucide-react";

export default function LogsTab() {
  const { editLogs, loadEditLogs, isLogsLoading } = useApp();
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredLogs = editLogs.filter((log) => {
    const matchesFilter =
      selectedFilter === "ALL" || log.entityType === selectedFilter;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesFilter;

    const matchesSearch =
      log.entityName.toLowerCase().includes(q) ||
      log.userName.toLowerCase().includes(q) ||
      log.userEmail.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q);

    return matchesFilter && matchesSearch;
  });

  const getEntityIcon = (type: string) => {
    switch (type) {
      case "ROUTE":
        return <Network className="w-3.5 h-3.5 text-noc-cyan" />;
      case "USER":
        return <Users className="w-3.5 h-3.5 text-purple-400" />;
      case "ASSET":
        return <MapPin className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <Activity className="w-3.5 h-3.5 text-blue-400" />;
    }
  };

  const getActionBadge = (action: string) => {
    if (action.includes("CREATE")) {
      return {
        label: "TAMBAH",
        icon: <PlusCircle className="w-3 h-3" />,
        className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      };
    }
    if (action.includes("DELETE")) {
      return {
        label: "HAPUS",
        icon: <Trash2 className="w-3 h-3" />,
        className: "bg-red-500/15 text-red-400 border-red-500/30",
      };
    }
    return {
      label: "EDIT",
      icon: <FileEdit className="w-3 h-3" />,
      className: "bg-noc-cyan/15 text-noc-cyan border-noc-cyan/30",
    };
  };

  const formatTimestamp = (isoString: string) => {
    try {
      const d = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHours = Math.floor(diffMin / 60);

      let relative = "";
      if (diffSec < 60) relative = "Baru saja";
      else if (diffMin < 60) relative = `${diffMin} mnt lalu`;
      else if (diffHours < 24) relative = `${diffHours} jam lalu`;
      else relative = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });

      const exact = d.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      return { relative, exact, full: d.toLocaleString("id-ID") };
    } catch {
      return { relative: isoString, exact: "", full: isoString };
    }
  };

  return (
    <div className="p-4 space-y-4">
      {/* Header Info */}
      <div className="p-3 rounded-lg bg-noc-cyan/5 border border-noc-cyan/20">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-noc-cyan" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Log Riwayat Edit
            </h2>
          </div>
          <button
            onClick={() => loadEditLogs(selectedFilter, searchQuery)}
            disabled={isLogsLoading}
            className="p-1 rounded text-noc-text-secondary hover:text-noc-cyan transition-colors disabled:opacity-50"
            title="Muat Ulang Log"
          >
            <RotateCw
              className={`w-3.5 h-3.5 ${isLogsLoading ? "animate-spin text-noc-cyan" : ""}`}
            />
          </button>
        </div>
        <p className="text-[11px] text-noc-text-secondary leading-relaxed">
          Catatan riwayat setiap modifikasi rute, perubahan aset kabel, dan pembaruan akun pengguna secara transparan.
        </p>
      </div>

      {/* Search Bar & Filter Buttons */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-noc-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari rute, user, atau detail perubahan..."
            className="noc-input text-xs pl-8 py-2 w-full"
          />
        </div>

        {/* Filter Badges */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 text-[10px]">
          {[
            { id: "ALL", label: "Semua", count: editLogs.length },
            {
              id: "ROUTE",
              label: "Rute",
              count: editLogs.filter((l) => l.entityType === "ROUTE").length,
            },
            {
              id: "USER",
              label: "Pengguna",
              count: editLogs.filter((l) => l.entityType === "USER").length,
            },
            {
              id: "ASSET",
              label: "Aset",
              count: editLogs.filter((l) => l.entityType === "ASSET").length,
            },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedFilter(f.id)}
              className={`px-2.5 py-1 rounded font-medium transition-colors shrink-0 flex items-center gap-1 border ${
                selectedFilter === f.id
                  ? "bg-noc-cyan/15 text-noc-cyan border-noc-cyan/40 font-bold"
                  : "bg-noc-dark/40 text-noc-text-secondary border-noc-border/40 hover:text-foreground"
              }`}
            >
              <span>{f.label}</span>
              <span className="opacity-60 text-[9px] font-mono">({f.count})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Logs List */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[10px] text-noc-text-secondary uppercase tracking-widest font-semibold">
            Riwayat Aktivitas ({filteredLogs.length})
          </span>
          {isLogsLoading && (
            <span className="text-[9px] text-noc-cyan font-mono animate-pulse">
              Memperbarui...
            </span>
          )}
        </div>

        {filteredLogs.length === 0 ? (
          <div className="text-center py-12 rounded-lg bg-noc-dark/30 border border-noc-border/40 flex flex-col items-center">
            <History className="w-8 h-8 text-noc-text-secondary/40 mb-2.5" />
            <p className="text-xs text-noc-text-secondary font-medium">
              Belum ada catatan riwayat edit.
            </p>
            <p className="text-[10px] text-noc-text-secondary/60 mt-1 max-w-[240px]">
              Setiap kali Anda mengedit rute, aset, atau profil user, log akan tercatat secara otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredLogs.map((log) => {
              const badge = getActionBadge(log.action);
              const time = formatTimestamp(log.createdAt);
              const isSuper = log.userRole === "SUPER ADMIN";

              return (
                <div
                  key={log.id}
                  className="p-3 rounded-lg bg-noc-dark/50 border border-noc-border/60 hover:border-noc-cyan/30 transition-all space-y-2 group"
                >
                  {/* Top Bar: Action Badge + Entity + Relative Time */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded border inline-flex items-center gap-1 tracking-wider uppercase shrink-0 ${badge.className}`}
                      >
                        {badge.icon}
                        {badge.label}
                      </span>
                      <span className="text-xs font-semibold text-foreground truncate flex items-center gap-1.5">
                        {getEntityIcon(log.entityType)}
                        <span className="truncate">{log.entityName}</span>
                      </span>
                    </div>

                    <span
                      className="text-[9px] text-noc-text-secondary font-mono shrink-0 flex items-center gap-1"
                      title={time.full}
                    >
                      <Clock className="w-3 h-3 opacity-60" />
                      {time.relative}
                    </span>
                  </div>

                  {/* Changes detail text box */}
                  <div className="p-2 rounded bg-noc-navy/40 border border-noc-border/40 text-[11px] font-mono text-noc-text-secondary/90 leading-relaxed break-words">
                    {log.details || "Pembaruan data pada sistem"}
                  </div>

                  {/* Footer: User & Timestamp details */}
                  <div className="flex items-center justify-between text-[10px] text-noc-text-secondary/70 pt-1 border-t border-noc-border/30">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="opacity-70">Oleh:</span>
                      <span className="text-foreground font-medium truncate max-w-[130px]">
                        {log.userName || log.userEmail.split("@")[0]}
                      </span>
                      <span
                        className={`text-[8px] font-bold px-1 py-0.2 rounded uppercase ${
                          isSuper
                            ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                            : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                        }`}
                      >
                        {isSuper ? "Super Admin" : "User"}
                      </span>
                    </div>

                    <span className="text-[9px] font-mono opacity-60 shrink-0">
                      {time.exact}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
