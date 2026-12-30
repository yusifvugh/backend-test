"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getClientAuth, googleProvider, hasFirebaseClientConfig, onAuthStateChanged, signInWithPopup, signOut, type User } from "@/lib/firebase-client";

type Tab = "overview" | "analytics" | "feedback" | "releases" | "notifications" | "devices" | "events" | "audit" | "settings";

async function api(path: string, token: string, init?: RequestInit) {
  const res = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}), Authorization: `Bearer ${token}` } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Request failed (${res.status})`);
  return data;
}

const navItems: { id: Tab; label: string; hint: string }[] = [
  { id: "overview", label: "نظرة عامة", hint: "حالة النظام والأرقام" },
  { id: "analytics", label: "تحليلات الاستخدام", hint: "الفتح والنشاط والمدة" },
  { id: "feedback", label: "البلاغات", hint: "بلاغات المستخدمين" },
  { id: "releases", label: "الإصدارات", hint: "نشر/تعديل/سحب" },
  { id: "notifications", label: "الإشعارات", hint: "إرسال وسجل كامل" },
  { id: "devices", label: "الأجهزة", hint: "الأجهزة المسجلة" },
  { id: "events", label: "أحداث الإصدارات", hint: "تتبع التحديث" },
  { id: "audit", label: "سجل النشاط", hint: "كل إجراءات الأدمن" },
  { id: "settings", label: "الإعدادات", hint: "إعدادات التشغيل" },
];

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState("");
  const [adminOk, setAdminOk] = useState<boolean | null>(null);
  const [error, setError] = useState("");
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
    if (!hasFirebaseClientConfig()) { setError("إعدادات Firebase Web غير مكتملة (NEXT_PUBLIC_FIREBASE_*)."); return; }
    try { await signInWithPopup(getClientAuth(), googleProvider); }
    catch (e: any) { setError(e.message || "فشل تسجيل الدخول"); }
  }
  async function logout() { await signOut(getClientAuth()); }

  if (loading) return <ShellLoading />;
  if (!user) return <LoginScreen onLogin={login} error={error} />;
  if (adminOk === false) return <DeniedScreen email={user.email || ""} error={error} onLogout={logout} />;

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <div className="lg:grid lg:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="border-b lg:border-b-0 lg:border-l border-[var(--border)] glass lg:min-h-screen lg:sticky lg:top-0">
          <div className="p-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl text-white font-bold shadow-sm" style={{background:'linear-gradient(180deg,#17634D,#135341)'}}>ف</div>
              <div>
                <div className="font-bold text-slate-900">AlFurqan Admin</div>
                <div className="text-xs text-slate-500">لوحة تشغيل التطبيق</div>
              </div>
            </div>
          </div>
          <nav className="p-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {navItems.map((n) => (
              <button key={n.id} onClick={() => setTab(n.id)} className={`w-full rounded-2xl px-3 py-3 text-right transition-all duration-200 ${tab===n.id?"text-white shadow-sm":"text-[var(--text)] hover:bg-[#EFE7D4]"}`} style={tab===n.id?{background:'linear-gradient(180deg,#17634D,#135341)'}:undefined}>
                <div className="text-sm font-semibold">{n.label}</div>
                <div className={`text-[11px] mt-0.5 ${tab===n.id?"text-[#DCEBE5]":"text-[var(--muted)]"}`}>{n.hint}</div>
              </button>
            ))}
          </nav>
          <div className="p-4 mt-auto border-t border-slate-100">
            <div className="text-xs text-slate-500 mb-2 break-all">{user.email}</div>
            <button onClick={logout} className="btn-secondary w-full">تسجيل الخروج</button>
          </div>
        </aside>

        <main className="min-w-0">
          <header className="sticky top-0 z-10 border-b border-[var(--border)] bg-[rgba(245,235,215,0.82)] backdrop-blur">
            <div className="container-page py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--accent)] font-semibold mb-1">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">{navItems.find(n=>n.id===tab)?.label}</h1>
                <p className="text-sm text-[var(--muted)] mt-1">إدارة تشغيل تطبيق الفرقان بنفس روح التطبيق وواجهته.</p>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/" className="btn-secondary">الرئيسية</Link>
                <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200">متصل</span>
              </div>
            </div>
          </header>
          <div className="container-page py-6 animate-fade-up">
            {tab === "overview" && <Overview token={token} />}
            {tab === "analytics" && <AnalyticsTab token={token} />}
            {tab === "feedback" && <FeedbackTab token={token} />}
            {tab === "releases" && <ReleasesTab token={token} />}
            {tab === "notifications" && <NotificationsTab token={token} />}
            {tab === "devices" && <DevicesTab token={token} />}
            {tab === "events" && <EventsTab token={token} />}
            {tab === "audit" && <AuditTab token={token} />}
            {tab === "settings" && <SettingsTab />}
          </div>
        </main>
      </div>
    </div>
  );
}

function ShellLoading() {
  return <div className="min-h-screen grid place-items-center bg-[var(--bg)]"><div className="card p-8 text-center"><div className="h-10 w-10 rounded-full border-4 border-teal-100 border-t-teal-700 animate-spin mx-auto" /><p className="mt-4 text-slate-600">جارٍ التحميل...</p></div></div>;
}
function LoginScreen({ onLogin, error }: { onLogin: ()=>void; error: string }) {
  return (
    <div className="min-h-screen grid place-items-center p-6 bg-[var(--bg)]">
      <div className="card w-full max-w-lg p-8">
        <div className="flex items-center gap-4 mb-6">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-teal-700 text-white text-2xl font-bold">ف</div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">لوحة إدارة الفرقان</h1>
            <p className="text-sm text-slate-500 mt-1">الدخول بحساب Google المصرّح به فقط.</p>
          </div>
        </div>
        {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        <button onClick={onLogin} className="btn-primary w-full">تسجيل الدخول بـ Google</button>
        <p className="mt-4 text-xs text-slate-500 leading-6">تأكد من إعداد `NEXT_PUBLIC_FIREBASE_*` و `ADMIN_EMAILS` في بيئة التشغيل.</p>
      </div>
    </div>
  );
}
function DeniedScreen({ email, error, onLogout }: { email: string; error: string; onLogout: ()=>void }) {
  return (
    <div className="min-h-screen grid place-items-center p-6 bg-[var(--bg)]">
      <div className="card w-full max-w-lg p-8">
        <h1 className="text-xl font-bold text-slate-900">غير مصرح</h1>
        <p className="mt-2 text-sm text-slate-600">الحساب <span className="font-semibold">{email}</span> لا يملك صلاحية الدخول.</p>
        {error && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        <button onClick={onLogout} className="btn-secondary mt-6 w-full">تسجيل الخروج</button>
      </div>
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return <div className="card p-5"><div className="text-sm text-slate-500">{label}</div><div className="mt-2 text-3xl font-bold text-teal-800">{value}</div>{hint && <div className="mt-2 text-xs text-slate-500">{hint}</div>}</div>;
}

function Overview({ token }: { token: string }) {
  const [stats, setStats] = useState<any>(null);
  const [recentFeedback, setRecentFeedback] = useState<any[]>([]);
  const [recentNotifs, setRecentNotifs] = useState<any[]>([]);
  const [recentReleases, setRecentReleases] = useState<any[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => {
    Promise.all([
      api("/api/v1/admin/stats", token),
      api("/api/v1/admin/feedback?limit=5", token).catch(()=>({items:[]})),
      api("/api/v1/admin/notifications?limit=5", token).catch(()=>({items:[]})),
      api("/api/v1/admin/releases/history?limit=5", token).catch(()=>({items:[]})),
    ]).then(([st, fb, nt, rl]: any[]) => {
      setStats(st); setRecentFeedback(fb.items||[]); setRecentNotifs(nt.items||[]); setRecentReleases(rl.items||[]);
    }).catch(e=>setErr(e.message));
  }, [token]);
  return (
    <div className="space-y-6">
      {err && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 stagger">
        <StatCard label="البلاغات" value={stats?.feedbackCount ?? "—"} hint="إجمالي البلاغات المستلمة" />
        <StatCard label="الأجهزة المسجلة" value={stats?.deviceTokenCount ?? "—"} hint="Tokens المسجلة للـ FCM" />
        <StatCard label="أحداث الإصدارات" value={stats?.releaseEventCount ?? "—"} hint="تفاعل المستخدمين مع التحديث" />
        <StatCard label="حالة API" value={stats ? "OK" : "..."} hint={stats?.time ? new Date(stats.time).toLocaleString('ar-EG') : "—"} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="card p-6">
          <h2 className="font-bold text-slate-900 mb-4">آخر البلاغات</h2>
          <div className="space-y-3">
            {recentFeedback.length===0 && <p className="text-sm text-slate-500">لا يوجد.</p>}
            {recentFeedback.map((it:any)=>(<div key={it.id} className="rounded-xl border border-[var(--border)] bg-white/60 p-3"><div className="flex items-center justify-between gap-2"><div className="font-medium text-sm truncate">{it.title||it.type||'بلاغ'}</div><span className="badge bg-slate-100 text-slate-700">{it.status||'new'}</span></div><div className="text-xs text-slate-500 mt-1 line-clamp-2">{it.message||''}</div></div>))}
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-bold text-slate-900 mb-4">آخر الإشعارات</h2>
          <div className="space-y-3">
            {recentNotifs.length===0 && <p className="text-sm text-slate-500">لا يوجد.</p>}
            {recentNotifs.map((it:any)=>(<div key={it.id} className="rounded-xl border border-[var(--border)] bg-white/60 p-3"><div className="flex items-center justify-between gap-2"><div className="font-medium text-sm truncate">{it.title||'-'}</div><span className={`badge ${it.status==='withdrawn'?'bg-amber-50 text-amber-800':'bg-emerald-50 text-emerald-800'}`}>{it.status||'sent'}</span></div><div className="text-xs text-slate-500 mt-1 line-clamp-2">{it.body||''}</div></div>))}
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-bold text-slate-900 mb-4">آخر الإصدارات</h2>
          <div className="space-y-3">
            {recentReleases.length===0 && <p className="text-sm text-slate-500">لا يوجد.</p>}
            {recentReleases.map((it:any)=>(<div key={it.id} className="rounded-xl border border-[var(--border)] bg-white/60 p-3"><div className="flex items-center justify-between gap-2"><div className="font-medium text-sm truncate">{it.latestVersionName||'-'} ({it.latestVersionCode ?? '-'})</div><span className="badge bg-slate-100 text-slate-700">{it.status||'published'}</span></div><div className="text-xs text-slate-500 mt-1 line-clamp-2">{it.messageAr||''}</div></div>))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FeedbackTab({ token }: { token: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [note, setNote] = useState("");
  const [q, setQ] = useState("");
  async function load() { setLoading(true); setErr(""); try { const d = await api("/api/v1/admin/feedback?limit=100", token); setItems(d.items || []); } catch(e:any){ setErr(e.message);} finally{ setLoading(false);} }
  useEffect(() => { load(); }, [token]);
  useEffect(() => { setNote(selected?.adminNote || ""); }, [selected?.id]);
  async function patchSelected(body:any) {
    if (!selected) return;
    try {
      await api(`/api/v1/admin/feedback/${selected.id}`, token, { method: "PATCH", body: JSON.stringify(body) });
      const d = await api(`/api/v1/admin/feedback?limit=100`, token);
      setItems(d.items || []);
      const fresh = (d.items || []).find((x:any)=>x.id===selected.id);
      if (fresh) setSelected(fresh);
    } catch (e:any) { alert(e.message); }
  }
  const filtered = items.filter((it:any)=>{
    const t = `${it.title||""} ${it.message||""} ${it.type||""} ${it.referenceId||""} ${it.uid||""} ${it.status||""}`.toLowerCase();
    return t.includes(q.toLowerCase());
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><p className="text-sm text-slate-500">إجمالي: {items.length}</p><input className="input max-w-xs" placeholder="بحث في البلاغات..." value={q} onChange={e=>setQ(e.target.value)} /></div><button className="btn-secondary" onClick={load}>تحديث</button></div>
      {err && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>}
      {loading ? <div className="card p-6 text-slate-500">جارٍ التحميل...</div> : (
        <div className="grid gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">
          <div className="card overflow-hidden"><div className="max-h-[72vh] overflow-auto divide-y divide-slate-100">
            {filtered.length===0 && <p className="p-5 text-sm text-slate-500">لا توجد بلاغات.</p>}
            {filtered.map((it:any)=>(<button key={it.id} onClick={()=>setSelected(it)} className={`w-full text-right p-4 transition ${selected?.id===it.id?"bg-[#F1F8F5]":"hover:bg-[#FBF7EE]"}`}>
              <div className="flex items-start justify-between gap-2"><div className="font-semibold text-slate-900 truncate">{it.title || it.type || "بلاغ"}</div><span className="badge bg-slate-100 text-slate-700">{it.status || "new"}</span></div>
              <div className="mt-1 text-xs text-slate-500 line-clamp-2">{it.message || ""}</div>
              <div className="mt-2 text-[11px] text-slate-400">{it.referenceId || it.id}</div>
            </button>))}
          </div></div>
          <div className="card p-6 min-h-[260px]">
            {!selected ? <p className="text-sm text-slate-500">اختر بلاغًا لعرض التفاصيل.</p> : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h3 className="text-lg font-bold text-slate-900">{selected.title || selected.type || "بلاغ"}</h3><p className="text-xs text-slate-500 mt-1">{selected.referenceId || selected.id}</p></div>
                  <span className="badge bg-teal-50 text-teal-800">{selected.status || "new"}</span>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 text-sm whitespace-pre-wrap leading-7">{selected.message}</div>
                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  {[ ["النوع",selected.type],["التصنيف",selected.category],["الإصدار",selected.appVersion],["الشاشة",selected.screen],["UID",selected.uid],["الوقت",selected.createdAt?new Date(selected.createdAt).toLocaleString("ar-EG"):null] ].map(([k,v]:any)=>(<div key={k} className="rounded-xl border border-slate-100 px-4 py-3"><div className="text-xs text-slate-500 mb-1">{k}</div><div className="font-medium break-all">{v||"-"}</div></div>))}
                </div>
                {selected.diagnostics && <details className="rounded-xl border border-slate-100 bg-slate-50 p-4"><summary className="cursor-pointer text-sm font-medium text-slate-700">Diagnostics</summary><pre className="mt-3 overflow-auto text-[11px] leading-6">{JSON.stringify(selected.diagnostics, null, 2)}</pre></details>}
                <div>
                  <label className="label">ملاحظة الأدمن</label>
                  <textarea className="input min-h-[110px]" value={note} onChange={e=>setNote(e.target.value)} placeholder="اكتب ملاحظة داخلية أو رد إداري..." />
                  <div className="mt-2 flex gap-2"><button className="btn-primary" onClick={()=>patchSelected({adminNote: note})}>حفظ الملاحظة</button></div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {["new","in_review","resolved","rejected"].map(st => <button key={st} onClick={()=>patchSelected({status: st})} className="btn-secondary">{st}</button>)}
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
  const empty = { latestVersionCode: 0, latestVersionName: "", minSupportedVersionCode: 0, apkUrl: "", storeUrl: "", titleAr: "إصدار جديد متاح", messageAr: "", force: false, status: "published" };
  const [form, setForm] = useState<any>(empty);
  const [history, setHistory] = useState<any[]>([]);
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>(null);
  async function load() {
    setLoading(true); setErr("");
    try {
      const [cur, hist] = await Promise.all([api('/api/v1/admin/releases/android', token), api('/api/v1/admin/releases/history?limit=100', token)]);
      if (cur && cur.id) setForm({ ...empty, ...cur });
      setHistory(hist.items || []);
    } catch(e:any){ setErr(e.message);} finally{ setLoading(false); }
  }
  useEffect(()=>{ load(); }, [token]);
  function set<K extends string>(k:K,v:any){ setForm((p:any)=>({...p,[k]:v})); }
  async function save(){ setMsg(""); setErr(""); try{ await api('/api/v1/admin/releases/android', token, {method:'PUT', body: JSON.stringify({...form, latestVersionCode:Number(form.latestVersionCode), minSupportedVersionCode:Number(form.minSupportedVersionCode)})}); setMsg('تم حفظ الإصدار ونشره كسجل.'); await load(); } catch(e:any){ setErr(e.message);} }
  async function withdrawLive(){ if(!confirm('سحب الإصدار الحالي من التطبيق؟')) return; setErr(""); setMsg(""); try{ await api('/api/v1/admin/releases/android', token, {method:'DELETE'}); setMsg('تم سحب الإصدار الحالي.'); await load(); } catch(e:any){ setErr(e.message);} }
  async function saveHistory(id:string, applyToLive:boolean){ setErr(""); try{ await api(`/api/v1/admin/releases/history/${id}`, token, {method:'PATCH', body: JSON.stringify({...editForm, latestVersionCode:Number(editForm.latestVersionCode), minSupportedVersionCode:Number(editForm.minSupportedVersionCode), applyToLive})}); setEditId(null); setEditForm(null); setMsg(applyToLive?'تم تعديل السجل وتطبيقه على الإصدار الحي.':'تم تعديل السجل.'); await load(); } catch(e:any){ setErr(e.message);} }
  async function deleteHistory(id:string){ if(!confirm('حذف هذا السجل نهائيًا؟')) return; try{ await api(`/api/v1/admin/releases/history/${id}`, token, {method:'DELETE'}); await load(); } catch(e:any){ alert(e.message);} }
  if (loading) return <div className="card p-6 text-slate-500">جارٍ التحميل...</div>;
  return (
    <div className="space-y-6">
      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div><h2 className="text-lg font-bold text-slate-900">الإصدار الحالي (Android)</h2><p className="text-sm text-slate-500 mt-1">هذا ما يراه التطبيق من endpoint `/releases/android`.</p></div>
          <button className="btn-danger" onClick={withdrawLive}>سحب الإصدار الحالي</button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="label">Latest version code</label><input className="input" type="number" value={form.latestVersionCode} onChange={e=>set('latestVersionCode',e.target.value)} /></div>
          <div><label className="label">Latest version name</label><input className="input" value={form.latestVersionName} onChange={e=>set('latestVersionName',e.target.value)} /></div>
          <div><label className="label">Min supported version code</label><input className="input" type="number" value={form.minSupportedVersionCode} onChange={e=>set('minSupportedVersionCode',e.target.value)} /></div>
          <div><label className="label">Status</label><select className="input" value={form.status||'published'} onChange={e=>set('status',e.target.value)}><option value="published">published</option><option value="draft">draft</option><option value="withdrawn">withdrawn</option></select></div>
          <div className="md:col-span-2"><label className="label">APK URL</label><input className="input" value={form.apkUrl} onChange={e=>set('apkUrl',e.target.value)} /></div>
          <div className="md:col-span-2"><label className="label">Store URL</label><input className="input" value={form.storeUrl} onChange={e=>set('storeUrl',e.target.value)} /></div>
          <div><label className="label">Title (AR)</label><input className="input" value={form.titleAr} onChange={e=>set('titleAr',e.target.value)} /></div>
          <div className="flex items-center gap-2 pt-7"><input id="force" type="checkbox" checked={!!form.force} onChange={e=>set('force',e.target.checked)} /><label htmlFor="force" className="text-sm font-medium">Force update</label></div>
          <div className="md:col-span-2"><label className="label">Message (AR)</label><textarea className="input min-h-[120px]" value={form.messageAr} onChange={e=>set('messageAr',e.target.value)} /></div>
        </div>
        <div className="mt-5 flex gap-2"><button className="btn-primary" onClick={save}>حفظ / نشر</button><button className="btn-secondary" onClick={load}>تحديث</button></div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between gap-3 mb-4"><div><h2 className="text-lg font-bold text-slate-900">سجل الإصدارات الكامل</h2><p className="text-sm text-slate-500 mt-1">يمكنك تعديل أي سجل، تطبيقه على الإصدار الحي، أو حذفه.</p></div><span className="badge bg-slate-100 text-slate-700">{history.length}</span></div>
        <div className="table-wrap"><table className="table"><thead><tr><th>الإصدار</th><th>الحالة</th><th>Min</th><th>Force</th><th>الوقت</th><th>إجراءات</th></tr></thead><tbody>
          {history.map((h:any)=> (
            <tr key={h.id}>
              <td><div className="font-medium text-slate-900">{h.latestVersionName || '-'} ({h.latestVersionCode ?? '-'})</div><div className="text-xs text-slate-500 mt-1 line-clamp-2 max-w-[360px]">{h.messageAr || ''}</div></td>
              <td><span className="badge bg-slate-100 text-slate-700">{h.status || 'published'}</span></td>
              <td>{h.minSupportedVersionCode ?? '-'}</td>
              <td>{h.force ? 'نعم':'لا'}</td>
              <td className="text-xs text-slate-500 whitespace-nowrap">{h.createdAt ? new Date(h.createdAt).toLocaleString('ar-EG') : '-'}</td>
              <td><div className="flex flex-wrap gap-2"><button className="btn-secondary" onClick={()=>{ setEditId(h.id); setEditForm({...h}); }}>تعديل</button><button className="btn-ghost" onClick={()=>{ setForm({...form, ...h, status:h.status||'published'}); window.scrollTo({top:0,behavior:'smooth'}); }}>نسخ للنموذج</button><button className="btn-danger" onClick={()=>deleteHistory(h.id)}>حذف</button></div></td>
            </tr>
          ))}
          {history.length===0 && <tr><td colSpan={6} className="p-5 text-slate-500">لا يوجد سجل بعد.</td></tr>}
        </tbody></table></div>
      </div>

      {editId && editForm && (
        <div className="card p-6 border-teal-200">
          <h3 className="font-bold text-slate-900 mb-4">تعديل سجل إصدار</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="label">Version code</label><input className="input" type="number" value={editForm.latestVersionCode ?? 0} onChange={e=>setEditForm((p:any)=>({...p,latestVersionCode:e.target.value}))} /></div>
            <div><label className="label">Version name</label><input className="input" value={editForm.latestVersionName || ''} onChange={e=>setEditForm((p:any)=>({...p,latestVersionName:e.target.value}))} /></div>
            <div><label className="label">Min supported</label><input className="input" type="number" value={editForm.minSupportedVersionCode ?? 0} onChange={e=>setEditForm((p:any)=>({...p,minSupportedVersionCode:e.target.value}))} /></div>
            <div><label className="label">Status</label><select className="input" value={editForm.status||'published'} onChange={e=>setEditForm((p:any)=>({...p,status:e.target.value}))}><option value="published">published</option><option value="draft">draft</option><option value="withdrawn">withdrawn</option></select></div>
            <div className="md:col-span-2"><label className="label">APK URL</label><input className="input" value={editForm.apkUrl||''} onChange={e=>setEditForm((p:any)=>({...p,apkUrl:e.target.value}))} /></div>
            <div className="md:col-span-2"><label className="label">Store URL</label><input className="input" value={editForm.storeUrl||''} onChange={e=>setEditForm((p:any)=>({...p,storeUrl:e.target.value}))} /></div>
            <div className="md:col-span-2"><label className="label">Title AR</label><input className="input" value={editForm.titleAr||''} onChange={e=>setEditForm((p:any)=>({...p,titleAr:e.target.value}))} /></div>
            <div className="md:col-span-2"><label className="label">Message AR</label><textarea className="input min-h-[100px]" value={editForm.messageAr||''} onChange={e=>setEditForm((p:any)=>({...p,messageAr:e.target.value}))} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!editForm.force} onChange={e=>setEditForm((p:any)=>({...p,force:e.target.checked}))} /> Force update</label>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={()=>saveHistory(editId,false)}>حفظ السجل</button>
            <button className="btn-secondary" onClick={()=>saveHistory(editId,true)}>حفظ + تطبيق على الحي</button>
            <button className="btn-ghost" onClick={()=>{setEditId(null); setEditForm(null);}}>إلغاء</button>
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationsTab({ token }: { token: string }) {
  const [form, setForm] = useState({ title: "", body: "", kind: "announcement", route: "", targetUid: "" });
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState<string|null>(null);
  const [editForm, setEditForm] = useState<any>(null);
  const [q, setQ] = useState("");
  async function load(){ try{ const d = await api('/api/v1/admin/notifications?limit=100', token); setItems(d.items||[]);} catch(e:any){ setErr(e.message);} }
  useEffect(()=>{ load(); }, [token]);
  const filtered = items.filter((n:any)=>`${n.title||''} ${n.body||''} ${n.kind||''} ${n.route||''} ${n.status||''}`.toLowerCase().includes(q.toLowerCase()));
  function set(k:string,v:string){ setForm(p=>({...p,[k]:v})); }
  async function send(){ setBusy(true); setMsg(""); setErr(""); try{ const d = await api('/api/v1/admin/notifications/send', token, {method:'POST', body: JSON.stringify({...form, route: form.route||null, targetUid: form.targetUid||null})}); setMsg(`تم الإرسال. id=${d.id} users=${d.usersTargeted} pushSuccess=${d.pushSuccess}`); setForm({ title:"", body:"", kind:"announcement", route:"", targetUid:"" }); await load(); } catch(e:any){ setErr(e.message);} finally{ setBusy(false);} }
  async function saveEdit(){ if(!editId) return; setErr(""); try{ await api(`/api/v1/admin/notifications/${editId}`, token, {method:'PATCH', body: JSON.stringify({title:editForm.title, body:editForm.body, kind:editForm.kind, route:editForm.route||null, status:editForm.status})}); setMsg('تم تعديل الإشعار وتحديث النسخ الموجودة لدى المستخدمين.'); setEditId(null); setEditForm(null); await load(); } catch(e:any){ setErr(e.message);} }
  async function withdraw(id:string){ if(!confirm('سحب الإشعار من صناديق المستخدمين؟ سيبقى في السجل كمسحوب.')) return; try{ await api(`/api/v1/admin/notifications/${id}?mode=withdraw`, token, {method:'DELETE'}); setMsg('تم سحب الإشعار.'); await load(); } catch(e:any){ alert(e.message);} }
  async function hardDelete(id:string){ if(!confirm('حذف الإشعار نهائيًا من السجل ومن صناديق المستخدمين؟')) return; try{ await api(`/api/v1/admin/notifications/${id}?mode=hard`, token, {method:'DELETE'}); setMsg('تم الحذف النهائي.'); await load(); } catch(e:any){ alert(e.message);} }
  return (
    <div className="space-y-6">
      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>}
      <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        <div className="card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-1">إرسال إشعار جديد</h2>
          <p className="text-sm text-slate-500 mb-5">سيتم حفظه في السجل وإرساله إلى inbox المستخدمين وFCM.</p>
          <div className="space-y-4">
            <div><label className="label">العنوان</label><input className="input" value={form.title} onChange={e=>set('title',e.target.value)} /></div>
            <div><label className="label">النص</label><textarea className="input min-h-[130px]" value={form.body} onChange={e=>set('body',e.target.value)} /></div>
            <div><label className="label">النوع (kind)</label><input className="input" value={form.kind} onChange={e=>set('kind',e.target.value)} placeholder="announcement" /></div>
            <div><label className="label">Route (اختياري)</label><input className="input" value={form.route} onChange={e=>set('route',e.target.value)} placeholder="releases / settings / ..." /></div>
            <div><label className="label">Target UID (اختياري - فارغ = بث)</label><input className="input" value={form.targetUid} onChange={e=>set('targetUid',e.target.value)} /></div>
            <button disabled={busy} className="btn-primary w-full" onClick={send}>{busy? 'جارٍ الإرسال...' : 'إرسال الإشعار'}</button>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><div><h2 className="text-lg font-bold text-slate-900">سجل الإشعارات الكامل</h2><p className="text-sm text-slate-500 mt-1">تعديل/سحب/حذف حتى بعد الإرسال.</p></div><div className="flex gap-2"><input className="input max-w-[220px]" placeholder="بحث..." value={q} onChange={e=>setQ(e.target.value)} /><button className="btn-secondary" onClick={load}>تحديث</button></div></div>
          <div className="space-y-3 max-h-[72vh] overflow-auto pr-1">
            {filtered.length===0 && <p className="text-sm text-slate-500">لا يوجد سجل إشعارات.</p>}
            {filtered.map((n:any)=> (
              <div key={n.id} className="rounded-2xl border border-slate-200 p-4 bg-white">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-900">{n.title}</div>
                    <div className="mt-1 text-xs text-slate-500">{n.id} • {n.createdAt ? new Date(n.createdAt).toLocaleString('ar-EG') : ''}</div>
                  </div>
                  <span className={`badge ${n.status==='withdrawn'?'bg-amber-50 text-amber-800':'bg-emerald-50 text-emerald-800'}`}>{n.status || 'sent'}</span>
                </div>
                <p className="mt-3 text-sm text-slate-700 whitespace-pre-wrap leading-7">{n.body}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
                  <span className="rounded-full bg-slate-100 px-2 py-1">kind: {n.kind||'-'}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-1">route: {n.route||'-'}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-1">target: {n.targetUid || 'broadcast'}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-1">push: {n.pushSuccess ?? '-'}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-secondary" onClick={()=>{ setEditId(n.id); setEditForm({...n}); }}>تعديل</button>
                  <button className="btn-ghost" onClick={()=>{ setForm({title:n.title||'', body:n.body||'', kind:n.kind||'announcement', route:n.route||'', targetUid:n.targetUid||''}); window.scrollTo({top:0,behavior:'smooth'}); }}>نسخ كمسودة</button>
                  <button className="btn-ghost" onClick={()=>withdraw(n.id)}>سحب</button>
                  <button className="btn-danger" onClick={()=>hardDelete(n.id)}>حذف نهائي</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {editId && editForm && (
        <div className="card p-6 border-teal-200">
          <h3 className="font-bold text-slate-900 mb-4">تعديل إشعار (حتى بعد الإرسال)</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2"><label className="label">العنوان</label><input className="input" value={editForm.title||''} onChange={e=>setEditForm((p:any)=>({...p,title:e.target.value}))} /></div>
            <div className="md:col-span-2"><label className="label">النص</label><textarea className="input min-h-[120px]" value={editForm.body||''} onChange={e=>setEditForm((p:any)=>({...p,body:e.target.value}))} /></div>
            <div><label className="label">Kind</label><input className="input" value={editForm.kind||''} onChange={e=>setEditForm((p:any)=>({...p,kind:e.target.value}))} /></div>
            <div><label className="label">Route</label><input className="input" value={editForm.route||''} onChange={e=>setEditForm((p:any)=>({...p,route:e.target.value}))} /></div>
            <div><label className="label">Status</label><input className="input" value={editForm.status||'sent'} onChange={e=>setEditForm((p:any)=>({...p,status:e.target.value}))} /></div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={saveEdit}>حفظ التعديل ومزامنته</button>
            <button className="btn-ghost" onClick={()=>{setEditId(null); setEditForm(null);}}>إلغاء</button>
          </div>
        </div>
      )}
    </div>
  );
}

function DevicesTab({ token }: { token: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  async function load(){ try{ const d = await api('/api/v1/admin/devices?limit=200', token); setItems(d.items||[]);} catch(e:any){ setErr(e.message);} }
  useEffect(() => { load(); }, [token]);
  return <div className="space-y-4"><div className="flex items-center justify-between gap-3"><p className="text-sm text-slate-500">إجمالي الأجهزة: {items.length}</p><button className="btn-secondary" onClick={load}>تحديث</button></div>{err && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>}<div className="table-wrap"><table className="table"><thead><tr><th>UID</th><th>Platform</th><th>Token</th><th>آخر تحديث</th></tr></thead><tbody>{items.map((it:any)=>(<tr key={it.id}><td className="font-mono text-xs">{it.uid||'-'}</td><td>{it.platform||'-'}</td><td className="font-mono text-xs max-w-[320px] truncate" title={it.token||it.id}>{it.token||it.id}</td><td className="text-xs whitespace-nowrap">{it.updatedAt?new Date(it.updatedAt).toLocaleString('ar-EG'):'-'}</td></tr>))}{items.length===0 && <tr><td className="p-5 text-slate-500" colSpan={4}>لا توجد أجهزة بعد.</td></tr>}</tbody></table></div></div>;
}

function EventsTab({ token }: { token: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  async function load(){ try{ const d = await api('/api/v1/admin/events?limit=200', token); setItems(d.items||[]);} catch(e:any){ setErr(e.message);} }
  useEffect(() => { load(); }, [token]);
  return <div className="space-y-4"><div className="flex items-center justify-between gap-3"><p className="text-sm text-slate-500">إجمالي الأحداث: {items.length}</p><button className="btn-secondary" onClick={load}>تحديث</button></div>{err && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>}<div className="table-wrap"><table className="table"><thead><tr><th>Type</th><th>Version</th><th>Platform</th><th>Source</th><th>Install hash</th><th>Time</th></tr></thead><tbody>{items.map((it:any)=>(<tr key={it.id}><td><span className="badge bg-slate-100 text-slate-700">{it.type||'-'}</span></td><td>{it.versionName||it.versionCode||'-'}</td><td>{it.platform||'-'}</td><td>{it.source||'-'}</td><td className="font-mono text-xs max-w-[180px] truncate">{it.installIdHash||'-'}</td><td className="text-xs whitespace-nowrap">{it.receivedAt?new Date(it.receivedAt).toLocaleString('ar-EG'):'-'}</td></tr>))}{items.length===0 && <tr><td className="p-5 text-slate-500" colSpan={6}>لا توجد أحداث بعد.</td></tr>}</tbody></table></div></div>;
}

function SettingsTab() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card p-6">
        <h2 className="font-bold text-slate-900 mb-3">إعدادات البيئة (Vercel)</h2>
        <div className="space-y-2 text-sm text-slate-700 leading-7">
          <p><span className="font-semibold">ADMIN_EMAILS</span>: إيميلات الأدمن المصرح لها (مفصولة بفاصلة).</p>
          <p><span className="font-semibold">FIREBASE_SERVICE_ACCOUNT_JSON</span>: مفتاح Service Account (سطر واحد).</p>
          <p><span className="font-semibold">APPCHECK_MODE</span>: <code>monitor</code> أو <code>enforce</code> أو <code>off</code>.</p>
          <p><span className="font-semibold">NEXT_PUBLIC_FIREBASE_*</span>: إعدادات Firebase Web للداشبورد.</p>
        </div>
      </div>
      <div className="card p-6">
        <h2 className="font-bold text-slate-900 mb-3">قواعد الأمان</h2>
        <ul className="space-y-2 text-sm text-slate-700 leading-7">
          <li>Firestore client access مرفوض (deny-all). الباك إند فقط يكتب عبر Admin SDK.</li>
          <li>أدمن الداشبورد = Google Sign-In + إيميل ضمن ADMIN_EMAILS.</li>
          <li>لا تضع Service Account JSON في الشات أو في Git.</li>
          <li>بعد تغيير env على Vercel يلزم Redeploy.</li>
        </ul>
      </div>
    </div>
  );
}

function fmtDur(sec:number){
  sec = Math.max(0, Math.floor(sec||0));
  const h = Math.floor(sec/3600); const m = Math.floor((sec%3600)/60); const s = sec%60;
  if (h>0) return `${h}س ${m}د`;
  if (m>0) return `${m}د ${s}ث`;
  return `${s}ث`;
}

function AnalyticsTab({ token }: { token: string }) {
  const [summary, setSummary] = useState<any>(null);
  const [active, setActive] = useState<any>(null);
  const [err, setErr] = useState("");
  const [days, setDays] = useState(30);
  async function load(d=days){
    setErr("");
    try {
      const [s,a] = await Promise.all([
        api(`/api/v1/admin/analytics/summary?days=${d}`, token),
        api(`/api/v1/admin/analytics/active`, token),
      ]);
      setSummary(s); setActive(a);
    } catch(e:any){ setErr(e.message); }
  }
  useEffect(()=>{ load(days); }, [token, days]);
  const maxSessions = Math.max(1, ...((summary?.items||[]).map((x:any)=>Number(x.sessions||0))));
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-500">تتبع فتح التطبيق، النشاط الحالي، وعدد الجلسات والمدة.</p>
      <div className="flex gap-2">
        {[7,30,90].map(d => <button key={d} className={days===d?"btn-primary":"btn-secondary"} onClick={()=>setDays(d)}>{d} يوم</button>)}
        <button className="btn-secondary" onClick={()=>load(days)}>تحديث</button>
      </div>
    </div>
    {err && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>}

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 stagger">
      <StatCard label="المستخدمون الآن" value={active?.count ?? "—"} hint="نشط خلال آخر دقيقتين" />
      <StatCard label="فتح اليوم" value={summary?.today?.opens ?? "—"} hint="Installs فريدة فتحت اليوم" />
      <StatCard label="جلسات اليوم" value={summary?.today?.sessions ?? "—"} hint="عدد مرات الفتح/الجلسات" />
      <StatCard label="مدة استخدام اليوم" value={fmtDur(Number(summary?.today?.totalDurationSec||0))} hint="إجمالي الوقت داخل التطبيق" />
    </div>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label={`جلسات آخر ${days} يوم`} value={summary?.range?.totalSessions ?? "—"} />
      <StatCard label={`فتحات فريدة (${days} يوم)`} value={summary?.range?.totalOpens ?? "—"} />
      <StatCard label={`إجمالي المدة (${days} يوم)`} value={fmtDur(Number(summary?.range?.totalDurationSec||0))} />
      <StatCard label="متوسط مدة الجلسة" value={fmtDur(Number(summary?.range?.avgDurationSec||0))} hint={`جلسات منتهية: ${summary?.range?.endedSessions ?? 0}`} />
    </div>

    <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
      <div className="card p-6">
        <h2 className="font-bold text-slate-900 mb-4">الجلسات اليومية</h2>
        <div className="space-y-2">
          {(summary?.items||[]).length===0 && <p className="text-sm text-slate-500">لا توجد بيانات بعد. ستظهر بعد إرسال heartbeat من التطبيق.</p>}
          {(summary?.items||[]).map((d:any)=> (
            <div key={d.day} className="grid grid-cols-[90px_1fr_70px] items-center gap-3 text-sm">
              <div className="text-slate-500 text-xs">{d.day}</div>
              <div className="h-3 rounded-full bg-[#EFE7D4] overflow-hidden"><div className="h-full rounded-full" style={{width:`${Math.max(4, (Number(d.sessions||0)/maxSessions)*100)}%`, background:'linear-gradient(90deg,#17634D,#8A6A1E)'}} /></div>
              <div className="font-medium text-slate-700 text-left">{Number(d.sessions||0)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-bold text-slate-900 mb-4">المستخدمون النشطون الآن</h2>
        <div className="space-y-3 max-h-[420px] overflow-auto">
          {(active?.items||[]).length===0 && <p className="text-sm text-slate-500">لا يوجد مستخدم نشط الآن.</p>}
          {(active?.items||[]).map((it:any)=> (
            <div key={it.id} className="rounded-xl border border-[var(--border)] bg-white/60 p-3">
              <div className="flex items-center justify-between gap-2"><div className="font-mono text-xs truncate">{it.installId||it.id}</div><span className="badge bg-emerald-50 text-emerald-800">نشط</span></div>
              <div className="mt-2 text-xs text-slate-500 space-y-1">
                <div>الشاشة: {it.lastScreen||'-'}</div>
                <div>الإصدار: {it.appVersion||'-'} ({it.platform||'-'})</div>
                <div>آخر ظهور: {it.lastSeenAt ? new Date(it.lastSeenAt).toLocaleString('ar-EG') : '-'}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>;
}

function AuditTab({ token }: { token: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  async function load(){ try{ const d = await api('/api/v1/admin/audit?limit=150', token); setItems(d.items||[]);} catch(e:any){ setErr(e.message);} }
  useEffect(()=>{ load(); }, [token]);
  return <div className="space-y-4">
    <div className="flex items-center justify-between gap-3"><p className="text-sm text-slate-500">سجل كل إجراءات الأدمن (إرسال/تعديل/سحب/حذف/نشر).</p><button className="btn-secondary" onClick={load}>تحديث</button></div>
    {err && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>}
    <div className="table-wrap"><table className="table"><thead><tr><th>الوقت</th><th>الممثل</th><th>الإجراء</th><th>الهدف</th><th>تفاصيل</th></tr></thead><tbody>
      {items.map((it:any)=>(<tr key={it.id}><td className="text-xs whitespace-nowrap">{it.createdAt?new Date(it.createdAt).toLocaleString('ar-EG'):'-'}</td><td className="text-xs">{it.actor||'-'}</td><td><span className="badge bg-slate-100 text-slate-700">{it.action||'-'}</span></td><td className="text-xs">{it.targetType||'-'} {it.targetId?`#${it.targetId}`:''}</td><td className="text-xs max-w-[360px]"><pre className="whitespace-pre-wrap break-all font-sans">{it.details?JSON.stringify(it.details):'-'}</pre></td></tr>))}
      {items.length===0 && <tr><td className="p-5 text-slate-500" colSpan={5}>لا يوجد نشاط بعد.</td></tr>}
    </tbody></table></div>
  </div>;
}
