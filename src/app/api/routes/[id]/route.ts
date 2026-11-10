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

  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Super Admin yang dapat mengubah rute." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const { name, code, fiberCount, installationType, customColor } = body;

    const curRes = await query(
      "SELECT name, code, fiber_count, installation_type, custom_color FROM routes WHERE id = $1",
      [id]
    );
    const prev = curRes.rows[0];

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

  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Super Admin yang dapat menghapus rute." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const curRes = await query("SELECT name, code FROM routes WHERE id = $1", [id]);
    const rName = curRes.rows[0]?.name || id;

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
      details: `Menghapus jalur rute "${rName}" (${curRes.rows[0]?.code || ""})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ROUTES] DELETE error:", error);
    return NextResponse.json({ error: "Gagal menghapus route" }, { status: 500 });
  }
}
