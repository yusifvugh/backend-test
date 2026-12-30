import Link from "next/link";
import { listSurahs } from "@/lib/quran-api";

export const dynamic = 'force-dynamic';

export default async function QuranPage() {
  const surahs = await listSurahs();
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="container-page py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-teal-900">القرآن الكريم</h1>
            <p className="mt-1 text-slate-600">تصفح السور والآيات مع تفاصيل كاملة لكل آية.</p>
          </div>
          <Link href="/admin" className="btn-secondary">لوحة الإدارة</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {surahs.map((s) => (
            <Link key={s.number} href={`/quran/${s.number}`} className="card p-4 hover:border-teal-300 hover:shadow-md transition">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-800 font-bold text-sm">{s.number}</div>
                  <div>
                    <div className="font-semibold">{s.englishName}</div>
                    <div className="text-xs text-slate-500">{s.englishNameTranslation} • {s.numberOfAyahs} آية</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-teal-900">{s.name}</div>
                  <div className="text-[11px] text-slate-500">{s.revelationType === "Meccan" ? "مكية" : "مدنية"}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
