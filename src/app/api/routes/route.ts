import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Super Admin sees every route. Other users see their own routes plus
    // routes created by Super Admin accounts only.
    const isSuperAdmin = payload.role === "SUPER ADMIN";
    const result = isSuperAdmin
      ? await query("SELECT * FROM routes ORDER BY created_at DESC")
      : await query(
          `SELECT r.* FROM routes r
           LEFT JOIN users u ON u.id = r.created_by
           WHERE r.created_by = $1 OR u.role = 'SUPER ADMIN'
           ORDER BY r.created_at DESC`,
          [payload.userId]
        );
    // Parse points from JSONB
    const routes = result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      code: r.code,
      fiberCount: r.fiber_count,
      points: typeof r.points === "string" ? JSON.parse(r.points) : r.points,
      geoLengthKm: parseFloat(r.geo_length_km),
      installationType: r.installation_type || "aerial",
      customColor: r.custom_color || null,
      createdBy: r.created_by ?? null,
      deleteStatus: r.delete_status || "NONE",
      deleteRequestedBy: r.delete_requested_by ?? null,
      deleteRequestedAt: r.delete_requested_at ?? null,
      createdAt: r.created_at,
    }));
    return NextResponse.json({ success: true, routes });
  } catch (error) {
    console.error("[ROUTES] GET error:", error);
    return NextResponse.json({ error: "Gagal memuat routes" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, name, code, fiberCount, points, geoLengthKm, installationType, customColor } =
      await req.json();

    const installType = installationType === "underground" ? "underground" : "aerial";
    const colorVal = customColor && typeof customColor === "string" && customColor.trim() ? customColor.trim() : null;

    // Every signed-in user owns the routes they create; only the owner
    // or a Super Admin may overwrite an existing route.
    const existing = await query("SELECT created_by, name FROM routes WHERE id = $1", [id]);
    if (existing.rowCount && existing.rowCount > 0) {
      const ownerId = existing.rows[0].created_by;
      if (
        payload.role !== "SUPER ADMIN" &&
        ownerId !== null &&
        ownerId !== payload.userId
      ) {
        return NextResponse.json(
          { error: "Akses ditolak. Rute ini milik pengguna lain." },
          { status: 403 }
        );
      }
    }

    await query(
      `INSERT INTO routes (id, name, code, fiber_count, points, geo_length_km, installation_type, custom_color, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         code = EXCLUDED.code,
         fiber_count = EXCLUDED.fiber_count,
         points = EXCLUDED.points,
         geo_length_km = EXCLUDED.geo_length_km,
         installation_type = EXCLUDED.installation_type,
         custom_color = EXCLUDED.custom_color,
         delete_status = 'NONE',
         delete_requested_by = NULL,
         delete_requested_at = NULL`,
      [
        id,
        name,
        code,
        fiberCount,
        JSON.stringify(points),
        geoLengthKm,
        installType,
        colorVal,
        payload.userId,
      ]
    );

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "ROUTE",
      entityId: id,
      entityName: name,
      action: "CREATE_ROUTE",
      details: existing.rowCount
        ? `Memperbarui jalur rute "${name}" (${code || "Tanpa kode"}, ${fiberCount} core, tipe ${installType})`
        : `Membuat jalur rute baru "${name}" (${code || "Tanpa kode"}, ${fiberCount} core, tipe ${installType})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ROUTES] POST error:", error);
    return NextResponse.json({ error: "Gagal menyimpan route" }, { status: 500 });
  }
}
