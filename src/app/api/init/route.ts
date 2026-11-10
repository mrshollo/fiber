import { NextResponse } from "next/server";
import { initDatabase } from "@/lib/init-db";

// Track initialization
let dbInitialized = false;

export async function POST() {
  try {
    if (!dbInitialized) {
      await initDatabase();
      dbInitialized = true;
    }
    return NextResponse.json({ success: true, message: "Database initialized" });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    if (!dbInitialized) {
      await initDatabase();
      dbInitialized = true;
    }
    return NextResponse.json({ success: true, message: "Database ready" });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
