import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().min(1).max(2000).optional(),
  kind: z.string().max(64).optional(),
  route: z.string().max(256).optional().nullable(),
  status: z.string().max(64).optional(),
});

async function getTargetUids(db: FirebaseFirestore.Firestore, data: any) {
  if (data?.targetUid) return [String(data.targetUid)];
  const usersSnap = await db.collection("users").select().limit(1000).get();
  return usersSnap.docs.map(d => d.id);
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    const { id } = await ctx.params;
    const body = await readJson(req, schema);
    const db = adminDb();
    const ref = db.collection("admin_notifications").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return json({ error: { code: "not_found", message: "Not found" } }, 404);
    const prev = snap.data() || {};
    const patch = { ...body, updatedAt: FieldValue.serverTimestamp(), updatedBy: admin.email ?? admin.uid };
    await ref.set(patch, { merge: true });

    // sync to user inbox copies
    const uids = await getTargetUids(db, prev);
    const inboxPatch: any = { updatedAt: FieldValue.serverTimestamp() };
    if (body.title !== undefined) inboxPatch.title = body.title;
    if (body.body !== undefined) inboxPatch.body = body.body;
    if (body.kind !== undefined) inboxPatch.kind = body.kind;
    if (body.route !== undefined) inboxPatch.route = body.route;
    if (body.status !== undefined) inboxPatch.status = body.status;
    for (let i=0; i<uids.length; i+=350) {
      const chunk = uids.slice(i,i+350);
      const batch = db.batch();
      for (const uid of chunk) batch.set(db.collection("users").doc(uid).collection("notifications").doc(id), inboxPatch, { merge: true });
      await batch.commit();
    }
    const fresh = await ref.get();
    await writeAudit({ actor: admin.email ?? admin.uid, action: 'notification.update', targetType: 'notification', targetId: id, details: body as any });
    return json({ ok: true, item: { id, ...fresh.data() } });
  } catch (e) { return errResponse(e); }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    const { id } = await ctx.params;
    const url = new URL(req.url);
    const mode = url.searchParams.get("mode") || "withdraw"; // withdraw | hard
    const db = adminDb();
    const ref = db.collection("admin_notifications").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return json({ error: { code: "not_found", message: "Not found" } }, 404);
    const data = snap.data() || {};
    const uids = await getTargetUids(db, data);

    // remove from user inboxes
    for (let i=0; i<uids.length; i+=350) {
      const chunk = uids.slice(i,i+350);
      const batch = db.batch();
      for (const uid of chunk) batch.delete(db.collection("users").doc(uid).collection("notifications").doc(id));
      await batch.commit();
    }

    if (mode === "hard") {
      await ref.delete();
      await writeAudit({ actor: admin.email ?? admin.uid, action: 'notification.delete_hard', targetType: 'notification', targetId: id });
      return json({ ok: true, id, mode: "hard" });
    }
    await ref.set({ status: "withdrawn", withdrawnAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await writeAudit({ actor: admin.email ?? admin.uid, action: 'notification.withdraw', targetType: 'notification', targetId: id });
    return json({ ok: true, id, mode: "withdrawn" });
  } catch (e) { return errResponse(e); }
}
