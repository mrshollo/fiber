import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";
import { recordEditLog } from "@/lib/audit";

/**
 * GET /api/users
 * Returns list of users. Accessible ONLY by SUPER ADMIN.
 */
export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Fitur manajemen user hanya untuk Super Admin." },
      { status: 403 }
    );
  }

  try {
    const result = await query(
      "SELECT id, email, name, role, is_active, created_at FROM users ORDER BY id ASC"
    );

    const users = result.rows.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      isActive: u.is_active ?? true,
      createdAt: u.created_at,
    }));

    return NextResponse.json({ success: true, users });
  } catch (error) {
    console.error("[USERS] GET error:", error);
    return NextResponse.json({ error: "Gagal mengambil data user" }, { status: 500 });
  }
}

/**
 * POST /api/users
 * Create a new user. Accessible ONLY by SUPER ADMIN.
 */
export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Super Admin yang dapat menambahkan user." },
      { status: 403 }
    );
  }

  try {
    const { email, password, name, role, isActive } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const trimmedEmail = email.toLowerCase().trim();

    // Check if email already registered
    const existing = await query("SELECT id FROM users WHERE email = $1", [trimmedEmail]);
    if (existing.rowCount && existing.rowCount > 0) {
      return NextResponse.json(
        { error: "Email sudah terdaftar dalam sistem." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const assignedRole = role === "SUPER ADMIN" ? "SUPER ADMIN" : "USER";
    const activeStatus = typeof isActive === "boolean" ? isActive : true;

    const result = await query(
      `INSERT INTO users (email, password_hash, name, role, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, role, is_active, created_at`,
      [trimmedEmail, passwordHash, name?.trim() || trimmedEmail.split("@")[0], assignedRole, activeStatus]
    );

    const newUser = result.rows[0];

    await recordEditLog({
      userId: payload.userId,
      userName: payload.name,
      userEmail: payload.email,
      userRole: payload.role,
      entityType: "USER",
      entityId: String(newUser.id),
      entityName: newUser.name,
      action: "CREATE_USER",
      details: `Menambahkan pengguna baru "${newUser.name}" (${newUser.email}, role: ${newUser.role})`,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
        isActive: newUser.is_active,
        createdAt: newUser.created_at,
      },
    });
  } catch (error) {
    console.error("[USERS] POST error:", error);
    return NextResponse.json({ error: "Gagal membuat user baru." }, { status: 500 });
  }
}
