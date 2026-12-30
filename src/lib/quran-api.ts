export type Surah = { number: number; name: string; englishName: string; englishNameTranslation: string; numberOfAyahs: number; revelationType: string };
export type Ayah = { number: number; numberInSurah: number; juz: number; manzil: number; page: number; ruku: number; hizbQuarter: number; sajda: boolean | {id:number;recommended:boolean;obligatory:boolean}; text: string; surah?: Surah };

const BASE = "https://api.alquran.cloud/v1";

async function get<T>(path: string, revalidate = 3600): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { next: { revalidate } });
  if (!res.ok) throw new Error(`Quran API error ${res.status}`);
  const json = await res.json();
  return json.data as T;
}

export async function listSurahs(): Promise<Surah[]> {
  return get<Surah[]>("/surah");
}

export async function getSurah(surah: number): Promise<{ number:number; name:string; englishName:string; englishNameTranslation:string; revelationType:string; numberOfAyahs:number; ayahs: Ayah[] }> {
  return get(`/surah/${surah}/quran-uthmani`);
}

export async function getAyahDetail(surah: number, ayah: number) {
  // fetch arabic + translation + tafsir in parallel
  const [ar, en, tafsir, audio] = await Promise.all([
    get<any>(`/ayah/${surah}:${ayah}/quran-uthmani`).catch(()=>null),
    get<any>(`/ayah/${surah}:${ayah}/en.sahih`).catch(()=>null),
    get<any>(`/ayah/${surah}:${ayah}/ar.muyassar`).catch(()=>null),
    get<any>(`/ayah/${surah}:${ayah}/ar.alafasy`).catch(()=>null),
  ]);
  return { ar, en, tafsir, audio };
}
