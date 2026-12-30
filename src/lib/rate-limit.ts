import { adminDb } from "./firebase-admin";
import { tooMany } from "./errors";
import { FieldValue } from "firebase-admin/firestore";

export async function hitRateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  const ref = adminDb().collection("rate_limits").doc(key);
  const now = Date.now();
  await adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data() as { count?: number; resetAt?: number } | undefined;
    const resetAt = typeof data?.resetAt === "number" ? data.resetAt : 0;
    const count = typeof data?.count === "number" ? data.count : 0;
    if (now > resetAt) {
      tx.set(ref, { count: 1, resetAt: now + windowMs, updatedAt: FieldValue.serverTimestamp() });
      return;
    }
    if (count >= limit) throw tooMany();
    tx.update(ref, { count: count + 1, updatedAt: FieldValue.serverTimestamp() });
  });
}
