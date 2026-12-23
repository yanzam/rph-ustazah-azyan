import type { Medan, Rph } from './rph.ts'
import { pilihanTemplat } from './pilihanTemplat.ts'

/** Elemen RPH yang diisi oleh Jana (tanpa AI). Semua nilai diambil daripada senarai pilihan templat RPH. */
export const medanElemen = ['peta', 'aras', 'kbat', 'pentaksiran', 'pak21', 'emk', 'bbm', 'nilai', 'rujukan', 'tp'] as const satisfies readonly Medan[]
export type Elemen = Pick<Rph, (typeof medanElemen)[number]>

/** Elemen kosong: RPH yang belum dijana tidak mempunyai elemen. */
export const elemenKosong = (): Elemen => Object.fromEntries(medanElemen.map(m => [m, ''])) as Elemen

// Ejaan Jawi berbeza-beza (ک/ك, ی/ي, ݢ/ڬ): samakan sebelum mencari kata kunci.
const sama = (t: string) => t.replace(/ک/g, 'ك').replace(/ی/g, 'ي').replace(/ڬ/g, 'ݢ')
/** Pilihan templat yang tepat (pastikan nilai wujud dalam senarai pilihan). */
function pilih(medan: keyof typeof pilihanTemplat, ...nilai: string[]): string {
  const senarai = pilihanTemplat[medan] as string[]
  return [...new Set(nilai.map(v => senarai.find(p => sama(p) === sama(v))).filter((v): v is string => !!v))].join('، ')
}

/** Aras pembelajaran (taksonomi Bloom) daripada kata kerja objektif. Indeks: 0 mengingati … 5 mencipta. */
const ARAS: [string, string[]][] = [
  ['مڠيڠتي', ['مڽاتاكن', 'مڽبوت', 'مڠنل', 'ممباچ', 'مڽناراي', 'مڠحفظ', 'مندڠر', 'منوليس']],
  ['مماهمي', ['منجلسكن', 'منرڠكن', 'مڽاتاكن مقصود', 'مڠهوراي', 'ممهمي', 'مماهمي', 'منترجمه', 'مڠاءيتكن']],
  ['مڠڤليکاسي', ['مڠعملكن', 'مڠامالكن', 'منونجوقكن', 'ملقساناكن', 'مڠاڤليكاسيكن', 'مڽنتوني', 'ممڤراكتيككن', 'عملي']],
  ['مڠاناليسي', ['مڠاناليسيس', 'ممبنديڠكن', 'ممبيذاكن', 'مڠكلسكن', 'مڠاناليسا']],
  ['منيلاي', ['منيلاي', 'مروموس', 'مروموسكن', 'منيلاي', 'منيمڤولكن', 'مڠهوجه']],
  ['منچيڤتا', ['ممبينا', 'منچيڤتا', 'مريك', 'مڠهاسيلكن']],
]

/**
 * Pilih elemen RPH yang sesuai mengikut kurikulum (bidang, SP, objektif) dan aktiviti, hanya daripada pilihan templat.
 * Peraturan ringkas: aras daripada kata kerja objektif, KBAT dan TP mengikut aras tertinggi, peta i-Think mengikut jenis
 * objektif, pentaksiran / PAK-21 / BBM mengikut aktiviti, EMK dan nilai mengikut bidang. i memutar variasi mengikut minggu.
 */
