"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import type {
  FiberRoute,
  FiberAsset,
  FaultResult,
  RoutePoint,
  Incident,
  InstallationType,
  CableColorSettings,
  User,
  EditLog,
  SystemSettings,
  RouteVersion,
} from "@/lib/types";
import { calculateGeoLength, distanceAlongRoute } from "@/lib/geo";

interface AppState {
  // Auth
  userRole: string;
  currentUserId: number | null;
  token: string;

  // Cable Colors (Global & Configurable)
  cableColors: CableColorSettings;
  setCableColors: (colors: Partial<CableColorSettings>) => void;

  // Routes
  routes: FiberRoute[];
  selectedRouteId: string | null;
  selectedRoute: FiberRoute | null;
  addRoute: (
    name: string,
    code: string,
    fiberCount: number,
    points: RoutePoint[],
    installationType?: InstallationType,
    customColor?: string | null
  ) => void;
  updateRoute: (id: string, updates: Partial<FiberRoute>) => Promise<void>;
  deleteRoute: (id: string) => void;
  isRouteOwner: (route: FiberRoute) => boolean;
  requestDeleteRoute: (id: string) => Promise<{ success: boolean; error?: string }>;
  cancelDeleteRoute: (id: string) => Promise<{ success: boolean; error?: string }>;
  setSelectedRouteId: (id: string | null) => void;
  loadRoutes: () => Promise<void>;

  // User Management (Super Admin)
  users: User[];
  loadUsers: () => Promise<void>;
  addUser: (user: {
    email: string;
    password: string;
    name: string;
    role: string;
    isActive?: boolean;
  }) => Promise<{ success: boolean; error?: string }>;
  updateUser: (
    id: number,
    updates: Partial<User> & { password?: string }
  ) => Promise<{ success: boolean; error?: string }>;
  deleteUser: (id: number) => Promise<{ success: boolean; error?: string }>;

  // Drawing
  drawingMode: boolean;
  setDrawingMode: (v: boolean) => void;
  currentDrawingPoints: RoutePoint[];
  addDrawingPoint: (p: RoutePoint) => void;
  undoDrawingPoint: () => void;
  clearDrawing: () => void;

  // Assets
  assets: FiberAsset[];
  addAsset: (asset: Omit<FiberAsset, "id" | "distanceAlongKm">) => void;
  updateAsset: (id: string, updates: Partial<FiberAsset>) => Promise<void>;
  deleteAsset: (id: string) => void;
  loadAssets: () => Promise<void>;

  // Coordinate Picking
  pickingCoordinate: boolean;
  setPickingCoordinate: (v: boolean) => void;
  pickedCoordinate: RoutePoint | null;
  setPickedCoordinate: (p: RoutePoint | null) => void;

  // OTDR
  faultResult: FaultResult | null;
  setFaultResult: (r: FaultResult | null) => void;

  // Incidents
  incidents: Incident[];
  addIncident: (
    fault: FaultResult,
    cableNeededM: number,
    upstreamAssetName: string,
    downstreamAssetName: string
  ) => void;
  loadIncidents: () => Promise<void>;

  // Edit / Audit Logs
  editLogs: EditLog[];
  loadEditLogs: (entityType?: string, search?: string) => Promise<void>;
  isLogsLoading: boolean;

  // Route Version History
  loadRouteVersions: (routeId: string) => Promise<RouteVersion[]>;
  restoreRouteVersion: (
    routeId: string,
    versionId: number
  ) => Promise<{ success: boolean; error?: string }>;

  // System Settings & SEO
  systemSettings: SystemSettings | null;
  loadSystemSettings: () => Promise<void>;
  updateSystemSettings: (
    data: Partial<SystemSettings>
  ) => Promise<{ success: boolean; error?: string }>;

  // Theme Management
  theme: "dark" | "light";
  isDarkMode: boolean;
  setTheme: (theme: "dark" | "light") => void;
  toggleTheme: () => void;

  // Loading
  isLoading: boolean;
}

