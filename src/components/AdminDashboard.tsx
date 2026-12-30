"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getClientAuth, googleProvider, hasFirebaseClientConfig, onAuthStateChanged, signInWithPopup, signOut, type User } from "@/lib/firebase-client";

type Tab = "overview" | "feedback" | "releases" | "notifications" | "devices" | "events" | "quran" | "settings";

async function api(path: string, token: string, init?: RequestInit) {
  const res = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}), Authorization: `Bearer ${token}` } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Request failed (${res.status})`);
  return data;
}

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string>("");
  const [adminOk, setAdminOk] = useState<boolean | null>(null);
  const [error, setError] = useState<string>("");
  const [tab, setTab] = useState<Tab>("overview");

  useEffect(() => {
    if (!hasFirebaseClientConfig()) {
      setLoading(false);
      setError("إعدادات Firebase Web غير مكتملة (NEXT_PUBLIC_FIREBASE_*)." );
      return;
    }
    const auth = getClientAuth();
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setError("");
      setAdminOk(null);
      if (u) {
        try {
          const t = await u.getIdToken();
          setToken(t);
          await api("/api/v1/admin/me", t);
          setAdminOk(true);
        } catch (e: any) {
          setAdminOk(false);
          setError(e.message || "غير مصرح");
        }
      } else {
        setToken("");
      }
      setLoading(false);
    });
  }, []);

  async function login() {
    setError("");
    if (!hasFirebaseClientConfig()) {
      setError("إعدادات Firebase Web غير مكتملة (NEXT_PUBLIC_FIREBASE_*).");
      return;
    }
    try { await signInWithPopup(getClientAuth(), googleProvider); }
    catch (e: any) { setError(e.message || "فشل تسجيل الدخول"); }
  }
  async function logout() { await signOut(getClientAuth()); }

  if (loading) return <div className="min-h-screen grid place-items-center text-slate-600">جارٍ التحميل...</div>;

  if (!user) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <div className="card w-full max-w-md p-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-teal-700 text-white text-2xl font-bold">ف</div>
          <h1 className="text-2xl font-bold">لوحة إدارة الفرقان</h1>
          <p className="mt-2 text-sm text-slate-600">سجّل الدخول بحساب Google المصرّح به.</p>
          {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button onClick={login} className="btn-primary mt-6 w-full">تسجيل الدخول بـ Google</button>
        </div>
      </div>
    );
  }

  if (adminOk === false) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <div className="card w-full max-w-md p-8 text-center">
          <h1 className="text-xl font-bold">غير مصرح</h1>
          <p className="mt-2 text-sm text-slate-600">الحساب {user.email} ليس ضمن ADMIN_EMAILS.</p>
          {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
          <button onClick={logout} className="btn-secondary mt-6 w-full">تسجيل الخروج</button>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "نظرة عامة" },
    { id: "feedback", label: "البلاغات" },
    { id: "releases", label: "الإصدارات" },
    { id: "notifications", label: "الإشعارات" },
    { id: "devices", label: "الأجهزة" },
    { id: "events", label: "أحداث الإصدارات" },
    { id: "quran", label: "القرآن" },
    { id: "settings", label: "الإعدادات" },
  ];

  return (
    <div className="min-h-screen">
      <header className="border-b bg-white/90 backdrop-blur sticky top-0 z-10">
        <div className="container-page flex items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-700 text-white font-bold">ف</div>
            <div>
              <div className="font-bold">AlFurqan Admin</div>
              <div className="text-xs text-slate-500">{user.email}</div>
            </div>
          </div>
          <button onClick={logout} className="btn-secondary">خروج</button>
        </div>
        <div className="container-page flex gap-2 overflow-x-auto pb-3">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`btn ${tab===t.id?"bg-teal-700 text-white":"bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{t.label}</button>
          ))}
        </div>
      </header>
      <main className="container-page py-6">
        {tab === "overview" && <Overview token={token} />}
        {tab === "feedback" && <FeedbackTab token={token} />}
        {tab === "releases" && <ReleasesTab token={token} />}
        {tab === "notifications" && <NotificationsTab token={token} />}
        {tab === "devices" && <DevicesTab token={token} />}
        {tab === "events" && <EventsTab token={token} />}
        {tab === "quran" && <QuranTab />}
        {tab === "settings" && <SettingsTab />}
      </main>
    </div>
  );
}

