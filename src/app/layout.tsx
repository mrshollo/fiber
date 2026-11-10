import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "leaflet/dist/leaflet.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { query } = await import("@/lib/db");
    const res = await query("SELECT * FROM system_settings WHERE id = 1 LIMIT 1");
    if (res.rowCount && res.rowCount > 0) {
      const s = res.rows[0];
      return {
        title: s.meta_title || s.app_name || "BEKASI FIBER - NOC Command Center",
        description: s.meta_description || "Real-time GIS backbone inventory and automated OTDR fault pinpointing.",
        keywords: s.meta_keywords ? s.meta_keywords.split(",").map((k: string) => k.trim()) : undefined,
        openGraph: {
          title: s.og_title || s.meta_title || s.app_name,
          description: s.og_description || s.meta_description,
          images: s.og_image_url ? [s.og_image_url] : undefined,
          url: s.canonical_url,
        },
        robots: s.robots || "index, follow",
      };
    }
  } catch (err) {
    console.warn("Could not load dynamic metadata, using default:", err);
  }

  return {
    title: "BEKASI FIBER - NOC Command Center",
    description:
      "Real-time GIS backbone inventory and automated OTDR fault pinpointing over OpenStreetMap. Kabupaten Bekasi, Jawa Barat.",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col bg-background text-foreground"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
