"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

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
  const [appSettings, setAppSettings] = useState<{
    appName: string;
    appTagline: string;
    appLogoUrl: string;
  }>({
    appName: "BEKASI FIBER",
    appTagline: "NOC Command Center",
    appLogoUrl: "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
  });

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
          "Tidak dapat terhubung ke database. Pastikan PostgreSQL aktif di localhost:5432 dengan password 'ollo'."
        );
      }

      try {
        const setRes = await fetch("/api/settings");
        if (setRes.ok) {
          const setData = await setRes.json();
          if (setData.settings) {
            setAppSettings({
              appName: setData.settings.appName || "BEKASI FIBER",
              appTagline: setData.settings.appTagline || "NOC Command Center",
              appLogoUrl:
                setData.settings.appLogoUrl ||
                "https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg",
            });
          }
        }
      } catch (e) {
        // use default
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
    <div className="flex min-h-screen">
      {/* ===== LEFT COLUMN: Branding ===== */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] flex-col justify-between p-10 xl:p-16 grid-bg relative overflow-hidden">
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-noc-navy/90 via-noc-dark/80 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col h-full">
          {/* Top: Logo & Title */}
          <div className="flex items-center gap-4 mb-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={appSettings.appLogoUrl}
              alt="Regency / App Logo"
              className="w-16 h-16 xl:w-20 xl:h-20 rounded-xl object-contain border border-noc-border/40 bg-white/5 p-1"
            />
            <div>
              <h1 className="text-xl xl:text-2xl font-bold tracking-tight text-foreground">
                {appSettings.appName}
              </h1>
              <p className="text-sm text-noc-cyan font-semibold tracking-widest uppercase">
                {appSettings.appTagline}
              </p>
            </div>
          </div>

          <p className="text-xs font-medium tracking-[0.25em] text-noc-text-secondary uppercase mb-12">
            KABUPATEN BEKASI — JAWA BARAT
          </p>

          {/* Center: Headlines */}
          <div className="flex-1 flex flex-col justify-center max-w-lg">
            <h2 className="text-4xl xl:text-5xl font-extrabold leading-tight text-foreground mb-4">
              Trace every fiber cut.{" "}
              <span className="text-noc-cyan">Down to the meter.</span>
            </h2>
            <p className="text-base xl:text-lg text-noc-text-secondary leading-relaxed mb-12">
              Real-time GIS backbone inventory and automated OTDR fault
              pinpointing over OpenStreetMap.
            </p>

            {/* Feature Cards */}
            <div className="grid grid-cols-3 gap-3">
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  className="glass rounded-lg p-4 hover:border-noc-cyan/40 transition-colors group"
                >
                  <div className="text-2xl mb-2">{f.icon}</div>
                  <h3 className="text-xs font-bold text-noc-cyan tracking-wider uppercase mb-1">
                    {f.title}
                  </h3>
                  <p className="text-[11px] text-noc-text-secondary leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom: Version */}
          <div className="mt-8">
            <p className="text-[11px] text-noc-text-secondary/60">
              v2.1.0 · Fiber Network Operations Platform · PostgreSQL + JWT
            </p>
          </div>
        </div>

        {/* Decorative glow */}
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-noc-cyan/5 rounded-full blur-3xl" />
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-noc-teal/5 rounded-full blur-3xl" />
      </div>

      {/* ===== RIGHT COLUMN: Login Form ===== */}
      <div className="w-full lg:w-1/2 xl:w-[45%] flex items-center justify-center p-6 sm:p-10 bg-noc-dark">
        <div className="w-full max-w-md animate-fade-in">
          {/* Mobile logo (shown on small screens) */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={appSettings.appLogoUrl}
              alt="App Logo"
              className="w-12 h-12 rounded-lg object-contain border border-noc-border/40 bg-white/5 p-0.5"
            />
            <div>
              <h1 className="text-lg font-bold text-foreground">{appSettings.appName}</h1>
              <p className="text-[11px] text-noc-cyan font-semibold tracking-widest uppercase">
                {appSettings.appTagline}
              </p>
            </div>
          </div>

          {/* DB Status */}
          {dbError && (
            <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              ⚠ {dbError}
            </div>
          )}

          {dbReady && (
            <div className="mb-6 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              PostgreSQL connected · Database ready
            </div>
          )}

          {/* Login Form Header */}
          <div className="mb-6">
            <h3 className="text-sm font-bold text-foreground mb-1 uppercase tracking-widest">Sign In</h3>
            <p className="text-[11px] text-noc-text-secondary">
              Silakan masukkan kredensial Anda.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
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
              <label className="block text-xs text-noc-text-secondary mb-1.5 uppercase tracking-wider font-medium">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@bekasifiber.id"
                className="noc-input"
                id="login-email"
              />
            </div>
            <div>
              <label className="block text-xs text-noc-text-secondary mb-1.5 uppercase tracking-wider font-medium">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="noc-input"
                id="login-password"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn || !dbReady}
              className="btn-cyan w-full py-3 mt-2 text-sm tracking-wider disabled:opacity-50"
              id="login-submit"
            >
              {loggingIn ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Authenticating...
                </span>
              ) : (
                "🔐 SIGN IN"
              )}
            </button>
          </form>

          {/* Quick Demo Logins */}
          <div className="mt-6 pt-5 border-t border-noc-border/60">
            <p className="text-[10px] text-noc-text-secondary uppercase tracking-widest font-semibold mb-2.5 text-center">
              Akses Cepat (Quick Login) · 2 Role Sistem
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail("superadmin@bekasifiber.id");
                  setPassword("superadmin123");
                  handleLogin("superadmin@bekasifiber.id", "superadmin123");
                }}
                className="p-2.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-left transition-colors group"
              >
                <div className="text-[11px] font-bold text-purple-400 flex items-center justify-between">
                  <span>👑 Super Admin</span>
                  <span className="text-[9px] opacity-70 group-hover:opacity-100">Login ➔</span>
                </div>
                <div className="text-[9px] text-purple-300/70 font-semibold mt-0.5">
                  Full CRUD All Modules
                </div>
                <div className="text-[9px] text-noc-text-secondary font-mono mt-0.5 truncate">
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
                className="p-2.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-left transition-colors group"
              >
                <div className="text-[11px] font-bold text-cyan-400 flex items-center justify-between">
                  <span>👤 User</span>
                  <span className="text-[9px] opacity-70 group-hover:opacity-100">Login ➔</span>
                </div>
                <div className="text-[9px] text-cyan-300/70 font-semibold mt-0.5">
                  Read Only / Viewer
                </div>
                <div className="text-[9px] text-noc-text-secondary font-mono mt-0.5 truncate">
                  user@bekasifiber.id
                </div>
              </button>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-[11px] text-noc-text-secondary/50 mt-6">
            Protected system · JWT Authentication · PostgreSQL Backend
          </p>
        </div>
      </div>
    </div>
  );
}
