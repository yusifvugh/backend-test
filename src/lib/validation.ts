import { z } from "zod";
import { badRequest } from "./errors";

export async function readJson<T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try { body = await req.json(); } catch { throw badRequest("Invalid JSON body"); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw badRequest("Validation failed", parsed.error.flatten());
  }
  return parsed.data;
}

export function parseQuery<T extends z.ZodTypeAny>(url: URL, schema: T): z.infer<T> {
  const obj: Record<string, string> = {};
  url.searchParams.forEach((v, k) => { obj[k] = v; });
  const parsed = schema.safeParse(obj);
  if (!parsed.success) throw badRequest("Invalid query", parsed.error.flatten());
  return parsed.data;
}
