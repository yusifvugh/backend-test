import { json, errResponse } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const url = new URL(req.url);
    const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "100", 10) || 100, 1), 300);
    const snap = await adminDb().collection("admin_notifications").orderBy("createdAt", "desc").limit(limit).get().catch(async () => {
      return adminDb().collection("admin_notifications").limit(limit).get();
    });
    const items = snap.docs.map(d => {
      const data = d.data();
      return { id: d.id, ...data, createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null, updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? null, withdrawnAt: data.withdrawnAt?.toDate?.()?.toISOString?.() ?? null };
    });
    items.sort((a:any,b:any)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
    return json({ items });
  } catch (e) { return errResponse(e); }
}
