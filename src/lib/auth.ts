import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "bekasi-fiber-noc-secret-key-2024";
const JWT_EXPIRY = "24h";

export interface JWTPayload {
  userId: number;
  email: string;
  role: string;
  name: string;
}

/**
 * Sign a JWT token with user info.
 */
export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

/**
 * Verify and decode a JWT token.
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

/**
 * Extract token from Authorization header.
 */
export function extractToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  return authHeader;
}
