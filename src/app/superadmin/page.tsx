"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AppProvider, useApp } from "@/context/AppContext";
import type { FiberRoute, FiberAsset, User, EditLog, InstallationType, AssetType, RoutePoint } from "@/lib/types";
import { formatKm } from "@/lib/format";
import { calculateGeoLength } from "@/lib/geo";
import {
  ArrowLeft,
  ShieldCheck,
  Sun,
  Moon,
  Globe,
  Sliders,
  Image as ImageIcon,
  Search,
  Share2,
  CheckCircle2,
  AlertCircle,
  Save,
  RotateCcw,
  Sparkles,
  PhoneCall,
  Mail,
  ExternalLink,
  Eye,
  RefreshCw,
  Lock,
  FileCode2,
  Copy,
  Check,
  Smartphone,
  Monitor,
  MessageSquare,
  Zap,
  Tag,
  X,
  TrendingUp,
  Flame,
  Users,
  UserPlus,
  Trash2,
  Edit2,
  KeyRound,
  Network,
  MapPin,
  Building2,
  Box,
  RadioTower,
  Link2,
  Wrench,
  History,
  RotateCw,
  Plus,
  Filter,
  CheckSquare,
  Power,
  Palette,
  Route as RouteIcon,
  Layers,
  Calendar,
  Clock,
  UserCheck,
  UserX,
  Map as MapIcon,
  ChevronDown,
  ChevronUp,
  Menu,
} from "lucide-react";

// Dynamic map components (SSR disabled for Leaflet)
const AdminRouteDrawerMap = dynamic(
  () => import("@/components/admin/AdminRouteDrawerMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-80 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-500 font-mono">
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <span>Memuat Peta Leaflet GIS...</span>
        </div>
      </div>
    ),
  }
);

const AdminAssetPickerMap = dynamic(
  () => import("@/components/admin/AdminAssetPickerMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-80 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-500 font-mono">
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span>Memuat Peta Leaflet GIS...</span>
        </div>
      </div>
    ),
  }
);

const AdminGISOverviewMap = dynamic(
  () => import("@/components/admin/AdminGISOverviewMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-72 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-500 font-mono">
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <span>Memuat Peta Geospasial...</span>
        </div>
      </div>
    ),
  }
);

interface SystemSettingsData {
  appName: string;
  appTagline: string;
  appLogoUrl: string;
  footerText: string;
  contactEmail: string;
  contactHotline: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  canonicalUrl: string;
  robots: string;
}

const DEFAULT_SETTINGS: SystemSettingsData = {
  appName: "FiberOps - BEKASI FIBER",
  appTagline: "NOC Command Center & GIS Fiber Mapping Kabupaten Bekasi",
  appLogoUrl: "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
  footerText: "Diskominfosantik Kabupaten Bekasi · Hak Cipta Dilindungi",
  contactEmail: "noc@bekasikab.go.id",
  contactHotline: "+62 21 8997 0000",
  metaTitle: "BEKASI FIBER - NOC Command Center Kabupaten Bekasi",
  metaDescription:
    "Sistem informasi geografis (GIS) pemetaan jalur kabel fiber optik, inventaris ODC/ODP, dan penentuan titik putus OTDR otomatis.",
  metaKeywords:
    "bekasi fiber, noc command center, gis fiber mapping, otdr fault locator, diskominfosantik bekasi, fiber optik",
  ogTitle: "BEKASI FIBER - NOC Command Center",
  ogDescription:
    "Sistem monitoring jaringan fiber optik dan respon insiden real-time Kabupaten Bekasi",
  ogImageUrl: "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
  canonicalUrl: "https://fiber.bekasikab.go.id",
  robots: "index, follow",
};

const KEYWORD_SUGGESTIONS = [
  "Bekasi Fiber",
  "NOC Command Center",
  "GIS Fiber Mapping",
  "OTDR Fault Locator",
  "Diskominfosantik",
  "Fiber Optik",
  "Kabel Udara & Duct",
  "Kabupaten Bekasi",
  "Network Operations",
];

const PRESET_COLORS = [
  "#06b6d4", "#0284c7", "#3b82f6", "#6366f1", "#a855f7",
  "#ec4899", "#f43f5e", "#ef4444", "#f97316", "#f59e0b",
  "#eab308", "#10b981", "#14b8a6", "#84cc16",
];

const ASSET_TYPES: AssetType[] = [
  "PoP",
  "ODC",
  "ODP",
  "Joint Closure",
  "Slack Loop",
  "Repair Splice",
];

