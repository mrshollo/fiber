import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { extractToken, verifyToken } from "@/lib/auth";

/**
 * GET /api/logs
 * Returns audit edit logs. Accessible by authenticated users.
 */
export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Hanya Super Admin yang diizinkan mengakses log audit
  if (payload.role !== "SUPER ADMIN") {
    return NextResponse.json(
      { error: "Akses ditolak. Log pengeditan hanya dapat dilihat oleh Super Admin." },
      { status: 403 }
    );
  }

  try {
    const searchParams = req.nextUrl.searchParams;
    const entityType = searchParams.get("entityType");
    const search = searchParams.get("search");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);

    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (entityType && entityType !== "ALL") {
      conditions.push(`entity_type = $${idx++}`);
      values.push(entityType);
    }

    if (search && search.trim()) {
      conditions.push(
        `(entity_name ILIKE $${idx} OR user_name ILIKE $${idx} OR user_email ILIKE $${idx} OR details ILIKE $${idx})`
      );
      values.push(`%${search.trim()}%`);
      idx++;
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    values.push(limit);
    const sql = `
      SELECT id, user_id, user_name, user_email, user_role, entity_type, entity_id, entity_name, action, details, created_at
      FROM edit_logs
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${idx}
    `;

    const result = await query(sql, values);

    const logs = result.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      userRole: r.user_role,
      entityType: r.entity_type,
      entityId: r.entity_id,
      entityName: r.entity_name,
      action: r.action,
      details: r.details,
      createdAt: r.created_at,
    }));

    return NextResponse.json({ success: true, logs });
  } catch (error) {
    console.error("[LOGS] GET error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil riwayat log edit." },
      { status: 500 }
    );
  }
}
