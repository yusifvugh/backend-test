import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  latestVersionCode: z.number().int().nonnegative().optional(),
  latestVersionName: z.string().max(64).optional(),
  minSupportedVersionCode: z.number().int().nonnegative().optional(),
  apkUrl: z.string().url().or(z.literal("")).optional(),
  storeUrl: z.string().url().or(z.literal("")).optional(),
  titleAr: z.string().max(200).optional(),
  messageAr: z.string().max(8000).optional(),
  force: z.boolean().optional(),
  status: z.enum(["draft","published","withdrawn"]).optional(),
  applyToLive: z.boolean().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    const { id } = await ctx.params;
    const body = await readJson(req, schema);
    const db = adminDb();
    const ref = db.collection("release_history").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return json({ error: { code: "not_found", message: "Not found" } }, 404);
    const { applyToLive, ...patch } = body;
    await ref.set({ ...patch, updatedAt: FieldValue.serverTimestamp(), updatedBy: admin.email ?? admin.uid }, { merge: true });
    if (applyToLive) {
      await db.collection("releases").doc("android").set({ ...patch, updatedAt: FieldValue.serverTimestamp(), updatedBy: admin.email ?? admin.uid }, { merge: true });
    }
    const fresh = await ref.get();
    await writeAudit({ actor: admin.email ?? admin.uid, action: 'release.history_update', targetType: 'release_history', targetId: id, details: { applyToLive: !!applyToLive } });
    return json({ ok: true, item: { id, ...fresh.data() } });
  } catch (e) { return errResponse(e); }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    const { id } = await ctx.params;
    await adminDb().collection("release_history").doc(id).delete();
    await writeAudit({ actor: admin.email ?? admin.uid, action: 'release.history_delete', targetType: 'release_history', targetId: id });
    return json({ ok: true, id, deleted: true });
  } catch (e) { return errResponse(e); }
}
