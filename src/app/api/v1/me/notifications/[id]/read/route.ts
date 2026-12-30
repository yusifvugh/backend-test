import { json, errResponse } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req);
    const { id } = await ctx.params;
    const ref = adminDb().collection("users").doc(user.uid).collection("notifications").doc(id);
    await ref.set({ read: true, readAt: FieldValue.serverTimestamp() }, { merge: true });
    return json({ ok: true });
  } catch (e) {
    return errResponse(e);
  }
}