const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function AppProvider({
  children,
  role,
  token,
}: {
  children: React.ReactNode;
  role: string;
  token: string;
}) {
  const [routes, setRoutes] = useState<FiberRoute[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const currentUserId = useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const stored = localStorage.getItem("noc-user");
      return stored ? (JSON.parse(stored).id as number) : null;
    } catch {
      return null;
    }
  }, []);
  const [drawingMode, setDrawingMode] = useState(false);
  const [currentDrawingPoints, setCurrentDrawingPoints] = useState<RoutePoint[]>([]);
  const [assets, setAssets] = useState<FiberAsset[]>([]);
  const [pickingCoordinate, setPickingCoordinate] = useState(false);
  const [pickedCoordinate, setPickedCoordinate] = useState<RoutePoint | null>(null);
  const [faultResult, setFaultResult] = useState<FaultResult | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [editLogs, setEditLogs] = useState<EditLog[]>([]);
  const [isLogsLoading, setIsLogsLoading] = useState(false);
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Theme State (Dark / Light)
  const [theme, setThemeState] = useState<"dark" | "light">("dark");

  const setTheme = useCallback((t: "dark" | "light") => {
    setThemeState(t);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("noc-theme", t);
        const root = document.documentElement;
        if (t === "light") {
          root.setAttribute("data-theme", "light");
          root.classList.remove("dark");
        } else {
          root.removeAttribute("data-theme");
          root.classList.add("dark");
        }
      } catch {}
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("noc-theme") as "dark" | "light" | null;
      const initial = saved === "light" ? "light" : "dark";
      setThemeState(initial);
      const root = document.documentElement;
      if (initial === "light") {
        root.setAttribute("data-theme", "light");
        root.classList.remove("dark");
      } else {
        root.removeAttribute("data-theme");
        root.classList.add("dark");
      }
    }
  }, []);

  // Cable Color Preferences (Aerial & Underground)
  const [cableColors, setCableColorsState] = useState<CableColorSettings>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noc-cable-colors");
        if (saved) {
          return JSON.parse(saved);
        }
      } catch {}
    }
    return {
      aerial: "#06b6d4",
      underground: "#f97316",
    };
  });

  const setCableColors = useCallback((newColors: Partial<CableColorSettings>) => {
    setCableColorsState((prev) => {
      const updated = { ...prev, ...newColors };
      try {
        localStorage.setItem("noc-cable-colors", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  // Super Admin: Users State
  const [users, setUsers] = useState<User[]>([]);

  const headers = useMemo(() => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  }), [token]);

  // Load all data from API on mount
  const loadRoutes = useCallback(async () => {
    try {
      const res = await fetch("/api/routes", { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setRoutes(data.routes || []);
      }
    } catch (err) {
      console.error("Failed to load routes:", err);
    }
  }, [token]);

  const loadAssets = useCallback(async () => {
    try {
      const res = await fetch("/api/assets", { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (err) {
      console.error("Failed to load assets:", err);
    }
  }, [token]);

  const loadIncidents = useCallback(async () => {
    try {
      const res = await fetch("/api/incidents", { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setIncidents(data.incidents || []);
      }
    } catch (err) {
      console.error("Failed to load incidents:", err);
    }
  }, [token]);

  const loadRouteVersions = useCallback(
    async (routeId: string): Promise<RouteVersion[]> => {
      try {
        const res = await fetch(`/api/routes/${routeId}/versions?limit=30`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return [];
        const data = await res.json();
        return data.versions || [];
      } catch (err) {
        console.error("Failed to load route versions:", err);
        return [];
      }
    },
    [token]
  );

  const loadUsers = useCallback(async () => {
    if (role !== "SUPER ADMIN") return;
    try {
      const res = await fetch("/api/users", { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error("Failed to load users:", err);
    }
  }, [role, token]);

  // System Settings loader & updater
  const loadSystemSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      if (data.success && data.settings) {
        setSystemSettings(data.settings);
      }
    } catch (err) {
      console.error("Failed to load system settings:", err);
    }
  }, []);

  const updateSystemSettings = useCallback(
    async (updates: Partial<SystemSettings>) => {
      try {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers,
          body: JSON.stringify(updates),
        });
        const data = await res.json();
        if (!res.ok) {
          return {
            success: false,
            error: data.error || "Gagal menyimpan pengaturan aplikasi",
          };
        }
        if (data.settings) {
          setSystemSettings(data.settings);
        }
        return { success: true };
      } catch {
        return { success: false, error: "Gagal terhubung ke server" };
      }
    },
    [headers]
  );

  // Edit Logs loader (Super Admin only)
  const loadEditLogs = useCallback(
    async (entityType?: string, search?: string) => {
      if (role !== "SUPER ADMIN") return;
      try {
        setIsLogsLoading(true);
        const params = new URLSearchParams();
        if (entityType && entityType !== "ALL") params.set("entityType", entityType);
        if (search && search.trim()) params.set("search", search.trim());
        const res = await fetch(`/api/logs?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data.success) {
          setEditLogs(data.logs || []);
        }
      } catch (err) {
        console.error("Failed to load edit logs:", err);
      } finally {
        setIsLogsLoading(false);
      }
    },
    [role, token]
  );

  const restoreRouteVersion = useCallback(
    async (routeId: string, versionId: number) => {
      try {
        const res = await fetch(`/api/routes/${routeId}/versions`, {
          method: "POST",
          headers,
          body: JSON.stringify({ versionId }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { success: false, error: data.error || "Gagal mengembalikan versi rute" };
        }
        await loadRoutes();
        await loadAssets();
        loadEditLogs();
        return { success: true };
      } catch {
        return { success: false, error: "Gagal terhubung ke server" };
      }
    },
    [headers, loadRoutes, loadAssets, loadEditLogs]
  );

  const addUser = useCallback(
    async (userData: {
      email: string;
      password: string;
      name: string;
      role: string;
      isActive?: boolean;
    }) => {
      try {
        const res = await fetch("/api/users", {
          method: "POST",
          headers,
          body: JSON.stringify(userData),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Gagal menambah user" };
        }
        await loadUsers();
        loadEditLogs();
        return { success: true };
      } catch {
        return { success: false, error: "Gagal terhubung ke server" };
      }
    },
    [headers, loadUsers, loadEditLogs]
  );

  const updateUser = useCallback(
    async (id: number, updates: Partial<User> & { password?: string }) => {
      try {
        const res = await fetch(`/api/users/${id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(updates),
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Gagal memperbarui user" };
        }
        await loadUsers();
        loadEditLogs();
        return { success: true };
      } catch {
        return { success: false, error: "Gagal terhubung ke server" };
      }
    },
    [headers, loadUsers, loadEditLogs]
  );

  const deleteUser = useCallback(
    async (id: number) => {
      try {
        const res = await fetch(`/api/users/${id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) {
          return { success: false, error: data.error || "Gagal menghapus user" };
        }
        setUsers((prev) => prev.filter((u) => u.id !== id));
        loadEditLogs();
        return { success: true };
      } catch {
        return { success: false, error: "Gagal terhubung ke server" };
      }
    },
    [token, loadEditLogs]
  );

  // Initial data load
  useEffect(() => {
    async function init() {
      setIsLoading(true);
      const tasks: Promise<unknown>[] = [
        loadRoutes(),
        loadAssets(),
        loadIncidents(),
        loadSystemSettings(),
      ];
      if (role === "SUPER ADMIN") {
        tasks.push(loadUsers());
        tasks.push(loadEditLogs());
      }
      await Promise.all(tasks);
      setIsLoading(false);
    }
    init();
  }, [loadRoutes, loadAssets, loadIncidents, loadUsers, loadEditLogs, loadSystemSettings, role]);

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? null;

  const addRoute = useCallback(
    async (
      name: string,
      code: string,
      fiberCount: number,
      points: RoutePoint[],
      installationType: InstallationType = "aerial",
      customColor?: string | null
    ) => {
      const geoLengthKm = calculateGeoLength(points);
      const newRoute: FiberRoute = {
        id: generateId(),
        name,
        code,
        fiberCount,
        points,
        geoLengthKm,
        installationType,
        customColor: customColor || null,
      };

      // Optimistic update
      setRoutes((prev) => [...prev, newRoute]);
      setSelectedRouteId(newRoute.id);

      // Persist to DB
      try {
        await fetch("/api/routes", {
          method: "POST",
          headers,
          body: JSON.stringify(newRoute),
        });
        loadEditLogs();
      } catch (err) {
        console.error("Failed to save route:", err);
      }
    },
    [headers, loadEditLogs]
  );

  const updateRoute = useCallback(
    async (id: string, updates: Partial<FiberRoute>) => {
      setRoutes((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
      );
      try {
        await fetch(`/api/routes/${id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(updates),
        });
        loadEditLogs();
      } catch (err) {
        console.error("Failed to update route:", err);
      }
    },
    [headers, loadEditLogs]
  );

  const deleteRoute = useCallback(
    async (id: string) => {
      setRoutes((prev) => prev.filter((r) => r.id !== id));
      setAssets((prev) => prev.filter((a) => a.routeId !== id));
      setSelectedRouteId((prev) => (prev === id ? null : prev));

      try {
        const res = await fetch(`/api/routes/${id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          console.error("Failed to delete route:", data.error);
          await loadRoutes();
          await loadAssets();
        }
        loadEditLogs();
      } catch (err) {
        console.error("Failed to delete route:", err);
      }
    },
    [token, loadEditLogs, loadRoutes, loadAssets]
  );

  const requestDeleteRoute = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/routes/${id}/delete-request`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { success: false, error: data.error || "Gagal mengajukan hapus rute" };
        }
        setRoutes((prev) =>
          prev.map((r) => (r.id === id ? { ...r, deleteStatus: "PENDING" } : r))
        );
        loadEditLogs();
        return { success: true };
      } catch {
        return { success: false, error: "Gagal terhubung ke server" };
      }
    },
    [token, loadEditLogs]
  );

  const cancelDeleteRoute = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/routes/${id}/delete-request`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { success: false, error: data.error || "Gagal membatalkan hapus rute" };
        }
        setRoutes((prev) =>
          prev.map((r) => (r.id === id ? { ...r, deleteStatus: "NONE" } : r))
        );
        loadEditLogs();
        return { success: true };
      } catch {
        return { success: false, error: "Gagal terhubung ke server" };
      }
    },
    [token, loadEditLogs]
  );

  const addDrawingPoint = useCallback((p: RoutePoint) => {
    setCurrentDrawingPoints((prev) => [...prev, p]);
  }, []);

  const undoDrawingPoint = useCallback(() => {
    setCurrentDrawingPoints((prev) => prev.slice(0, -1));
  }, []);

  const clearDrawing = useCallback(() => {
    setCurrentDrawingPoints([]);
  }, []);

  const addAsset = useCallback(
    async (asset: Omit<FiberAsset, "id" | "distanceAlongKm">) => {
      const route = routes.find((r) => r.id === asset.routeId);
      let distAlongKm = 0;
      if (route) {
        distAlongKm = distanceAlongRoute(route, asset.lat, asset.lng);
      }
      const newAsset: FiberAsset = {
        ...asset,
        id: generateId(),
        distanceAlongKm: distAlongKm,
      };

      // Optimistic update
      setAssets((prev) => [...prev, newAsset]);

      // Persist to DB
      try {
        await fetch("/api/assets", {
          method: "POST",
          headers,
          body: JSON.stringify(newAsset),
        });
        loadEditLogs();
      } catch (err) {
        console.error("Failed to save asset:", err);
      }
    },
    [routes, headers, loadEditLogs]
  );

  const updateAsset = useCallback(
    async (id: string, updates: Partial<FiberAsset>) => {
      setAssets((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
      );

      try {
        await fetch(`/api/assets/${id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(updates),
        });
        loadEditLogs();
      } catch (err) {
        console.error("Failed to update asset:", err);
      }
    },
    [headers, loadEditLogs]
  );

  const deleteAsset = useCallback(
    async (id: string) => {
      setAssets((prev) => prev.filter((a) => a.id !== id));

      try {
        await fetch(`/api/assets/${id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        loadEditLogs();
      } catch (err) {
        console.error("Failed to delete asset:", err);
      }
    },
    [token, loadEditLogs]
  );

  const addIncident = useCallback(
    async (
      fault: FaultResult,
      cableNeededM: number,
      upstreamAssetName: string,
      downstreamAssetName: string
    ) => {
      if (!selectedRouteId) return;
      const incident: Incident = {
        id: generateId(),
        routeId: selectedRouteId,
        fault,
        cableNeededM,
        upstreamAssetName,
        downstreamAssetName,
        status: "OPEN",
        timestamp: new Date().toISOString(),
      };

      // Optimistic update
      setIncidents((prev) => [...prev, incident]);

      // Persist to DB
      try {
        await fetch("/api/incidents", {
          method: "POST",
          headers,
          body: JSON.stringify({
            id: incident.id,
            routeId: selectedRouteId,
            otdrDistanceKm: fault.otdrDistanceKm,
            slackSubtractedM: fault.slackSubtractedM,
            correctedDistanceKm: fault.correctedMapDistanceKm,
            faultLat: fault.lat,
            faultLng: fault.lng,
            cableNeededM,
            upstreamAssetName,
            downstreamAssetName,
          }),
        });
      } catch (err) {
        console.error("Failed to save incident:", err);
      }
    },
    [selectedRouteId, headers]
  );

  return (
    <AppContext.Provider
      value={{
        userRole: role,
        currentUserId,
        token,
        cableColors,
        setCableColors,
        routes,
        selectedRouteId,
        selectedRoute,
        addRoute,
        updateRoute,
        deleteRoute,
        requestDeleteRoute,
        cancelDeleteRoute,
        setSelectedRouteId,
        loadRoutes,
        users,
        loadUsers,
        addUser,
        updateUser,
        deleteUser,
        drawingMode,
        setDrawingMode,
        currentDrawingPoints,
        addDrawingPoint,
        undoDrawingPoint,
        clearDrawing,
        assets,
        addAsset,
        updateAsset,
        deleteAsset,
        loadAssets,
        pickingCoordinate,
        setPickingCoordinate,
        pickedCoordinate,
        setPickedCoordinate,
        faultResult,
        setFaultResult,
        incidents,
        addIncident,
        loadIncidents,
        editLogs,
        loadEditLogs,
        isLogsLoading,
        loadRouteVersions,
        restoreRouteVersion,
        systemSettings,
        loadSystemSettings,
        updateSystemSettings,
        theme,
        isDarkMode: theme === "dark",
        setTheme,
        toggleTheme,
        isLoading,
        isRouteOwner: (route: FiberRoute) =>
          route.createdBy === null ||
          route.createdBy === undefined ||
          currentUserId === null ||
          route.createdBy === currentUserId,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
