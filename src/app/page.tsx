"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sun, Moon, PhoneCall, ShieldCheck, Zap, Layers, Sparkles } from "lucide-react";

const FEATURES = [
  {
    title: "SUPER ADMIN FULL CRUD",
    desc: "Hak akses penuh CRUD rute, aset, dan manajemen pengguna",
    icon: "👑",
  },
  {
    title: "ROLE AKSES TERBATAS (USER)",
    desc: "Akses read-only untuk monitoring jaringan, tracing OTDR, dan kalkulator fiber",
    icon: "👤",
  },
  {
    title: "KABEL ATAS & BAWAH TANAH",
    desc: "Pembedaan visual rute kabel jaringan udara vs duct dengan warna yang dapat diatur",
    icon: "🎨",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState("");
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(true);

  const [appSettings, setAppSettings] = useState<{
    appName: string;
    appTagline: string;
    appLogoUrl: string;
    footerText: string;
    contactEmail: string;
    contactHotline: string;
    metaTitle: string;
    metaDescription: string;
  }>({
    appName: "BEKASI FIBER",
    appTagline: "NOC Command Center",
    appLogoUrl: "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
    footerText: "v2.1.0 · Fiber Network Operations Platform · PostgreSQL + JWT",
    contactEmail: "noc@bekasifiber.id",
    contactHotline: "+62 812-3456-7890",
    metaTitle: "",
    metaDescription: "",
  });

  // Sync theme with localStorage
  useEffect(() => {
    const saved = localStorage.getItem("noc-theme");
    if (saved === "light") {
      setIsDarkMode(false);
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      setIsDarkMode(true);
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    const themeStr = next ? "dark" : "light";
    localStorage.setItem("noc-theme", themeStr);
    document.documentElement.setAttribute("data-theme", themeStr);
  };

  // Initialize database and fetch settings on page load
  useEffect(() => {
    async function initDb() {
      try {
        const res = await fetch("/api/init");
        const data = await res.json();
        if (data.success) {
          setDbReady(true);
        } else {
          setDbError(data.error || "Database initialization failed");
        }
      } catch {
        setDbError(
          "Tidak dapat terhubung ke database. Pastikan PostgreSQL aktif di localhost:5432."
        );
      }

      try {
        const setRes = await fetch("/api/settings");
        if (setRes.ok) {
          const setData = await setRes.json();
          if (setData.settings) {
            const s = setData.settings;
            setAppSettings({
              appName: s.appName || "BEKASI FIBER",
              appTagline: s.appTagline || "NOC Command Center",
              appLogoUrl:
                s.appLogoUrl ||
                "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
              footerText:
                s.footerText ||
                "v2.1.0 · Fiber Network Operations Platform · PostgreSQL + JWT",
              contactEmail: s.contactEmail || "noc@bekasifiber.id",
              contactHotline: s.contactHotline || "+62 812-3456-7890",
              metaTitle: s.metaTitle || "",
              metaDescription: s.metaDescription || "",
            });
            if (s.metaTitle || s.appName) {
              document.title = s.metaTitle || `${s.appName} - NOC Command Center`;
            }
          }
        }
      } catch {
        // use default fallback
      }
    }
    initDb();
  }, []);

  const handleLogin = async (overrideEmail?: string, overridePassword?: string) => {
    setLoggingIn(true);
    setError("");

    const loginEmail = overrideEmail || email;
    const loginPassword = overridePassword || password;

    if (!loginEmail || !loginPassword) {
      setError("Email dan password wajib diisi");
      setLoggingIn(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Login gagal");
        setLoggingIn(false);
        return;
      }

      // Store JWT token
      localStorage.setItem("noc-token", data.token);
      localStorage.setItem("noc-user", JSON.stringify(data.user));

      // Navigate to dashboard
      router.push("/dashboard");
    } catch {
      setError("Gagal terhubung ke server. Pastikan PostgreSQL aktif.");
      setLoggingIn(false);
    }
  };

  return (
    <div className={`flex min-h-screen transition-colors duration-200 ${
      isDarkMode ? "bg-noc-navy text-foreground" : "bg-slate-50 text-slate-900"
    }`}>
      {/* ===== LEFT COLUMN: Dynamic Branding & Features (Desktop) ===== */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] flex-col justify-between p-10 xl:p-16 grid-bg relative overflow-hidden">
        {/* Gradient overlay */}
        <div className={`absolute inset-0 pointer-events-none ${
          isDarkMode
            ? "bg-gradient-to-br from-noc-navy/95 via-noc-dark/85 to-transparent"
            : "bg-gradient-to-br from-slate-100/90 via-slate-50/70 to-transparent"
        }`} />

        <div className="relative z-10 flex flex-col h-full">
          {/* Top: Logo & Title */}
          <div className="flex items-center gap-4 mb-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={appSettings.appLogoUrl}
              alt="Regency / App Logo"
              className={`w-16 h-16 xl:w-20 xl:h-20 rounded-2xl object-contain border p-1 shadow-lg transition-all ${
                isDarkMode
                  ? "border-noc-border/60 bg-white/5"
                  : "border-slate-300 bg-white shadow-md"
              }`}
            />
            <div>
              <h1 className={`text-xl xl:text-3xl font-extrabold tracking-tight ${
                isDarkMode ? "text-white" : "text-slate-950"
              }`}>
                {appSettings.appName}
              </h1>
              <p className="text-xs xl:text-sm text-cyan-600 dark:text-noc-cyan font-bold tracking-widest uppercase mt-0.5">
                {appSettings.appTagline}
              </p>
            </div>
          </div>

          <p className="text-xs font-semibold tracking-[0.25em] text-slate-500 dark:text-noc-text-secondary uppercase mb-8">
            KABUPATEN BEKASI — JAWA BARAT
          </p>

          {/* Center: Headlines */}
          <div className="flex-1 flex flex-col justify-center max-w-lg">
            <h2 className={`text-3xl xl:text-5xl font-black leading-tight tracking-tight mb-4 ${
              isDarkMode ? "text-white" : "text-slate-900"
            }`}>
              Trace every fiber cut.{" "}
              <span className="text-cyan-600 dark:text-noc-cyan">Down to the meter.</span>
            </h2>
            <p className="text-sm xl:text-base text-slate-600 dark:text-noc-text-secondary leading-relaxed mb-8">
              {appSettings.metaDescription ||
                "Real-time GIS backbone inventory and automated OTDR fault pinpointing over OpenStreetMap."}
            </p>

            {/* Feature Cards */}
            <div className="grid grid-cols-3 gap-3">
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  className={`rounded-xl p-3.5 border transition-all shadow-sm ${
                    isDarkMode
                      ? "bg-slate-900/60 border-slate-800 hover:border-cyan-500/40"
                      : "bg-white/90 border-slate-200 hover:border-cyan-400 shadow-sm"
                  }`}
                >
                  <div className="text-2xl mb-1.5">{f.icon}</div>
                  <h3 className="text-[11px] font-bold text-cyan-700 dark:text-cyan-400 tracking-wider uppercase mb-1">
                    {f.title}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom: Version & Contact */}
          <div className="mt-8 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <p className="text-[11px]">{appSettings.footerText}</p>
            {appSettings.contactHotline && (
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-cyan-600 dark:text-cyan-400 font-semibold">
                <PhoneCall className="w-3.5 h-3.5" />
                {appSettings.contactHotline}
              </span>
            )}
          </div>
        </div>

        {/* Decorative glow */}
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* ===== RIGHT COLUMN: Login Form ===== */}
      <div className={`w-full lg:w-1/2 xl:w-[45%] flex items-center justify-center p-6 sm:p-10 relative ${
        isDarkMode ? "bg-slate-950/80" : "bg-white"
      }`}>
        {/* Floating Theme Toggle (Top Right) */}
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
          <button
            type="button"
            onClick={toggleTheme}
            className={`p-2.5 rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-md ${
              isDarkMode
                ? "bg-slate-900/90 text-amber-300 border-slate-700 hover:bg-slate-800"
                : "bg-slate-100 text-purple-700 border-slate-300 hover:bg-slate-200"
            }`}
            title={isDarkMode ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
            aria-label="Toggle Theme"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-purple-600" />
            )}
            <span className="text-[11px] font-semibold hidden sm:inline">
              {isDarkMode ? "Light" : "Dark"}
            </span>
          </button>
        </div>

        <div className="w-full max-w-md animate-fade-in py-8">
          {/* Mobile Brand Header (shown on small screens) */}
          <div className="flex items-center gap-3.5 mb-8 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={appSettings.appLogoUrl}
              alt="App Logo"
              className={`w-12 h-12 rounded-xl object-contain border p-1 shadow-sm shrink-0 ${
                isDarkMode ? "border-slate-800 bg-white/5" : "border-slate-200 bg-white"
              }`}
            />
            <div className="min-w-0 flex-1">
              <h1 className={`text-lg font-extrabold tracking-tight truncate ${
                isDarkMode ? "text-white" : "text-slate-900"
              }`}>
                {appSettings.appName}
              </h1>
              <p className="text-[11px] text-cyan-600 dark:text-cyan-400 font-bold tracking-wider uppercase truncate">
                {appSettings.appTagline}
              </p>
            </div>
          </div>

          {/* DB Status */}
          {dbError && (
            <div className="mb-6 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400 font-medium">
              ⚠ {dbError}
            </div>
          )}

          {dbReady && (
            <div className={`mb-6 p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              isDarkMode
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold"
            }`}>
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              PostgreSQL connected · Database ready
            </div>
          )}

          {/* Login Form Header */}
          <div className="mb-6">
            <h3 className={`text-sm font-bold uppercase tracking-widest mb-1 ${
              isDarkMode ? "text-white" : "text-slate-900"
            }`}>
              Sign In
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Silakan masukkan kredensial akun NOC Anda.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400 font-medium">
              {error}
            </div>
          )}

          {/* Login Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-600 dark:text-slate-300">
                Email Akun
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@bekasifiber.id"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none transition-colors ${
                  isDarkMode
                    ? "bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-cyan-600 shadow-sm"
                }`}
                id="login-email"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-600 dark:text-slate-300">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none transition-colors ${
                  isDarkMode
                    ? "bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-cyan-600 shadow-sm"
                }`}
                id="login-password"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn || !dbReady}
              className="w-full py-3 mt-2 rounded-xl text-sm font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer disabled:opacity-50 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white active:scale-[0.99]"
              id="login-submit"
            >
              {loggingIn ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Authenticating...
                </span>
              ) : (
                "🔐 Sign In ke Portal NOC"
              )}
            </button>
          </form>

          {/* Quick Demo Logins */}
          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
            <p className="text-[10px] uppercase tracking-widest font-bold mb-3 text-center text-slate-500 dark:text-slate-400">
              Akses Cepat (Quick Login) · 2 Role Sistem
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEmail("superadmin@bekasifiber.id");
                  setPassword("superadmin123");
                  handleLogin("superadmin@bekasifiber.id", "superadmin123");
                }}
                className={`p-3 rounded-xl border text-left transition-all group cursor-pointer shadow-sm ${
                  isDarkMode
                    ? "bg-purple-950/30 hover:bg-purple-950/50 border-purple-800/50"
                    : "bg-purple-50 hover:bg-purple-100 border-purple-200"
                }`}
              >
                <div className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center justify-between">
                  <span>👑 Super Admin</span>
                  <span className="text-[10px] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-transform">
                    Login ➔
                  </span>
                </div>
                <div className="text-[10px] text-purple-900 dark:text-purple-200 font-semibold mt-0.5">
                  Full CRUD All Modules
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                  superadmin@bekasifiber.id
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail("user@bekasifiber.id");
                  setPassword("user123");
                  handleLogin("user@bekasifiber.id", "user123");
                }}
                className={`p-3 rounded-xl border text-left transition-all group cursor-pointer shadow-sm ${
                  isDarkMode
                    ? "bg-cyan-950/30 hover:bg-cyan-950/50 border-cyan-800/50"
                    : "bg-cyan-50 hover:bg-cyan-100 border-cyan-200"
                }`}
              >
                <div className="text-xs font-bold text-cyan-700 dark:text-cyan-300 flex items-center justify-between">
                  <span>👤 User</span>
                  <span className="text-[10px] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-transform">
                    Login ➔
                  </span>
                </div>
                <div className="text-[10px] text-cyan-900 dark:text-cyan-200 font-semibold mt-0.5">
                  Read Only / Viewer
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                  user@bekasifiber.id
                </div>
              </button>
            </div>
          </div>

          {/* Footer note */}
          <div className="text-center text-[11px] text-slate-400 dark:text-slate-500 mt-6 space-y-1">
            <p>{appSettings.footerText}</p>
            {appSettings.contactEmail && (
              <p className="font-mono text-[10px]">Support: {appSettings.contactEmail}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
