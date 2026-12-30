import Link from "next/link";
import { getSurah } from "@/lib/quran-api";

export const dynamic = 'force-dynamic';

export default async function SurahPage({ params }: { params: Promise<{ surah: string }> }) {
  const { surah: surahParam } = await params;
  const surahNum = Number(surahParam);
  const surah = await getSurah(surahNum);
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="container-page py-8">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link href="/quran" className="hover:text-teal-700">القرآن</Link>
          <span>/</span>
          <span>سورة {surah.name}</span>
        </div>
        <div className="card p-6 mb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-teal-900">{surah.name}</h1>
              <p className="mt-1 text-slate-600">{surah.englishName} — {surah.englishNameTranslation}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-teal-50 px-3 py-1 text-teal-800">رقم السورة: {surah.number}</span>
                <span className="rounded-full bg-slate-100 px-3 py-1">الآيات: {surah.numberOfAyahs}</span>
                <span className="rounded-full bg-slate-100 px-3 py-1">{surah.revelationType === "Meccan" ? "مكية" : "مدنية"}</span>
              </div>
            </div>
            <div className="flex gap-2">
              {surahNum > 1 && <Link className="btn-secondary" href={`/quran/${surahNum - 1}`}>السابق</Link>}
              {surahNum < 114 && <Link className="btn-secondary" href={`/quran/${surahNum + 1}`}>التالي</Link>}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {surah.ayahs.map((a) => (
            <Link key={a.numberInSurah} href={`/quran/${surah.number}/${a.numberInSurah}`} className="card block p-5 hover:border-teal-300 transition">
              <div className="flex items-start justify-between gap-4">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-700 text-white text-sm font-bold">{a.numberInSurah}</div>
                <div className="flex-1">
                  <p className="text-2xl leading-[2.2] text-slate-900 font-[serif]" dir="rtl">{a.text}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
                    <span>صفحة {a.page}</span><span>•</span><span>جزء {a.juz}</span><span>•</span><span>هزب {Math.ceil(a.hizbQuarter/4)}</span><span>•</span><span>رقم عالمي {a.number}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
