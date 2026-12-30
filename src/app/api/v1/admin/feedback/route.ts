import { json, errResponse } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const url = new URL(req.url);
    const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 1), 200);
    const status = url.searchParams.get("status");
    let items: any[] = [];
    if (status) {
      const snap = await adminDb().collection("feedback").where("status", "==", status).limit(limit).get();
      items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      items.sort((a:any,b:any)=>String(b.createdAt?.toDate?.() ?? b.createdAt ?? '').localeCompare(String(a.createdAt?.toDate?.() ?? a.createdAt ?? '')));
    } else {
      const snap = await adminDb().collection("feedback").orderBy("createdAt", "desc").limit(limit).get();
      items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    items = items.map((data:any) => ({ ...data, createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null, updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? null }));
    return json({ items });
  } catch (e) {
    return errResponse(e);
  }
}