function Overview({ token }: { token: string }) {
  const [stats, setStats] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/v1/admin/stats", token).then(setStats).catch(e=>setErr(e.message)); }, [token]);
  const cards = [
    { label: "البلاغات", value: stats?.feedbackCount ?? "—" },
    { label: "الأجهزة المسجلة", value: stats?.deviceTokenCount ?? "—" },
    { label: "أحداث الإصدارات", value: stats?.releaseEventCount ?? "—" },
  ];
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">نظرة عامة</h2>
      {err && <p className="mb-4 text-sm text-red-700">{err}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(c => <div key={c.label} className="card p-5"><div className="text-sm text-slate-500">{c.label}</div><div className="mt-2 text-3xl font-bold text-teal-800">{String(c.value)}</div></div>)}
      </div>
      <div className="card p-5 mt-6">
        <h3 className="font-semibold mb-2">حالة النظام</h3>
        <p className="text-sm text-slate-600">API Base: <code className="bg-slate-100 px-1 rounded">/api/v1</code> — Auth: Firebase ID Token + App Check — DB: Firestore — Push: FCM.</p>
      </div>
    </div>
  );
}

function FeedbackTab({ token }: { token: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  async function load() {
    setLoading(true); setErr("");
    try { const d = await api("/api/v1/admin/feedback?limit=100", token); setItems(d.items || []); }
    catch (e: any) { setErr(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [token]);
  async function setStatus(id: string, status: string) {
    try { await api(`/api/v1/admin/feedback/${id}`, token, { method: "PATCH", body: JSON.stringify({ status }) }); await load(); setSelected(null); }
    catch (e: any) { alert(e.message); }
  }
  return (
    <div>
      <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-bold">البلاغات</h2><button className="btn-secondary" onClick={load}>تحديث</button></div>
      {err && <p className="mb-4 text-sm text-red-700">{err}</p>}
      {loading ? <p className="text-slate-500">جارٍ التحميل...</p> : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card overflow-hidden">
            <div className="max-h-[70vh] overflow-auto divide-y">
              {items.length === 0 && <p className="p-4 text-sm text-slate-500">لا توجد بلاغات.</p>}
              {items.map((it) => (
                <button key={it.id} onClick={()=>setSelected(it)} className={`w-full text-right p-4 hover:bg-slate-50 ${selected?.id===it.id?"bg-teal-50":""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium truncate">{it.title || it.type || "بلاغ"}</div>
                    <span className="text-xs rounded-full bg-slate-100 px-2 py-1">{it.status || "new"}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500 truncate">{it.message || ""}</div>
                  <div className="mt-1 text-[11px] text-slate-400">{it.referenceId || it.id} · {it.createdAt ? new Date(it.createdAt).toLocaleString("ar-EG") : ""}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="card p-5 min-h-[200px]">
            {!selected ? <p className="text-sm text-slate-500">اختر بلاغًا لعرض التفاصيل.</p> : (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{selected.title || selected.type || "بلاغ"}</h3>
                    <p className="text-xs text-slate-500 mt-1">{selected.referenceId || selected.id}</p>
                  </div>
                  <span className="text-xs rounded-full bg-teal-50 text-teal-800 px-2 py-1">{selected.status || "new"}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{selected.message}</p>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>النوع: {selected.type || "-"}</div>
                  <div>التصنيف: {selected.category || "-"}</div>
                  <div>الإصدار: {selected.appVersion || "-"}</div>
                  <div>الشاشة: {selected.screen || "-"}</div>
                  <div>UID: <span className="break-all">{selected.uid || "-"}</span></div>
                  <div>الوقت: {selected.createdAt ? new Date(selected.createdAt).toLocaleString("ar-EG") : "-"}</div>
                </div>
                {selected.diagnostics && <details className="text-xs"><summary className="cursor-pointer text-slate-600">Diagnostics</summary><pre className="mt-2 overflow-auto rounded-xl bg-slate-50 p-3 text-[11px]">{JSON.stringify(selected.diagnostics, null, 2)}</pre></details>}
                <div className="flex flex-wrap gap-2 pt-2">
                  {["new","in_review","resolved","rejected"].map(s => <button key={s} onClick={()=>setStatus(selected.id, s)} className="btn-secondary">{s}</button>)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ReleasesTab({ token }: { token: string }) {
  const [form, setForm] = useState<any>({ latestVersionCode: 0, latestVersionName: "", minSupportedVersionCode: 0, apkUrl: "", storeUrl: "", titleAr: "إصدار جديد متاح", messageAr: "", force: false });
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [loading, setLoading] = useState(true);
  useEffect(() => { (async()=>{ try{ const d=await api('/api/v1/admin/releases/android', token); if(d && d.id) setForm({ latestVersionCode:d.latestVersionCode||0, latestVersionName:d.latestVersionName||"", minSupportedVersionCode:d.minSupportedVersionCode||0, apkUrl:d.apkUrl||"", storeUrl:d.storeUrl||"", titleAr:d.titleAr||"إصدار جديد متاح", messageAr:d.messageAr||"", force:!!d.force }); } catch(e:any){ setErr(e.message);} finally{setLoading(false);} })(); }, [token]);
  function set<K extends string>(k:K, v:any){ setForm((p:any)=>({...p,[k]:v})); }
  async function save(){ setMsg(""); setErr(""); try{ await api('/api/v1/admin/releases/android', token, {method:'PUT', body: JSON.stringify({...form, latestVersionCode:Number(form.latestVersionCode), minSupportedVersionCode:Number(form.minSupportedVersionCode)})}); setMsg('تم الحفظ'); } catch(e:any){ setErr(e.message);} }
  if (loading) return <p className="text-slate-500">جارٍ التحميل...</p>;
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">إدارة إصدار Android</h2>
      {msg && <p className="mb-3 text-sm text-green-700">{msg}</p>}
      {err && <p className="mb-3 text-sm text-red-700">{err}</p>}
      <div className="card p-5 grid gap-4 md:grid-cols-2">
        <div><label className="label">Latest version code</label><input className="input" type="number" value={form.latestVersionCode} onChange={e=>set('latestVersionCode',e.target.value)} /></div>
        <div><label className="label">Latest version name</label><input className="input" value={form.latestVersionName} onChange={e=>set('latestVersionName',e.target.value)} /></div>
        <div><label className="label">Min supported version code</label><input className="input" type="number" value={form.minSupportedVersionCode} onChange={e=>set('minSupportedVersionCode',e.target.value)} /></div>
        <div className="flex items-center gap-2 pt-7"><input id="force" type="checkbox" checked={!!form.force} onChange={e=>set('force',e.target.checked)} /><label htmlFor="force" className="text-sm">Force update</label></div>
        <div className="md:col-span-2"><label className="label">APK URL</label><input className="input" value={form.apkUrl} onChange={e=>set('apkUrl',e.target.value)} /></div>
        <div className="md:col-span-2"><label className="label">Store URL</label><input className="input" value={form.storeUrl} onChange={e=>set('storeUrl',e.target.value)} /></div>
        <div><label className="label">Title (AR)</label><input className="input" value={form.titleAr} onChange={e=>set('titleAr',e.target.value)} /></div>
        <div className="md:col-span-2"><label className="label">Message (AR)</label><textarea className="input min-h-[120px]" value={form.messageAr} onChange={e=>set('messageAr',e.target.value)} /></div>
      </div>
      <button className="btn-primary mt-4" onClick={save}>حفظ الإصدار</button>
    </div>
  );
}

function NotificationsTab({ token }: { token: string }) {
  const [form, setForm] = useState({ title: "", body: "", kind: "announcement", route: "", targetUid: "" });
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  function set(k:string,v:string){ setForm(p=>({...p,[k]:v})); }
  async function send(){ setBusy(true); setMsg(""); setErr(""); try{ const d = await api('/api/v1/admin/notifications/send', token, {method:'POST', body: JSON.stringify({...form, route: form.route||null, targetUid: form.targetUid||null})}); setMsg(`تم الإرسال. users=${d.usersTargeted} tokens=${d.tokensTargeted} pushSuccess=${d.pushSuccess}`); } catch(e:any){ setErr(e.message);} finally{setBusy(false);} }
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">إرسال إشعار</h2>
      {msg && <p className="mb-3 text-sm text-green-700">{msg}</p>}
      {err && <p className="mb-3 text-sm text-red-700">{err}</p>}
      <div className="card p-5 grid gap-4 max-w-2xl">
        <div><label className="label">العنوان</label><input className="input" value={form.title} onChange={e=>set('title',e.target.value)} /></div>
        <div><label className="label">النص</label><textarea className="input min-h-[120px]" value={form.body} onChange={e=>set('body',e.target.value)} /></div>
        <div><label className="label">Kind</label><input className="input" value={form.kind} onChange={e=>set('kind',e.target.value)} /></div>
        <div><label className="label">Route (اختياري)</label><input className="input" value={form.route} onChange={e=>set('route',e.target.value)} placeholder="releases / settings / ..." /></div>
        <div><label className="label">Target UID (اختياري - فارغ = بث)</label><input className="input" value={form.targetUid} onChange={e=>set('targetUid',e.target.value)} /></div>
        <button disabled={busy} className="btn-primary" onClick={send}>{busy? 'جارٍ الإرسال...' : 'إرسال'}</button>
      </div>
    </div>
  );
}

function SettingsTab() {
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">الإعدادات</h2>
      <div className="card p-5 space-y-3 text-sm text-slate-700">
        <p><span className="font-medium">ADMIN_EMAILS:</span> يتم ضبطها من متغيرات البيئة على Vercel (قائمة إيميلات مفصولة بفاصلة).</p>
        <p><span className="font-medium">Firebase Admin:</span> اضبط <code>FIREBASE_SERVICE_ACCOUNT_JSON</code> أو متغيرات الخدمة الثلاثة.</p>
        <p><span className="font-medium">App Check:</span> <code>APPCHECK_MODE=monitor</code> ثم <code>enforce</code> بعد التأكد.</p>
        <p><span className="font-medium">Firestore Rules:</span> deny-all للعميل (الباك إند يستخدم Admin SDK).</p>
        <p className="text-slate-500">أي تغيير في env على Vercel يحتاج Redeploy.</p>
      </div>
    </div>
  );
}

function DevicesTab({ token }: { token: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => { api('/api/v1/admin/devices?limit=200', token).then(d=>setItems(d.items||[])).catch(e=>setErr(e.message)); }, [token]);
  return <div><h2 className="text-xl font-bold mb-4">الأجهزة المسجلة ({items.length})</h2>{err && <p className="text-sm text-red-700 mb-3">{err}</p>}<div className="card overflow-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-slate-600"><tr><th className="p-3 text-right">UID</th><th className="p-3 text-right">Platform</th><th className="p-3 text-right">Token</th><th className="p-3 text-right">Updated</th></tr></thead><tbody className="divide-y">{items.map((it:any)=>(<tr key={it.id}><td className="p-3 font-mono text-xs">{it.uid||'-'}</td><td className="p-3">{it.platform||'-'}</td><td className="p-3 font-mono text-xs max-w-[260px] truncate">{it.token||it.id}</td><td className="p-3 text-xs">{it.updatedAt?new Date(it.updatedAt).toLocaleString('ar-EG'):'-'}</td></tr>))}{items.length===0 && <tr><td className="p-4 text-slate-500" colSpan={4}>لا توجد أجهزة بعد.</td></tr>}</tbody></table></div></div>;
}

function EventsTab({ token }: { token: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => { api('/api/v1/admin/events?limit=200', token).then(d=>setItems(d.items||[])).catch(e=>setErr(e.message)); }, [token]);
  return <div><h2 className="text-xl font-bold mb-4">أحداث الإصدارات ({items.length})</h2>{err && <p className="text-sm text-red-700 mb-3">{err}</p>}<div className="card overflow-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-slate-600"><tr><th className="p-3 text-right">Type</th><th className="p-3 text-right">Version</th><th className="p-3 text-right">Platform</th><th className="p-3 text-right">Source</th><th className="p-3 text-right">Time</th></tr></thead><tbody className="divide-y">{items.map((it:any)=>(<tr key={it.id}><td className="p-3">{it.type||'-'}</td><td className="p-3">{it.versionName||it.versionCode||'-'}</td><td className="p-3">{it.platform||'-'}</td><td className="p-3">{it.source||'-'}</td><td className="p-3 text-xs">{it.receivedAt?new Date(it.receivedAt).toLocaleString('ar-EG'):'-'}</td></tr>))}{items.length===0 && <tr><td className="p-4 text-slate-500" colSpan={5}>لا توجد أحداث بعد.</td></tr>}</tbody></table></div></div>;
}

function QuranTab() {
  return <div><h2 className="text-xl font-bold mb-4">مستعرض القرآن</h2><div className="card p-5 space-y-3"><p className="text-slate-700">تم إضافة مستعرض قرآن عام داخل الموقع يعرض كل سورة وكل آية بتفاصيلها (نص، ترجمة، تفسير، صوت، صفحة/جزء/حزب/منزل/ركوع/سجدة).</p><Link className="btn-primary" href="/quran">فتح مستعرض القرآن</Link></div></div>;
}
