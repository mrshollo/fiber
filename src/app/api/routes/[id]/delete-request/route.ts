import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

/**
 * POST: User asks for a route deletion. The route stays in the database
 * until a Super Admin approves it in PENDING state.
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
    const curRes = await query(
      "SELECT name, code, delete_status FROM routes WHERE id = $1",
      [id]
    );
    const route = curRes.rows[0];
    if (!route) {
      return NextResponse.json({ error: "Rute tidak ditemukan" }, { status: 404 });
    }
    if (route.delete_status === "PENDING") {
      return NextResponse.json(
        { error: "Permintaan hapus rute ini sudah menunggu persetujuan Super Admin" },
        { status: 400 }
      );
    }

    await query(
      `UPDATE routes
       SET delete_status = 'PENDING', delete_requested_by = $1, delete_requested_at = NOW()
       WHERE id = $2`,
      [payload.userId, id]
    );

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "ROUTE",
      entityId: id,
      entityName: route.name,
      action: "REQUEST_DELETE_ROUTE",
      details: `Mengajukan penghapusan rute "${route.name}" (${route.code || "-"}) — menunggu persetujuan Super Admin`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ROUTES] delete-request error:", error);
    return NextResponse.json({ error: "Gagal mengajukan penghapusan rute" }, { status: 500 });
  }
}

/**
 * DELETE: Cancel a pending deletion request (only the requester or a Super Admin).
 */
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
    const curRes = await query(
      "SELECT name, delete_status, delete_requested_by FROM routes WHERE id = $1",
      [id]
    );
    const route = curRes.rows[0];
    if (!route) {
      return NextResponse.json({ error: "Rute tidak ditemukan" }, { status: 404 });
    }
    if (route.delete_status !== "PENDING") {
      return NextResponse.json({ error: "Tidak ada permintaan hapus yang aktif" }, { status: 400 });
    }
    if (payload.role !== "SUPER ADMIN" && route.delete_requested_by !== payload.userId) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    await query(
      `UPDATE routes
       SET delete_status = 'NONE', delete_requested_by = NULL, delete_requested_at = NULL
       WHERE id = $1`,
      [id]
    );

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "ROUTE",
      entityId: id,
      entityName: route.name,
      action: "CANCEL_DELETE_ROUTE",
      details: `Membatalkan permintaan hapus rute "${route.name}"`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ROUTES] delete-request cancel error:", error);
    return NextResponse.json({ error: "Gagal membatalkan permintaan hapus" }, { status: 500 });
  }
}
