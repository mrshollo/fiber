import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { signToken, extractToken, verifyToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;

  if (!payload || payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Penambahan user hanya dapat dilakukan oleh Super Admin melalui panel manajemen user." },
      { status: 403 }
    );
  }

  try {
    const { email, password, name, role } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existing = await query("SELECT id FROM users WHERE email = $1", [
      email.toLowerCase().trim(),
    ]);
    if (existing.rowCount && existing.rowCount > 0) {
      return NextResponse.json(
        { error: "Email sudah terdaftar" },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert user
    const result = await query(
      "INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role",
      [
        email.toLowerCase().trim(),
        passwordHash,
        name || email.split("@")[0],
        role || "FIELD TECH",
      ]
    );

    const user = result.rows[0];

    // Generate JWT
    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("[AUTH] Register error:", error);
    return NextResponse.json(
      { error: "Gagal registrasi. Pastikan database PostgreSQL aktif." },
      { status: 500 }
    );
  }
}
