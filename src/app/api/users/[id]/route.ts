import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

/**
 * PUT / PATCH: Update user by ID (Super Admin only)
 * Can update name, role, is_active (restricting access), and optionally password.
 */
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
      { error: "Akses ditolak. Hanya Super Admin yang dapat mengubah user." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const targetUserId = parseInt(id, 10);
    if (isNaN(targetUserId)) {
      return NextResponse.json({ error: "ID user tidak valid." }, { status: 400 });
    }

    const { name, role, isActive, password } = await req.json();

    // Check if target user exists
    const check = await query("SELECT * FROM users WHERE id = $1", [targetUserId]);
    if (check.rowCount === 0) {
      return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    }

    // Prevent self-deactivation
    if (targetUserId === payload.userId && isActive === false) {
      return NextResponse.json(
        { error: "Anda tidak dapat menonaktifkan atau membatasi akun Anda sendiri." },
        { status: 400 }
      );
    }

    // Prevent demoting self from SUPER ADMIN
    if (targetUserId === payload.userId && role && role !== "SUPER ADMIN") {
      return NextResponse.json(
        { error: "Anda tidak dapat mencabut hak Super Admin dari akun Anda sendiri." },
        { status: 400 }
      );
    }

    // Prepare fields to update
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    const sanitizedRole =
      typeof role === "string"
        ? role === "SUPER ADMIN"
          ? "SUPER ADMIN"
          : "USER"
        : undefined;

    if (typeof name === "string") {
      updates.push(`name = $${paramIndex++}`);
      values.push(name.trim());
    }

    if (sanitizedRole) {
      updates.push(`role = $${paramIndex++}`);
      values.push(sanitizedRole);
    }

    if (typeof isActive === "boolean") {
      updates.push(`is_active = $${paramIndex++}`);
      values.push(isActive);
    }

    if (password && typeof password === "string" && password.trim().length > 0) {
      const hash = await bcrypt.hash(password.trim(), 10);
      updates.push(`password_hash = $${paramIndex++}`);
      values.push(hash);
    }

    if (updates.length === 0) {
      return NextResponse.json({ success: true, message: "Tidak ada perubahan." });
    }

    values.push(targetUserId);
    const sql = `UPDATE users SET ${updates.join(", ")} WHERE id = $${paramIndex} RETURNING id, email, name, role, is_active`;
    const result = await query(sql, values);

    const updatedUser = result.rows[0];

    // Build changes summary
    const changes: string[] = [];
    if (typeof name === "string" && name.trim() !== check.rows[0].name) {
      changes.push(`Nama: "${check.rows[0].name}" → "${name.trim()}"`);
    }
    if (typeof role === "string" && role !== check.rows[0].role) {
      changes.push(`Role: ${check.rows[0].role} → ${sanitizedRole}`);
    }
    if (typeof isActive === "boolean" && isActive !== check.rows[0].is_active) {
      changes.push(`Status: ${isActive ? "Aktif" : "Dibatasi"}`);
    }
    if (password && typeof password === "string" && password.trim().length > 0) {
      changes.push("Password akun di-reset");
    }

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "USER",
      entityId: String(targetUserId),
      entityName: updatedUser.name || updatedUser.email,
      action: "EDIT_USER",
      details: changes.length > 0 ? changes.join("; ") : "Pembaruan profil pengguna",
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
        isActive: updatedUser.is_active,
      },
    });
  } catch (error) {
    console.error("[USERS] PATCH error:", error);
    return NextResponse.json({ error: "Gagal memperbarui user." }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return PATCH(req, context);
}

/**
 * DELETE: Delete user by ID (Super Admin only)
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

  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Super Admin yang dapat menghapus user." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const targetUserId = parseInt(id, 10);
    if (isNaN(targetUserId)) {
      return NextResponse.json({ error: "ID user tidak valid." }, { status: 400 });
    }

    // Prevent self-deletion
    if (targetUserId === payload.userId) {
      return NextResponse.json(
        { error: "Anda tidak dapat menghapus akun yang sedang Anda gunakan." },
        { status: 400 }
      );
    }

    // Check if target user is Super Admin and if they are the last one
    const userCheck = await query("SELECT name, email, role FROM users WHERE id = $1", [targetUserId]);
    if (userCheck.rowCount === 0) {
      return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    }

    if (userCheck.rows[0].role === "SUPER ADMIN") {
      const superAdminCount = await query(
        "SELECT COUNT(*) FROM users WHERE role = 'SUPER ADMIN'"
      );
      if (parseInt(superAdminCount.rows[0].count, 10) <= 1) {
        return NextResponse.json(
          { error: "Tidak dapat menghapus Super Admin terakhir di sistem." },
          { status: 400 }
        );
      }
    }

    await query("DELETE FROM users WHERE id = $1", [targetUserId]);

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "USER",
      entityId: String(targetUserId),
      entityName: userCheck.rows[0].name || userCheck.rows[0].email,
      action: "DELETE_USER",
      details: `Menghapus akun pengguna "${userCheck.rows[0].name}" (${userCheck.rows[0].email})`,
    });

    return NextResponse.json({ success: true, message: "User berhasil dihapus." });
  } catch (error) {
    console.error("[USERS] DELETE error:", error);
    return NextResponse.json({ error: "Gagal menghapus user." }, { status: 500 });
  }
}
