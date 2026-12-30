import { json, errResponse } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const since = new Date(Date.now() - 2 * 60 * 1000);
    const snap = await adminDb().collection("presence").where("lastSeenAt", ">", since).limit(200).get().catch(async ()=> {
      // fallback if index/query issue: fetch recent docs
      const s = await adminDb().collection("presence").orderBy("lastSeenAt", "desc").limit(100).get();
      return s;
    });
    const items = snap.docs.map(d => {
      const data = d.data();
      const last = data.lastSeenAt?.toDate?.();
      return { id: d.id, ...data, lastSeenAt: last?.toISOString?.() ?? null, firstSeenAt: data.firstSeenAt?.toDate?.()?.toISOString?.() ?? null, active: !!last && (Date.now() - last.getTime() <= 2*60*1000) };
    }).filter((x:any)=>x.active).sort((a:any,b:any)=>String(b.lastSeenAt||'').localeCompare(String(a.lastSeenAt||'')));
    return json({ count: items.length, items });
  } catch (e) { return errResponse(e); }
}
