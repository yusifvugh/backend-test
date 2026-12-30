import { json, errResponse } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const db = adminDb();
    const [feedback, devices, events] = await Promise.all([
      db.collection("feedback").count().get().catch(() => null),
      db.collection("device_tokens").count().get().catch(() => null),
      db.collection("release_events").count().get().catch(() => null),
    ]);
    return json({
      feedbackCount: feedback?.data().count ?? null,
      deviceTokenCount: devices?.data().count ?? null,
      releaseEventCount: events?.data().count ?? null,
      time: new Date().toISOString(),
    });
  } catch (e) { return errResponse(e); }
}
