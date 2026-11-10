import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

const DEFAULT_SETTINGS = {
  id: 1,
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

/**
 * GET /api/settings
 * Read current system settings, brand, and SEO configurations.
 */
export async function GET() {
  try {
    const res = await query("SELECT * FROM system_settings WHERE id = 1 LIMIT 1");
    if (res.rowCount === 0) {
      return NextResponse.json({ success: true, settings: DEFAULT_SETTINGS });
    }

    const row = res.rows[0];
    const settings = {
      id: row.id,
      appName: row.app_name || DEFAULT_SETTINGS.appName,
      appTagline: row.app_tagline || DEFAULT_SETTINGS.appTagline,
      appLogoUrl: row.app_logo_url || DEFAULT_SETTINGS.appLogoUrl,
      footerText: row.footer_text || DEFAULT_SETTINGS.footerText,
      contactEmail: row.contact_email || DEFAULT_SETTINGS.contactEmail,
      contactHotline: row.contact_hotline || DEFAULT_SETTINGS.contactHotline,
      metaTitle: row.meta_title || DEFAULT_SETTINGS.metaTitle,
      metaDescription: row.meta_description || DEFAULT_SETTINGS.metaDescription,
      metaKeywords: row.meta_keywords || DEFAULT_SETTINGS.metaKeywords,
      ogTitle: row.og_title || DEFAULT_SETTINGS.ogTitle,
      ogDescription: row.og_description || DEFAULT_SETTINGS.ogDescription,
      ogImageUrl: row.og_image_url || DEFAULT_SETTINGS.ogImageUrl,
      canonicalUrl: row.canonical_url || DEFAULT_SETTINGS.canonicalUrl,
      robots: row.robots || DEFAULT_SETTINGS.robots,
      updatedAt: row.updated_at,
    };

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("[SETTINGS] GET error:", error);
    return NextResponse.json({ success: true, settings: DEFAULT_SETTINGS });
  }
}

/**
 * PUT / PATCH: Update system settings & SEO.
 * Restricted to SUPER ADMIN only.
 */
export async function PUT(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Pengaturan nama aplikasi & SEO hanya dapat diubah oleh Super Admin." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const {
      appName,
      appTagline,
      appLogoUrl,
      footerText,
      contactEmail,
      contactHotline,
      metaTitle,
      metaDescription,
      metaKeywords,
      ogTitle,
      ogDescription,
      ogImageUrl,
      canonicalUrl,
      robots,
    } = body;

    const currentRes = await query("SELECT * FROM system_settings WHERE id = 1 LIMIT 1");
    const prev = currentRes.rows[0] || {};

    const updates: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;

    const fields = [
      { col: "app_name", val: appName?.trim() },
      { col: "app_tagline", val: appTagline?.trim() },
      { col: "app_logo_url", val: appLogoUrl?.trim() },
      { col: "footer_text", val: footerText?.trim() },
      { col: "contact_email", val: contactEmail?.trim() },
      { col: "contact_hotline", val: contactHotline?.trim() },
      { col: "meta_title", val: metaTitle?.trim() },
      { col: "meta_description", val: metaDescription?.trim() },
      { col: "meta_keywords", val: metaKeywords?.trim() },
      { col: "og_title", val: ogTitle?.trim() },
      { col: "og_description", val: ogDescription?.trim() },
      { col: "og_image_url", val: ogImageUrl?.trim() },
      { col: "canonical_url", val: canonicalUrl?.trim() },
      { col: "robots", val: robots?.trim() },
    ];

    for (const f of fields) {
      if (f.val !== undefined && f.val !== null) {
        updates.push(`${f.col} = $${idx++}`);
        values.push(f.val);
      }
    }

    values.push(1);
    const sql = `
      UPDATE system_settings
      SET ${updates.join(", ")}
      WHERE id = $${idx}
      RETURNING *
    `;

    const result = await query(sql, values);
    const updated = result.rows[0];

    // Log the change in edit_logs
    const changeList: string[] = [];
    if (appName && appName.trim() !== prev.app_name) {
      changeList.push(`Nama Aplikasi: "${prev.app_name}" → "${appName.trim()}"`);
    }
    if (metaTitle && metaTitle.trim() !== prev.meta_title) {
      changeList.push(`SEO Title: "${metaTitle.trim()}"`);
    }
    if (metaDescription && metaDescription.trim() !== prev.meta_description) {
      changeList.push(`SEO Description diperbarui`);
    }
    if (appLogoUrl && appLogoUrl.trim() !== prev.app_logo_url) {
      changeList.push(`URL Logo diubah`);
    }

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "SYSTEM",
      entityId: "APP_SETTINGS",
      entityName: appName?.trim() || prev.app_name || "Pengaturan Aplikasi & SEO",
      action: "EDIT_SETTINGS",
      details: changeList.length > 0 ? changeList.join("; ") : "Pembaruan identitas & konfigurasi SEO aplikasi",
    });

    return NextResponse.json({
      success: true,
      settings: {
        id: updated.id,
        appName: updated.app_name,
        appTagline: updated.app_tagline,
        appLogoUrl: updated.app_logo_url,
        footerText: updated.footer_text,
        contactEmail: updated.contact_email,
        contactHotline: updated.contact_hotline,
        metaTitle: updated.meta_title,
        metaDescription: updated.meta_description,
        metaKeywords: updated.meta_keywords,
        ogTitle: updated.og_title,
        ogDescription: updated.og_description,
        ogImageUrl: updated.og_image_url,
        canonicalUrl: updated.canonical_url,
        robots: updated.robots,
        updatedAt: updated.updated_at,
      },
    });
  } catch (error) {
    console.error("[SETTINGS] PUT error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan aplikasi." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  return PUT(req);
}
