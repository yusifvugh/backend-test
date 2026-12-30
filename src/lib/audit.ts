import { adminDb } from "./firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export async function writeAudit(entry: { actor: string; action: string; targetType: string; targetId?: string | null; details?: Record<string, unknown> }) {
  await adminDb().collection("audit_log").add({
    ...entry,
    createdAt: FieldValue.serverTimestamp(),
  });
}
