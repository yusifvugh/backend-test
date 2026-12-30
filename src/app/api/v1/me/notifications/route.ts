import { json, errResponse } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    const url = new URL(req.url);
    const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 1), 200);
    const db = adminDb();
    const snap = await db.collection("users").doc(user.uid).collection("notifications")
      .orderBy("createdAt", "desc").limit(limit).get();
    const notifications = snap.docs.map((d) => {
      const data = d.data();
      return {
        notificationId: d.id,
        title: data.title ?? "",
        body: data.body ?? "",
        kind: data.kind ?? "announcement",
        route: data.route ?? null,
        feedbackId: data.feedbackId ?? null,
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
        read: data.read === true,
      };
    });
    return json({ notifications });
  } catch (e) {
    return errResponse(e);
  }
}
