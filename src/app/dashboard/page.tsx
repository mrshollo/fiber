"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppProvider } from "@/context/AppContext";
import dynamic from "next/dynamic";
import Sidebar from "@/components/Sidebar";
import StatsBar from "@/components/StatsBar";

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

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [token, setToken] = useState<string>("");
  const [checking, setChecking] = useState(true);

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
      <div className="flex h-screen w-screen overflow-hidden bg-noc-navy">
        {/* Left Sidebar */}
        <Sidebar />

        {/* Map Area */}
        <div className="flex-1 relative">
          <MapView />
          <StatsBar />
        </div>
      </div>
    </AppProvider>
  );
}