// Inner Cockpit Component that accesses AppContext
function SuperAdminCockpit({
  user,
  token,
}: {
  user: { email: string; role: string; name: string };
  token: string;
}) {
  const router = useRouter();
  const {
    users,
    addUser,
    updateUser,
    deleteUser,
    routes,
    addRoute,
    updateRoute,
    deleteRoute,
    cancelDeleteRoute,
    setSelectedRouteId,
    assets,
    addAsset,
    updateAsset,
    deleteAsset,
    editLogs,
    loadEditLogs,
    isLogsLoading,
    systemSettings,
    updateSystemSettings,
    isDarkMode,
    toggleTheme,
  } = useApp();

  // Active Main Navigation Tab
  const [mainTab, setMainTab] = useState<"users" | "routes" | "assets" | "logs" | "settings">("routes");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Notifications
  const [toast, setToast] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Overview Map toggle state
  const [showOverviewMap, setShowOverviewMap] = useState(true);
  const [highlightedRouteId, setHighlightedRouteId] = useState<string | null>(null);

  // ==========================================
  // TAB 1: USERS MANAGEMENT STATE & LOGIC
  // ==========================================
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("ALL");

  // Add User Modal State
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState("USER");
  const [newUserActive, setNewUserActive] = useState(true);
  const [userActionLoading, setUserActionLoading] = useState(false);

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserRole, setEditUserRole] = useState("USER");
  const [editUserActive, setEditUserActive] = useState(true);
  const [editUserPassword, setEditUserPassword] = useState("");

  // Delete User Confirmation Modal
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase());
      const matchRole = userRoleFilter === "ALL" || u.role === userRoleFilter;
      return matchSearch && matchRole;
    });
  }, [users, userSearch, userRoleFilter]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserPassword || !newUserName) {
      showToast("Nama, email, dan password wajib diisi", "error");
      return;
    }
    setUserActionLoading(true);
    const res = await addUser({
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      password: newUserPassword,
      role: newUserRole,
      isActive: newUserActive,
    });
    setUserActionLoading(false);
    if (res.success) {
      showToast(`User ${newUserName} berhasil ditambahkan!`);
      setIsAddUserOpen(false);
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserRole("USER");
    } else {
      showToast(res.error || "Gagal menambahkan user", "error");
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setUserActionLoading(true);
    const res = await updateUser(editingUser.id, {
      name: editUserName.trim(),
      role: editUserRole,
      isActive: editUserActive,
      password: editUserPassword.trim() || undefined,
    });
    setUserActionLoading(false);
    if (res.success) {
      showToast(`Data user ${editUserName} berhasil diperbarui!`);
      setEditingUser(null);
      setEditUserPassword("");
    } else {
      showToast(res.error || "Gagal memperbarui user", "error");
    }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    setUserActionLoading(true);
    const res = await deleteUser(deletingUser.id);
    setUserActionLoading(false);
    if (res.success) {
      showToast(`User ${deletingUser.name} berhasil dihapus.`);
      setDeletingUser(null);
    } else {
      showToast(res.error || "Gagal menghapus user", "error");
    }
  };

  // ==========================================
  // TAB 2: ROUTES MANAGEMENT STATE & LOGIC
  // ==========================================
  const [routeSearch, setRouteSearch] = useState("");
  const [routeTypeFilter, setRouteTypeFilter] = useState<string>("ALL");

  // Add Route Modal with Interactive Map Drawing
  const [isAddRouteOpen, setIsAddRouteOpen] = useState(false);
  const [newRouteName, setNewRouteName] = useState("");
  const [newRouteCode, setNewRouteCode] = useState("");
  const [newRouteCores, setNewRouteCores] = useState(48);
  const [newRouteInstallType, setNewRouteInstallType] = useState<InstallationType>("aerial");
  const [newRouteColor, setNewRouteColor] = useState("#06b6d4");
  const [newRoutePoints, setNewRoutePoints] = useState<RoutePoint[]>([
    { lat: -6.3685, lng: 107.1712 },
    { lat: -6.3610, lng: 107.1780 },
  ]);

  // Edit Route Modal with Interactive Map
  const [editingRoute, setEditingRoute] = useState<FiberRoute | null>(null);
  const [editRouteName, setEditRouteName] = useState("");
  const [editRouteCode, setEditRouteCode] = useState("");
  const [editRouteCores, setEditRouteCores] = useState(48);
  const [editRouteInstallType, setEditRouteInstallType] = useState<InstallationType>("aerial");
  const [editRouteColor, setEditRouteColor] = useState("");
  const [editRoutePoints, setEditRoutePoints] = useState<RoutePoint[]>([]);

  // Delete Route Modal
  const [deletingRoute, setDeletingRoute] = useState<FiberRoute | null>(null);

  const filteredRoutes = useMemo(() => {
    return routes.filter((r) => {
      const matchSearch =
        r.name.toLowerCase().includes(routeSearch.toLowerCase()) ||
        r.code.toLowerCase().includes(routeSearch.toLowerCase());
      const matchType =
        routeTypeFilter === "ALL" || (r.installationType || "aerial") === routeTypeFilter;
      return matchSearch && matchType;
    });
  }, [routes, routeSearch, routeTypeFilter]);

  const pendingRoutes = useMemo(
    () => routes.filter((r) => r.deleteStatus === "PENDING"),
    [routes]
  );

  const handleCreateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRouteName.trim() || !newRouteCode.trim()) {
      showToast("Nama dan kode rute wajib diisi", "error");
      return;
    }
    if (newRoutePoints.length < 2) {
      showToast("Tentukan minimal 2 titik bentangan kabel pada peta", "error");
      return;
    }

    addRoute(
      newRouteName.trim(),
      newRouteCode.trim().toUpperCase(),
      newRouteCores,
      newRoutePoints,
      newRouteInstallType,
      newRouteColor
    );
    showToast(`Rute "${newRouteName}" berhasil dibuat dengan ${newRoutePoints.length} titik bentangan kabel!`);
    setIsAddRouteOpen(false);
    setNewRouteName("");
    setNewRouteCode("");
    setNewRoutePoints([
      { lat: -6.3685, lng: 107.1712 },
      { lat: -6.3610, lng: 107.1780 },
    ]);
  };

  const handleUpdateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoute) return;
    await updateRoute(editingRoute.id, {
      name: editRouteName.trim(),
      code: editRouteCode.trim().toUpperCase(),
      fiberCount: editRouteCores,
      installationType: editRouteInstallType,
      customColor: editRouteColor || null,
      points: editRoutePoints.length >= 2 ? editRoutePoints : editingRoute.points,
    });
    showToast(`Rute "${editRouteName}" berhasil diperbarui.`);
    setEditingRoute(null);
  };

  const handleDeleteRoute = async () => {
    if (!deletingRoute) return;
    deleteRoute(deletingRoute.id);
    showToast(`Rute "${deletingRoute.name}" berhasil dihapus.`);
    setDeletingRoute(null);
  };

  // ==========================================
  // TAB 3: ASSETS MANAGEMENT STATE & LOGIC
  // ==========================================
  const [assetSearch, setAssetSearch] = useState("");
  const [assetRouteFilter, setAssetRouteFilter] = useState<string>("ALL");
  const [assetTypeFilter, setAssetTypeFilter] = useState<string>("ALL");

  // Add Asset Modal with Map Coordinate Picker
  const [isAddAssetOpen, setIsAddAssetOpen] = useState(false);
  const [newAssetRouteId, setNewAssetRouteId] = useState("");
  const [newAssetType, setNewAssetType] = useState<AssetType>("ODC");
  const [newAssetName, setNewAssetName] = useState("");
  const [newAssetLat, setNewAssetLat] = useState(-6.3685);
  const [newAssetLng, setNewAssetLng] = useState(107.1712);
  const [newAssetSlack, setNewAssetSlack] = useState(0);

  // Edit Asset Modal with Map Coordinate Picker
  const [editingAsset, setEditingAsset] = useState<FiberAsset | null>(null);
  const [editAssetName, setEditAssetName] = useState("");
  const [editAssetType, setEditAssetType] = useState<AssetType>("ODC");
  const [editAssetRouteId, setEditAssetRouteId] = useState("");
  const [editAssetLat, setEditAssetLat] = useState(0);
  const [editAssetLng, setEditAssetLng] = useState(0);
  const [editAssetSlack, setEditAssetSlack] = useState(0);

  // Delete Asset Modal
  const [deletingAsset, setDeletingAsset] = useState<FiberAsset | null>(null);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const matchSearch =
        a.name.toLowerCase().includes(assetSearch.toLowerCase()) ||
        a.type.toLowerCase().includes(assetSearch.toLowerCase());
      const matchRoute = assetRouteFilter === "ALL" || a.routeId === assetRouteFilter;
      const matchType = assetTypeFilter === "ALL" || a.type === assetTypeFilter;
      return matchSearch && matchRoute && matchType;
    });
  }, [assets, assetSearch, assetRouteFilter, assetTypeFilter]);

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetRoute = newAssetRouteId || routes[0]?.id;
    if (!targetRoute) {
      showToast("Pilih rute terlebih dahulu (buat rute jika belum ada)", "error");
      return;
    }
    if (!newAssetName.trim()) {
      showToast("Nama aset wajib diisi", "error");
      return;
    }
    addAsset({
      routeId: targetRoute,
      type: newAssetType,
      name: newAssetName.trim(),
      lat: newAssetLat,
      lng: newAssetLng,
      extraCableM: newAssetSlack,
    });
    showToast(`Aset ${newAssetType} "${newAssetName}" berhasil dibuat!`);
    setIsAddAssetOpen(false);
    setNewAssetName("");
    setNewAssetSlack(0);
  };

  const handleUpdateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    await updateAsset(editingAsset.id, {
      name: editAssetName.trim(),
      type: editAssetType,
      routeId: editAssetRouteId,
      lat: editAssetLat,
      lng: editAssetLng,
      extraCableM: editAssetSlack,
    });
    showToast(`Aset "${editAssetName}" berhasil diperbarui.`);
    setEditingAsset(null);
  };

  const handleDeleteAsset = async () => {
    if (!deletingAsset) return;
    deleteAsset(deletingAsset.id);
    showToast(`Aset "${deletingAsset.name}" berhasil dihapus.`);
    setDeletingAsset(null);
  };

  // ==========================================
  // TAB 4: AUDIT LOGS STATE & LOGIC (SUPER ADMIN EXCLUSIVE)
  // ==========================================
  const [logFilter, setLogFilter] = useState("ALL");
  const [logSearch, setLogSearch] = useState("");

  const filteredAuditLogs = useMemo(() => {
    return editLogs.filter((log) => {
      const matchFilter = logFilter === "ALL" || log.entityType === logFilter;
      const q = logSearch.toLowerCase().trim();
      if (!q) return matchFilter;
      const matchSearch =
        log.entityName.toLowerCase().includes(q) ||
        log.userName.toLowerCase().includes(q) ||
        log.userEmail.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [editLogs, logFilter, logSearch]);

  const formatLogTimestamp = (isoString: string) => {
    try {
      const d = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMin = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMin / 60);

      let relative = "";
      if (diffMin < 1) relative = "Baru saja";
      else if (diffMin < 60) relative = `${diffMin} mnt lalu`;
      else if (diffHours < 24) relative = `${diffHours} jam lalu`;
      else relative = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });

      const exact = d.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      return { relative, exact, full: d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) };
    } catch {
      return { relative: "-", exact: "-", full: "-" };
    }
  };

  // ==========================================
  // TAB 5: SYSTEM BRANDING & SEO STATE
  // ==========================================
  const [settings, setSettings] = useState<SystemSettingsData>(DEFAULT_SETTINGS);
  const [initialSettings, setInitialSettings] = useState<SystemSettingsData>(DEFAULT_SETTINGS);
  const [settingsTab, setSettingsTab] = useState<"branding" | "seo" | "social" | "contact">("branding");
  const [previewPlatform, setPreviewPlatform] = useState<"google" | "whatsapp" | "header" | "code">("google");
  const [googleDevice, setGoogleDevice] = useState<"desktop" | "mobile">("desktop");
  const [keywordInput, setKeywordInput] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  useEffect(() => {
    if (systemSettings) {
      const loaded: SystemSettingsData = {
        appName: systemSettings.appName || DEFAULT_SETTINGS.appName,
        appTagline: systemSettings.appTagline || DEFAULT_SETTINGS.appTagline,
        appLogoUrl: systemSettings.appLogoUrl || DEFAULT_SETTINGS.appLogoUrl,
        footerText: systemSettings.footerText || DEFAULT_SETTINGS.footerText,
        contactEmail: systemSettings.contactEmail || DEFAULT_SETTINGS.contactEmail,
        contactHotline: systemSettings.contactHotline || DEFAULT_SETTINGS.contactHotline,
        metaTitle: systemSettings.metaTitle || DEFAULT_SETTINGS.metaTitle,
        metaDescription: systemSettings.metaDescription || DEFAULT_SETTINGS.metaDescription,
        metaKeywords: systemSettings.metaKeywords || DEFAULT_SETTINGS.metaKeywords,
        ogTitle: systemSettings.ogTitle || DEFAULT_SETTINGS.ogTitle,
        ogDescription: systemSettings.ogDescription || DEFAULT_SETTINGS.ogDescription,
        ogImageUrl: systemSettings.ogImageUrl || DEFAULT_SETTINGS.ogImageUrl,
        canonicalUrl: systemSettings.canonicalUrl || DEFAULT_SETTINGS.canonicalUrl,
        robots: systemSettings.robots || DEFAULT_SETTINGS.robots,
      };
      setSettings(loaded);
      setInitialSettings(loaded);
    }
  }, [systemSettings]);

  const hasUnsavedSettings = useMemo(() => {
    return JSON.stringify(settings) !== JSON.stringify(initialSettings);
  }, [settings, initialSettings]);

  const handleSettingsChange = (field: keyof SystemSettingsData, value: string) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const keywordsList = useMemo(() => {
    return settings.metaKeywords
      ? settings.metaKeywords.split(",").map((k) => k.trim()).filter(Boolean)
      : [];
  }, [settings.metaKeywords]);

  const addKeyword = (tag: string) => {
    const clean = tag.trim();
    if (!clean || keywordsList.includes(clean)) return;
    const updated = [...keywordsList, clean].join(", ");
    handleSettingsChange("metaKeywords", updated);
    setKeywordInput("");
  };

  const removeKeyword = (tagToRemove: string) => {
    const updated = keywordsList.filter((k) => k !== tagToRemove).join(", ");
    handleSettingsChange("metaKeywords", updated);
  };

  const seoAudit = useMemo(() => {
    const checks = [
      { id: "app-name", label: "Nama Aplikasi terisi", passed: settings.appName.trim().length >= 3, weight: 10 },
      { id: "app-logo", label: "URL Logo Aplikasi valid", passed: settings.appLogoUrl.trim().startsWith("http"), weight: 10 },
      { id: "meta-title", label: "Meta Title optimal (30-60 karakter)", passed: settings.metaTitle.length >= 30 && settings.metaTitle.length <= 60, weight: 15 },
      { id: "meta-desc", label: "Meta Description optimal (80-160 karakter)", passed: settings.metaDescription.length >= 80 && settings.metaDescription.length <= 160, weight: 15 },
      { id: "keywords", label: "Minimal 3 Kata Kunci SEO", passed: keywordsList.length >= 3, weight: 15 },
      { id: "canonical", label: "Canonical URL terisi", passed: settings.canonicalUrl.trim().startsWith("http"), weight: 10 },
      { id: "og-title", label: "OpenGraph Title & Description", passed: settings.ogTitle.trim().length > 0 && settings.ogDescription.trim().length > 0, weight: 10 },
      { id: "og-image", label: "OpenGraph Social Banner Image", passed: settings.ogImageUrl.trim().startsWith("http"), weight: 10 },
      { id: "hotline", label: "Kontak NOC & Hotline Lapangan", passed: settings.contactHotline.trim().length > 0 && settings.contactEmail.includes("@"), weight: 5 },
    ];
    const score = checks.reduce((acc, c) => (c.passed ? acc + c.weight : acc), 0);
    return { score, checks };
  }, [settings, keywordsList]);

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    const res = await updateSystemSettings(settings);
    setIsSavingSettings(false);
    if (res.success) {
      setInitialSettings(settings);
      showToast("Pengaturan aplikasi & SEO berhasil disimpan ke database!");
      if (typeof document !== "undefined") {
        document.title = settings.metaTitle || settings.appName;
      }
    } else {
      showToast(res.error || "Gagal menyimpan pengaturan", "error");
    }
  };

  const applyPreset = (preset: "kab_bekasi" | "enterprise_fiber" | "smart_city" | "private_stealth") => {
    if (preset === "kab_bekasi") {
      setSettings((prev) => ({
        ...prev,
        appName: "FiberOps - BEKASI FIBER",
        appTagline: "NOC Command Center & GIS Fiber Mapping Kabupaten Bekasi",
        appLogoUrl: "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
        footerText: "Diskominfosantik Kabupaten Bekasi · Hak Cipta Dilindungi",
        metaTitle: "BEKASI FIBER - NOC Command Center Kabupaten Bekasi",
        metaDescription:
          "Sistem informasi geografis (GIS) pemetaan jalur kabel fiber optik, inventaris ODC/ODP, dan penentuan titik putus OTDR otomatis.",
        ogTitle: "BEKASI FIBER - NOC Command Center",
        robots: "index, follow",
      }));
    } else if (preset === "enterprise_fiber") {
      setSettings((prev) => ({
        ...prev,
        appName: "BEKASI FIBER NOC - ENTERPRISE",
        appTagline: "High-Availability Optical Transport & GIS Intelligent Monitoring",
        appLogoUrl: "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
        metaTitle: "BEKASI FIBER ENTERPRISE - Optical Backbone & NOC Operations",
        metaDescription:
          "Mission-critical fiber optic monitoring portal, dynamic OTDR fault detection, and automated field dispatch system.",
        ogTitle: "BEKASI FIBER ENTERPRISE - Optical Backbone Control Center",
        robots: "index, follow",
      }));
    } else if (preset === "smart_city") {
      setSettings((prev) => ({
        ...prev,
        appName: "SMART FIBER BEKASI - DIGITAL TWIN",
        appTagline: "Infrastruktur Jaringan Terpadu Menuju Smart Governance Bekasi Maju",
        appLogoUrl: "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
        metaTitle: "SMART FIBER BEKASI - Infrastruktur Jaringan Smart City",
        metaDescription:
          "Platform integrasi infrastruktur fiber optik digital twin untuk mewujudkan konektivitas andal di seluruh pelosok Kabupaten Bekasi.",
        ogTitle: "Smart Fiber Bekasi - Infrastruktur Smart City",
        robots: "index, follow",
      }));
    } else if (preset === "private_stealth") {
      setSettings((prev) => ({
        ...prev,
        robots: "noindex, nofollow",
        metaTitle: "PORTAL INTERNAL NOC - DISKOMINFOSANTIK BEKASI",
        metaDescription: "Akses terbatas khusus personil teknis NOC dan unit reaksi cepat kabel fiber optik.",
      }));
    }
    showToast(`Template preset diterapkan! Silakan klik 'Simpan Pengaturan'.`, "info");
  };

  const handleAutoSuggestSEO = () => {
    const baseName = settings.appName || "BEKASI FIBER";
    const baseTagline = settings.appTagline || "NOC Command Center";
    const suggestedTitle = `${baseName} - ${baseTagline}`.slice(0, 58);
    const suggestedDesc = `Sistem informasi geospasial (GIS) resmi pemetaan kabel fiber optik, deteksi titik putus kabel otomatis OTDR, dan operasional NOC ${baseName}.`.slice(0, 155);
    const suggestedKeywords = "bekasi fiber, noc command center, gis fiber mapping, otdr fault locator, diskominfosantik bekasi, fiber optik, jaringan telekomunikasi";

    setSettings((prev) => ({
      ...prev,
      metaTitle: suggestedTitle,
      metaDescription: suggestedDesc,
      metaKeywords: suggestedKeywords,
      ogTitle: suggestedTitle,
      ogDescription: suggestedDesc,
    }));
    showToast("✨ Berhasil menyusun rekomendasi Meta Title, Description, & Keywords otomatis!");
  };

  const handleCopyHtml = () => {
    const snippet = `<!-- Meta Tags generated by ${settings.appName} -->
<title>${settings.metaTitle}</title>
<meta name="description" content="${settings.metaDescription}" />
<meta name="keywords" content="${settings.metaKeywords}" />
<meta name="robots" content="${settings.robots}" />
<link rel="canonical" href="${settings.canonicalUrl}" />

<!-- OpenGraph / Social Media -->
<meta property="og:type" content="website" />
<meta property="og:url" content="${settings.canonicalUrl}" />
<meta property="og:title" content="${settings.ogTitle || settings.metaTitle}" />
<meta property="og:description" content="${settings.ogDescription || settings.metaDescription}" />
<meta property="og:image" content="${settings.ogImageUrl}" />`;

    navigator.clipboard.writeText(snippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  return (
    <div
      className={`min-h-screen flex flex-col font-sans selection:bg-purple-500/30 relative overflow-x-hidden transition-colors ${
        isDarkMode ? "bg-[#070b14] text-slate-100" : "bg-[#f4f6fb] text-slate-800"
      }`}
    >
      {/* Background Glows */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none -z-10 animate-pulse" />
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Top Banner Navigation: Unified Modern Navbar */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-xl border-b transition-all shadow-md ${
          isDarkMode ? "bg-[#090e1c]/95 border-slate-800/80" : "bg-white/95 border-slate-200"
        }`}
      >
        <div className="max-w-screen-2xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8">
          {/* Main Top Row: Brand (Left), Desktop Nav Tabs (Center), Actions & Mobile Toggle (Right) */}
          <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
            {/* Left: Brand Identity */}
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <Link href="/superadmin" className="flex items-center gap-2 min-w-0 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.appLogoUrl || "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg"}
                  alt="Logo"
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-contain bg-white/10 p-0.5 border border-slate-700/50 shrink-0"
                />
                <span
                  className={`font-extrabold text-xs sm:text-sm tracking-tight truncate max-w-[110px] sm:max-w-[200px] ${
                    isDarkMode ? "text-white" : "text-slate-900"
                  }`}
                >
                  {settings.appName || "BEKASI FIBER"}
                </span>
              </Link>

              <span className="hidden 2xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-300 shrink-0">
                <ShieldCheck className="w-3 h-3 text-purple-500" />
                <span>Super Admin</span>
              </span>
            </div>

            {/* Center: Desktop Navbar Tabs */}
            <nav className="hidden xl:flex items-center gap-1 xl:gap-1.5" aria-label="Menu Superadmin">
              {[
                {
                  id: "routes" as const,
                  label: "Kelola Rute FO",
                  icon: Network,
                  color: "text-cyan-500",
                  badge: routes.length,
                  badgeColor: "bg-cyan-500/20 text-cyan-400 dark:text-cyan-300 border-cyan-500/30",
                  action: () => setMainTab("routes"),
                },
                {
                  id: "assets" as const,
                  label: "Kelola Aset FO",
                  icon: MapPin,
                  color: "text-amber-500",
                  badge: assets.length,
                  badgeColor: "bg-amber-500/20 text-amber-500 dark:text-amber-300 border-amber-500/30",
                  action: () => setMainTab("assets"),
                },
                {
                  id: "users" as const,
                  label: "Kelola Users",
                  icon: Users,
                  color: "text-purple-500",
                  badge: users.length,
                  badgeColor: "bg-purple-500/20 text-purple-500 dark:text-purple-300 border-purple-500/30",
                  action: () => setMainTab("users"),
                },
                {
                  id: "logs" as const,
                  label: "Log Pengeditan",
                  icon: History,
                  color: "text-emerald-500",
                  badge: editLogs.length,
                  badgeColor: "bg-emerald-500/20 text-emerald-500 dark:text-emerald-300 border-emerald-500/30",
                  action: () => {
                    setMainTab("logs");
                    loadEditLogs();
                  },
                },
                {
                  id: "settings" as const,
                  label: "Identitas & SEO",
                  icon: Sliders,
                  color: "text-pink-500",
                  badge: hasUnsavedSettings ? "●" : null,
                  badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30 animate-pulse",
                  action: () => setMainTab("settings"),
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = mainTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={tab.action}
                    id={`admin-tab-${tab.id}`}
                    className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-xl text-[11px] xl:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      isActive
                        ? "bg-purple-600 text-white shadow-md shadow-purple-600/30 ring-1 ring-purple-400/50"
                        : isDarkMode
                        ? "text-slate-300 hover:text-white hover:bg-slate-800/70"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? "text-white" : tab.color}`} />
                    <span>{tab.label}</span>
                    {tab.badge !== null && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono border ${
                          isActive
                            ? "bg-white/20 text-white border-white/30"
                            : tab.badgeColor
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right: Quick Actions & Mobile Toggle */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Link
                href="/dashboard"
                className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 xl:px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shadow-sm ${
                  isDarkMode
                    ? "bg-slate-800 text-cyan-300 border-slate-700 hover:bg-slate-700"
                    : "bg-cyan-50 text-cyan-800 border-cyan-200 hover:bg-cyan-100"
                }`}
                id="btn-back-dashboard"
                title="Kembali ke Tampilan Visual Peta FO GIS"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Peta FO</span>
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border transition-all flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                  isDarkMode
                    ? "text-amber-300 bg-amber-950/40 hover:bg-amber-900/50 border-amber-500/30"
                    : "text-purple-700 bg-purple-50 hover:bg-purple-100 border-purple-200"
                }`}
                id="btn-superadmin-theme-toggle"
                title={isDarkMode ? "Ganti ke Mode Terang (Light Mode)" : "Ganti ke Mode Gelap (Dark Mode)"}
              >
                {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-purple-600" />}
                <span className="hidden 2xl:inline">{isDarkMode ? "Mode Terang" : "Mode Gelap"}</span>
              </button>

              <button
                onClick={() => {
                  localStorage.removeItem("noc-token");
                  localStorage.removeItem("noc-user");
                  router.push("/");
                }}
                className={`p-1.5 sm:p-2 rounded-xl border transition-colors cursor-pointer ${
                  isDarkMode
                    ? "text-slate-400 hover:text-red-400 hover:bg-red-500/10 border-slate-800"
                    : "text-slate-600 hover:text-red-600 hover:bg-red-50 border-slate-200"
                }`}
                title="Logout"
              >
                <Power className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              {/* Mobile Hamburger Toggle Button */}
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
                className={`xl:hidden p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1 ${
                  isMobileNavOpen
                    ? "bg-purple-600 text-white border-purple-500 shadow-sm"
                    : isDarkMode
                    ? "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"
                    : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
                }`}
                aria-label="Toggle Menu Navigasi"
                id="btn-mobile-nav-toggle"
              >
                {isMobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                <span className="text-[11px] font-bold hidden sm:inline">Menu</span>
              </button>
            </div>
          </div>

        </div>

        {/* Mobile Slide-Down Menu Drawer */}
        {isMobileNavOpen && (
          <div
            className={`xl:hidden border-t px-3 py-3 space-y-2.5 animate-fade-in shadow-2xl ${
              isDarkMode
                ? "bg-slate-950/98 border-slate-800"
                : "bg-white/98 border-slate-200"
            }`}
          >
            {/* User Profile Info Card */}
            <div
              className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                isDarkMode ? "bg-slate-900 border-slate-800" : "bg-slate-50 border-slate-200"
              }`}
            >
              <div>
                <p className={`font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{user.name}</p>
                <p className="text-[10px] text-purple-500 dark:text-purple-400 font-mono">ROLE: {user.role}</p>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-400 border border-purple-500/30">
                Pusat Master Data & Admin
              </span>
            </div>

            {/* Rich Menu Items */}
            <div className="space-y-1">
              {[
                {
                  id: "routes" as const,
                  label: "Kelola Rute FO",
                  icon: Network,
                  badge: routes.length,
                  badgeColor: "bg-cyan-500/20 text-cyan-400 dark:text-cyan-300 border-cyan-500/30",
                  desc: "Plotting jalur bentangan kabel & titik koordinat GIS",
                  action: () => setMainTab("routes"),
                },
                {
                  id: "assets" as const,
                  label: "Kelola Aset FO",
                  icon: MapPin,
                  badge: assets.length,
                  badgeColor: "bg-amber-500/20 text-amber-500 dark:text-amber-300 border-amber-500/30",
                  desc: "Master ODC, ODP, PoP & Joint Closure terpasang",
                  action: () => setMainTab("assets"),
                },
                {
                  id: "users" as const,
                  label: "Kelola Users",
                  icon: Users,
                  badge: users.length,
                  badgeColor: "bg-purple-500/20 text-purple-500 dark:text-purple-300 border-purple-500/30",
                  desc: "Manajemen akun teknisi NOC & administrator sistem",
                  action: () => setMainTab("users"),
                },
                {
                  id: "logs" as const,
                  label: "Log Pengeditan",
                  icon: History,
                  badge: editLogs.length,
                  badgeColor: "bg-emerald-500/20 text-emerald-500 dark:text-emerald-300 border-emerald-500/30",
                  desc: "Audit trail riwayat penambahan, edit & hapus data",
                  action: () => {
                    setMainTab("logs");
                    loadEditLogs();
                  },
                },
                {
                  id: "settings" as const,
                  label: "Identitas & SEO",
                  icon: Sliders,
                  badge: hasUnsavedSettings ? "●" : null,
                  badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30 animate-pulse",
                  desc: "Kustomisasi nama portal, logo, kontak & metadata",
                  action: () => setMainTab("settings"),
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = mainTab === tab.id;
                return (
                  <button
                    key={`drawer-${tab.id}`}
                    type="button"
                    onClick={() => {
                      tab.action();
                      setIsMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                      isActive
                        ? "bg-purple-600 text-white border-purple-500 shadow-md"
                        : isDarkMode
                        ? "bg-slate-900/60 hover:bg-slate-800 text-slate-300 border-slate-800/80"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          isActive
                            ? "bg-white/20 text-white"
                            : isDarkMode
                            ? "bg-slate-800 text-slate-300"
                            : "bg-white text-slate-700 shadow-xs"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-xs truncate">{tab.label}</p>
                        <p
                          className={`text-[10px] truncate ${
                            isActive
                              ? "text-purple-100"
                              : isDarkMode
                              ? "text-slate-400"
                              : "text-slate-500"
                          }`}
                        >
                          {tab.desc}
                        </p>
                      </div>
                    </div>

                    {tab.badge !== null && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                          isActive ? "bg-white/20 text-white" : tab.badgeColor
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick Action Buttons in Drawer */}
            <div className="pt-2 border-t border-slate-800/40 grid grid-cols-2 gap-2">
              <Link
                href="/dashboard"
                onClick={() => setIsMobileNavOpen(false)}
                className={`flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-semibold border ${
                  isDarkMode
                    ? "bg-slate-900 text-cyan-300 border-slate-800 hover:bg-slate-800"
                    : "bg-cyan-50 text-cyan-800 border-cyan-200 hover:bg-cyan-100"
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Peta FO GIS</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem("noc-token");
                  localStorage.removeItem("noc-user");
                  router.push("/");
                }}
                className="flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-screen-2xl w-full mx-auto p-4 lg:p-6 xl:p-8 space-y-6">
        {/* Toast Notification */}
        {toast && (
          <div
            className={`p-4 rounded-xl border flex items-start gap-3 animate-fade-in shadow-xl backdrop-blur-md transition-all ${
              toast.type === "success"
                ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200 shadow-emerald-950/20"
                : toast.type === "error"
                ? "bg-red-950/60 border-red-500/40 text-red-200 shadow-red-950/20"
                : "bg-blue-950/60 border-blue-500/40 text-blue-200 shadow-blue-950/20"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : toast.type === "error" ? (
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            ) : (
              <Zap className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 text-xs leading-relaxed font-medium">
              {toast.message}
            </div>
            <button onClick={() => setToast(null)} className="text-slate-400 hover:text-white p-0.5">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: ROUTES MANAGEMENT (CRUD RUTE FO DENGAN PETA)         */}
        {/* ========================================================= */}
        {mainTab === "routes" && (
          <div className="space-y-6 animate-fade-in">
            {/* Header & Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
              <div
                className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800 text-white"
                    : "bg-white border-slate-200 shadow-sm text-slate-800"
                }`}
              >
                <span className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Total Rute FO
                </span>
                <p className={`text-lg sm:text-2xl font-bold mt-1 tracking-tight truncate ${isDarkMode ? "text-white" : "text-slate-900"}`}>{routes.length}</p>
                <span className={`text-[9px] sm:text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>Jalur Backbone Aktif</span>
              </div>
              <div
                className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? "text-cyan-400" : "text-cyan-600 font-semibold"}`}>
                  Total Panjang
                </span>
                <p className={`text-lg sm:text-2xl font-bold mt-1 tracking-tight truncate ${isDarkMode ? "text-cyan-300" : "text-cyan-700"}`}>
                  {formatKm(routes.reduce((acc, r) => acc + (r.geoLengthKm || 0), 0))}
                </p>
                <span className={`text-[9px] sm:text-[10px] ${isDarkMode ? "text-cyan-400/70" : "text-cyan-600"}`}>Panjang Kabel Terpetakan</span>
              </div>
              <div
                className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? "text-amber-400" : "text-amber-600 font-semibold"}`}>
                  Rute Kabel Udara
                </span>
                <p className={`text-lg sm:text-2xl font-bold mt-1 tracking-tight truncate ${isDarkMode ? "text-amber-300" : "text-amber-700"}`}>
                  {routes.filter((r) => (r.installationType || "aerial") === "aerial").length}
                </p>
                <span className={`text-[9px] sm:text-[10px] ${isDarkMode ? "text-amber-400/70" : "text-amber-600"}`}>Jalur Tiang Udara</span>
              </div>
              <div
                className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? "text-purple-400" : "text-purple-600 font-semibold"}`}>
                  Rute Bawah Tanah
                </span>
                <p className={`text-lg sm:text-2xl font-bold mt-1 tracking-tight truncate ${isDarkMode ? "text-purple-300" : "text-purple-700"}`}>
                  {routes.filter((r) => r.installationType === "underground").length}
                </p>
                <span className={`text-[9px] sm:text-[10px] ${isDarkMode ? "text-purple-400/70" : "text-purple-600"}`}>Duct / Sub-surface</span>
              </div>
            </div>

            {/* Interactive GIS Overview Map */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                  <MapIcon className="w-4 h-4 text-cyan-500" />
                  Peta GIS Geospasial Kabupaten Bekasi (Live Preview)
                </span>
                <button
                  type="button"
                  onClick={() => setShowOverviewMap(!showOverviewMap)}
                  className={`text-[11px] flex items-center gap-1 cursor-pointer transition-colors ${
                    isDarkMode ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>{showOverviewMap ? "Sembunyikan Peta" : "Tampilkan Peta"}</span>
                  {showOverviewMap ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {showOverviewMap && (
                <AdminGISOverviewMap
                  routes={routes}
                  assets={assets}
                  selectedRouteId={highlightedRouteId}
                  height="340px"
                  isDarkMode={isDarkMode}
                />
              )}
            </div>

            {/* Actions Bar */}
            <div
              className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 transition-all ${
                isDarkMode
                  ? "bg-slate-900/70 border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1 max-w-md">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={routeSearch}
                    onChange={(e) => setRouteSearch(e.target.value)}
                    placeholder="Cari rute berdasarkan nama atau kode..."
                    className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-cyan-600"
                    }`}
                  />
                </div>
                <select
                  value={routeTypeFilter}
                  onChange={(e) => setRouteTypeFilter(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                    isDarkMode
                      ? "bg-slate-950/80 border-slate-800 text-white focus:border-cyan-500"
                      : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-cyan-600"
                  }`}
                >
                  <option value="ALL">Semua Tipe</option>
                  <option value="aerial">Kabel Udara</option>
                  <option value="underground">Bawah Tanah (Duct)</option>
                </select>
              </div>

              <button
                onClick={() => {
                  setNewRouteName("");
                  setNewRouteCode("");
                  setNewRoutePoints([
                    { lat: -6.3685, lng: 107.1712 },
                    { lat: -6.3610, lng: 107.1780 },
                  ]);
                  setIsAddRouteOpen(true);
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs tracking-wide shadow-md border border-cyan-400/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
                id="btn-add-route-modal"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Rute Baru (Plot Peta)</span>
              </button>
            </div>

            {/* Pending Delete Approvals */}
            {pendingRoutes.length > 0 && (
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl shadow-xl transition-all ${
                  isDarkMode
                    ? "bg-amber-950/30 border-amber-500/30"
                    : "bg-amber-50 border-amber-300"
                }`}
                id="pending-delete-approvals"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${isDarkMode ? "text-amber-300" : "text-amber-800"}`}>
                    <Clock className="w-4 h-4" />
                    Permintaan Hapus Rute Menunggu Persetujuan ({pendingRoutes.length})
                  </h3>
                </div>
                <div className="space-y-2">
                  {pendingRoutes.map((r) => (
                    <div
                      key={`pending-${r.id}`}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl border ${
                        isDarkMode
                          ? "bg-slate-900/70 border-slate-800"
                          : "bg-white border-slate-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                          {r.name}
                          <span className="font-mono text-[10px] ml-1.5 opacity-60">{r.code}</span>
                        </p>
                        <p className={`text-[10px] mt-0.5 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          Diajukan {r.deleteRequestedAt ? new Date(r.deleteRequestedAt).toLocaleString("id-ID") : "-"} ·{" "}
                          {formatKm(r.geoLengthKm)} · {r.points?.length || 0} titik
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => deleteRoute(r.id)}
                          className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 border border-emerald-500/30 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Setujui dan hapus rute"
                        >
                          <Check className="w-3 h-3" />
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelDeleteRoute(r.id)}
                          className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Tolak permintaan hapus"
                        >
                          <X className="w-3 h-3" />
                          Tolak
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Routes Table */}
            <div
              className={`border rounded-2xl overflow-hidden backdrop-blur-xl shadow-xl transition-all ${
                isDarkMode
                  ? "bg-slate-900/70 border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="overflow-x-auto">
                <table className={`w-full text-left text-[11px] ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                  <thead
                    className={`text-[10px] font-semibold uppercase tracking-wider border-b transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 text-slate-400 border-slate-800"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <tr>
                      <th className="py-2.5 px-3">Kode & Warna</th>
                      <th className="py-2.5 px-3">Nama Rute Backbone</th>
                      <th className="py-2.5 px-3">Jumlah Core</th>
                      <th className="py-2.5 px-3">Tipe Instalasi</th>
                      <th className="py-2.5 px-3">Panjang (km)</th>
                      <th className="py-2.5 px-3">Titik Koordinat</th>
                      <th className="py-2.5 px-3 text-right">Tindakan CRUD</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y font-normal ${isDarkMode ? "divide-slate-800/60" : "divide-slate-100"}`}>
                    {filteredRoutes.length === 0 ? (
                      <tr>
                        <td colSpan={7} className={`py-6 text-center italic text-[11px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
                          Tidak ada rute fiber optik yang cocok dengan filter.
                        </td>
                      </tr>
                    ) : (
                      filteredRoutes.map((r) => {
                        const isHighlighted = highlightedRouteId === r.id;
                        return (
                          <tr
                            key={r.id}
                            onClick={() => setHighlightedRouteId(r.id)}
                            className={`cursor-pointer transition-colors ${
                              isHighlighted
                                ? isDarkMode
                                ? "bg-cyan-950/40 border-l-2 border-l-cyan-400"
                                : "bg-cyan-50/70 border-l-2 border-l-cyan-600"
                              : isDarkMode
                              ? "hover:bg-slate-800/40"
                              : "hover:bg-slate-50"
                            }`}
                          >
                            <td className="py-2 px-3 flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0 shadow-sm"
                                style={{ backgroundColor: r.customColor || "#06b6d4" }}
                              />
                              <span
                                className={`font-mono font-medium text-[10px] px-1.5 py-0.5 rounded border ${
                                  isDarkMode
                                    ? "text-white bg-slate-800 border-slate-700"
                                    : "text-slate-800 bg-slate-100 border-slate-300"
                                }`}
                              >
                                {r.code}
                              </span>
                            </td>
                            <td className="py-2 px-3">
                              <p className={`font-medium text-[11px] leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>{r.name}</p>
                              <span className={`text-[9px] font-mono ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>ID: {r.id}</span>
                            </td>
                            <td className={`py-2 px-3 font-mono font-medium text-[11px] ${isDarkMode ? "text-cyan-300" : "text-cyan-700"}`}>
                              {r.fiberCount} Core
                            </td>
                            <td className="py-2 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-medium tracking-wide uppercase inline-flex items-center gap-1 border ${
                                  r.installationType === "underground"
                                    ? isDarkMode
                                      ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                                      : "bg-purple-100 text-purple-800 border-purple-300"
                                    : isDarkMode
                                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                                    : "bg-amber-100 text-amber-800 border-amber-300"
                                }`}
                              >
                                {r.installationType === "underground" ? "⛏️ Bawah Tanah" : "🗼 Kabel Udara"}
                              </span>
                            </td>
                            <td className={`py-2 px-3 font-mono text-[11px] ${isDarkMode ? "text-slate-200" : "text-slate-700"}`}>
                              {formatKm(r.geoLengthKm || 0)}
                            </td>
                            <td className={`py-2 px-3 font-mono text-[10px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                              {r.points?.length || 0} Titik
                            </td>
                            <td className="py-2 px-3 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRouteId(r.id);
                                  router.push(`/dashboard?route=${encodeURIComponent(r.id)}`);
                                }}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer border ${
                                  isDarkMode
                                    ? "bg-cyan-950/50 hover:bg-cyan-900 text-cyan-300 border-cyan-500/30"
                                    : "bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border-cyan-300"
                                }`}
                                title={`Buka rute ${r.code || r.name} di Peta FO Dashboard`}
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                                <span>Peta FO</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingRoute(r);
                                  setEditRouteName(r.name);
                                  setEditRouteCode(r.code);
                                  setEditRouteCores(r.fiberCount);
                                  setEditRouteInstallType(r.installationType || "aerial");
                                  setEditRouteColor(r.customColor || "#06b6d4");
                                  setEditRoutePoints(r.points || []);
                                }}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer border ${
                                  isDarkMode
                                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700"
                                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-300"
                                }`}
                                title="Edit Rute & Bentangan Peta"
                              >
                                <Edit2 className="w-2.5 h-2.5 text-cyan-500" />
                                <span>Edit</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingRoute(r);
                                }}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer border ${
                                  isDarkMode
                                    ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border-red-500/30"
                                    : "bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-900 border-red-200"
                                }`}
                                title="Hapus Rute"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                                <span>Hapus</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Add Route Modal with Interactive Leaflet Map Drawer */}
            {isAddRouteOpen && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-5xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-900 shadow-2xl"
                  }`}
                >
                  <div className={`flex items-center justify-between border-b pb-3 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
                        <Network className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className={`text-sm font-bold uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                          Tambah Rute Fiber Optik Baru (GIS Map Plotter)
                        </h3>
                        <p className={`text-[11px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          Klik langsung pada peta di sebelah kanan untuk menggambar bentangan kabel fiber optik
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsAddRouteOpen(false)}
                      className={`p-1 cursor-pointer transition-colors ${isDarkMode ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleCreateRoute} className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left: Metadata Inputs (5 cols) */}
                      <div className="lg:col-span-5 space-y-3.5">
                        <div>
                          <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                            Nama Rute Backbone <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={newRouteName}
                            onChange={(e) => setNewRouteName(e.target.value)}
                            placeholder="Contoh: Tambun - Cikarang Pusat"
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-none transition-colors ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500"
                                : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-cyan-600"
                            }`}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Kode Rute <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={newRouteCode}
                              onChange={(e) => setNewRouteCode(e.target.value)}
                              placeholder="BB-04"
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-cyan-600"
                              }`}
                            />
                          </div>
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>Jumlah Core</label>
                            <select
                              value={newRouteCores}
                              onChange={(e) => setNewRouteCores(parseInt(e.target.value))}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-cyan-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-cyan-600"
                              }`}
                            >
                              <option value={12}>12 Core</option>
                              <option value={24}>24 Core</option>
                              <option value={48}>48 Core</option>
                              <option value={96}>96 Core</option>
                              <option value={144}>144 Core</option>
                              <option value={288}>288 Core</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>Tipe Jalur Instalasi</label>
                          <select
                            value={newRouteInstallType}
                            onChange={(e) => setNewRouteInstallType(e.target.value as InstallationType)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-800 text-white focus:border-cyan-500"
                                : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-cyan-600"
                            }`}
                          >
                            <option value="aerial">Kabel Udara (Aerial Pole)</option>
                            <option value="underground">Kabel Bawah Tanah (Duct / Manhole)</option>
                          </select>
                        </div>

                        <div>
                          <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>Warna Garis Jalur Kabel</label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {PRESET_COLORS.map((c) => (
                              <button
                                type="button"
                                key={c}
                                onClick={() => setNewRouteColor(c)}
                                className={`w-6 h-6 rounded-lg border transition-transform cursor-pointer ${
                                  newRouteColor === c ? "scale-120 border-white ring-2 ring-cyan-400" : "border-slate-400/40"
                                }`}
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Calculated Distance Summary */}
                        <div
                          className={`p-3.5 rounded-xl border space-y-1.5 text-xs transition-colors ${
                            isDarkMode
                              ? "bg-slate-950/90 border-slate-800 text-slate-400"
                              : "bg-slate-50 border-slate-200 text-slate-700"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>Panjang Kabel Terhitung:</span>
                            <span className={`font-mono font-bold text-sm ${isDarkMode ? "text-cyan-300" : "text-cyan-700"}`}>
                              {formatKm(calculateGeoLength(newRoutePoints))}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Jumlah Titik Koordinat:</span>
                            <span className={`font-mono font-bold ${isDarkMode ? "text-purple-300" : "text-purple-700"}`}>
                              {newRoutePoints.length} Titik
                            </span>
                          </div>
                          <p className={`text-[10px] leading-tight pt-1 border-t ${isDarkMode ? "border-slate-800/80 text-slate-500" : "border-slate-200 text-slate-500"}`}>
                            💡 Klik pada peta di sebelah kanan untuk menambahkan titik koordinat bentangan kabel.
                          </p>
                        </div>

                        <div className="pt-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsAddRouteOpen(false)}
                            className={`px-4 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                              isDarkMode
                                ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                                : "border-slate-300 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Simpan Rute FO</span>
                          </button>
                        </div>
                      </div>

                      {/* Right: Interactive Drawing Map (7 cols) */}
                      <div className="lg:col-span-7">
                        <div className="text-xs font-semibold mb-2 flex items-center justify-between">
                          <span className={`flex items-center gap-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                            <MapPin className="w-3.5 h-3.5 text-cyan-500" />
                            Gambar Jalur Kabel pada Peta (Kab. Bekasi)
                          </span>
                          <span className={`text-[10px] font-mono ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                            {newRoutePoints.length >= 2 ? "✓ Valid" : "⚠️ Butuh minimal 2 titik"}
                          </span>
                        </div>

                        <AdminRouteDrawerMap
                          points={newRoutePoints}
                          onChangePoints={setNewRoutePoints}
                          color={newRouteColor}
                          installationType={newRouteInstallType}
                          height="440px"
                          isDarkMode={isDarkMode}
                        />
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Edit Route Modal with Interactive Leaflet Map */}
            {editingRoute && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-5xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-900 shadow-2xl"
                  }`}
                >
                  <div className={`flex items-center justify-between border-b pb-3 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
                        <Edit2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className={`text-sm font-bold uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                          Edit Data Rute & Bentangan Kabel FO
                        </h3>
                        <p className={`text-[11px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          Ubah informasi rute atau sesuaikan jalur kabel langsung pada peta
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setEditingRoute(null)}
                      className={`p-1 cursor-pointer transition-colors ${isDarkMode ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleUpdateRoute} className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left: Metadata Inputs (5 cols) */}
                      <div className="lg:col-span-5 space-y-3.5">
                        <div>
                          <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                            Nama Rute Backbone
                          </label>
                          <input
                            type="text"
                            required
                            value={editRouteName}
                            onChange={(e) => setEditRouteName(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-none transition-colors ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-800 text-white focus:border-cyan-500"
                                : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-cyan-600"
                            }`}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Kode Rute
                            </label>
                            <input
                              type="text"
                              required
                              value={editRouteCode}
                              onChange={(e) => setEditRouteCode(e.target.value)}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-cyan-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-cyan-600"
                              }`}
                            />
                          </div>
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Jumlah Core
                            </label>
                            <select
                              value={editRouteCores}
                              onChange={(e) => setEditRouteCores(parseInt(e.target.value))}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-cyan-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-cyan-600"
                              }`}
                            >
                              <option value={12}>12 Core</option>
                              <option value={24}>24 Core</option>
                              <option value={48}>48 Core</option>
                              <option value={96}>96 Core</option>
                              <option value={144}>144 Core</option>
                              <option value={288}>288 Core</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                            Tipe Jalur Instalasi
                          </label>
                          <select
                            value={editRouteInstallType}
                            onChange={(e) => setEditRouteInstallType(e.target.value as InstallationType)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-800 text-white focus:border-cyan-500"
                                : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-cyan-600"
                            }`}
                          >
                            <option value="aerial">Kabel Udara (Aerial Pole)</option>
                            <option value="underground">Kabel Bawah Tanah (Duct / Manhole)</option>
                          </select>
                        </div>

                        <div>
                          <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                            Warna Garis Jalur Kabel
                          </label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {PRESET_COLORS.map((c) => (
                              <button
                                type="button"
                                key={c}
                                onClick={() => setEditRouteColor(c)}
                                className={`w-6 h-6 rounded-lg border transition-transform cursor-pointer ${
                                  editRouteColor === c ? "scale-120 border-white ring-2 ring-cyan-400" : "border-slate-400/40"
                                }`}
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                        </div>

                        <div
                          className={`p-3.5 rounded-xl border space-y-1.5 text-xs transition-colors ${
                            isDarkMode
                              ? "bg-slate-950/90 border-slate-800 text-slate-400"
                              : "bg-slate-50 border-slate-200 text-slate-700"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>Panjang Jalur Terhitung:</span>
                            <span className={`font-mono font-bold text-sm ${isDarkMode ? "text-cyan-300" : "text-cyan-700"}`}>
                              {formatKm(calculateGeoLength(editRoutePoints))}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Jumlah Titik Koordinat:</span>
                            <span className={`font-mono font-bold ${isDarkMode ? "text-purple-300" : "text-purple-700"}`}>
                              {editRoutePoints.length} Titik
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingRoute(null)}
                            className={`px-4 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                              isDarkMode
                                ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                                : "border-slate-300 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Simpan Perubahan</span>
                          </button>
                        </div>
                      </div>

                      {/* Right: Interactive Drawing Map (7 cols) */}
                      <div className="lg:col-span-7">
                        <div className="text-xs font-semibold mb-2 flex items-center justify-between">
                          <span className={`flex items-center gap-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                            <MapPin className="w-3.5 h-3.5 text-cyan-500" />
                            Jalur Bentangan Kabel Rute {editRouteCode}
                          </span>
                          <span className={`text-[10px] font-mono ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                            Klik peta untuk menambah atau mengubah titik
                          </span>
                        </div>

                        <AdminRouteDrawerMap
                          points={editRoutePoints}
                          onChangePoints={setEditRoutePoints}
                          color={editRouteColor}
                          installationType={editRouteInstallType}
                          height="440px"
                          isDarkMode={isDarkMode}
                        />
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Delete Route Confirmation */}
            {deletingRoute && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-red-500/40 text-white"
                      : "bg-white border-red-300 text-slate-900 shadow-xl"
                  }`}
                >
                  <div className="w-12 h-12 mx-auto rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                    <Trash2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className={`text-sm font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                      Konfirmasi Hapus Rute
                    </h3>
                    <p className={`text-xs mt-1 leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                      Apakah Anda yakin ingin menghapus rute <span className={`font-semibold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{deletingRoute.name}</span>? Seluruh aset dan jalur kabel terkait akan terhapus.
                    </p>
                  </div>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      onClick={() => setDeletingRoute(null)}
                      className={`px-4 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        isDarkMode
                          ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                          : "border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleDeleteRoute}
                      className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-md cursor-pointer transition-colors"
                    >
                      Hapus Rute
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: ASSETS MANAGEMENT (CRUD ASET FO DENGAN PETA)       */}
        {/* ========================================================= */}
        {mainTab === "assets" && (
          <div className="space-y-6 animate-fade-in">
            {/* Header & Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
              <div
                className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800 text-white"
                    : "bg-white border-slate-200 shadow-sm text-slate-800"
                }`}
              >
                <span className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Total Aset FO
                </span>
                <p className={`text-lg sm:text-2xl font-bold mt-1 tracking-tight truncate ${isDarkMode ? "text-white" : "text-slate-900"}`}>{assets.length}</p>
                <span className={`text-[9px] sm:text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>Node di Jaringan</span>
              </div>
              <div
                className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? "text-amber-400" : "text-amber-600 font-semibold"}`}>
                  ODC & ODP
                </span>
                <p className={`text-lg sm:text-2xl font-bold mt-1 tracking-tight truncate ${isDarkMode ? "text-amber-300" : "text-amber-700"}`}>
                  {assets.filter((a) => a.type === "ODC" || a.type === "ODP").length}
                </p>
                <span className={`text-[9px] sm:text-[10px] ${isDarkMode ? "text-amber-400/70" : "text-amber-600"}`}>Kotak Distribusi</span>
              </div>
              <div
                className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? "text-cyan-400" : "text-cyan-600 font-semibold"}`}>
                  Joint Closure & Splice
                </span>
                <p className={`text-lg sm:text-2xl font-bold mt-1 tracking-tight truncate ${isDarkMode ? "text-cyan-300" : "text-cyan-700"}`}>
                  {assets.filter((a) => a.type === "Joint Closure" || a.type === "Repair Splice").length}
                </p>
                <span className={`text-[9px] sm:text-[10px] ${isDarkMode ? "text-cyan-400/70" : "text-cyan-600"}`}>Titik Sambungan</span>
              </div>
              <div
                className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? "text-purple-400" : "text-purple-600 font-semibold"}`}>
                  Cadangan Slack Kabel
                </span>
                <p className={`text-lg sm:text-2xl font-bold mt-1 tracking-tight truncate ${isDarkMode ? "text-purple-300" : "text-purple-700"}`}>
                  {assets.reduce((acc, a) => acc + (a.extraCableM || 0), 0)} m
                </p>
                <span className={`text-[9px] sm:text-[10px] ${isDarkMode ? "text-purple-400/70" : "text-purple-600"}`}>Total Slack Terdata</span>
              </div>
            </div>

            {/* Interactive GIS Overview Map */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                  <MapIcon className="w-4 h-4 text-amber-500" />
                  Sebaran Titik Aset Fiber pada Peta (ODC, ODP, Joint Closure)
                </span>
                <button
                  type="button"
                  onClick={() => setShowOverviewMap(!showOverviewMap)}
                  className={`text-[11px] flex items-center gap-1 cursor-pointer transition-colors ${
                    isDarkMode ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>{showOverviewMap ? "Sembunyikan Peta" : "Tampilkan Peta"}</span>
                  {showOverviewMap ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {showOverviewMap && (
                <AdminGISOverviewMap
                  routes={routes}
                  assets={assets}
                  selectedRouteId={assetRouteFilter !== "ALL" ? assetRouteFilter : null}
                  height="340px"
                  isDarkMode={isDarkMode}
                />
              )}
            </div>

            {/* Actions Bar */}
            <div
              className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 transition-all ${
                isDarkMode
                  ? "bg-slate-900/70 border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={assetSearch}
                    onChange={(e) => setAssetSearch(e.target.value)}
                    placeholder="Cari aset berdasarkan nama..."
                    className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-amber-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-amber-600"
                    }`}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={assetRouteFilter}
                    onChange={(e) => setAssetRouteFilter(e.target.value)}
                    className={`flex-1 sm:flex-initial px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 border-slate-800 text-white focus:border-amber-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                    }`}
                  >
                    <option value="ALL">Semua Rute</option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.code})
                      </option>
                    ))}
                  </select>
                  <select
                    value={assetTypeFilter}
                    onChange={(e) => setAssetTypeFilter(e.target.value)}
                    className={`flex-1 sm:flex-initial px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 border-slate-800 text-white focus:border-amber-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                    }`}
                  >
                    <option value="ALL">Semua Tipe Aset</option>
                    {ASSET_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                onClick={() => {
                  setNewAssetRouteId(routes[0]?.id || "");
                  setNewAssetName("");
                  setNewAssetSlack(0);
                  setNewAssetLat(-6.3685);
                  setNewAssetLng(107.1712);
                  setIsAddAssetOpen(true);
                }}
                className="w-full md:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-semibold text-xs tracking-wide shadow-md border border-amber-400/30 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
                id="btn-add-asset-modal"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Aset Baru (Pick Peta)</span>
              </button>
            </div>

            {/* Assets Table */}
            <div
              className={`border rounded-2xl overflow-hidden backdrop-blur-xl shadow-xl transition-all ${
                isDarkMode
                  ? "bg-slate-900/70 border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="overflow-x-auto">
                <table className={`w-full text-left text-[11px] ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                  <thead
                    className={`text-[10px] font-semibold uppercase tracking-wider border-b transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 text-slate-400 border-slate-800"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <tr>
                      <th className="py-2.5 px-3">Tipe Aset</th>
                      <th className="py-2.5 px-3">Nama Aset</th>
                      <th className="py-2.5 px-3">Rute Terkait</th>
                      <th className="py-2.5 px-3">Koordinat (Lat, Lng)</th>
                      <th className="py-2.5 px-3">Slack Kabel</th>
                      <th className="py-2.5 px-3">Jarak di Rute</th>
                      <th className="py-2.5 px-3 text-right">Tindakan CRUD</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y font-normal ${isDarkMode ? "divide-slate-800/60" : "divide-slate-100"}`}>
                    {filteredAssets.length === 0 ? (
                      <tr>
                        <td colSpan={7} className={`py-6 text-center italic text-[11px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
                          Tidak ada aset fiber yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredAssets.map((a) => {
                        const parentRoute = routes.find((r) => r.id === a.routeId);
                        return (
                          <tr
                            key={a.id}
                            className={`transition-colors ${
                              isDarkMode ? "hover:bg-slate-800/40" : "hover:bg-slate-50"
                            }`}
                          >
                            <td className="py-2 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-medium tracking-wide uppercase inline-flex items-center gap-1 border ${
                                  isDarkMode
                                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                                    : "bg-amber-100 text-amber-800 border-amber-300"
                                }`}
                              >
                                <Box className="w-2.5 h-2.5" />
                                {a.type}
                              </span>
                            </td>
                            <td className="py-2 px-3">
                              <p className={`font-medium text-[11px] leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>{a.name}</p>
                              <span className={`text-[9px] font-mono ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>ID: {a.id}</span>
                            </td>
                            <td className={`py-2 px-3 font-mono text-[11px] ${isDarkMode ? "text-cyan-300" : "text-cyan-700"}`}>
                              {parentRoute ? `${parentRoute.name} (${parentRoute.code})` : a.routeId}
                            </td>
                            <td className={`py-2 px-3 font-mono text-[10px] ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                              {a.lat.toFixed(5)}, {a.lng.toFixed(5)}
                            </td>
                            <td className={`py-2 px-3 font-mono text-[11px] ${isDarkMode ? "text-purple-300" : "text-purple-700 font-semibold"}`}>
                              +{a.extraCableM} m
                            </td>
                            <td className={`py-2 px-3 font-mono text-[10px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                              {formatKm(a.distanceAlongKm || 0)}
                            </td>
                            <td className="py-2 px-3 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={() => {
                                  setEditingAsset(a);
                                  setEditAssetName(a.name);
                                  setEditAssetType(a.type);
                                  setEditAssetRouteId(a.routeId);
                                  setEditAssetLat(a.lat);
                                  setEditAssetLng(a.lng);
                                  setEditAssetSlack(a.extraCableM);
                                }}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer border ${
                                  isDarkMode
                                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700"
                                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-300"
                                }`}
                                title="Edit Aset & Lokasi Peta"
                              >
                                <Edit2 className="w-2.5 h-2.5 text-amber-500" />
                                <span>Edit</span>
                              </button>
                              <button
                                onClick={() => setDeletingAsset(a)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer border ${
                                  isDarkMode
                                    ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border-red-500/30"
                                    : "bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-900 border-red-200"
                                }`}
                                title="Hapus Aset"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                                <span>Hapus</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Add Asset Modal with Interactive Map Coordinate Picker */}
            {isAddAssetOpen && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-900 shadow-2xl"
                  }`}
                >
                  <div className={`flex items-center justify-between border-b pb-3 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
                        <Box className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className={`text-sm font-bold uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                          Tambah Aset Fiber Baru (Map Picker)
                        </h3>
                        <p className={`text-[11px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          Klik langsung pada peta di sebelah kanan untuk menentukan koordinat lokasi aset
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsAddAssetOpen(false)}
                      className={`p-1 cursor-pointer transition-colors ${isDarkMode ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleCreateAsset} className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left: Metadata (5 cols) */}
                      <div className="lg:col-span-5 space-y-3.5">
                        <div>
                          <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                            Rute Induk
                          </label>
                          <select
                            value={newAssetRouteId}
                            onChange={(e) => setNewAssetRouteId(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                            }`}
                          >
                            {routes.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} ({r.code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Tipe Aset
                            </label>
                            <select
                              value={newAssetType}
                              onChange={(e) => setNewAssetType(e.target.value as AssetType)}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                              }`}
                            >
                              {ASSET_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Slack Kabel (meter)
                            </label>
                            <input
                              type="number"
                              value={newAssetSlack}
                              onChange={(e) => setNewAssetSlack(parseFloat(e.target.value) || 0)}
                              placeholder="0"
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                              }`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                            Nama Aset
                          </label>
                          <input
                            type="text"
                            required
                            value={newAssetName}
                            onChange={(e) => setNewAssetName(e.target.value)}
                            placeholder="Contoh: ODC-TBN-01"
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                            }`}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Latitude
                            </label>
                            <input
                              type="number"
                              step="any"
                              required
                              value={newAssetLat}
                              onChange={(e) => setNewAssetLat(parseFloat(e.target.value))}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                              }`}
                            />
                          </div>
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Longitude
                            </label>
                            <input
                              type="number"
                              step="any"
                              required
                              value={newAssetLng}
                              onChange={(e) => setNewAssetLng(parseFloat(e.target.value))}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                              }`}
                            />
                          </div>
                        </div>

                        <div className="pt-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsAddAssetOpen(false)}
                            className={`px-4 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                              isDarkMode
                                ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                                : "border-slate-300 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Simpan Aset</span>
                          </button>
                        </div>
                      </div>

                      {/* Right: Interactive Map Picker (7 cols) */}
                      <div className="lg:col-span-7">
                        <div className="text-xs font-semibold mb-2 flex items-center justify-between">
                          <span className={`flex items-center gap-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                            <MapPin className="w-3.5 h-3.5 text-amber-500" />
                            Klik Peta untuk Menentukan Letak Aset
                          </span>
                          <span className={`text-[10px] font-mono ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                            Lat: {newAssetLat.toFixed(4)}, Lng: {newAssetLng.toFixed(4)}
                          </span>
                        </div>

                        <AdminAssetPickerMap
                          route={routes.find((r) => r.id === newAssetRouteId) || routes[0] || null}
                          lat={newAssetLat}
                          lng={newAssetLng}
                          onPickCoordinate={(lat, lng) => {
                            setNewAssetLat(lat);
                            setNewAssetLng(lng);
                          }}
                          assetType={newAssetType}
                          assetName={newAssetName || "Aset Baru"}
                          height="320px"
                          isDarkMode={isDarkMode}
                        />
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Edit Asset Modal with Interactive Map Coordinate Picker */}
            {editingAsset && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-900 shadow-2xl"
                  }`}
                >
                  <div className={`flex items-center justify-between border-b pb-3 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
                        <Edit2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className={`text-sm font-bold uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                          Edit Data Aset & Lokasi Peta
                        </h3>
                        <p className={`text-[11px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                          Klik atau geser pin pada peta untuk mengubah koordinat aset
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setEditingAsset(null)}
                      className={`p-1 cursor-pointer transition-colors ${isDarkMode ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleUpdateAsset} className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left: Form Inputs (5 cols) */}
                      <div className="lg:col-span-5 space-y-3.5">
                        <div>
                          <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                            Rute Induk
                          </label>
                          <select
                            value={editAssetRouteId}
                            onChange={(e) => setEditAssetRouteId(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                            }`}
                          >
                            {routes.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} ({r.code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Tipe Aset
                            </label>
                            <select
                              value={editAssetType}
                              onChange={(e) => setEditAssetType(e.target.value as AssetType)}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                              }`}
                            >
                              {ASSET_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Slack Kabel (meter)
                            </label>
                            <input
                              type="number"
                              value={editAssetSlack}
                              onChange={(e) => setEditAssetSlack(parseFloat(e.target.value) || 0)}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                              }`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                            Nama Aset
                          </label>
                          <input
                            type="text"
                            required
                            value={editAssetName}
                            onChange={(e) => setEditAssetName(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                            }`}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Latitude
                            </label>
                            <input
                              type="number"
                              step="any"
                              required
                              value={editAssetLat}
                              onChange={(e) => setEditAssetLat(parseFloat(e.target.value))}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                              }`}
                            />
                          </div>
                          <div>
                            <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              Longitude
                            </label>
                            <input
                              type="number"
                              step="any"
                              required
                              value={editAssetLng}
                              onChange={(e) => setEditAssetLng(parseFloat(e.target.value))}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                                isDarkMode
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-amber-500"
                                  : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-amber-600"
                              }`}
                            />
                          </div>
                        </div>

                        <div className="pt-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingAsset(null)}
                            className={`px-4 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                              isDarkMode
                                ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                                : "border-slate-300 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Simpan Perubahan</span>
                          </button>
                        </div>
                      </div>

                      {/* Right: Map Picker (7 cols) */}
                      <div className="lg:col-span-7">
                        <div className="text-xs font-semibold mb-2 flex items-center justify-between">
                          <span className={`flex items-center gap-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                            <MapPin className="w-3.5 h-3.5 text-amber-500" />
                            Lokasi Aset pada Peta
                          </span>
                          <span className={`text-[10px] font-mono ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                            Geser pin atau klik peta untuk memindahkan
                          </span>
                        </div>

                        <AdminAssetPickerMap
                          route={routes.find((r) => r.id === editAssetRouteId) || routes[0] || null}
                          lat={editAssetLat}
                          lng={editAssetLng}
                          onPickCoordinate={(lat, lng) => {
                            setEditAssetLat(lat);
                            setEditAssetLng(lng);
                          }}
                          assetType={editAssetType}
                          assetName={editAssetName || "Aset"}
                          height="320px"
                          isDarkMode={isDarkMode}
                        />
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Delete Asset Confirmation */}
            {deletingAsset && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-red-500/40 text-white"
                      : "bg-white border-red-300 text-slate-900 shadow-xl"
                  }`}
                >
                  <div className="w-12 h-12 mx-auto rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                    <Trash2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className={`text-sm font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                      Konfirmasi Hapus Aset
                    </h3>
                    <p className={`text-xs mt-1 leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                      Apakah Anda yakin ingin menghapus aset <span className={`font-semibold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{deletingAsset.name}</span> ({deletingAsset.type})?
                    </p>
                  </div>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      onClick={() => setDeletingAsset(null)}
                      className={`px-4 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        isDarkMode
                          ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                          : "border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleDeleteAsset}
                      className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-md cursor-pointer transition-colors"
                    >
                      Hapus Aset
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 1: USERS MANAGEMENT (CRUD PENGGUNA)                   */}
        {/* ========================================================= */}
        {mainTab === "users" && (
          <div className="space-y-6 animate-fade-in">
            {/* Header & Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800 text-white"
                    : "bg-white border-slate-200 shadow-sm text-slate-800"
                }`}
              >
                <span className={`text-xs font-medium ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Total Akun
                </span>
                <p className={`text-2xl font-bold mt-1 ${isDarkMode ? "text-white" : "text-slate-900"}`}>{users.length}</p>
                <span className={`text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>Terdaftar di PostgreSQL</span>
              </div>
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-xs font-medium ${isDarkMode ? "text-purple-400" : "text-purple-600 font-semibold"}`}>
                  Super Admin
                </span>
                <p className={`text-2xl font-bold mt-1 ${isDarkMode ? "text-purple-300" : "text-purple-700"}`}>
                  {users.filter((u) => u.role === "SUPER ADMIN").length}
                </p>
                <span className={`text-[10px] ${isDarkMode ? "text-purple-400/70" : "text-purple-600"}`}>Hak Akses Penuh</span>
              </div>
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-xs font-medium ${isDarkMode ? "text-cyan-400" : "text-cyan-600 font-semibold"}`}>
                  Operator / User
                </span>
                <p className={`text-2xl font-bold mt-1 ${isDarkMode ? "text-cyan-300" : "text-cyan-700"}`}>
                  {users.filter((u) => u.role !== "SUPER ADMIN").length}
                </p>
                <span className={`text-[10px] ${isDarkMode ? "text-cyan-400/70" : "text-cyan-600"}`}>Read-Only GIS</span>
              </div>
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-xs font-medium ${isDarkMode ? "text-emerald-400" : "text-emerald-600 font-semibold"}`}>
                  Status Aktif
                </span>
                <p className={`text-2xl font-bold mt-1 ${isDarkMode ? "text-emerald-300" : "text-emerald-700"}`}>
                  {users.filter((u) => u.isActive).length}
                </p>
                <span className={`text-[10px] ${isDarkMode ? "text-emerald-400/70" : "text-emerald-600"}`}>Bisa Login Sistem</span>
              </div>
            </div>

            {/* Actions Bar */}
            <div
              className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 transition-all ${
                isDarkMode
                  ? "bg-slate-900/70 border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1 max-w-md">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Cari user berdasarkan nama atau email..."
                    className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                    }`}
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                    isDarkMode
                      ? "bg-slate-950/80 border-slate-800 text-white focus:border-purple-500"
                      : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                  }`}
                >
                  <option value="ALL">Semua Role</option>
                  <option value="SUPER ADMIN">Super Admin</option>
                  <option value="USER">User</option>
                </select>
              </div>

              <button
                onClick={() => setIsAddUserOpen(true)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs tracking-wide shadow-md border border-purple-400/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
                id="btn-add-user-modal"
              >
                <UserPlus className="w-4 h-4" />
                <span>Tambah Pengguna Baru</span>
              </button>
            </div>

            {/* Users Table */}
            <div
              className={`border rounded-2xl overflow-hidden backdrop-blur-xl shadow-xl transition-all ${
                isDarkMode
                  ? "bg-slate-900/70 border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="overflow-x-auto">
                <table className={`w-full text-left text-[11px] ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                  <thead
                    className={`text-[10px] font-semibold uppercase tracking-wider border-b transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 text-slate-400 border-slate-800"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <tr>
                      <th className="py-2.5 px-3">Nama & Identitas</th>
                      <th className="py-2.5 px-3">Email Login</th>
                      <th className="py-2.5 px-3">Hak Akses (Role)</th>
                      <th className="py-2.5 px-3">Status Akun</th>
                      <th className="py-2.5 px-3 text-right">Tindakan CRUD</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y font-normal ${isDarkMode ? "divide-slate-800/60" : "divide-slate-100"}`}>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={`py-6 text-center italic text-[11px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
                          Tidak ada data pengguna yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr
                          key={u.id}
                          className={`transition-colors ${
                            isDarkMode ? "hover:bg-slate-800/40" : "hover:bg-slate-50"
                          }`}
                        >
                          <td className="py-2 px-3 flex items-center gap-2">
                            <div
                              className={`w-6 h-6 rounded-full border flex items-center justify-center font-bold text-[10px] ${
                                isDarkMode
                                  ? "bg-gradient-to-br from-purple-500/20 to-indigo-500/20 border-purple-500/30 text-purple-300"
                                  : "bg-purple-100 border-purple-300 text-purple-800"
                              }`}
                            >
                              {u.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className={`font-medium text-[11px] leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>{u.name}</p>
                              <span className={`text-[9px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>ID #{u.id}</span>
                            </div>
                          </td>
                          <td className={`py-2 px-3 font-mono text-[10px] ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>{u.email}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-medium tracking-wide uppercase inline-flex items-center gap-1 border ${
                                u.role === "SUPER ADMIN"
                                  ? isDarkMode
                                    ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                                    : "bg-purple-100 text-purple-800 border-purple-300"
                                  : isDarkMode
                                  ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                                  : "bg-cyan-100 text-cyan-800 border-cyan-300"
                              }`}
                            >
                              {u.role === "SUPER ADMIN" ? "👑 SUPER ADMIN" : "👤 USER"}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-medium inline-flex items-center gap-1 border ${
                                u.isActive
                                  ? isDarkMode
                                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                                    : "bg-emerald-100 text-emerald-800 border-emerald-300"
                                  : isDarkMode
                                  ? "bg-red-500/20 text-red-300 border-red-500/40"
                                  : "bg-red-100 text-red-800 border-red-300"
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                              {u.isActive ? "Aktif" : "Nonaktif"}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => {
                                setEditingUser(u);
                                setEditUserName(u.name);
                                setEditUserRole(u.role);
                                setEditUserActive(u.isActive);
                                setEditUserPassword("");
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer border ${
                                isDarkMode
                                  ? "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700"
                                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-300"
                              }`}
                              title="Edit Data User"
                            >
                              <Edit2 className="w-2.5 h-2.5 text-cyan-500" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => setDeletingUser(u)}
                              disabled={u.email === user.email}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer border disabled:opacity-30 disabled:cursor-not-allowed ${
                                isDarkMode
                                  ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border-red-500/30"
                                  : "bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-900 border-red-200"
                              }`}
                              title={u.email === user.email ? "Tidak dapat menghapus akun Anda sendiri" : "Hapus User"}
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                              <span>Hapus</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Add User Modal */}
            {isAddUserOpen && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-900 shadow-2xl"
                  }`}
                >
                  <div className={`flex items-center justify-between border-b pb-3 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>
                    <h3 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-2 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                      <UserPlus className="w-4 h-4 text-purple-500" />
                      Tambah Pengguna Baru
                    </h3>
                    <button
                      onClick={() => setIsAddUserOpen(false)}
                      className={`cursor-pointer transition-colors ${isDarkMode ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleCreateUser} className="space-y-3.5">
                    <div>
                      <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        required
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Email Login
                      </label>
                      <input
                        type="email"
                        required
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        placeholder="operator@bekasifiber.id"
                        className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        placeholder="••••••••"
                        className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Hak Akses Role
                        </label>
                        <select
                          value={newUserRole}
                          onChange={(e) => setNewUserRole(e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950 border-slate-800 text-white focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                          }`}
                        >
                          <option value="USER">USER (Read-Only GIS)</option>
                          <option value="SUPER ADMIN">SUPER ADMIN (Full CRUD)</option>
                        </select>
                      </div>

                      <div>
                        <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Status Akun
                        </label>
                        <select
                          value={newUserActive ? "true" : "false"}
                          onChange={(e) => setNewUserActive(e.target.value === "true")}
                          className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950 border-slate-800 text-white focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                          }`}
                        >
                          <option value="true">Aktif</option>
                          <option value="false">Nonaktif</option>
                        </select>
                      </div>
                    </div>

                    <div className={`pt-3 border-t flex justify-end gap-2 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>
                      <button
                        type="button"
                        onClick={() => setIsAddUserOpen(false)}
                        className={`px-3 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          isDarkMode
                            ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                            : "border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={userActionLoading}
                        className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {userActionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        <span>Simpan User</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Edit User Modal */}
            {editingUser && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-900 shadow-2xl"
                  }`}
                >
                  <div className={`flex items-center justify-between border-b pb-3 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>
                    <h3 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-2 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                      <Edit2 className="w-4 h-4 text-cyan-500" />
                      Edit Data Pengguna
                    </h3>
                    <button
                      onClick={() => setEditingUser(null)}
                      className={`cursor-pointer transition-colors ${isDarkMode ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleUpdateUser} className="space-y-3.5">
                    <div>
                      <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        required
                        value={editUserName}
                        onChange={(e) => setEditUserName(e.target.value)}
                        className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950 border-slate-800 text-white focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Email Login
                      </label>
                      <input
                        type="email"
                        disabled
                        value={editingUser.email}
                        className={`w-full px-3 py-2 rounded-xl border text-xs cursor-not-allowed font-mono ${
                          isDarkMode
                            ? "bg-slate-950/50 border-slate-800/80 text-slate-500"
                            : "bg-slate-100 border-slate-200 text-slate-500"
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Ganti Password <span className={`text-[10px] font-normal ${isDarkMode ? "text-slate-500" : "text-slate-500"}`}>(Kosongkan bila tidak diubah)</span>
                      </label>
                      <input
                        type="password"
                        value={editUserPassword}
                        onChange={(e) => setEditUserPassword(e.target.value)}
                        placeholder="••••••••"
                        className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950 border-slate-800 text-white focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Hak Akses Role
                        </label>
                        <select
                          value={editUserRole}
                          onChange={(e) => setEditUserRole(e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950 border-slate-800 text-white focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                          }`}
                        >
                          <option value="USER">USER</option>
                          <option value="SUPER ADMIN">SUPER ADMIN</option>
                        </select>
                      </div>

                      <div>
                        <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Status Akun
                        </label>
                        <select
                          value={editUserActive ? "true" : "false"}
                          onChange={(e) => setEditUserActive(e.target.value === "true")}
                          className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950 border-slate-800 text-white focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                          }`}
                        >
                          <option value="true">Aktif</option>
                          <option value="false">Nonaktif</option>
                        </select>
                      </div>
                    </div>

                    <div className={`pt-3 border-t flex justify-end gap-2 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>
                      <button
                        type="button"
                        onClick={() => setEditingUser(null)}
                        className={`px-3 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          isDarkMode
                            ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                            : "border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={userActionLoading}
                        className="px-4 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {userActionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        <span>Simpan Perubahan</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingUser && (
              <div
                className={`fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto ${
                  isDarkMode ? "bg-black/75" : "bg-slate-900/40"
                } backdrop-blur-sm animate-fade-in`}
              >
                <div
                  className={`border rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl my-auto transition-all ${
                    isDarkMode
                      ? "bg-slate-900 border-red-500/40 text-white"
                      : "bg-white border-red-300 text-slate-900 shadow-xl"
                  }`}
                >
                  <div className="w-12 h-12 mx-auto rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                    <Trash2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className={`text-sm font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                      Konfirmasi Hapus Pengguna
                    </h3>
                    <p className={`text-xs mt-1 leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                      Apakah Anda yakin ingin menghapus akun <span className={`font-semibold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{deletingUser.name}</span> ({deletingUser.email})? Tindakan ini tidak dapat dibatalkan.
                    </p>
                  </div>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      onClick={() => setDeletingUser(null)}
                      className={`px-4 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        isDarkMode
                          ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                          : "border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleDeleteUser}
                      disabled={userActionLoading}
                      className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-md cursor-pointer transition-colors disabled:opacity-50"
                    >
                      Hapus Akun
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: AUDIT LOGS (LOG PENGEDITAN - SUPER ADMIN ONLY)      */}
        {/* ========================================================= */}
        {mainTab === "logs" && (
          <div className="space-y-6 animate-fade-in">
            {/* Header & Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800 text-white"
                    : "bg-white border-slate-200 shadow-sm text-slate-800"
                }`}
              >
                <span className={`text-xs font-medium ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Total Log Audit
                </span>
                <p className={`text-2xl font-bold mt-1 ${isDarkMode ? "text-white" : "text-slate-900"}`}>{editLogs.length}</p>
                <span className={`text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>Aktivitas Terdata</span>
              </div>
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-xs font-medium ${isDarkMode ? "text-emerald-400" : "text-emerald-600 font-semibold"}`}>
                  Penambahan (CREATE)
                </span>
                <p className={`text-2xl font-bold mt-1 ${isDarkMode ? "text-emerald-300" : "text-emerald-700"}`}>
                  {editLogs.filter((l) => l.action.includes("CREATE")).length}
                </p>
                <span className={`text-[10px] ${isDarkMode ? "text-emerald-400/70" : "text-emerald-600"}`}>Data Dibuat</span>
              </div>
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-xs font-medium ${isDarkMode ? "text-amber-400" : "text-amber-600 font-semibold"}`}>
                  Perubahan (UPDATE)
                </span>
                <p className={`text-2xl font-bold mt-1 ${isDarkMode ? "text-amber-300" : "text-amber-700"}`}>
                  {editLogs.filter((l) => l.action.includes("UPDATE") || l.action.includes("EDIT")).length}
                </p>
                <span className={`text-[10px] ${isDarkMode ? "text-amber-400/70" : "text-amber-600"}`}>Data Diedit</span>
              </div>
              <div
                className={`border rounded-2xl p-4 backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}
              >
                <span className={`text-xs font-medium ${isDarkMode ? "text-red-400" : "text-red-600 font-semibold"}`}>
                  Penghapusan (DELETE)
                </span>
                <p className={`text-2xl font-bold mt-1 ${isDarkMode ? "text-red-300" : "text-red-700"}`}>
                  {editLogs.filter((l) => l.action.includes("DELETE")).length}
                </p>
                <span className={`text-[10px] ${isDarkMode ? "text-red-400/70" : "text-red-600"}`}>Data Dihapus</span>
              </div>
            </div>

            {/* Info Security Callout */}
            <div
              className={`p-4 rounded-2xl border flex items-start gap-3 backdrop-blur-md transition-all ${
                isDarkMode
                  ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-200/90"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900 shadow-sm"
              }`}
            >
              <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <span className="font-bold">Keamanan & Audit Trail Terpusat:</span> Halaman riwayat log ini bersifat rahasia dan hanya dapat diakses oleh{" "}
                <span
                  className={`font-mono px-1 py-0.5 rounded font-semibold ${
                    isDarkMode ? "text-emerald-300 bg-emerald-500/20" : "text-emerald-800 bg-emerald-100"
                  }`}
                >
                  SUPER ADMIN
                </span>
                . Endpoint API <code className={`font-mono font-semibold ${isDarkMode ? "text-white" : "text-slate-900"}`}>/api/logs</code> menolak akses akun non-admin dengan status 403 Forbidden.
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div
              className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 transition-all ${
                isDarkMode
                  ? "bg-slate-900/70 border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1 max-w-md">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Cari pelaku, email, entitas, rincian..."
                    className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-emerald-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-600"
                    }`}
                  />
                </div>
                <select
                  value={logFilter}
                  onChange={(e) => setLogFilter(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                    isDarkMode
                      ? "bg-slate-950/80 border-slate-800 text-white focus:border-emerald-500"
                      : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-emerald-600"
                  }`}
                >
                  <option value="ALL">Semua Entitas</option>
                  <option value="ROUTE">Rute FO</option>
                  <option value="ASSET">Aset FO</option>
                  <option value="USER">Pengguna</option>
                  <option value="SETTINGS">Pengaturan / SEO</option>
                </select>
              </div>

              <button
                onClick={() => loadEditLogs()}
                disabled={isLogsLoading}
                className={`w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isDarkMode
                    ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 shadow-xs"
                }`}
                title="Muat ulang log"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isLogsLoading ? "animate-spin text-emerald-500" : ""}`} />
                <span>Refresh Log</span>
              </button>
            </div>

            {/* Audit Logs Table */}
            <div
              className={`border rounded-2xl overflow-hidden backdrop-blur-xl shadow-xl transition-all ${
                isDarkMode
                  ? "bg-slate-900/70 border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="overflow-x-auto">
                <table className={`w-full text-left text-[11px] ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                  <thead
                    className={`text-[10px] font-semibold uppercase tracking-wider border-b transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/80 text-slate-400 border-slate-800"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <tr>
                      <th className="py-2.5 px-3">Waktu & Tanggal</th>
                      <th className="py-2.5 px-3">Super Admin / Pelaku</th>
                      <th className="py-2.5 px-3">Entitas Terkait</th>
                      <th className="py-2.5 px-3">Aksi CRUD</th>
                      <th className="py-2.5 px-3">Rincian Perubahan (Diff)</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y font-normal ${isDarkMode ? "divide-slate-800/60" : "divide-slate-100"}`}>
                    {filteredAuditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={`py-6 text-center italic text-[11px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
                          {isLogsLoading ? "Memuat riwayat log..." : "Tidak ada log audit yang cocok dengan filter."}
                        </td>
                      </tr>
                    ) : (
                      filteredAuditLogs.map((log) => {
                        const ts = formatLogTimestamp(log.createdAt);
                        const isCreate = log.action.includes("CREATE");
                        const isDelete = log.action.includes("DELETE");
                        return (
                          <tr
                            key={log.id}
                            className={`transition-colors ${
                              isDarkMode ? "hover:bg-slate-800/40" : "hover:bg-slate-50"
                            }`}
                          >
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span className={`font-medium text-[11px] block ${isDarkMode ? "text-white" : "text-slate-900"}`}>{ts.relative}</span>
                              <span className={`text-[9px] font-mono ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
                                {ts.exact} WIB · {ts.full}
                              </span>
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-2">
                                <div
                                  className={`w-6 h-6 rounded-full border flex items-center justify-center font-bold text-[9px] ${
                                    isDarkMode
                                      ? "bg-purple-500/20 border-purple-500/30 text-purple-300"
                                      : "bg-purple-100 border-purple-300 text-purple-800"
                                  }`}
                                >
                                  {log.userName.slice(0, 2).toUpperCase() || "SA"}
                                </div>
                                <div>
                                  <p className={`font-medium text-[11px] leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>{log.userName}</p>
                                  <p className={`text-[9px] font-mono ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>{log.userEmail}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-medium uppercase mr-1.5 border ${
                                  isDarkMode
                                    ? "bg-slate-800 text-slate-300 border-slate-700"
                                    : "bg-slate-100 text-slate-800 border-slate-300"
                                }`}
                              >
                                {log.entityType}
                              </span>
                              <span className={`font-medium text-[11px] ${isDarkMode ? "text-white" : "text-slate-900"}`}>{log.entityName}</span>
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-medium tracking-wide uppercase inline-flex items-center gap-1 border ${
                                  isCreate
                                    ? isDarkMode
                                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                                      : "bg-emerald-100 text-emerald-800 border-emerald-300"
                                    : isDelete
                                    ? isDarkMode
                                      ? "bg-red-500/20 text-red-300 border-red-500/40"
                                      : "bg-red-100 text-red-800 border-red-300"
                                    : isDarkMode
                                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                                    : "bg-amber-100 text-amber-800 border-amber-300"
                                }`}
                              >
                                {isCreate ? "TAMBAH" : isDelete ? "HAPUS" : "EDIT"}
                              </span>
                            </td>
                            <td className={`py-2 px-3 leading-relaxed font-mono text-[10px] ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                              {log.details || "-"}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: SYSTEM BRANDING & SEO ENGINE                       */}
        {/* ========================================================= */}
        {mainTab === "settings" && (
          <div className="space-y-6 animate-fade-in">
            {/* Top Score & Templates Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div
                className={`lg:col-span-7 border rounded-2xl p-6 backdrop-blur-xl flex flex-col justify-between shadow-xl relative overflow-hidden transition-all ${
                  isDarkMode
                    ? "bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-purple-950/30 border-slate-800/80 text-white"
                    : "bg-gradient-to-br from-white via-purple-50/40 to-indigo-50/50 border-purple-200/80 text-slate-800 shadow-md"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${
                        isDarkMode
                          ? "bg-purple-500/20 text-purple-300 border-purple-500/30"
                          : "bg-purple-100 text-purple-700 border-purple-300"
                      }`}
                    >
                      Global Brand & SEO
                    </span>
                    <span className={`text-xs font-mono ${isDarkMode ? "text-slate-500" : "text-purple-600/70"}`}>
                      v2.5 High-Tech UI
                    </span>
                  </div>
                  <h2 className={`text-2xl font-extrabold tracking-tight leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                    Konfigurasi Identitas Brand & SEO Google
                  </h2>
                  <p className={`text-xs mt-2 max-w-xl leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                    Atur nama resmi aplikasi, logo transparansi tinggi, metadata mesin pencari Google, dan kartu sosial OpenGraph secara langsung dengan pratinjau simulator real-time.
                  </p>
                </div>

                <div className={`mt-6 pt-5 border-t ${isDarkMode ? "border-slate-800/80" : "border-slate-200"}`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                      <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                      Template Siap Pakai (1-Klik)
                    </span>
                    <button
                      type="button"
                      onClick={handleAutoSuggestSEO}
                      className={`text-[11px] font-semibold px-2 py-1 rounded-md border transition-all flex items-center gap-1 cursor-pointer ${
                        isDarkMode
                          ? "text-purple-300 hover:text-white hover:bg-purple-500/20 border-purple-500/30"
                          : "text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 border-purple-200"
                      }`}
                    >
                      <Sparkles className="w-3 h-3 text-purple-500" />
                      Auto-Suggest SEO
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => applyPreset("kab_bekasi")}
                      className={`p-2.5 rounded-xl border text-left transition-all group cursor-pointer ${
                        isDarkMode
                          ? "bg-slate-950/70 hover:bg-purple-950/40 border-slate-800 hover:border-purple-500/40"
                          : "bg-white hover:bg-purple-50/80 border-slate-200 hover:border-purple-300 shadow-sm"
                      }`}
                    >
                      <div className="text-base mb-1">🏛️</div>
                      <div className={`text-xs font-bold transition-colors ${isDarkMode ? "text-white group-hover:text-purple-300" : "text-slate-900 group-hover:text-purple-700"}`}>
                        Kab. Bekasi
                      </div>
                      <div className={`text-[10px] truncate ${isDarkMode ? "text-slate-500" : "text-slate-500"}`}>Resmi Diskominfo</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset("enterprise_fiber")}
                      className={`p-2.5 rounded-xl border text-left transition-all group cursor-pointer ${
                        isDarkMode
                          ? "bg-slate-950/70 hover:bg-purple-950/40 border-slate-800 hover:border-purple-500/40"
                          : "bg-white hover:bg-purple-50/80 border-slate-200 hover:border-purple-300 shadow-sm"
                      }`}
                    >
                      <div className="text-base mb-1">⚡</div>
                      <div className={`text-xs font-bold transition-colors ${isDarkMode ? "text-white group-hover:text-purple-300" : "text-slate-900 group-hover:text-purple-700"}`}>
                        Enterprise
                      </div>
                      <div className={`text-[10px] truncate ${isDarkMode ? "text-slate-500" : "text-slate-500"}`}>Carrier Grade</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset("smart_city")}
                      className={`p-2.5 rounded-xl border text-left transition-all group cursor-pointer ${
                        isDarkMode
                          ? "bg-slate-950/70 hover:bg-purple-950/40 border-slate-800 hover:border-purple-500/40"
                          : "bg-white hover:bg-purple-50/80 border-slate-200 hover:border-purple-300 shadow-sm"
                      }`}
                    >
                      <div className="text-base mb-1">🏙️</div>
                      <div className={`text-xs font-bold transition-colors ${isDarkMode ? "text-white group-hover:text-purple-300" : "text-slate-900 group-hover:text-purple-700"}`}>
                        Smart City
                      </div>
                      <div className={`text-[10px] truncate ${isDarkMode ? "text-slate-500" : "text-slate-500"}`}>Digital Twin</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset("private_stealth")}
                      className={`p-2.5 rounded-xl border text-left transition-all group cursor-pointer ${
                        isDarkMode
                          ? "bg-slate-950/70 hover:bg-purple-950/40 border-slate-800 hover:border-purple-500/40"
                          : "bg-white hover:bg-purple-50/80 border-slate-200 hover:border-purple-300 shadow-sm"
                      }`}
                    >
                      <div className="text-base mb-1">🛡️</div>
                      <div className={`text-xs font-bold transition-colors ${isDarkMode ? "text-white group-hover:text-purple-300" : "text-slate-900 group-hover:text-purple-700"}`}>
                        Stealth Privat
                      </div>
                      <div className={`text-[10px] truncate ${isDarkMode ? "text-slate-500" : "text-slate-500"}`}>No-Index Bot</div>
                    </button>
                  </div>
                </div>
              </div>

              {/* SEO Score Gauge */}
              <div
                className={`lg:col-span-5 border rounded-2xl p-6 backdrop-blur-xl flex flex-col justify-between shadow-xl transition-all ${
                  isDarkMode
                    ? "bg-gradient-to-br from-slate-900/90 to-slate-950 border-slate-800/80 text-white"
                    : "bg-white border-slate-200 text-slate-800 shadow-md"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                      SEO Health Score
                    </span>
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                        seoAudit.score >= 80
                          ? isDarkMode
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-300"
                          : seoAudit.score >= 50
                          ? isDarkMode
                            ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                            : "bg-amber-50 text-amber-700 border border-amber-300"
                          : isDarkMode
                          ? "bg-red-500/15 text-red-400 border border-red-500/30"
                          : "bg-red-50 text-red-700 border border-red-300"
                      }`}
                    >
                      {seoAudit.score >= 80 ? "SANGAT OPTIMAL" : seoAudit.score >= 50 ? "CUKUP BAIK" : "PERLU OPTIMASI"}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 mb-4">
                    <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                        <path
                          className={isDarkMode ? "text-slate-800" : "text-slate-200"}
                          strokeWidth="3.8"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                        <path
                          className={`transition-all duration-700 ease-out ${
                            seoAudit.score >= 80 ? "text-emerald-500" : seoAudit.score >= 50 ? "text-amber-500" : "text-red-500"
                          }`}
                          strokeDasharray={`${seoAudit.score}, 100`}
                          strokeWidth="3.8"
                          strokeLinecap="round"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                      </svg>
                      <div className="absolute text-center">
                        <span className={`text-xl font-extrabold font-mono ${isDarkMode ? "text-white" : "text-slate-900"}`}>{seoAudit.score}</span>
                        <span className={`text-[10px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>%</span>
                      </div>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className={`font-semibold ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
                        {seoAudit.score >= 90 ? "Konfigurasi sempurna! Siap terindeks secara maksimal." : "Lengkapi parameter yang belum selesai untuk hasil terbaik."}
                      </p>
                    </div>
                  </div>

                  <div className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t ${isDarkMode ? "border-slate-800/80" : "border-slate-200"}`}>
                    {seoAudit.checks.map((check) => (
                      <div
                        key={check.id}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] ${
                          check.passed
                            ? isDarkMode
                              ? "text-emerald-300 bg-emerald-500/10"
                              : "text-emerald-800 bg-emerald-50 border border-emerald-200/60"
                            : isDarkMode
                            ? "text-slate-400 bg-slate-900/50"
                            : "text-slate-600 bg-slate-100 border border-slate-200"
                        }`}
                      >
                        {check.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <div className={`w-3.5 h-3.5 rounded-full border shrink-0 ${isDarkMode ? "border-slate-600" : "border-slate-400"}`} />
                        )}
                        <span className="truncate">{check.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Two Column: Form Controls Left, Live Simulator Right */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Form Controls (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                <div
                  className={`flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-2xl border backdrop-blur-md overflow-x-auto scrollbar-none transition-all ${
                    isDarkMode
                      ? "bg-slate-900/90 border-slate-800 shadow-md"
                      : "bg-white border-slate-200 shadow-sm"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSettingsTab("branding")}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                      settingsTab === "branding"
                        ? isDarkMode
                          ? "bg-purple-600/30 text-white border border-purple-500/50 shadow-md"
                          : "bg-purple-600 text-white border border-purple-600 shadow-md"
                        : isDarkMode
                        ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Sliders className="w-4 h-4 text-purple-400" />
                    <span>Identitas & Brand</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsTab("seo")}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                      settingsTab === "seo"
                        ? isDarkMode
                          ? "bg-purple-600/30 text-white border border-purple-500/50 shadow-md"
                          : "bg-purple-600 text-white border border-purple-600 shadow-md"
                        : isDarkMode
                        ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Search className="w-4 h-4 text-amber-400" />
                    <span>Google SEO & Meta</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsTab("social")}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                      settingsTab === "social"
                        ? isDarkMode
                          ? "bg-purple-600/30 text-white border border-purple-500/50 shadow-md"
                          : "bg-purple-600 text-white border border-purple-600 shadow-md"
                        : isDarkMode
                        ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Share2 className="w-4 h-4 text-cyan-400" />
                    <span>OpenGraph (Sosmed)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsTab("contact")}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                      settingsTab === "contact"
                        ? isDarkMode
                          ? "bg-purple-600/30 text-white border border-purple-500/50 shadow-md"
                          : "bg-purple-600 text-white border border-purple-600 shadow-md"
                        : isDarkMode
                        ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <PhoneCall className="w-4 h-4 text-emerald-400" />
                    <span>Kontak & Hotline</span>
                  </button>
                </div>

                {/* SubTab 1: Brand */}
                {settingsTab === "branding" && (
                  <div
                    className={`border rounded-2xl p-6 backdrop-blur-xl space-y-4 shadow-xl animate-fade-in transition-all ${
                      isDarkMode
                        ? "bg-slate-900/70 border-slate-800"
                        : "bg-white border-slate-200 shadow-md text-slate-800"
                    }`}
                  >
                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Nama Resmi Aplikasi (Brand Name) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={settings.appName}
                        onChange={(e) => handleSettingsChange("appName", e.target.value)}
                        placeholder="Contoh: FiberOps - BEKASI FIBER"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Slogan / Tagline Aplikasi
                      </label>
                      <input
                        type="text"
                        value={settings.appTagline}
                        onChange={(e) => handleSettingsChange("appTagline", e.target.value)}
                        placeholder="NOC Command Center & GIS Fiber Mapping"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        URL Logo Resmi
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={settings.appLogoUrl}
                          onChange={(e) => handleSettingsChange("appLogoUrl", e.target.value)}
                          className={`flex-1 px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950/80 border-slate-800 text-white focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                          }`}
                        />
                        <div
                          className={`w-11 h-11 rounded-xl border flex items-center justify-center overflow-hidden shrink-0 p-1 ${
                            isDarkMode ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                          }`}
                        >
                          {settings.appLogoUrl ? (
                            <img src={settings.appLogoUrl} alt="Logo" className="w-full h-full object-contain" />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Teks Hak Cipta & Footer
                      </label>
                      <input
                        type="text"
                        value={settings.footerText}
                        onChange={(e) => handleSettingsChange("footerText", e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>
                  </div>
                )}

                {/* SubTab 2: SEO */}
                {settingsTab === "seo" && (
                  <div
                    className={`border rounded-2xl p-6 backdrop-blur-xl space-y-4 shadow-xl animate-fade-in transition-all ${
                      isDarkMode
                        ? "bg-slate-900/70 border-slate-800"
                        : "bg-white border-slate-200 shadow-md text-slate-800"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className={`text-xs font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Meta Title (SERP Google)
                        </label>
                        <span className={`text-[10px] font-mono ${isDarkMode ? "text-purple-300" : "text-purple-700 font-semibold"}`}>
                          {settings.metaTitle.length}/60 karakter
                        </span>
                      </div>
                      <input
                        type="text"
                        value={settings.metaTitle}
                        onChange={(e) => handleSettingsChange("metaTitle", e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className={`text-xs font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Meta Description
                        </label>
                        <span className={`text-[10px] font-mono ${isDarkMode ? "text-purple-300" : "text-purple-700 font-semibold"}`}>
                          {settings.metaDescription.length}/160 karakter
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={settings.metaDescription}
                        onChange={(e) => handleSettingsChange("metaDescription", e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none resize-none leading-relaxed transition-colors ${
                          isDarkMode
                            ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        Meta Keywords (Kata Kunci SEO)
                      </label>
                      <div
                        className={`flex flex-wrap gap-1.5 mb-2.5 p-2 rounded-xl border min-h-[46px] items-center transition-colors ${
                          isDarkMode
                            ? "bg-slate-950/80 border-slate-800"
                            : "bg-slate-50 border-slate-300"
                        }`}
                      >
                        {keywordsList.length === 0 ? (
                          <span className={`text-xs italic px-1 ${isDarkMode ? "text-slate-600" : "text-slate-400"}`}>
                            Ketik kata kunci dan tekan Enter.
                          </span>
                        ) : (
                          keywordsList.map((tag) => (
                            <span
                              key={tag}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                                isDarkMode
                                  ? "bg-purple-500/15 border-purple-500/30 text-purple-200"
                                  : "bg-purple-100 border-purple-300 text-purple-800"
                              }`}
                            >
                              <Tag className="w-3 h-3 text-purple-500" />
                              <span>{tag}</span>
                              <button type="button" onClick={() => removeKeyword(tag)} className="hover:text-red-500 ml-0.5 cursor-pointer">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                      <div className="flex gap-2 mb-2">
                        <input
                          type="text"
                          value={keywordInput}
                          onChange={(e) => setKeywordInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === ",") {
                              e.preventDefault();
                              addKeyword(keywordInput);
                            }
                          }}
                          placeholder="Ketik kata kunci dan tekan Enter..."
                          className={`flex-1 px-3.5 py-2 rounded-xl border text-xs focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => addKeyword(keywordInput)}
                          className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                            isDarkMode
                              ? "bg-purple-600/30 hover:bg-purple-600/50 border-purple-500/40 text-purple-200"
                              : "bg-purple-600 hover:bg-purple-700 border-purple-600 text-white shadow-sm"
                          }`}
                        >
                          + Tambah
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Canonical URL
                        </label>
                        <input
                          type="url"
                          value={settings.canonicalUrl}
                          onChange={(e) => handleSettingsChange("canonicalUrl", e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950/80 border-slate-800 text-white focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                          }`}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Robots Directive
                        </label>
                        <select
                          value={settings.robots}
                          onChange={(e) => handleSettingsChange("robots", e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950/80 border-slate-800 text-white focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                          }`}
                        >
                          <option value="index, follow">index, follow (Publik & Terindeks)</option>
                          <option value="noindex, follow">noindex, follow (Sembunyi dari Google)</option>
                          <option value="noindex, nofollow">noindex, nofollow (Privat Total)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* SubTab 3: Social */}
                {settingsTab === "social" && (
                  <div
                    className={`border rounded-2xl p-6 backdrop-blur-xl space-y-4 shadow-xl animate-fade-in transition-all ${
                      isDarkMode
                        ? "bg-slate-900/70 border-slate-800"
                        : "bg-white border-slate-200 shadow-md text-slate-800"
                    }`}
                  >
                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        OpenGraph Title
                      </label>
                      <input
                        type="text"
                        value={settings.ogTitle}
                        onChange={(e) => handleSettingsChange("ogTitle", e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none transition-colors ${
                          isDarkMode
                            ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>
                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        OpenGraph Description
                      </label>
                      <textarea
                        rows={2}
                        value={settings.ogDescription}
                        onChange={(e) => handleSettingsChange("ogDescription", e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none resize-none leading-relaxed transition-colors ${
                          isDarkMode
                            ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                        }`}
                      />
                    </div>
                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                        URL Banner Gambar Sosial (1200 x 630 px)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={settings.ogImageUrl}
                          onChange={(e) => handleSettingsChange("ogImageUrl", e.target.value)}
                          className={`flex-1 px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950/80 border-slate-800 text-white focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-purple-600"
                          }`}
                        />
                        <div
                          className={`w-12 h-10 rounded-xl border flex items-center justify-center overflow-hidden shrink-0 ${
                            isDarkMode ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                          }`}
                        >
                          {settings.ogImageUrl ? (
                            <img src={settings.ogImageUrl} alt="OG" className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SubTab 4: Contact */}
                {settingsTab === "contact" && (
                  <div
                    className={`border rounded-2xl p-6 backdrop-blur-xl space-y-4 shadow-xl animate-fade-in transition-all ${
                      isDarkMode
                        ? "bg-slate-900/70 border-slate-800"
                        : "bg-white border-slate-200 shadow-md text-slate-800"
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Email Dispatcher NOC
                        </label>
                        <input
                          type="email"
                          value={settings.contactEmail}
                          onChange={(e) => handleSettingsChange("contactEmail", e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                          }`}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Hotline Reaksi Cepat
                        </label>
                        <input
                          type="text"
                          value={settings.contactHotline}
                          onChange={(e) => handleSettingsChange("contactHotline", e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono focus:outline-none transition-colors ${
                            isDarkMode
                              ? "bg-slate-950/80 border-slate-800 text-white placeholder-slate-500 focus:border-purple-500"
                              : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Save Settings Action Button */}
                <div
                  className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                    isDarkMode
                      ? "bg-purple-950/20 border-purple-500/30"
                      : "bg-purple-50 border-purple-200 shadow-sm"
                  }`}
                >
                  <div className={`text-xs ${isDarkMode ? "text-purple-300" : "text-purple-800 font-medium"}`}>
                    {hasUnsavedSettings ? "Perubahan belum disimpan ke database." : "Semua pengaturan tersinkronisasi."}
                  </div>
                  <button
                    onClick={handleSaveSettings}
                    disabled={isSavingSettings}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSettings ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Simpan Pengaturan Brand & SEO</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Live Multi-Platform Simulator Studio (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="sticky top-20 space-y-4">
                  <div
                    className={`border rounded-2xl p-2 backdrop-blur-xl shadow-lg transition-all ${
                      isDarkMode
                        ? "bg-slate-900/80 border-slate-800"
                        : "bg-white border-slate-200 shadow-sm"
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between pb-2 mb-2 border-b px-2 pt-1 ${
                        isDarkMode ? "border-slate-800/80" : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Eye className="w-4 h-4 text-purple-500" />
                        <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                          Live Simulator Studio
                        </span>
                      </div>
                      <span className="text-[10px] text-emerald-500 font-mono flex items-center gap-1 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Realtime
                      </span>
                    </div>

                    <div
                      className={`grid grid-cols-4 gap-1 p-0.5 rounded-xl border ${
                        isDarkMode
                          ? "bg-slate-950/70 border-slate-800/80"
                          : "bg-slate-100 border-slate-200"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewPlatform("google")}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          previewPlatform === "google"
                            ? isDarkMode
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : "bg-amber-500 text-white shadow-sm border border-amber-600"
                            : isDarkMode
                            ? "text-slate-400 hover:text-slate-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Google</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewPlatform("whatsapp")}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          previewPlatform === "whatsapp"
                            ? isDarkMode
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              : "bg-emerald-600 text-white shadow-sm border border-emerald-700"
                            : isDarkMode
                            ? "text-slate-400 hover:text-slate-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewPlatform("header")}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          previewPlatform === "header"
                            ? isDarkMode
                              ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                              : "bg-purple-600 text-white shadow-sm border border-purple-700"
                            : isDarkMode
                            ? "text-slate-400 hover:text-slate-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Brand UI</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewPlatform("code")}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          previewPlatform === "code"
                            ? isDarkMode
                              ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                              : "bg-cyan-600 text-white shadow-sm border border-cyan-700"
                            : isDarkMode
                            ? "text-slate-400 hover:text-slate-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <FileCode2 className="w-3.5 h-3.5" />
                        <span>HTML</span>
                      </button>
                    </div>
                  </div>

                  {/* Simulator views */}
                  {previewPlatform === "google" && (
                    <div
                      className={`border rounded-2xl p-4 backdrop-blur-xl shadow-xl space-y-3 animate-fade-in transition-all ${
                        isDarkMode
                          ? "bg-slate-900/70 border-slate-800"
                          : "bg-white border-slate-200 shadow-md text-slate-800"
                      }`}
                    >
                      <div className={`flex items-center justify-between text-xs ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                        <span className={`font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                          Hasil Pencarian Google (SERP)
                        </span>
                        <div
                          className={`inline-flex rounded-lg border p-0.5 ${
                            isDarkMode
                              ? "border-slate-800 bg-slate-950"
                              : "border-slate-300 bg-slate-100"
                          }`}
                        >
                          <button
                            onClick={() => setGoogleDevice("desktop")}
                            className={`p-1 rounded cursor-pointer ${
                              googleDevice === "desktop"
                                ? isDarkMode
                                  ? "bg-slate-800 text-white"
                                  : "bg-white text-slate-900 shadow-xs"
                                : "text-slate-500"
                            }`}
                          >
                            <Monitor className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setGoogleDevice("mobile")}
                            className={`p-1 rounded cursor-pointer ${
                              googleDevice === "mobile"
                                ? isDarkMode
                                  ? "bg-slate-800 text-white"
                                  : "bg-white text-slate-900 shadow-xs"
                                : "text-slate-500"
                            }`}
                          >
                            <Smartphone className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div
                        className={`rounded-xl p-4 text-xs font-sans shadow-md border space-y-1.5 transition-colors ${
                          isDarkMode
                            ? "bg-[#202124] text-[#bdc1c6] border-slate-800/80"
                            : "bg-white text-[#4d5156] border-slate-200 shadow-sm"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-4 h-4 rounded-full flex items-center justify-center overflow-hidden shrink-0 ${
                              isDarkMode ? "bg-slate-700" : "bg-slate-100 border border-slate-200"
                            }`}
                          >
                            {settings.appLogoUrl ? (
                              <img src={settings.appLogoUrl} alt="Favicon" className="w-3.5 h-3.5 object-contain" />
                            ) : (
                              <Globe className="w-3 h-3 text-slate-400" />
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className={`text-[11px] font-medium leading-none truncate ${isDarkMode ? "text-[#dadce0]" : "text-[#202124]"}`}>
                              {settings.appName}
                            </span>
                            <span className={`text-[10px] leading-none mt-0.5 font-mono truncate ${isDarkMode ? "text-[#9aa0a6]" : "text-[#006621]"}`}>
                              {settings.canonicalUrl}
                            </span>
                          </div>
                        </div>
                        <div
                          className={`text-sm font-semibold hover:underline cursor-pointer leading-snug pt-1 line-clamp-2 ${
                            isDarkMode ? "text-[#8ab4f8]" : "text-[#1a0dab]"
                          }`}
                        >
                          {settings.metaTitle}
                        </div>
                        <p className={`text-xs leading-relaxed line-clamp-3 ${isDarkMode ? "text-[#bdc1c6]" : "text-[#4d5156]"}`}>
                          {settings.metaDescription}
                        </p>
                      </div>
                    </div>
                  )}

                  {previewPlatform === "whatsapp" && (
                    <div
                      className={`border rounded-2xl p-4 backdrop-blur-xl shadow-xl space-y-3 animate-fade-in transition-all ${
                        isDarkMode
                          ? "bg-slate-900/70 border-slate-800"
                          : "bg-white border-slate-200 shadow-md text-slate-800"
                      }`}
                    >
                      <div className={`text-xs font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                        Pratinjau Berbagi Pesan (WhatsApp)
                      </div>
                      <div
                        className={`p-3 rounded-2xl border max-w-sm ml-auto space-y-2 shadow-lg transition-colors ${
                          isDarkMode
                            ? "bg-[#0b141a] border-slate-800"
                            : "bg-[#efeae2] border-slate-300"
                        }`}
                      >
                        <div
                          className={`rounded-xl overflow-hidden border transition-colors ${
                            isDarkMode
                              ? "bg-[#1f2c34] border-slate-700/60 text-slate-200"
                              : "bg-white border-slate-200 text-slate-800 shadow-md"
                          }`}
                        >
                          <div className={`h-32 relative overflow-hidden flex items-center justify-center ${isDarkMode ? "bg-slate-900" : "bg-slate-100"}`}>
                            {settings.ogImageUrl ? (
                              <img src={settings.ogImageUrl} alt="Banner" className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon className="w-7 h-7 text-slate-400" />
                            )}
                          </div>
                          <div className="p-2.5 space-y-1">
                            <div className={`text-[10px] uppercase font-mono truncate ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                              {settings.canonicalUrl}
                            </div>
                            <div className={`text-xs font-bold line-clamp-1 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                              {settings.ogTitle || settings.metaTitle}
                            </div>
                            <p className={`text-[11px] line-clamp-2 ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                              {settings.ogDescription || settings.metaDescription}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewPlatform === "header" && (
                    <div
                      className={`border rounded-2xl p-4 backdrop-blur-xl shadow-xl space-y-3 animate-fade-in transition-all ${
                        isDarkMode
                          ? "bg-slate-900/70 border-slate-800"
                          : "bg-white border-slate-200 shadow-md text-slate-800"
                      }`}
                    >
                      <div className={`text-xs font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                        Pratinjau Header & Sidebar Aplikasi
                      </div>
                      <div
                        className={`rounded-xl border p-3.5 shadow-inner space-y-3 transition-colors ${
                          isDarkMode
                            ? "bg-[#080d1a] border-slate-800"
                            : "bg-slate-50 border-slate-200 shadow-sm"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center overflow-hidden shrink-0 p-1 ${
                              isDarkMode
                                ? "bg-slate-950 border-slate-700/80"
                                : "bg-white border-slate-200 shadow-sm"
                            }`}
                          >
                            {settings.appLogoUrl ? (
                              <img src={settings.appLogoUrl} alt="Logo" className="w-full h-full object-contain" />
                            ) : (
                              <div className="w-7 h-7 rounded-lg bg-purple-500/30" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-xs font-bold truncate tracking-wide ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                              {settings.appName}
                            </div>
                            <div className={`text-[10px] truncate ${isDarkMode ? "text-purple-300" : "text-purple-700 font-semibold"}`}>
                              {settings.appTagline}
                            </div>
                          </div>
                          <div className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[9px] font-mono font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            ONLINE
                          </div>
                        </div>
                        <div
                          className={`pt-2 border-t flex items-center justify-between text-[10px] ${
                            isDarkMode ? "border-slate-800/80 text-slate-400" : "border-slate-200 text-slate-500"
                          }`}
                        >
                          <span className="truncate">{settings.footerText}</span>
                          <span className="font-mono text-purple-500 font-bold">NOC v2.5</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewPlatform === "code" && (
                    <div
                      className={`border rounded-2xl p-4 backdrop-blur-xl shadow-xl space-y-3 animate-fade-in transition-all ${
                        isDarkMode
                          ? "bg-slate-900/70 border-slate-800"
                          : "bg-white border-slate-200 shadow-md text-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                          Generated HTML &lt;head&gt;
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyHtml}
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md border cursor-pointer transition-colors ${
                            isDarkMode
                              ? "text-cyan-300 hover:text-white bg-cyan-500/10 border-cyan-500/30"
                              : "text-cyan-700 hover:text-cyan-900 bg-cyan-50 border-cyan-200 shadow-sm"
                          }`}
                        >
                          {copiedCode ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedCode ? "Tersalin!" : "Salin Tag"}</span>
                        </button>
                      </div>
                      <div className="rounded-xl bg-[#060a12] border border-slate-800/90 p-3 overflow-x-auto text-[11px] font-mono text-slate-300 leading-relaxed max-h-64">
                        <div>&lt;<span className="text-purple-400">title</span>&gt;{settings.metaTitle}&lt;/<span className="text-purple-400">title</span>&gt;</div>
                        <div>&lt;<span className="text-cyan-400">meta</span> name=&quot;description&quot; content=&quot;{settings.metaDescription}&quot; /&gt;</div>
                        <div>&lt;<span className="text-cyan-400">meta</span> name=&quot;keywords&quot; content=&quot;{settings.metaKeywords}&quot; /&gt;</div>
                        <div>&lt;<span className="text-cyan-400">meta</span> name=&quot;robots&quot; content=&quot;{settings.robots}&quot; /&gt;</div>
                        <div>&lt;<span className="text-purple-400">link</span> rel=&quot;canonical&quot; href=&quot;{settings.canonicalUrl}&quot; /&gt;</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Outer wrapper for SuperAdminPage with auth guard and AppProvider
export default function SuperAdminPage() {
  const router = useRouter();
  const [token, setToken] = useState<string>("");
  const [user, setUser] = useState<{ email: string; role: string; name: string } | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    async function verifyAuth() {
      const storedToken = localStorage.getItem("noc-token");
      const storedUser = localStorage.getItem("noc-user");

      if (!storedToken || !storedUser) {
        router.push("/");
        return;
      }

      try {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser.role !== "SUPER ADMIN") {
          setAccessDenied(true);
          setAuthChecking(false);
          return;
        }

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
        if (data.user?.role !== "SUPER ADMIN") {
          setAccessDenied(true);
        } else {
          setUser(data.user);
          setToken(storedToken);
        }
      } catch (err) {
        console.error("Auth verification failed:", err);
        router.push("/");
      } finally {
        setAuthChecking(false);
      }
    }

    verifyAuth();
  }, [router]);

  if (authChecking) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#070b14] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-mono tracking-wider text-purple-300">MEMVERIFIKASI AKSES SUPER ADMIN...</p>
        </div>
      </div>
    );
  }

  if (accessDenied || !user || !token) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#070b14] text-slate-200 p-6">
        <div className="max-w-md w-full bg-slate-900/90 border border-red-500/30 rounded-2xl p-8 text-center shadow-2xl backdrop-blur-xl">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Akses Terbatas: Super Admin Sahaja</h2>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Halaman ini dikhususkan untuk pusat pengelolaan master data dan log audit oleh Super Admin. Akun Anda saat ini tidak memiliki hak akses Super Admin.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold text-sm transition-all shadow-lg cursor-pointer"
          >
            ← Kembali ke Dashboard Peta FO
          </button>
        </div>
      </div>
    );
  }

  return (
    <AppProvider role={user.role} token={token}>
      <SuperAdminCockpit user={user} token={token} />
    </AppProvider>
  );
}
