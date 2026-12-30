import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="container-page py-16">
        <div className="max-w-3xl">
          <div className="inline-flex items-center rounded-full bg-teal-50 px-3 py-1 text-sm text-teal-800 mb-4">AlFurqan Backend</div>
          <h1 className="text-4xl font-bold text-slate-900">الفرقان — API + لوحة إدارة + مستعرض القرآن</h1>
          <p className="mt-4 text-lg text-slate-600">باك إند ولوحة إدارة لتطبيق الفرقان، مع مستعرض قرآن يعرض كل آية بتفاصيلها.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/admin" className="btn-primary">لوحة الإدارة</Link>
            <Link href="/quran" className="btn-secondary">تصفح القرآن</Link>
            <Link href="/api/v1/health" className="btn-secondary">Health</Link>
          </div>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["لوحة الإدارة", "متابعة البلاغات، الإصدارات، الإشعارات، الأجهزة، وأحداث التطبيق.", "/admin"],
            ["مستعرض القرآن", "تصفح كل سورة وكل آية مع النص، الترجمة، التفسير، الصوت، والبيانات.", "/quran"],
            ["API", "واجهة متوافقة مع تطبيق الفرقان (feedback, notifications, releases, devices).", "/api/v1/health"],
          ].map(([t,d,h]) => (
            <Link key={String(t)} href={String(h)} className="card p-5 hover:border-teal-300 transition">
              <div className="font-bold text-slate-900">{t}</div>
              <p className="mt-2 text-sm text-slate-600">{d}</p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
