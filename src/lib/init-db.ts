import { Pool } from "pg";
import bcrypt from "bcryptjs";

/**
 * Initialize the database: create the database if not exists,
 * create tables and optionally bootstrap the first Super Admin from private
 * environment variables. No reusable demo credentials are stored in source.
 */
export async function initDatabase() {
  // First, connect without a database to create it if needed
  const adminPool = new Pool({
    host: process.env.PG_HOST || "localhost",
    port: parseInt(process.env.PG_PORT || "5432"),
    user: process.env.PG_USER || "postgres",
    password: process.env.PG_PASSWORD || "ollo",
    database: "postgres",
  });

  try {
    const dbName = process.env.PG_DATABASE || "bekasi_fiber_noc";
    const dbCheck = await adminPool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );
    if (dbCheck.rowCount === 0) {
      await adminPool.query(`CREATE DATABASE ${dbName}`);
      console.log(`[DB] Created database: ${dbName}`);
    }
  } catch (err) {
    console.log("[DB] Database may already exist:", (err as Error).message);
  } finally {
    await adminPool.end();
  }

  // Now connect to the actual database and create tables
  const pool = new Pool({
    host: process.env.PG_HOST || "localhost",
    port: parseInt(process.env.PG_PORT || "5432"),
    user: process.env.PG_USER || "postgres",
    password: process.env.PG_PASSWORD || "ollo",
    database: process.env.PG_DATABASE || "bekasi_fiber_noc",
  });

  try {
    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL DEFAULT '',
        role VARCHAR(50) NOT NULL DEFAULT 'FIELD TECH',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Migration for existing users table
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
    `);

    // Routes table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS routes (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(100) NOT NULL DEFAULT '',
        fiber_count INTEGER NOT NULL DEFAULT 48,
        points JSONB NOT NULL DEFAULT '[]',
        geo_length_km DOUBLE PRECISION NOT NULL DEFAULT 0,
        installation_type VARCHAR(50) NOT NULL DEFAULT 'aerial',
        custom_color VARCHAR(50),
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Migration for existing routes table
    await pool.query(`
      ALTER TABLE routes ADD COLUMN IF NOT EXISTS installation_type VARCHAR(50) NOT NULL DEFAULT 'aerial';
      ALTER TABLE routes ADD COLUMN IF NOT EXISTS custom_color VARCHAR(50);
      ALTER TABLE routes ADD COLUMN IF NOT EXISTS delete_status VARCHAR(20) NOT NULL DEFAULT 'NONE';
      ALTER TABLE routes ADD COLUMN IF NOT EXISTS delete_requested_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
      ALTER TABLE routes ADD COLUMN IF NOT EXISTS delete_requested_at TIMESTAMP WITH TIME ZONE;
    `);

    // Assets table
    // Route version history (snapshot before every edit/delete)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS route_versions (
        id SERIAL PRIMARY KEY,
        route_id VARCHAR(50) NOT NULL,
        route_name VARCHAR(255) NOT NULL DEFAULT '',
        route_code VARCHAR(100) NOT NULL DEFAULT '',
        snapshot JSONB NOT NULL,
        action VARCHAR(50) NOT NULL DEFAULT 'EDIT',
        changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        changed_by_name VARCHAR(255) NOT NULL DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_route_versions_route_id ON route_versions(route_id, created_at DESC);
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS assets (
        id VARCHAR(50) PRIMARY KEY,
        route_id VARCHAR(50) REFERENCES routes(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL,
        name VARCHAR(255) NOT NULL,
        lat DOUBLE PRECISION NOT NULL,
        lng DOUBLE PRECISION NOT NULL,
        extra_cable_m DOUBLE PRECISION NOT NULL DEFAULT 0,
        distance_along_km DOUBLE PRECISION NOT NULL DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Incidents table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS incidents (
        id VARCHAR(50) PRIMARY KEY,
        route_id VARCHAR(50) REFERENCES routes(id) ON DELETE CASCADE,
        otdr_distance_km DOUBLE PRECISION NOT NULL,
        slack_subtracted_m DOUBLE PRECISION NOT NULL DEFAULT 0,
        corrected_distance_km DOUBLE PRECISION NOT NULL,
        fault_lat DOUBLE PRECISION NOT NULL,
        fault_lng DOUBLE PRECISION NOT NULL,
        cable_needed_m DOUBLE PRECISION NOT NULL DEFAULT 0,
        upstream_asset_name VARCHAR(255) DEFAULT '',
        downstream_asset_name VARCHAR(255) DEFAULT '',
        status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Edit Logs (Audit Trail) table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS edit_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        user_name VARCHAR(255) NOT NULL DEFAULT '',
        user_email VARCHAR(255) NOT NULL DEFAULT '',
        user_role VARCHAR(50) NOT NULL DEFAULT 'USER',
        entity_type VARCHAR(50) NOT NULL,
        entity_id VARCHAR(100) NOT NULL,
        entity_name VARCHAR(255) NOT NULL DEFAULT '',
        action VARCHAR(50) NOT NULL,
        details TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_edit_logs_created_at ON edit_logs(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_edit_logs_entity_type ON edit_logs(entity_type);
    `);

    // System Settings (App Identity, SEO, and Brand Configuration)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id INTEGER PRIMARY KEY DEFAULT 1,
        app_name VARCHAR(255) NOT NULL DEFAULT 'FiberOps - BEKASI FIBER',
        app_tagline VARCHAR(255) NOT NULL DEFAULT 'NOC Command Center & GIS Fiber Mapping Kabupaten Bekasi',
        app_logo_url TEXT NOT NULL DEFAULT 'https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg',
        footer_text VARCHAR(255) NOT NULL DEFAULT 'Diskominfosantik Kabupaten Bekasi · Hak Cipta Dilindungi',
        contact_email VARCHAR(255) NOT NULL DEFAULT 'noc@bekasikab.go.id',
        contact_hotline VARCHAR(100) NOT NULL DEFAULT '+62 21 8997 0000',
        meta_title VARCHAR(255) NOT NULL DEFAULT 'BEKASI FIBER - NOC Command Center Kabupaten Bekasi',
        meta_description TEXT NOT NULL DEFAULT 'Sistem informasi geografis (GIS) pemetaan jalur kabel fiber optik, inventaris ODC/ODP, dan penentuan titik putus OTDR otomatis.',
        meta_keywords TEXT NOT NULL DEFAULT 'bekasi fiber, noc command center, gis fiber mapping, otdr fault locator, diskominfosantik bekasi, fiber optik',
        og_title VARCHAR(255) NOT NULL DEFAULT 'BEKASI FIBER - NOC Command Center',
        og_description TEXT NOT NULL DEFAULT 'Sistem monitoring jaringan fiber optik dan respon insiden real-time Kabupaten Bekasi',
        og_image_url TEXT NOT NULL DEFAULT 'https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg',
        canonical_url VARCHAR(255) NOT NULL DEFAULT 'https://fiber.bekasikab.go.id',
        robots VARCHAR(100) NOT NULL DEFAULT 'index, follow',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      INSERT INTO system_settings (id, app_name)
      VALUES (1, 'FiberOps - BEKASI FIBER')
      ON CONFLICT (id) DO NOTHING;
    `);

    console.log("[DB] Tables created/verified successfully");

    // Bootstrap the first Super Admin only when explicitly configured.
    // Credentials stay in the operator's untracked .env, never in source/docs.
    const bootstrapEmail = process.env.NOC_BOOTSTRAP_ADMIN_EMAIL?.trim();
    const bootstrapPassword = process.env.NOC_BOOTSTRAP_ADMIN_PASSWORD;
    const superAdminCheck = await pool.query(
      "SELECT id FROM users WHERE role = 'SUPER ADMIN'"
    );
    if (superAdminCheck.rowCount === 0 && bootstrapEmail && bootstrapPassword) {
      if (bootstrapPassword.length < 12) {
        throw new Error("NOC_BOOTSTRAP_ADMIN_PASSWORD must be at least 12 characters");
      }
      const emailCheck = await pool.query("SELECT id FROM users WHERE email = $1", [bootstrapEmail]);
      if (emailCheck.rowCount && emailCheck.rowCount > 0) {
        throw new Error("NOC_BOOTSTRAP_ADMIN_EMAIL already belongs to an existing account");
      }
      const superHash = await bcrypt.hash(bootstrapPassword, 12);
      await pool.query(
        `INSERT INTO users (email, password_hash, name, role, is_active)
         VALUES ($1, $2, 'Super Admin', 'SUPER ADMIN', true)`,
        [bootstrapEmail, superHash]
      );
      console.log("[DB] Bootstrapped first Super Admin from private environment configuration");
    } else if (superAdminCheck.rowCount === 0) {
      console.warn(
        "[DB] No Super Admin exists. Configure NOC_BOOTSTRAP_ADMIN_EMAIL and NOC_BOOTSTRAP_ADMIN_PASSWORD in the private environment before initialization."
      );
    }

    // Migrate any legacy roles to 'USER' so only 2 roles exist in the database
    await pool.query(
      "UPDATE users SET role = 'USER' WHERE role NOT IN ('SUPER ADMIN', 'USER')"
    );
    console.log("[DB] Roles synchronized to 2 roles: 'SUPER ADMIN' and 'USER'");
  } finally {
    await pool.end();
  }
}
