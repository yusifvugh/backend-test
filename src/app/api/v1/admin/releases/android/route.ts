import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  latestVersionCode: z.number().int().nonnegative(),
  latestVersionName: z.string().max(64),
  minSupportedVersionCode: z.number().int().nonnegative().default(0),
  apkUrl: z.string().url().or(z.literal("")).default(""),
  storeUrl: z.string().url().or(z.literal("")).default(""),
  titleAr: z.string().max(200).default("إصدار جديد متاح"),
  messageAr: z.string().max(8000).default(""),
  force: z.boolean().default(false),
  status: z.enum(["draft","published","withdrawn"]).optional(),
});

export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const snap = await adminDb().collection("releases").doc("android").get();
    return json({ id: "android", ...(snap.data() || {}) });
  } catch (e) { return errResponse(e); }
}

export async function PUT(req: Request) {
  try {
    const admin = await requireAdmin(req);
    const body = await readJson(req, schema);
    const db = adminDb();
    const ref = db.collection("releases").doc("android");
    const payload = { ...body, status: body.status ?? "published", updatedAt: FieldValue.serverTimestamp(), updatedBy: admin.email ?? admin.uid };
    await ref.set(payload, { merge: true });
    // append history snapshot
    const histRef = db.collection("release_history").doc();
    await histRef.set({ ...payload, platform: "android", historyId: histRef.id, createdAt: FieldValue.serverTimestamp() });
    const snap = await ref.get();
    await writeAudit({ actor: admin.email ?? admin.uid, action: 'release.publish', targetType: 'release', targetId: 'android', details: { versionCode: body.latestVersionCode, versionName: body.latestVersionName, historyId: histRef.id } });
    return json({ ok: true, release: { id: "android", ...snap.data() }, historyId: histRef.id });
  } catch (e) { return errResponse(e); }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdmin(req);
    const db = adminDb();
    const ref = db.collection("releases").doc("android");
    const snap = await ref.get();
    const prev = snap.data() || {};
    const withdrawn = {
      latestVersionCode: 0, latestVersionName: "", minSupportedVersionCode: 0,
      apkUrl: "", storeUrl: "", titleAr: "لا يوجد إصدار منشور", messageAr: "", force: false,
      status: "withdrawn", updatedAt: FieldValue.serverTimestamp(), updatedBy: admin.email ?? admin.uid,
    };
    await ref.set(withdrawn, { merge: true });
    await db.collection("release_history").add({ ...prev, platform: "android", action: "withdraw_live", createdAt: FieldValue.serverTimestamp(), by: admin.email ?? admin.uid });
    await writeAudit({ actor: admin.email ?? admin.uid, action: 'release.withdraw_live', targetType: 'release', targetId: 'android' });
    return json({ ok: true, withdrawn: true });
  } catch (e) { return errResponse(e); }
}
