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
    const routeId = req.nextUrl.searchParams.get("routeId");
    let result;
    if (routeId) {
      result = await query(
        "SELECT * FROM assets WHERE route_id = $1 ORDER BY distance_along_km ASC",
        [routeId]
      );
    } else {
      result = await query(
        "SELECT * FROM assets ORDER BY created_at DESC"
      );
    }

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

  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Super Admin yang dapat menambahkan aset." },
      { status: 403 }
    );
  }

  try {
    const { id, routeId, type, name, lat, lng, extraCableM, distanceAlongKm } =
      await req.json();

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
