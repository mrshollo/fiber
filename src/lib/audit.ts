import { query } from "@/lib/db";

export interface LogParams {
  userId?: number | null;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  entityType: "ROUTE" | "USER" | "ASSET" | "SYSTEM";
  entityId: string;
  entityName: string;
  action: string;
  details: string;
}

/**
 * Record an edit action / modification to the edit_logs table.
 */
export async function recordEditLog({
  userId,
  userName,
  userEmail,
  userRole,
  entityType,
  entityId,
  entityName,
  action,
  details,
}: LogParams) {
  try {
    await query(
      `INSERT INTO edit_logs (user_id, user_name, user_email, user_role, entity_type, entity_id, entity_name, action, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        userId ?? null,
        userName || "Sistem",
        userEmail || "",
        userRole || "USER",
        entityType,
        String(entityId),
        entityName || "",
        action,
        details,
      ]
    );
  } catch (err) {
    console.error("[AUDIT LOG] Error recording edit log:", err);
  }
}
