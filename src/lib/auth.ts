import { adminAuth, adminAppCheck } from "./firebase-admin";
import { getEnv, isAdminEmail } from "./env";
import { forbidden, unauthorized } from "./errors";
import { getBearer, getHeader } from "./http";

export type AuthUser = {
  uid: string;
  email?: string;
  emailVerified: boolean;
  token: Record<string, unknown>;
};

export async function verifyAppCheck(req: Request): Promise<void> {
  const mode = getEnv().APPCHECK_MODE;
  if (mode === "off") return;
  const token = getHeader(req, "x-firebase-appcheck");
  if (!token) {
    if (mode === "enforce") throw forbidden("Missing App Check token");
    console.warn("[appcheck] missing token (monitor)");
    return;
  }
  try {
    await adminAppCheck().verifyToken(token);
  } catch (e) {
    if (mode === "enforce") throw forbidden("Invalid App Check token");
    console.warn("[appcheck] invalid token (monitor)", e);
  }
}

export async function requireUser(req: Request): Promise<AuthUser> {
  await verifyAppCheck(req);
  const bearer = getBearer(req);
  if (!bearer) throw unauthorized("Missing bearer token");
  try {
    const decoded = await adminAuth().verifyIdToken(bearer, true);
    return {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: !!decoded.email_verified,
      token: decoded as unknown as Record<string, unknown>,
    };
  } catch {
    throw unauthorized("Invalid or expired token");
  }
}

export async function requireAdmin(req: Request): Promise<AuthUser> {
  const user = await requireUser(req);
  if (!isAdminEmail(user.email) || !user.emailVerified) {
    throw forbidden("Admin access required");
  }
  return user;
}
