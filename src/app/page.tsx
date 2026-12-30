import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[var(--bg)]">
      <div className="container-page py-10 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_.9fr] items-start">
          <div>
            <div className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-sm font-medium text-teal-800">AlFurqan Backend</div>
            <h1 className="mt-5 text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.2]">تشغيل تطبيق الفرقان من لوحة واحدة</h1>
            <p className="mt-5 text-lg text-slate-600 leading-9 max-w-2xl">إدارة الإصدارات والإشعارات والبلاغات والأجهزة وسجل الأحداث. تحكم كامل: نشر، تعديل، سحب، حذف، وتتبع بعد الإرسال.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/admin" className="btn-primary">فتح لوحة الإدارة</Link>
              <Link href="/api/v1/health" className="btn-secondary">حالة الـ API</Link>
            </div>
          </div>

          <div className="card p-6">
            <div className="text-sm font-semibold text-slate-900 mb-4">ملخص القدرات</div>
            <div className="space-y-3">
              {[
                ["الإصدارات", "نشر الإصدار الحي، سجل كامل، تعديل أي سجل، تطبيقه، سحبه، أو حذفه."],
                ["الإشعارات", "إرسال، سجل كامل، تعديل بعد الإرسال، سحب من صناديق المستخدمين، حذف نهائي."],
                ["البلاغات", "استقبال بلاغات التطبيق ومراجعتها وتحديث حالتها."],
                ["التتبع", "الأجهزة المسجلة وأحداث التحديث lifecycle."],
              ].map(([t,d]) => (
                <div key={t} className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                  <div className="font-semibold text-slate-900">{t}</div>
                  <div className="mt-1 text-sm text-slate-600 leading-7">{d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ["آمن", "Firebase Auth + ADMIN_EMAILS + App Check + Firestore deny-all."],
            ["متوافق مع التطبيق", "Endpoints الحالية للتطبيق تعمل كما هي."],
            ["جاهز لـ Vercel", "Next.js App Router + serverless API routes."],
          ].map(([t,d]) => (
            <div key={t} className="card p-5">
              <div className="font-bold text-slate-900">{t}</div>
              <p className="mt-2 text-sm text-slate-600 leading-7">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
