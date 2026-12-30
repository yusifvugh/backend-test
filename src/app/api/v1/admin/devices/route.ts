import { json, errResponse } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const url = new URL(req.url);
    const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "100", 10) || 100, 1), 300);
    const snap = await adminDb().collection("device_tokens").orderBy("updatedAt", "desc").limit(limit).get().catch(async () => {
      return adminDb().collection("device_tokens").limit(limit).get();
    });
    const items = snap.docs.map(d => {
      const data = d.data();
      return { id: d.id, ...data, updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? null, createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null };
    });
    return json({ items });
  } catch (e) { return errResponse(e); }
}
