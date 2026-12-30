import Link from "next/link";
import { getAyahDetail, getSurah } from "@/lib/quran-api";

export const dynamic = 'force-dynamic';

export default async function AyahDetailPage({ params }: { params: Promise<{ surah: string; ayah: string }> }) {
  const { surah: sParam, ayah: aParam } = await params;
  const surahNum = Number(sParam);
  const ayahNum = Number(aParam);
  const [detail, surah] = await Promise.all([
    getAyahDetail(surahNum, ayahNum),
    getSurah(surahNum),
  ]);
  const ar = detail.ar;
  const en = detail.en;
  const tafsir = detail.tafsir;
  const audio = detail.audio;
  const meta = ar || {};
  const total = surah.numberOfAyahs;
  const prev = ayahNum > 1 ? { s: surahNum, a: ayahNum - 1 } : (surahNum > 1 ? { s: surahNum - 1, a: null as number | null } : null);
  const next = ayahNum < total ? { s: surahNum, a: ayahNum + 1 } : (surahNum < 114 ? { s: surahNum + 1, a: 1 } : null);

  // For prev when moving to previous surah we don't know last ayah count here; link to surah page.
  const prevHref = prev ? (prev.a ? `/quran/${prev.s}/${prev.a}` : `/quran/${prev.s}`) : null;
  const nextHref = next ? (next.a ? `/quran/${next.s}/${next.a}` : `/quran/${next.s}`) : null;

  const sajda = meta.sajda;
  const sajdaText = !sajda ? "لا" : (typeof sajda === "object" ? (sajda.obligatory ? "سجدة واجبة" : "سجدة مستحبة") : "نعم");

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="container-page py-8 max-w-5xl">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link href="/quran" className="hover:text-teal-700">القرآن</Link>
          <span>/</span>
          <Link href={`/quran/${surahNum}`} className="hover:text-teal-700">{surah.name}</Link>
          <span>/</span>
          <span>آية {ayahNum}</span>
        </div>

        <div className="card p-6 mb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-sm text-slate-500 mb-1">سورة {surah.name} ({surah.englishName})</div>
              <h1 className="text-2xl font-bold text-teal-900">الآية {ayahNum} <span className="text-slate-400 text-lg">/ {total}</span></h1>
            </div>
            <div className="flex gap-2">
              {prevHref && <Link className="btn-secondary" href={prevHref}>السابق</Link>}
              {nextHref && <Link className="btn-primary" href={nextHref}>التالي</Link>}
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-teal-50/50 border border-teal-100 p-6">
            <p className="text-3xl leading-[2.4] text-slate-900 font-[serif] text-center" dir="rtl">{ar?.text || surah.ayahs.find(a=>a.numberInSurah===ayahNum)?.text || ""}</p>
          </div>

          {audio?.audio && (
            <div className="mt-5">
              <div className="label">التلاوة (العفاسي)</div>
              <audio controls className="w-full" src={audio.audio} preload="none" />
            </div>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="font-bold text-teal-900 mb-3">الترجمة (English - Sahih International)</h2>
            <p className="text-slate-700 leading-8" dir="ltr">{en?.text || "غير متاح"}</p>
          </div>
          <div className="card p-5">
            <h2 className="font-bold text-teal-900 mb-3">التفسير (الميسر)</h2>
            <p className="text-slate-700 leading-8" dir="rtl">{tafsir?.text || "غير متاح"}</p>
          </div>
        </div>

        <div className="card p-5 mt-5">
          <h2 className="font-bold text-teal-900 mb-4">تفاصيل الآية</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            {[
              ["السورة", `${surah.name} (${surah.number})`],
              ["اسم السورة (EN)", `${surah.englishName} — ${surah.englishNameTranslation}`],
              ["رقم الآية في السورة", String(ayahNum)],
              ["الرقم العالمي للآية", String(meta.number ?? "-")],
              ["عدد آيات السورة", String(total)],
              ["نوع السورة", surah.revelationType === "Meccan" ? "مكية" : "مدنية"],
              ["الجزء", String(meta.juz ?? "-")],
              ["الصفحة", String(meta.page ?? "-")],
              ["الحزب", String(meta.hizbQuarter ? Math.ceil(meta.hizbQuarter / 4) : "-")],
              ["ربع الحزب", String(meta.hizbQuarter ?? "-")],
              ["المنزل", String(meta.manzil ?? "-")],
              ["الركوع", String(meta.ruku ?? "-")],
              ["سجدة", sajdaText],
            ].map(([k,v]) => (
              <div key={k} className="rounded-xl bg-slate-50 px-4 py-3">
                <div className="text-xs text-slate-500 mb-1">{k}</div>
                <div className="font-medium text-slate-900">{v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5 mt-5">
          <h2 className="font-bold text-teal-900 mb-3">روابط سريعة</h2>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link className="btn-secondary" href={`/quran/${surahNum}`}>كل آيات السورة</Link>
            <a className="btn-secondary" href={`https://quran.com/${surahNum}/${ayahNum}`} target="_blank" rel="noreferrer">فتح على Quran.com</a>
            <a className="btn-secondary" href={`https://api.alquran.cloud/v1/ayah/${surahNum}:${ayahNum}/quran-uthmani`} target="_blank" rel="noreferrer">API JSON</a>
          </div>
        </div>
      </div>
    </main>
  );
}
