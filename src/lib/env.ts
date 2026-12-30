import { z } from "zod";


const schema = z.object({
  FIREBASE_PROJECT_ID: z.string().min(1).optional(),
  FIREBASE_CLIENT_EMAIL: z.string().email().optional(),
  FIREBASE_PRIVATE_KEY: z.string().min(1).optional(),
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().optional(),
  ADMIN_EMAILS: z.string().default(""),
  APPCHECK_MODE: z.enum(["off", "monitor", "enforce"]).default("monitor"),
  RATE_LIMIT_FEEDBACK_PER_DAY: z.coerce.number().int().positive().default(10),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_CHAT_ID: z.string().optional(),
});

export type Env = z.infer<typeof schema> & {
  adminEmails: string[];
  projectId: string | null;
};

let _env: Env | null = null;

export function getEnv(): Env {
  if (_env) return _env;
  const parsed = schema.parse(process.env);
  const adminEmails = parsed.ADMIN_EMAILS.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  const projectId = parsed.FIREBASE_PROJECT_ID
    || (() => { try { return JSON.parse(parsed.FIREBASE_SERVICE_ACCOUNT_JSON || "{}").project_id ?? null; } catch { return null; } })();
  _env = { ...parsed, adminEmails, projectId };
  return _env;
}

export function isAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return getEnv().adminEmails.includes(email.toLowerCase());
}
