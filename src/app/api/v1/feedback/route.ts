import { z } from "zod";
import { json, errResponse, getHeader } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { hitRateLimit } from "@/lib/rate-limit";
import { getEnv } from "@/lib/env";
import { badRequest } from "@/lib/errors";
import { FieldValue } from "firebase-admin/firestore";

export const dynamic = "force-dynamic";

const schema = z.object({
  type: z.string().min(1).max(64),
  message: z.string().min(1).max(8000),
  appVersion: z.string().max(64).optional().nullable(),
  locale: z.string().max(32).optional().nullable(),
  category: z.string().max(64).optional().nullable(),
  severity: z.string().max(32).optional().nullable(),
  rating: z.number().int().min(1).max(5).optional().nullable(),
  steps: z.string().max(4000).optional().nullable(),
  diagnostics: z.record(z.unknown()).optional().nullable(),
  title: z.string().max(200).optional().nullable(),
  expectedBehavior: z.string().max(4000).optional().nullable(),
  actualBehavior: z.string().max(4000).optional().nullable(),
  frequency: z.string().max(64).optional().nullable(),
  screen: z.string().max(128).optional().nullable(),
  surah: z.number().int().optional().nullable(),
  ayah: z.number().int().optional().nullable(),
  buildNumber: z.string().max(64).optional().nullable(),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const body = await readJson(req, schema);
    const idem = (getHeader(req, "Idempotency-Key") || "").trim().slice(0, 128);
    if (!idem) throw badRequest("Missing Idempotency-Key header");

    const env = getEnv();
    const day = new Date().toISOString().slice(0, 10);
    await hitRateLimit(`feedback:${user.uid}:${day}`, env.RATE_LIMIT_FEEDBACK_PER_DAY, 24 * 60 * 60 * 1000);

    const db = adminDb();
    const idemRef = db.collection("idempotency").doc(`feedback_${user.uid}_${idem}`);
    const feedbackRef = db.collection("feedback").doc();
    const result = await db.runTransaction(async (tx) => {
      const existing = await tx.get(idemRef);
      if (existing.exists) {
        const d = existing.data() as any;
        return { feedbackId: d.feedbackId as string, status: "replayed", referenceId: d.referenceId ?? null };
      }
      const referenceId = `AF-${Date.now().toString(36).toUpperCase()}-${feedbackRef.id.slice(0, 6).toUpperCase()}`;
      const doc = {
        feedbackId: feedbackRef.id,
        referenceId,
        uid: user.uid,
        email: user.email ?? null,
        status: "new",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        ...body,
      };
      tx.set(feedbackRef, doc);
      tx.set(idemRef, { feedbackId: feedbackRef.id, referenceId, uid: user.uid, createdAt: FieldValue.serverTimestamp() });
      return { feedbackId: feedbackRef.id, status: "accepted", referenceId };
    });

    return json(result, 202);
  } catch (e) {
    return errResponse(e);
  }
}
