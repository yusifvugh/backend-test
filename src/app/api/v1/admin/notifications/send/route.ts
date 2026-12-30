import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireAdmin } from "@/lib/auth";
import { adminDb, adminMessaging } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export const dynamic = "force-dynamic";

const schema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(2000),
  kind: z.string().max(64).default("announcement"),
  route: z.string().max(256).optional().nullable(),
  targetUid: z.string().max(128).optional().nullable(), // null => broadcast
});

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin(req);
    const body = await readJson(req, schema);
    const db = adminDb();
    const now = FieldValue.serverTimestamp();
    const notifDoc = { title: body.title, body: body.body, kind: body.kind, route: body.route ?? null, read: false, createdAt: now, source: "admin", sentBy: admin.email ?? admin.uid };

    let targetUids: string[] = [];
    if (body.targetUid) {
      targetUids = [body.targetUid];
    } else {
      // broadcast: users that have any device token
      const usersSnap = await db.collection("users").select().limit(1000).get();
      targetUids = usersSnap.docs.map(d => d.id);
    }

    // store inbox notification per user
    const batchSize = 400;
    for (let i = 0; i < targetUids.length; i += batchSize) {
      const chunk = targetUids.slice(i, i + batchSize);
      const batch = db.batch();
      for (const uid of chunk) {
        const ref = db.collection("users").doc(uid).collection("notifications").doc();
        batch.set(ref, notifDoc);
      }
      await batch.commit();
    }

    // collect tokens
    let tokens: string[] = [];
    if (body.targetUid) {
      const snap = await db.collection("users").doc(body.targetUid).collection("devices").get();
      tokens = snap.docs.map(d => String(d.data().token || "")).filter(Boolean);
    } else {
      const snap = await db.collection("device_tokens").limit(1000).get();
      tokens = snap.docs.map(d => String(d.data().token || "")).filter(Boolean);
    }
    tokens = Array.from(new Set(tokens)).slice(0, 1000);

    let sent = 0;
    if (tokens.length) {
      const res = await adminMessaging().sendEachForMulticast({
        tokens,
        notification: { title: body.title, body: body.body },
        data: { kind: body.kind, route: body.route ?? "", source: "admin" },
        android: { priority: "high" },
      });
      sent = res.successCount;
    }

    return json({ ok: true, usersTargeted: targetUids.length, tokensTargeted: tokens.length, pushSuccess: sent });
  } catch (e) { return errResponse(e); }
}
