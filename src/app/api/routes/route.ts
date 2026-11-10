import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  if (!token || !verifyToken(token)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await query(
      "SELECT * FROM routes ORDER BY created_at DESC"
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

  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Super Admin yang dapat membuat atau menyimpan rute." },
      { status: 403 }
    );
  }

  try {
    const { id, name, code, fiberCount, points, geoLengthKm, installationType, customColor } =
      await req.json();

    const installType = installationType === "underground" ? "underground" : "aerial";
    const colorVal = customColor && typeof customColor === "string" && customColor.trim() ? customColor.trim() : null;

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
         custom_color = EXCLUDED.custom_color`,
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
      details: `Membuat jalur rute baru "${name}" (${code || "Tanpa kode"}, ${fiberCount} core, tipe ${installType})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ROUTES] POST error:", error);
    return NextResponse.json({ error: "Gagal menyimpan route" }, { status: 500 });
  }
}