export function elemenSesuai(r: Pick<Rph, 'bidang' | 'tajuk' | 'sk' | 'sp' | 'objektif' | 'aktiviti'>, i = 0): Elemen {
  const obj = sama(r.objektif), akt = sama(r.aktiviti), kur = sama([r.bidang, r.tajuk, r.sk, r.sp].join(' '))
  const ada = (teks: string, ...kunci: string[]) => kunci.some(k => teks.includes(sama(k)))
  const quran = ada(kur, 'القرءان', 'قرءان', 'تجويد', 'سورة', 'اية', 'تلاوة')
  const jawi = ada(kur, 'جاوي')
  const akhlak = ada(kur, 'ادب', 'اخلاق')
  const sirah = ada(kur, 'سيرة', 'سجاره')
  const ibadah = ada(kur, 'فقه', 'عبادة', 'صلاة', 'وضوء', 'طهارة', 'ڤواسا', 'زكاة', 'حج')
  const akidah = ada(kur, 'عقيدة', 'ايمان', 'الله')

  const aras = ARAS.map(([nama, kunci], n) => ({ nama, n, ada: kunci.some(k => obj.includes(sama(k))) })).filter(a => a.ada)
  if (!aras.length) aras.push({ nama: 'مڠيڠتي', n: 0, ada: true }, { nama: 'مماهمي', n: 1, ada: true })
  const tinggi = Math.max(...aras.map(a => a.n))

  const peta = ada(obj, 'ممبنديڠكن', 'ڤربيذاءن', 'ڤرسماءن') ? 'بوءيه برݢندا'
    : ada(obj, 'كسن', 'سبب', 'اكيبت', 'حكمه', 'كڤنتيڠن', 'فضيلة', 'كلبيهن') ? 'ڤلباݢاي الير'
      : ada(obj, 'چارا', 'لڠكه', 'تاتاچارا', 'كاءيده', 'عملي', 'ڤروسيس', 'اوروتن') ? 'الير'
        : ada(obj, 'جنيس', 'ڤمباهاݢين', 'باهاݢين', 'كاتݢوري', 'ڤمبهاݢين') ? 'ڤوکوق'
          : ada(obj, 'منجلسكن', 'منرڠكن', 'مقصود', 'ڤڠرتين', 'تعريف', 'چيري') ? 'بوءيه'
            : 'بولتن'

  const kbat = tinggi >= 5 ? 'سينتيسيس \\ كريتيۏيتي' : tinggi === 4 ? 'ڤنيلاين' : tinggi === 3 ? 'اناليسيس' : tinggi === 2 ? 'اڤليكاسي' : 'ڤنعقلن'
  const tp = String(Math.min(6, Math.max(2, tinggi + 2)))

  const kumpulan = ada(akt, 'كومڤولن', 'كمڤولن')
  const bentang = ada(akt, 'ممبنتڠكن', 'ڤمبنتڠن')
  const amali = ada(akt, 'عملي') || ada(obj, 'عملي', 'مڠعملكن')
  const pentaksiran = pilih('pentaksiran',
    ...(quran ? ['ڤمرهاتين', 'عملي'] : amali ? ['عملي', 'ڤمرهاتين'] : bentang ? ['ڤمبنتڠن', 'سؤال جواب'] : ['سؤال جواب', 'لاتيهن برتوليس']),
    ...(ada(akt, 'بوكو لاتيهن', 'موديول', 'لاتيهن') ? ['لاتيهن برتوليس'] : []))

  const pak21 = pilih('pak21',
    ada(akt, 'gallery walk') ? '"Gallery Walk"' : ada(akt, 'لاكونن') ? '"Role Play"' : kumpulan ? '"Round Table"' : quran ? 'ماهير بركومونيكاسي' : '"Think Pair Share"',
    kumpulan ? 'كرجا سڤاسوقن' : tinggi >= 3 ? 'ڤميكير' : ['برمعلومت', 'ڤميكير', 'برصيفت ايڠين تاهو'][i % 3])

  const lcd = ada(akt, 'LCD', 'ۏيديو', 'سلايد', 'سكرين')
  const emk = pilih('emk', jawi ? 'بهاس' : 'نيلاي مورني', ...(lcd ? ['تيكنولوجي معلومات دان كومونيكاسي'] : sirah ? ['فاتريوتيسمى'] : []))
  const bbm = pilih('bbm', 'بوكو تيك س', ...(lcd ? ['ايل-سي-دي ڤروجيکتر (LCD)'] : []), ...(ada(akt, 'مهجوڠ', 'مهجوِڠ') ? ['كرتس مهجوِڠ'] : []), ...(ada(akt, 'كد مانيلا') ? ['كد مانيلا'] : []))

  const nilaiBidang = quran || akidah || ibadah ? 'ڤڠوروسن سڤريتوال' : akhlak ? 'باءيق هاتي' : sirah ? 'كبرانين' : jawi ? 'ڤمبلاجرن سڤنجڠ حياة' : 'تڠݢوڠجاوب سوسيال'
  const nilai = pilih('nilai', nilaiBidang, kumpulan ? 'كرجا برڤاسوقن' : ['كراجينن', 'كجوجورن', 'كبيبسن', 'ڤمبلاجرن سڤنجڠ حياة'][i % 4])
  const rujukan = pilih('rujukan', 'بوکو تيک س', ...(ada(akt, 'نوتا') ? ['نوتا'] : []), ...(ada(akt, 'موديول') ? ['موديول'] : []))

  return {
    peta: pilih('peta', peta) || pilih('peta', 'بولتن'),
    aras: pilih('aras', ...aras.slice(0, 3).map(a => a.nama)),
    kbat: pilih('kbat', kbat), pentaksiran, pak21, emk, bbm, nilai, rujukan, tp,
  }
}
