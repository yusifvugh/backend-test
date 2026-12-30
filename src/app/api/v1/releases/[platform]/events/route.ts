import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export const dynamic = "force-dynamic";

const schema = z.object({
  eventId: z.string().min(1).max(128),
  type: z.enum(["update_prompt_shown", "update_opened", "update_dismissed", "update_installed"]),
  versionCode: z.number().int().nonnegative(),
  versionName: z.string().max(64).optional().nullable(),
  source: z.string().max(64).optional().nullable(),
  platform: z.string().max(32).optional().nullable(),
  installIdHash: z.string().max(128).optional().nullable(),
  ts: z.string().optional().nullable(),
});

export async function POST(req: Request, ctx: { params: Promise<{ platform: string }> }) {
  try {
    const { platform } = await ctx.params;
    const body = await readJson(req, schema);
    const db = adminDb();
    const ref = db.collection("release_events").doc(body.eventId);
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists) return; // idempotent
      tx.set(ref, { ...body, platform, receivedAt: FieldValue.serverTimestamp() });
    });
    return json({ ok: true });
  } catch (e) {
    return errResponse(e);
  }
}
