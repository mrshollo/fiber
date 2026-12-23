"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sun, Moon, Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState("");
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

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
    const root = document.documentElement;
    if (saved === "light") {
      setIsDarkMode(false);
      root.setAttribute("data-theme", "light");
      root.classList.remove("dark");
    } else {
      setIsDarkMode(true);
      root.removeAttribute("data-theme");
      root.classList.add("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    const themeStr = next ? "dark" : "light";
    localStorage.setItem("noc-theme", themeStr);
    const root = document.documentElement;
    if (next) {
      root.removeAttribute("data-theme");
      root.classList.add("dark");
    } else {
      root.setAttribute("data-theme", "light");
      root.classList.remove("dark");
    }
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

  const handleLogin = async () => {
    setLoggingIn(true);
    setError("");

    if (!email || !password) {
      setError("Email dan password wajib diisi");
      setLoggingIn(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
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
    <div
      className={`relative min-h-screen w-full overflow-hidden flex flex-col transition-colors duration-200 ${
        isDarkMode ? "bg-noc-navy text-foreground" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Background layer */}
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="absolute -top-32 -left-24 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-24 w-96 h-96 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />
      {isDarkMode && (
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/20 to-slate-950/60 pointer-events-none" />
      )}

      {/* Theme toggle */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <button
          type="button"
          onClick={toggleTheme}
          className={`p-2.5 rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-md ${
            isDarkMode
              ? "bg-slate-900/90 text-amber-300 border-slate-700 hover:bg-slate-800"
              : "bg-white text-purple-700 border-slate-300 hover:bg-slate-100"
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

      {/* Centered content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-[420px] animate-fade-in">
          {/* Brand */}
          <div className="flex flex-col items-center text-center mb-7">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={appSettings.appLogoUrl}
              alt="App Logo"
              className={`w-16 h-16 rounded-2xl object-contain border p-1 shadow-lg ${
                isDarkMode ? "border-slate-800 bg-white/5" : "border-slate-200 bg-white"
              }`}
            />
            <h1
              className={`mt-4 text-xl sm:text-2xl font-extrabold tracking-tight ${
                isDarkMode ? "text-white" : "text-slate-900"
              }`}
            >
              {appSettings.appName}
            </h1>
            <p className="mt-1 text-[11px] font-bold tracking-[0.18em] uppercase text-cyan-600 dark:text-cyan-400">
              {appSettings.appTagline}
            </p>
          </div>

          {/* Card */}
          <div
            className={`rounded-2xl border p-5 sm:p-7 shadow-2xl backdrop-blur-xl ${
              isDarkMode
                ? "bg-slate-900/70 border-slate-800 shadow-black/40"
                : "bg-white/90 border-slate-200 shadow-slate-300/40"
            }`}
          >
            <div className="mb-5">
              <h3 className={`text-lg font-bold tracking-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                Masuk ke Portal NOC
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Gunakan kredensial akun yang diberikan administrator.
              </p>
            </div>

            {/* Database status */}
            {dbError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400 font-medium flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{dbError}</span>
              </div>
            )}
            {dbReady && (
              <div
                className={`mb-4 px-3 py-2 rounded-xl border text-[11px] font-medium flex items-center gap-2 ${
                  isDarkMode
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Database terhubung dan siap digunakan</span>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400 font-medium flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLogin();
              }}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-slate-600 dark:text-slate-300"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@instansi.go.id"
                    autoComplete="username"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/70 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5 text-slate-600 dark:text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm font-medium focus:outline-none transition-colors ${
                      isDarkMode
                        ? "bg-slate-950/70 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/15"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                id="login-submit"
                type="submit"
                disabled={loggingIn || !dbReady}
                className="group w-full mt-1 py-3 rounded-xl text-sm font-bold tracking-wide transition-all shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white active:scale-[0.99] flex items-center justify-center gap-2"
              >
                {loggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            {/* Access help */}
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-cyan-500" />
                <p>
                  Akses terbatas untuk operator NOC. Butuh akun atau reset password? Hubungi
                  administrator
                  {appSettings.contactEmail && (
                    <span className="font-mono text-slate-600 dark:text-slate-300"> ({appSettings.contactEmail})</span>
                  )}
                  .
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-[11px] text-slate-400 dark:text-slate-500 mt-6 space-y-1">
            <p>{appSettings.footerText}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
