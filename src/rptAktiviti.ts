import { aktivitiTingkatan, pelajaranTemplat, type PelajaranTemplat } from './pelajaranT34.ts'
import { pilihanTemplat } from './pilihanTemplat.ts'
import { spRpt } from './rpt2027.ts'
import { rptT4, type PelajaranRptT4 } from './rptT4.ts'
import { agihanSpT1, jenisMinggu, peperiksaanMinggu, senaraiMinggu, type MingguSekolah, type TarikhPeperiksaan } from './minggu.ts'

/** Kumpulan aktiviti templat RPH Tingkatan 4 (INDUKSI, LANGKAH 1, LANGKAH 2, AMALI DAN HAFAZAN, PENUTUP). */
function kumpul(senarai: string[]): Record<string, string[]> {
  const hasil: Record<string, string[]> = {}
  let tajuk = ''
  for (const baris of senarai) {
    if (/^[A-Z&\s\d]+$/.test(baris)) { tajuk = baris; hasil[tajuk] = [] }
    else if (tajuk) hasil[tajuk].push(baris.replace(/^-\s*/, '').trim())
  }
  return hasil
}
const kumpulan = kumpul(aktivitiTingkatan['4'] ?? [])
/** Aktiviti RPH Tingkatan 1 (INDUKSI, P&P, PENUTUP). */
const kumpulanT1 = kumpul(pilihanTemplat.aktiviti)
const ambil = (tajuk: string, cari: string) => (kumpulan[tajuk] ?? []).find(b => b.includes(cari)) ?? ''
const ambilT1 = (cari: string) => Object.values(kumpulanT1).flat().find(b => b.includes(cari)) ?? ''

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

export type BarisRptT4 = { w: MingguSekolah; pelajaran: PelajaranRptT4[]; nilai: string; peperiksaan: TarikhPeperiksaan[]; lebihan?: boolean }
/**
 * RPT Tingkatan 4 disusun mengikut minggu persekolahan aplikasi. Pelajaran diisi mengikut turutan ke dalam minggu PdP;
 * minggu cuti, orientasi dan minggu yang ada peperiksaan (walaupun sehari) dilangkau, jadi jika tarikh UPSA/UASA
 * berubah, pelajaran berganjak sahaja. Pelajaran yang tidak muat diletakkan pada minggu PdP terakhir.
 */
export function barisRptT4(pep: TarikhPeperiksaan[]): BarisRptT4[] {
  const pelajaranMinggu = rptT4.filter(m => m.pelajaran.length)
  const baris: BarisRptT4[] = senaraiMinggu.map(w => ({ w, pelajaran: [], nilai: '', peperiksaan: peperiksaanMinggu(w, pep) }))
  const boleh = baris.filter(b => !['cuti', 'orientasi', 'ujian'].includes(jenisMinggu(b.w, pep) ?? ''))
  pelajaranMinggu.forEach((m, i) => {
    const b = boleh[Math.min(i, boleh.length - 1)]
    if (!b) return
    if (i >= boleh.length) b.lebihan = true
    b.pelajaran.push(...m.pelajaran)
    b.nilai ||= m.nilai
  })
  return baris
}
/** Teks minggu tanpa pelajaran (peperiksaan, cuti atau orientasi). */
export const labelTanpaPelajaran = (b: BarisRptT4) => b.peperiksaan.length ? b.peperiksaan.map(p => p.nama).join(' / ') : b.w.nota?.split('\n')[0] || (b.w.jenis === 'orientasi' ? 'MINGGU ORIENTASI' : b.w.jenis === 'cuti' ? 'CUTI' : '')

/** Cadangan aktiviti RPT Tingkatan 1 daripada senarai aktiviti borang RPH Tingkatan 1. */
export function cadanganAktivitiT1(bidangKod: string, i: number): BarisAktiviti[] {
  const induksi = (kumpulanT1['INDUKSI'] ?? []).filter(b => b.includes(':') && b.split(':')[1].trim())
  const quran = bidangKod === '1.0'
  const hasil: BarisAktiviti[] = []
  if (induksi.length) hasil.push({ peringkat: 'Induksi', teks: induksi[i % induksi.length] })
  if (quran) {
    hasil.push({ peringkat: 'Langkah 1', teks: ambilT1('باچاءن چونتوه') })
    hasil.push({ peringkat: 'Langkah 2', teks: ambilT1('براماي2') })
  } else {
    hasil.push({ peringkat: 'Langkah 1', teks: ambilT1('سكرين LCD') })
    hasil.push({ peringkat: 'Langkah 1', teks: ambilT1('دبهاݢيكن كڤد') })
    hasil.push({ peringkat: 'Langkah 2', teks: ambilT1('ممبنتڠكن حاصيل') })
  }
  const penutup = kumpulanT1['PENUTUP'] ?? []
  if (penutup.length) hasil.push({ peringkat: 'Penutup', teks: penutup[i % penutup.length] })
  return hasil.filter(a => a.teks)
}

