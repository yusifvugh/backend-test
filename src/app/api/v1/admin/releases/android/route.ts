import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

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
    const ref = adminDb().collection("releases").doc("android");
    await ref.set({ ...body, updatedAt: FieldValue.serverTimestamp(), updatedBy: admin.email ?? admin.uid }, { merge: true });
    const snap = await ref.get();
    return json({ ok: true, release: { id: "android", ...snap.data() } });
  } catch (e) { return errResponse(e); }
}
