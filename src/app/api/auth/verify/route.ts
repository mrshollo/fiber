import { NextRequest, NextResponse } from "next/server";
import { extractToken, verifyToken } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  if (!token) {
    return NextResponse.json({ error: "Token tidak ditemukan" }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Token tidak valid atau expired" }, { status: 401 });
  }

  try {
    const res = await query(
      "SELECT id, email, name, role, is_active FROM users WHERE id = $1",
      [payload.userId]
    );

    if (res.rowCount === 0) {
      return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
    }

    const dbUser = res.rows[0];
    if (dbUser.is_active === false) {
      return NextResponse.json(
        { error: "Akun Anda telah dinonaktifkan atau dibatasi oleh Super Admin." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        userId: dbUser.id,
        email: dbUser.email,
        role: dbUser.role,
        name: dbUser.name,
      },
    });
  } catch (error) {
    console.error("[AUTH] Verify DB error:", error);
    // Fallback to payload if DB check temporarily fails
    return NextResponse.json({
      success: true,
      user: {
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
        name: payload.name,
      },
    });
  }
}
