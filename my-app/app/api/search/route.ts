import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(username)) {
    return NextResponse.json({ error: "Enter a valid GitHub username" }, { status: 400 });
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  }
  const url = `https://api.github.com/users/${encodeURIComponent(username)}`;
  const started = Date.now();
  let statusCode: number | null = null;
  let output: unknown;
  let error: string | null = null;
  let httpStatus = 502;
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/vnd.github+json", "User-Agent": "TSI-GitHub-User-Finder" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    statusCode = response.status;
    const text = await response.text();
    try { output = JSON.parse(text); } catch { output = { raw: text }; }
    if (response.ok && output && typeof output === "object" && "login" in output) {
      httpStatus = 200;
    } else {
      error = response.status === 404 ? "User not found" : `GitHub API error: ${response.status}`;
      httpStatus = response.status === 404 ? 404 : 502;
    }
  } catch {
    output = { message: "GitHub API request failed or timed out" };
    error = "GitHub API request failed or timed out";
  }
  const responseTimeMs = Date.now() - started;
  try {
    const sql = neon(databaseUrl);
    const rows = await sql`INSERT INTO api_requests
      (username, request_method, request_url, status_code, response_data, response_time_ms, created_at)
      VALUES (${username}, 'GET', ${url}, ${statusCode}, ${JSON.stringify(output)}::jsonb, ${responseTimeMs}, ${new Date(started).toISOString()}::timestamptz)
      RETURNING id`;
    return NextResponse.json({
      data: output, requestId: rows[0].id, statusCode, responseTimeMs, error,
    }, { status: httpStatus });
  } catch {
    console.error("API request database insert failed");
    return NextResponse.json({ error: "Could not save request to database" }, { status: 503 });
  }
}
