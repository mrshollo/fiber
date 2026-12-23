import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

export async function PATCH(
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
    const curRes = await query("SELECT * FROM assets WHERE id = $1", [id]);
    if (curRes.rowCount === 0) {
      return NextResponse.json({ error: "Aset tidak ditemukan" }, { status: 404 });
    }
    const current = curRes.rows[0];

    if (payload.role !== "SUPER ADMIN" && current.route_id) {
      const ownerRes = await query("SELECT created_by FROM routes WHERE id = $1", [current.route_id]);
      const ownerId = ownerRes.rows[0]?.created_by;
      if (ownerId !== null && ownerId !== payload.userId) {
        return NextResponse.json(
          { error: "Akses ditolak. Aset ini milik rute pengguna lain." },
          { status: 403 }
        );
      }
    }

    const body = await req.json();
    const { name, type, lat, lng, extraCableM, distanceAlongKm, routeId } = body;

    const updates: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const changes: string[] = [];

    if (name !== undefined && name !== current.name) {
      updates.push(`name = $${idx++}`);
      values.push(name);
      changes.push(`Nama diubah: '${current.name}' ➔ '${name}'`);
    }

    if (type !== undefined && type !== current.type) {
      updates.push(`type = $${idx++}`);
      values.push(type);
      changes.push(`Tipe diubah: '${current.type}' ➔ '${type}'`);
    }

    if (lat !== undefined && lat !== parseFloat(current.lat)) {
      updates.push(`lat = $${idx++}`);
      values.push(lat);
      changes.push(`Lat diubah: ${current.lat} ➔ ${lat}`);
    }

    if (lng !== undefined && lng !== parseFloat(current.lng)) {
      updates.push(`lng = $${idx++}`);
      values.push(lng);
      changes.push(`Lng diubah: ${current.lng} ➔ ${lng}`);
    }

    if (extraCableM !== undefined && extraCableM !== parseFloat(current.extra_cable_m)) {
      updates.push(`extra_cable_m = $${idx++}`);
      values.push(extraCableM);
      changes.push(`Ekstra slack diubah: ${current.extra_cable_m}m ➔ ${extraCableM}m`);
    }

    if (distanceAlongKm !== undefined && distanceAlongKm !== parseFloat(current.distance_along_km)) {
      updates.push(`distance_along_km = $${idx++}`);
      values.push(distanceAlongKm);
    }

    if (routeId !== undefined && routeId !== current.route_id) {
      updates.push(`route_id = $${idx++}`);
      values.push(routeId);
      changes.push(`Rute diubah: '${current.route_id}' ➔ '${routeId}'`);
    }

    if (updates.length > 0) {
      values.push(id);
      await query(`UPDATE assets SET ${updates.join(", ")} WHERE id = $${idx}`, values);

      if (changes.length > 0) {
        await recordEditLog({
          userId: payload.userId,
          userName: payload.name,
          userEmail: payload.email,
          userRole: payload.role,
          entityType: "ASSET",
          entityId: id,
          entityName: name || current.name,
          action: "UPDATE_ASSET",
          details: changes.join(" | "),
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ASSETS] PATCH error:", error);
    return NextResponse.json({ error: "Gagal memperbarui aset" }, { status: 500 });
  }
}

export async function DELETE(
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
    const curRes = await query("SELECT name, type, route_id FROM assets WHERE id = $1", [id]);
    const aName = curRes.rows[0]?.name || id;
    const aType = curRes.rows[0]?.type || "Asset";

    if (curRes.rowCount && payload.role !== "SUPER ADMIN" && curRes.rows[0].route_id) {
      const ownerRes = await query("SELECT created_by FROM routes WHERE id = $1", [curRes.rows[0].route_id]);
      const ownerId = ownerRes.rows[0]?.created_by;
      if (ownerId !== null && ownerId !== payload.userId) {
        return NextResponse.json(
          { error: "Akses ditolak. Aset ini milik rute pengguna lain." },
          { status: 403 }
        );
      }
    }

    await query("DELETE FROM assets WHERE id = $1", [id]);

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "ASSET",
      entityId: id,
      entityName: aName,
      action: "DELETE_ASSET",
      details: `Menghapus aset ${aType} "${aName}"`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ASSETS] DELETE error:", error);
    return NextResponse.json({ error: "Gagal menghapus asset" }, { status: 500 });
  }
}
