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
    const routeId = req.nextUrl.searchParams.get("routeId");
    // Only expose assets on routes the caller can see: own routes,
    // Super Admin routes for regular users, and everything for Super Admin.
    const isSuperAdmin = payload.role === "SUPER ADMIN";

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (routeId) {
      params.push(routeId);
      conditions.push(`route_id = $${params.length}`);
    }

    if (!isSuperAdmin) {
      params.push(payload.userId);
      conditions.push(
        `route_id IN (
           SELECT r.id FROM routes r
           LEFT JOIN users u ON u.id = r.created_by
           WHERE r.created_by = $${params.length} OR u.role = 'SUPER ADMIN'
         )`
      );
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderSql = routeId ? "ORDER BY distance_along_km ASC" : "ORDER BY created_at DESC";
    const result = await query(`SELECT * FROM assets ${whereSql} ${orderSql}`, params);

    const assets = result.rows.map((a) => ({
      id: a.id,
      routeId: a.route_id,
      type: a.type,
      name: a.name,
      lat: parseFloat(a.lat),
      lng: parseFloat(a.lng),
      extraCableM: parseFloat(a.extra_cable_m),
      distanceAlongKm: parseFloat(a.distance_along_km),
      createdAt: a.created_at,
    }));
    return NextResponse.json({ success: true, assets });
  } catch (error) {
    console.error("[ASSETS] GET error:", error);
    return NextResponse.json({ error: "Gagal memuat assets" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, routeId, type, name, lat, lng, extraCableM, distanceAlongKm } =
      await req.json();

    // Assets belong to a route: only the route owner or a Super Admin may add them.
    if (payload.role !== "SUPER ADMIN") {
      const ownerRes = await query("SELECT created_by FROM routes WHERE id = $1", [routeId]);
      const ownerId = ownerRes.rows[0]?.created_by;
      if (!ownerRes.rowCount || (ownerId !== null && ownerId !== payload.userId)) {
        return NextResponse.json(
          { error: "Akses ditolak. Anda hanya dapat menambah aset pada rute milik Anda." },
          { status: 403 }
        );
      }
    }

    await query(
      `INSERT INTO assets (id, route_id, type, name, lat, lng, extra_cable_m, distance_along_km)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, routeId, type, name, lat, lng, extraCableM, distanceAlongKm]
    );

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "ASSET",
      entityId: id,
      entityName: name,
      action: "CREATE_ASSET",
      details: `Menambahkan aset ${type} "${name}" (spare cable: ${extraCableM}m, titik rute: ${distanceAlongKm.toFixed(2)} km)`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ASSETS] POST error:", error);
    return NextResponse.json({ error: "Gagal menyimpan asset" }, { status: 500 });
  }
}
