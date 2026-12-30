import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireAdmin } from "@/lib/auth";
import { adminDb, adminMessaging } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { writeAudit } from "@/lib/audit";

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
    const centralRef = db.collection("admin_notifications").doc();
    const route = body.route && body.route.trim() ? body.route.trim() : null;
    const notifPayload = {
      title: body.title,
      body: body.body,
      kind: body.kind,
      route,
      targetUid: body.targetUid ?? null,
      status: "sent",
      createdAt: now,
      updatedAt: now,
      sentBy: admin.email ?? admin.uid,
      withdrawnAt: null,
    };

    let targetUids: string[] = [];
    if (body.targetUid) {
      targetUids = [body.targetUid];
    } else {
      const usersSnap = await db.collection("users").select().limit(1000).get();
      targetUids = usersSnap.docs.map(d => d.id);
    }

    await centralRef.set({ ...notifPayload, targetCount: targetUids.length });

    // store inbox notification per user (same id for easy sync)
    const inboxDoc = { title: body.title, body: body.body, kind: body.kind, route, read: false, createdAt: now, updatedAt: now, source: "admin", sentBy: admin.email ?? admin.uid, adminNotificationId: centralRef.id, status: "sent" };
    const batchSize = 350;
    for (let i = 0; i < targetUids.length; i += batchSize) {
      const chunk = targetUids.slice(i, i + batchSize);
      const batch = db.batch();
      for (const uid of chunk) {
        const ref = db.collection("users").doc(uid).collection("notifications").doc(centralRef.id);
        batch.set(ref, inboxDoc, { merge: true });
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
        data: { kind: body.kind, route: route ?? "", source: "admin", notificationId: centralRef.id },
        android: { priority: "high" },
      });
      sent = res.successCount;
    }

    await centralRef.set({ pushSuccess: sent, tokensTargeted: tokens.length }, { merge: true });
    await writeAudit({ actor: admin.email ?? admin.uid, action: 'notification.send', targetType: 'notification', targetId: centralRef.id, details: { title: body.title, kind: body.kind, route: body.route ?? null, targetUid: body.targetUid ?? null, usersTargeted: targetUids.length, pushSuccess: sent } });
    return json({ ok: true, id: centralRef.id, usersTargeted: targetUids.length, tokensTargeted: tokens.length, pushSuccess: sent });
  } catch (e) { return errResponse(e); }
}