/** Satu baris pelajaran dalam RPT bercetak (lajur seperti RPT rasmi). */
export type PelajaranRpt = { tajukRumi?: string; tajuk: string[]; sk: string; sp: string[]; objektif: string[]; aktiviti: string[]; catatan: string[] }
export type BarisRpt = { w: MingguSekolah; peperiksaan: TarikhPeperiksaan[]; lebihan?: boolean; label: string; pelajaran: PelajaranRpt[] }

const nombor = (senarai: string[]) => senarai.map((s, i) => (i + 1) + '. ' + s)
const OBJ = 'ڤد اخير ڤمبلاجرن، موريد داڤت:'
const labelMinggu = (w: MingguSekolah, pep: TarikhPeperiksaan[]) => peperiksaanMinggu(w, pep).map(p => p.nama).join(' / ') || w.nota?.split('\n')[0] || (w.jenis === 'orientasi' ? 'MINGGU ORIENTASI' : w.jenis === 'cuti' ? 'CUTI' : '')

/** RPT bercetak bagi Tingkatan 1 atau 4, selaras dengan tarikh peperiksaan. */
export function rptTingkatan(tingkatan: string, pep: TarikhPeperiksaan[]): BarisRpt[] {
  if (tingkatan === '4') return barisRptT4(pep).map((b, i) => ({
    w: b.w, peperiksaan: b.peperiksaan, lebihan: b.lebihan, label: labelTanpaPelajaran(b),
    pelajaran: b.pelajaran.map(p => {
      const t = pelajaranSk(p.sk)
      const obj = (t?.objektif ?? []).flatMap(o => o.item)
      const pilih = p.sp.map(k => obj[(t?.sp ?? []).findIndex(s => s.startsWith(k + ' '))]).filter(Boolean)
      return {
        tajukRumi: t?.nama, tajuk: [t?.bidang ?? '', (t?.topik[0] ?? '').split(/\s+-\s+|\s*:\s*/)[0]].filter(Boolean),
        sk: (p.sk + ' ' + teksSk(t)).trim(), sp: p.sp.map(s => (s + ' ' + teksSp(t, s)).trim()),
        objektif: [OBJ, ...nombor(pilih.length ? pilih : obj.length ? obj : p.sp.map(s => teksSp(t, s)).filter(Boolean))],
        aktiviti: nombor(cadanganAktiviti(p, i, t).map(a => a.teks)),
        catatan: [b.nilai ? 'ميڠݢو سيۏيق: ' + b.nilai : '', b.lebihan ? 'Pelajaran lebihan' : ''].filter(Boolean),
      }
    }),
  }))
  const agihan = agihanSpT1(pep)
  const sasaran = new Set(agihan.keys())
  return senaraiMinggu.map((w, i) => {
    const sp = (agihan.get(w.minggu) ?? []).map(k => spRpt[k]).filter(Boolean)
    return {
      w, peperiksaan: peperiksaanMinggu(w, pep), label: labelMinggu(w, pep), lebihan: sasaran.has(w.minggu) && w.jenis === 'pengukuhan',
      pelajaran: sp.map(s => ({
        tajuk: [s.bidang, s.tajuk], sk: s.subbidangKod + ' ' + s.subbidang, sp: [s.kod + ' ' + s.tajuk],
        objektif: [OBJ, ...nombor(s.objektif.map(o => o.replace(/^[ivx]+\.\s*/, '').split('\n')[0].trim()))],
        aktiviti: nombor(cadanganAktivitiT1(s.bidangKod, i).map(a => a.teks)),
        catatan: s.catatan.split('\n').filter(Boolean),
      })),
    }
  })
}
