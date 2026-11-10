"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import RoutesTab from "@/components/tabs/RoutesTab";
import AssetsTab from "@/components/tabs/AssetsTab";
import OTDRTab from "@/components/tabs/OTDRTab";
import CalculatorTab from "@/components/tabs/CalculatorTab";
import { Power, Network, MapPin, Activity, Calculator, Sun, Moon, Sliders, X } from "lucide-react";

type TabName = "Routes" | "Assets" | "OTDR" | "Calculator";

const TAB_ICONS: Record<TabName, React.ElementType> = {
  Routes: Network,
  Assets: MapPin,
  OTDR: Activity,
  Calculator: Calculator,
};

interface SidebarProps {
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export default function Sidebar({ isOpenMobile, onCloseMobile }: SidebarProps) {
  const {
    routes,
    selectedRouteId,
    setSelectedRouteId,
    userRole,
    systemSettings,
    isDarkMode,
    toggleTheme,
  } = useApp();
  const [activeTab, setActiveTab] = useState<TabName>("Routes");
  const router = useRouter();

  const isSuperAdmin = userRole === "SUPER ADMIN";
  const tabs: TabName[] = ["Routes", "Assets", "OTDR", "Calculator"];

  const handleLogout = () => {
    localStorage.removeItem("noc-token");
    localStorage.removeItem("noc-user");
    router.push("/");
  };

  return (
    <aside
      className={`fixed md:relative inset-y-0 left-0 z-[1500] md:z-10 w-[88vw] max-w-[360px] md:w-[350px] h-full flex flex-col bg-noc-panel border-r border-noc-border shrink-0 transition-transform duration-300 ease-in-out ${
        isOpenMobile ? "translate-x-0 shadow-2xl" : "-translate-x-full md:translate-x-0"
      }`}
    >
      {/* ===== Header ===== */}
      <div className="p-4 border-b border-noc-border">
        <div className="flex items-center gap-3 mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              systemSettings?.appLogoUrl ||
              process.env.NEXT_PUBLIC_LOGO_URL ||
              "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg"
            }
            alt="App Logo"
            className="w-8 h-8 rounded-md object-contain border border-noc-border/40 bg-white/5 p-0.5 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <h1
              className="text-xs font-bold text-foreground tracking-wide truncate"
              title={systemSettings?.appName || "FiberOps"}
            >
              {systemSettings?.appName || "FiberOps"}
            </h1>
            <p className="text-[10px] text-noc-text-secondary truncate font-medium">
              {systemSettings?.appTagline || "NOC Command Center"}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider uppercase inline-flex items-center gap-1 ${
                  isSuperAdmin
                    ? isDarkMode
                      ? "bg-purple-500/15 text-purple-300 border border-purple-500/30"
                      : "bg-purple-100 text-purple-800 border border-purple-300 font-bold"
                    : isDarkMode
                    ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                    : "bg-cyan-100 text-cyan-800 border border-cyan-300 font-bold"
                }`}
              >
                {isSuperAdmin ? "👑 Super Admin" : "👤 User"}
              </span>
            </div>
          </div>
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="System Online" />
          <button
            onClick={toggleTheme}
            className="text-[10px] text-noc-text-secondary hover:text-noc-cyan transition-colors px-2 py-1.5 rounded border border-noc-border/50 hover:border-noc-cyan/30 flex items-center justify-center cursor-pointer"
            title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5 text-purple-600" />}
          </button>
          <button
            onClick={handleLogout}
            className="text-[10px] text-noc-text-secondary hover:text-red-400 transition-colors px-2 py-1.5 rounded border border-noc-border/50 hover:border-red-400/30 flex items-center justify-center cursor-pointer"
            title="Logout"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden text-noc-text-secondary hover:text-foreground p-1 rounded-lg border border-noc-border/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Tutup Menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Super Admin Special Menu Banner */}
        {isSuperAdmin && (
          <div className="mb-3">
            <Link
              href="/superadmin"
              className={`w-full py-2 px-3 rounded-xl border flex items-center justify-between text-xs font-semibold transition-all group shadow-sm ${
                isDarkMode
                  ? "bg-gradient-to-r from-purple-950/60 via-indigo-950/60 to-purple-950/60 hover:from-purple-900/60 hover:to-indigo-900/60 border-purple-500/40 text-purple-200 hover:text-white"
                  : "bg-gradient-to-r from-purple-100 via-indigo-50 to-purple-100 hover:from-purple-200 hover:to-indigo-100 border-purple-300 text-purple-950 font-bold shadow-xs"
              }`}
              id="btn-superadmin-portal"
            >
              <span className="flex items-center gap-2">
                <Sliders className={`w-3.5 h-3.5 ${isDarkMode ? "text-purple-400" : "text-purple-700"} group-hover:rotate-90 transition-transform`} />
                <span className={`text-[11px] font-bold ${isDarkMode ? "text-purple-200" : "text-purple-950"}`}>Portal Master Data & Admin</span>
              </span>
              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                isDarkMode
                  ? "bg-purple-500/30 text-purple-200 border-purple-500/40 group-hover:bg-purple-500/50"
                  : "bg-purple-200 text-purple-900 border-purple-300 font-bold"
              }`}>
                Kelola ➔
              </span>
            </Link>
          </div>
        )}

        {/* Route Selector */}
        <div>
          <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1.5 font-medium">
            Backbone Route
          </label>
          <select
            value={selectedRouteId ?? ""}
            onChange={(e) =>
              setSelectedRouteId(e.target.value || null)
            }
            className="noc-select text-xs"
            id="route-selector"
          >
            <option value="">— Select a route —</option>
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ===== Tab Navigation ===== */}
      <div className="flex border-b border-noc-border">
        {tabs.map((tab) => {
          const Icon = TAB_ICONS[tab];
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 flex flex-col items-center justify-center gap-1 text-[9px] font-semibold uppercase tracking-wider transition-colors relative ${
                activeTab === tab
                  ? "text-noc-cyan bg-noc-cyan/5 font-bold"
                  : "text-noc-text-secondary hover:text-foreground hover:bg-foreground/5"
              }`}
              id={`tab-${tab.toLowerCase()}`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab === "Calculator" ? "Calc" : tab}</span>
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-noc-cyan" />
              )}
            </button>
          );
        })}
      </div>

      {/* ===== Tab Content ===== */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === "Routes" && <RoutesTab />}
        {activeTab === "Assets" && <AssetsTab />}
        {activeTab === "OTDR" && <OTDRTab />}
        {activeTab === "Calculator" && <CalculatorTab />}
      </div>
    </aside>
  );
}
