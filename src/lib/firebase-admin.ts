import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { getAppCheck } from "firebase-admin/app-check";
import { getEnv } from "./env";

function buildCredential() {
  const env = getEnv();
  if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (typeof sa.private_key === "string") sa.private_key = sa.private_key.replace(/\\n/g, "\n");
    return cert(sa);
  }
  if (env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    return cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    });
  }
  // Fallback: ADC (works on GCP / some environments)
  return undefined;
}

let _app: App | null = null;

export function getAdminApp(): App {
  if (_app) return _app;
  const existing = getApps();
  if (existing.length) { _app = existing[0]!; return _app; }
  const credential = buildCredential();
  _app = credential ? initializeApp({ credential }) : initializeApp();
  return _app;
}

export function adminAuth() { return getAuth(getAdminApp()); }
export function adminDb() { return getFirestore(getAdminApp()); }
export function adminMessaging() { return getMessaging(getAdminApp()); }
export function adminAppCheck() { return getAppCheck(getAdminApp()); }
