import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export const dynamic = "force-dynamic";

const schema = z.object({
  installId: z.string().min(8).max(128),
  sessionId: z.string().min(8).max(128),
  durationSec: z.number().int().min(0).max(86400).default(0),
});

export async function POST(req: Request) {
  try {
    const body = await readJson(req, schema);
    const db = adminDb();
    const day = new Date().toISOString().slice(0,10);
    const sessionRef = db.collection("app_sessions").doc(body.sessionId);
    const dailyRef = db.collection("analytics_daily").doc(day);
    await db.runTransaction(async (tx) => {
      tx.set(sessionRef, { active: false, endedAt: FieldValue.serverTimestamp(), durationSec: body.durationSec, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      tx.set(dailyRef, { day, totalDurationSec: FieldValue.increment(body.durationSec), endedSessions: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    });
    return json({ ok: true });
  } catch (e) { return errResponse(e); }
}
