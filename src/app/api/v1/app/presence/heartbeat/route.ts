import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export const dynamic = "force-dynamic";

const schema = z.object({
  installId: z.string().min(8).max(128),
  sessionId: z.string().min(8).max(128),
  platform: z.string().max(32).default("android"),
  appVersion: z.string().max(64).optional().nullable(),
  buildNumber: z.string().max(64).optional().nullable(),
  locale: z.string().max(32).optional().nullable(),
  screen: z.string().max(64).optional().nullable(),
});

export async function POST(req: Request) {
  try {
    const body = await readJson(req, schema);
    const db = adminDb();
    const now = new Date();
    const day = now.toISOString().slice(0,10);
    const presenceRef = db.collection("presence").doc(body.installId);
    const sessionRef = db.collection("app_sessions").doc(body.sessionId);
    const dailyRef = db.collection("analytics_daily").doc(day);

    await db.runTransaction(async (tx) => {
      const pres = await tx.get(presenceRef);
      const sess = await tx.get(sessionRef);
      const daily = await tx.get(dailyRef);
      const prev = pres.data() || {};
      const isNewSession = !sess.exists;
      const firstOpenToday = prev.lastDay !== day;

      tx.set(sessionRef, {
        installId: body.installId,
        sessionId: body.sessionId,
        platform: body.platform,
        appVersion: body.appVersion ?? null,
        buildNumber: body.buildNumber ?? null,
        locale: body.locale ?? null,
        lastScreen: body.screen ?? null,
        startedAt: sess.exists ? (sess.data()?.startedAt ?? FieldValue.serverTimestamp()) : FieldValue.serverTimestamp(),
        lastSeenAt: FieldValue.serverTimestamp(),
        active: true,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });

      tx.set(presenceRef, {
        installId: body.installId,
        platform: body.platform,
        appVersion: body.appVersion ?? null,
        buildNumber: body.buildNumber ?? null,
        locale: body.locale ?? null,
        lastScreen: body.screen ?? null,
        activeSessionId: body.sessionId,
        lastSeenAt: FieldValue.serverTimestamp(),
        lastDay: day,
        updatedAt: FieldValue.serverTimestamp(),
        firstSeenAt: pres.exists ? (prev.firstSeenAt ?? FieldValue.serverTimestamp()) : FieldValue.serverTimestamp(),
      }, { merge: true });

      const dailyData: any = {
        day,
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (!daily.exists) dailyData.createdAt = FieldValue.serverTimestamp();
      if (isNewSession) dailyData.sessions = FieldValue.increment(1);
      if (firstOpenToday) dailyData.uniqueInstalls = FieldValue.increment(1);
      dailyData.heartbeats = FieldValue.increment(1);
      tx.set(dailyRef, dailyData, { merge: true });
    });

    return json({ ok: true, day });
  } catch (e) { return errResponse(e); }
}
