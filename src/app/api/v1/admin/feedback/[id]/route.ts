import { z } from "zod";
import { json, errResponse } from "@/lib/http";
import { readJson } from "@/lib/validation";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  status: z.enum(["new", "in_review", "resolved", "rejected"]).optional(),
  adminNote: z.string().max(4000).optional().nullable(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    const { id } = await ctx.params;
    const body = await readJson(req, schema);
    const ref = adminDb().collection("feedback").doc(id);
    await ref.set({ ...body, updatedAt: FieldValue.serverTimestamp(), updatedBy: admin.email ?? admin.uid }, { merge: true });
    const snap = await ref.get();
    await writeAudit({ actor: admin.email ?? admin.uid, action: "feedback.update", targetType: "feedback", targetId: id, details: body as any });
    return json({ id: snap.id, ...snap.data() });
  } catch (e) { return errResponse(e); }
}
