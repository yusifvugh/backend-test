import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export const dynamic = "force-dynamic";

const schema = z.object({
  token: z.string().min(10).max(4096),
  platform: z.string().min(1).max(32).default("android"),
  appVersion: z.string().max(64).optional().nullable(),
  locale: z.string().max(32).optional().nullable(),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const body = await readJson(req, schema);
    const db = adminDb();
    const id = Buffer.from(body.token).toString("base64url").slice(0, 150);
    const ref = db.collection("users").doc(user.uid).collection("devices").doc(id);
    await ref.set({
      token: body.token,
      platform: body.platform,
      appVersion: body.appVersion ?? null,
      locale: body.locale ?? null,
      uid: user.uid,
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    // also keep a flat index for admin sends
    await db.collection("device_tokens").doc(id).set({
      token: body.token,
      platform: body.platform,
      uid: user.uid,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return json({ ok: true });
  } catch (e) {
    return errResponse(e);
  }
}
