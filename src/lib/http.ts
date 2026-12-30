import { NextResponse } from "next/server";
import { asAppError } from "./errors";
import { randomUUID } from "crypto";

export type Json = Record<string, unknown> | unknown[] | null;

export function json(data: Json, init?: number | { status?: number; headers?: Record<string,string> }) {
  const status = typeof init === "number" ? init : init?.status ?? 200;
  const headers = typeof init === "number" ? {} : (init?.headers ?? {});
  return NextResponse.json(data, { status, headers: { "x-request-id": headers["x-request-id"] ?? randomUUID(), ...headers } });
}

export function errResponse(e: unknown) {
  const err = asAppError(e);
  const body = { error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) } };
  if (err.status >= 500) console.error("[api.error]", err);
  return json(body, err.status);
}

export function getBearer(req: Request): string | null {
  const h = req.headers.get("authorization") || req.headers.get("Authorization");
  if (!h) return null;
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m?.[1]?.trim() || null;
}

export function getHeader(req: Request, name: string): string | null {
  return req.headers.get(name) || req.headers.get(name.toLowerCase());
}
