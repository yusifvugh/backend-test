import { json, errResponse } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const db = adminDb();
    const col = db.collection("users").doc(user.uid).collection("notifications");
    const snap = await col.where("read", "==", false).limit(300).get();
    const batch = db.batch();
    for (const doc of snap.docs) batch.set(doc.ref, { read: true, readAt: FieldValue.serverTimestamp() }, { merge: true });
    if (!snap.empty) await batch.commit();
    return json({ ok: true, updated: snap.size });
  } catch (e) {
    return errResponse(e);
  }
}
