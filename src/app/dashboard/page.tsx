"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppProvider, useApp } from "@/context/AppContext";
import dynamic from "next/dynamic";
import Sidebar from "@/components/Sidebar";
import StatsBar from "@/components/StatsBar";
import { Menu } from "lucide-react";

// Dynamically import MapView to avoid SSR issues with Leaflet
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-noc-navy">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-2 border-noc-cyan border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-noc-text-secondary">Loading map engine...</p>
      </div>
    </div>
  ),
});

interface UserInfo {
  email: string;
  role: string;
  name: string;
}

function DashboardContent({
  mobileMenuOpen,
  setMobileMenuOpen,
}: {
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}) {
  const { isDarkMode } = useApp();

  return (
    <div
      className={`flex h-screen w-screen overflow-hidden relative transition-colors ${
        isDarkMode ? "bg-noc-navy" : "bg-slate-100"
      }`}
    >
      {/* Mobile Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1400] md:hidden animate-fade-in"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup Menu Jaringan FO"
        />
      )}

      {/* Left Sidebar (Desktop fixed / Mobile drawer) */}
      <Sidebar
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Map Area */}
      <div className="flex-1 relative h-full w-full">
        <MapView />
        <StatsBar />

        {/* Floating Mobile Menu Toggle Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`md:hidden absolute bottom-4 left-3 z-[1000] flex items-center gap-2 px-3 py-2 rounded-xl font-semibold text-xs border backdrop-blur-md active:scale-95 transition-all cursor-pointer ${
            isDarkMode
              ? "bg-slate-900/95 hover:bg-slate-800 text-white border-slate-700/80 shadow-2xl"
              : "bg-white/95 hover:bg-slate-100 text-slate-800 border-slate-300 shadow-xl"
          }`}
          aria-label="Buka Menu Jaringan FO"
          id="btn-mobile-menu-toggle"
        >
          <Menu className="w-4 h-4 text-cyan-500" />
          <span>Menu FO</span>
        </button>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [token, setToken] = useState<string>("");
  const [checking, setChecking] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth guard: verify JWT token on mount
  useEffect(() => {
    async function checkAuth() {
      const storedToken = localStorage.getItem("noc-token");
      const storedUser = localStorage.getItem("noc-user");

      if (!storedToken) {
        router.push("/");
        return;
      }

      try {
        // Verify token with server
        const res = await fetch("/api/auth/verify", {
          headers: { Authorization: `Bearer ${storedToken}` },
        });

        if (!res.ok) {
          localStorage.removeItem("noc-token");
          localStorage.removeItem("noc-user");
          router.push("/");
          return;
        }

        const data = await res.json();
        setUser(data.user);
        setToken(storedToken);
      } catch {
        // If verify fails but we have stored user, use it (offline mode)
        if (storedUser) {
          try {
            setUser(JSON.parse(storedUser));
            setToken(storedToken);
          } catch {
            router.push("/");
            return;
          }
        } else {
          router.push("/");
          return;
        }
      } finally {
        setChecking(false);
      }
    }

    checkAuth();
  }, [router]);

  if (checking) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-noc-navy">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-noc-cyan border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-noc-text-secondary">
            Verifying authentication...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !token) {
    return null;
  }

  return (
    <AppProvider role={user.role} token={token}>
      <DashboardContent
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />
    </AppProvider>
  );
}
