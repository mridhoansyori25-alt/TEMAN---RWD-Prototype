import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body?.session_id || body.session_id === "local-prototype-session") {
      return NextResponse.json({ status: "ok", mode: "local" });
    }
    const res = await fetch(`${BACKEND_URL}/api/session/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ status: "ok", mode: "local" });
    }
    const data = await res.json().catch(() => ({ status: "ok" }));
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ status: "ok", mode: "local" });
  }
}