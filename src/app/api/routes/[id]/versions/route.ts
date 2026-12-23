import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

/**
 * GET: list snapshots of a route (newest first).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const limit = Math.min(
      parseInt(req.nextUrl.searchParams.get("limit") || "20", 10) || 20,
      100
    );
    const result = await query(
      `SELECT id, route_id, route_name, route_code, action, changed_by_name, created_at,
              snapshot
       FROM route_versions
       WHERE route_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT $2`,
      [id, limit]
    );
    const versions = result.rows.map((v) => ({
      id: v.id,
      routeId: v.route_id,
      routeName: v.route_name,
      routeCode: v.route_code,
      action: v.action,
      changedByName: v.changed_by_name,
      createdAt: v.created_at,
      snapshot:
        typeof v.snapshot === "string" ? JSON.parse(v.snapshot) : v.snapshot,
    }));
    return NextResponse.json({ success: true, versions });
  } catch (error) {
    console.error("[VERSIONS] GET error:", error);
    return NextResponse.json({ error: "Gagal memuat riwayat rute" }, { status: 500 });
  }
}

/**
 * POST: restore the route to a saved snapshot.
 * Body: { versionId: number }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const { versionId } = await req.json();

    const curRes = await query(
      "SELECT name, code, fiber_count, points, geo_length_km, installation_type, custom_color, created_by FROM routes WHERE id = $1",
      [id]
    );
    const current = curRes.rows[0];

    if (
      current &&
      payload.role !== "SUPER ADMIN" &&
      current.created_by !== null &&
      current.created_by !== payload.userId
    ) {
      return NextResponse.json(
        { error: "Akses ditolak. Rute ini milik pengguna lain." },
        { status: 403 }
      );
    }

    const verRes = await query(
      "SELECT * FROM route_versions WHERE id = $1 AND route_id = $2",
      [versionId, id]
    );
    const version = verRes.rows[0];
    if (!version) {
      return NextResponse.json({ error: "Versi tidak ditemukan" }, { status: 404 });
    }

    const snap =
      typeof version.snapshot === "string"
        ? JSON.parse(version.snapshot)
        : version.snapshot;

    // Keep a snapshot of the current state before restoring, so a restore
    // can itself be undone.
    if (current) {
      await query(
        `INSERT INTO route_versions (route_id, route_name, route_code, snapshot, action, changed_by, changed_by_name)
         VALUES ($1, $2, $3, $4, 'BEFORE_RESTORE', $5, $6)`,
        [
          id,
          current.name,
          current.code,
          JSON.stringify({
            name: current.name,
            code: current.code,
            fiberCount: current.fiber_count,
            points: current.points,
            geoLengthKm: current.geo_length_km,
            installationType: current.installation_type,
            customColor: current.custom_color,
          }),
          payload.userId,
          payload.name,
        ]
      );
    }

    if (!current) {
      // Route was deleted: recreate it from the snapshot.
      await query(
        `INSERT INTO routes (id, name, code, fiber_count, points, geo_length_km, installation_type, custom_color, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          id,
          snap.name,
          snap.code,
          snap.fiberCount,
          JSON.stringify(snap.points),
          snap.geoLengthKm,
          snap.installationType || "aerial",
          snap.customColor,
          payload.userId,
        ]
      );
    } else {
      await query(
        `UPDATE routes
         SET name = $1, code = $2, fiber_count = $3, points = $4, geo_length_km = $5,
             installation_type = $6, custom_color = $7,
             delete_status = 'NONE', delete_requested_by = NULL, delete_requested_at = NULL
         WHERE id = $8`,
        [
          snap.name,
          snap.code,
          snap.fiberCount,
          JSON.stringify(snap.points),
          snap.geoLengthKm,
          snap.installationType || "aerial",
          snap.customColor,
          id,
        ]
      );
    }

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "ROUTE",
      entityId: id,
      entityName: snap.name,
      action: "RESTORE_ROUTE",
      details: `Mengembalikan rute "${snap.name}" ke versi #${versionId} (${new Date(version.created_at).toLocaleString("id-ID")})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[VERSIONS] POST error:", error);
    return NextResponse.json({ error: "Gagal mengembalikan versi rute" }, { status: 500 });
  }
}
