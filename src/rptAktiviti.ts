import { aktivitiTingkatan, pelajaranTemplat, type PelajaranTemplat } from './pelajaranT34.ts'
import { rptT4, type PelajaranRptT4 } from './rptT4.ts'
import { mingguBagiTarikh, senaraiMinggu, type MingguSekolah } from './minggu.ts'

/** Kumpulan aktiviti templat RPH Tingkatan 4 (INDUKSI, LANGKAH 1, LANGKAH 2, AMALI DAN HAFAZAN, PENUTUP). */
const kumpulan: Record<string, string[]> = {}
{
  let tajuk = ''
  for (const baris of aktivitiTingkatan['4'] ?? []) {
    if (/^[A-Z&\s\d]+$/.test(baris)) { tajuk = baris; kumpulan[tajuk] = [] }
    else if (tajuk) kumpulan[tajuk].push(baris.replace(/^-\s*/, '').trim())
  }
}
const ambil = (tajuk: string, cari: string) => (kumpulan[tajuk] ?? []).find(b => b.includes(cari)) ?? ''

export type BarisAktiviti = { peringkat: string; teks: string }

/** Cadangan aktiviti RPT disusun daripada senarai aktiviti yang sama digunakan dalam borang RPH. */
export function cadanganAktiviti(p: PelajaranRptT4, i: number, pelajaran?: PelajaranTemplat): BarisAktiviti[] {
  const induksi = kumpulan['INDUKSI'] ?? []
  const quran = p.sk.startsWith('1.')
  const amali = /^4\.(20|24)$/.test(p.sk)
  const hafazan = quran && (pelajaran?.sp ?? []).some(s => p.sp.some(k => s.startsWith(k + ' ')) && s.includes('مڠحفظ'))
  const hasil: BarisAktiviti[] = []
  if (induksi.length) hasil.push({ peringkat: 'Induksi', teks: induksi[i % induksi.length] })
  if (quran) {
    hasil.push({ peringkat: 'Langkah 1', teks: ambil('LANGKAH 1', 'باچاءن چونتوه') })
    hasil.push({ peringkat: 'Langkah 2', teks: ambil('LANGKAH 2', 'براماي2') })
    if (hafazan) hasil.push({ peringkat: 'Hafazan', teks: ambil('AMALI DAN HAFAZAN', 'ممباچ اية حفظن دڠن بيمبيڠن ݢورو سچارا كومڤولن') })
  } else {
    hasil.push({ peringkat: 'Langkah 1', teks: ambil('LANGKAH 1', 'سكرين LCD') })
    hasil.push({ peringkat: 'Langkah 1', teks: ambil('LANGKAH 1', 'دبهاݢيكن كڤد') })
    hasil.push({ peringkat: 'Langkah 2', teks: ambil('LANGKAH 2', 'ممبنتڠكن حاصيل') })
    if (amali) hasil.push({ peringkat: 'Amali', teks: ambil('AMALI DAN HAFAZAN', 'ملاكوكن عملي دڠن بيمبيڠن') })
  }
  for (const t of p.teknik) {
    hasil.push(t === 'i-THINK'
      ? { peringkat: 'PAK21', teks: ambil('LANGKAH 2', 'ڤتا ڤميکيرن') + ' (i-THINK)' }
      : { peringkat: 'PAK21', teks: 'Teknik ' + t })
  }
  hasil.push({ peringkat: 'Penutup', teks: i % 2 ? ambil('PENUTUP', 'سوءال جواب') : ambil('PENUTUP', 'ڤ.ب.د') })
  return hasil.filter(a => a.teks)
}

/** Pelajaran templat RPH Tingkatan 4 mengikut kod SK (contoh 1.28). */
const ikutSk = new Map((pelajaranTemplat['4'] ?? []).map(p => [p.sk[0]?.split(' ')[0] ?? '', p]))
export const pelajaranSk = (sk: string) => ikutSk.get(sk)
export function teksSp(p: PelajaranTemplat | undefined, kod: string): string {
  const s = p?.sp.find(x => x.startsWith(kod + ' '))
  return s ? s.slice(kod.length + 1).trim() : ''
}
export const teksSk = (p: PelajaranTemplat | undefined) => p?.sk[0]?.replace(/^\S+\s*/, '') ?? ''

export type BarisRptT4 = { w: MingguSekolah; pelajaran: PelajaranRptT4[]; nilai: string }
/** RPT Tingkatan 4 dipadankan dengan minggu persekolahan aplikasi mengikut tarikh. */
export const barisRptT4: BarisRptT4[] = senaraiMinggu.map(w => {
  const r = rptT4.find(x => mingguBagiTarikh(x.mula) === w)
  return { w, pelajaran: r?.pelajaran ?? [], nilai: r?.pelajaran.length ? r.nilai : '' }
})
