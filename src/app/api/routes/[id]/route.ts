import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

async function saveRouteVersion(
  route: {
    id: string;
    name: string;
    code: string;
    fiber_count: number;
    points: unknown;
    geo_length_km: number;
    installation_type: string;
    custom_color: string | null;
  },
  action: "EDIT" | "DELETE",
  userId: number,
  userName: string
) {
  await query(
    `INSERT INTO route_versions (route_id, route_name, route_code, snapshot, action, changed_by, changed_by_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      route.id,
      route.name,
      route.code,
      JSON.stringify({
        name: route.name,
        code: route.code,
        fiberCount: route.fiber_count,
        points: route.points,
        geoLengthKm: route.geo_length_km,
        installationType: route.installation_type,
        customColor: route.custom_color,
      }),
      action,
      userId,
      userName,
    ]
  );
}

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
    const body = await req.json();
    const { name, code, fiberCount, installationType, customColor } = body;

    const curRes = await query("SELECT * FROM routes WHERE id = $1", [id]);
    const prev = curRes.rows[0];

    if (
      prev &&
      payload.role !== "SUPER ADMIN" &&
      prev.created_by !== null &&
      prev.created_by !== payload.userId
    ) {
      return NextResponse.json(
        { error: "Akses ditolak. Rute ini milik pengguna lain." },
        { status: 403 }
      );
    }

    const updates: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (typeof name === "string") {
      updates.push(`name = $${idx++}`);
      values.push(name.trim());
    }

    if (typeof code === "string") {
      updates.push(`code = $${idx++}`);
      values.push(code.trim());
    }

    if (typeof fiberCount === "number") {
      updates.push(`fiber_count = $${idx++}`);
      values.push(fiberCount);
    }

    if (installationType === "aerial" || installationType === "underground") {
      updates.push(`installation_type = $${idx++}`);
      values.push(installationType);
    }

    if (customColor !== undefined) {
      updates.push(`custom_color = $${idx++}`);
      values.push(customColor ? customColor.trim() : null);
    }

    if (updates.length === 0) {
      return NextResponse.json({ success: true });
    }

    // Snapshot the old data before overwriting it.
    if (prev) {
      await saveRouteVersion(prev, "EDIT", payload.userId, payload.name);
    }

    values.push(id);
    await query(`UPDATE routes SET ${updates.join(", ")} WHERE id = $${idx}`, values);

    // Record edit audit log
    const changes: string[] = [];
    if (prev) {
      if (typeof name === "string" && name.trim() !== prev.name) {
        changes.push(`Nama: "${prev.name}" → "${name.trim()}"`);
      }
      if (typeof code === "string" && code.trim() !== prev.code) {
        changes.push(`Kode: "${prev.code}" → "${code.trim()}"`);
      }
      if (typeof fiberCount === "number" && fiberCount !== prev.fiber_count) {
        changes.push(`Core: ${prev.fiber_count}C → ${fiberCount}C`);
      }
      if (installationType && installationType !== prev.installation_type) {
        changes.push(`Instalasi: ${prev.installation_type} → ${installationType}`);
      }
      if (customColor !== undefined && customColor !== prev.custom_color) {
        changes.push(`Warna: ${customColor ? customColor.trim() : "Default"}`);
      }
    }

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "ROUTE",
      entityId: id,
      entityName: (name && name.trim()) || prev?.name || id,
      action: "EDIT_ROUTE",
      details: changes.length > 0 ? changes.join("; ") : "Pembaruan atribut rute",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ROUTES] PATCH error:", error);
    return NextResponse.json({ error: "Gagal memperbarui route" }, { status: 500 });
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
    const curRes = await query("SELECT * FROM routes WHERE id = $1", [id]);
    const route = curRes.rows[0];
    const rName = route?.name || id;

    if (!route) {
      return NextResponse.json({ error: "Rute tidak ditemukan" }, { status: 404 });
    }

    // Users can only delete their own routes, and only after a Super Admin
    // approves a pending deletion request. Super Admin deletes immediately.
    if (payload.role !== "SUPER ADMIN") {
      if (route.created_by !== null && route.created_by !== payload.userId) {
        return NextResponse.json(
          { error: "Akses ditolak. Rute ini milik pengguna lain." },
          { status: 403 }
        );
      }
      if (route.delete_status !== "PENDING") {
        return NextResponse.json(
          {
            error:
              "Hapus rute perlu persetujuan Super Admin. Ajukan permintaan hapus terlebih dahulu.",
          },
          { status: 403 }
        );
      }
    }

    // Snapshot the deleted route so it can be restored later.
    await saveRouteVersion(route, "DELETE", payload.userId, payload.name);

    await query("DELETE FROM routes WHERE id = $1", [id]);

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "ROUTE",
      entityId: id,
      entityName: rName,
      action: "DELETE_ROUTE",
      details:
        payload.role === "SUPER ADMIN" && route.delete_status === "PENDING"
          ? `Menyetujui permintaan hapus & menghapus rute "${rName}" (${route.code || ""})`
          : `Menghapus jalur rute "${rName}" (${route.code || ""})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ROUTES] DELETE error:", error);
    return NextResponse.json({ error: "Gagal menghapus route" }, { status: 500 });
  }
}
