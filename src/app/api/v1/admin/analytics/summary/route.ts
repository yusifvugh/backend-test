import { json, errResponse } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

function daysAgo(n: number) {
  const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0,10);
}

export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const url = new URL(req.url);
    const days = Math.min(Math.max(parseInt(url.searchParams.get("days") || "30", 10) || 30, 1), 120);
    const from = daysAgo(days - 1);
    const db = adminDb();
    const snap = await db.collection("analytics_daily").where("day", ">=", from).get().catch(async ()=> db.collection("analytics_daily").limit(120).get());
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter((x:any)=>String(x.day||'') >= from)
      .sort((a:any,b:any)=>String(a.day||'').localeCompare(String(b.day||'')));
    const today = new Date().toISOString().slice(0,10);
    const todayDoc = items.find((x:any)=>x.day===today) || {};
    const sum = (k:string) => items.reduce((acc:number, x:any)=>acc + (Number(x[k]||0)||0), 0);
    const totalSessions = sum('sessions');
    const totalDurationSec = sum('totalDurationSec');
    const endedSessions = sum('endedSessions');
    const avgDurationSec = endedSessions > 0 ? Math.round(totalDurationSec / endedSessions) : 0;
    return json({
      today: {
        day: today,
        opens: Number((todayDoc as any).uniqueInstalls || 0),
        sessions: Number((todayDoc as any).sessions || 0),
        heartbeats: Number((todayDoc as any).heartbeats || 0),
        totalDurationSec: Number((todayDoc as any).totalDurationSec || 0),
      },
      range: { days, from, to: today, totalSessions, totalOpens: sum('uniqueInstalls'), totalDurationSec, avgDurationSec, endedSessions },
      items,
    });
  } catch (e) { return errResponse(e); }
}
