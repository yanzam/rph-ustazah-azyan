import { aktivitiDalamJulat } from './takwimSekolah2027.ts'
import { aktivitiTingkatan, pelajaranTemplat, type PelajaranTemplat } from './pelajaranT34.ts'
import { pilihanTemplat } from './pilihanTemplat.ts'
import { spRpt, type SpRpt } from './rpt2027.ts'
import { rptT4, type PelajaranRptT4 } from './rptT4.ts'
import { agihanSpT1, nilaiSivikT1, cutiUmumMinggu, jenisMinggu, peperiksaanMinggu, senaraiMinggu, type MingguSekolah, type TarikhPeperiksaan } from './minggu.ts'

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
const semuaT4 = Object.values(kumpulan).flat()
const semuaT1 = Object.values(kumpulanT1).flat()

export type BarisAktiviti = { peringkat: string; teks: string }
/** Ciri pelajaran yang menentukan aktiviti yang sesuai. teks: teks SK/SP/tajuk untuk carian kata kunci. */
type CiriPelajaran = { tingkatan: '1' | '4'; quran: boolean; teks: string }

/**
 * Cadangan aktiviti RPT disusun HANYA daripada baris aktiviti templat RPH (senarai yang sama dalam borang RPH),
 * disesuaikan dengan jenis pelajaran: tilawah/hafazan al-Quran, amali ibadah (wuduk, tayamum, azan, solat),
 * kefahaman ayat, atau pelajaran ilmu (akidah, ibadah, sirah, adab). Variasi aktiviti berputar mengikut minggu.
 */
function susunAktiviti(c: CiriPelajaran, i: number): BarisAktiviti[] {
  const utama = c.tingkatan === '1' ? semuaT1 : semuaT4
  const lain = c.tingkatan === '1' ? semuaT4 : semuaT1
  const cari = (kunci: string) => utama.find(b => b.includes(kunci)) ?? lain.find(b => b.includes(kunci)) ?? ''
  const pusing = <T,>(senarai: T[]) => senarai[i % senarai.length]
  const ada = (...kunci: string[]) => kunci.some(k => c.teks.includes(k))
  const induksi = ((c.tingkatan === '1' ? kumpulanT1 : kumpulan)['INDUKSI'] ?? []).filter(b => b.split(':')[1]?.trim())
  const hasil: BarisAktiviti[] = []
  const tambah = (peringkat: string, ...kunci: string[]) => { for (const k of kunci) hasil.push({ peringkat, teks: cari(k) }) }

  if (induksi.length) hasil.push({ peringkat: 'Induksi', teks: pusing(induksi) })
  if (c.quran) {
    const hafazan = ada('مڠحفظ', 'حفظن', 'حافظ')
    const kefahaman = ada('كڤهمن', 'کفهمن', 'ترجمه', 'مماهمي', 'ممهمي', 'كفهمن', 'ڤڠاجرن')
    tambah('Langkah 1', 'باچاءن اية2 حفظن', 'باچاءن چونتوه')
    if (kefahaman && !hafazan) tambah('Langkah 1', 'ممباچاكن ترجمهن اية كڤهمن')
    tambah('Langkah 2', 'براماي2')
    if (hafazan) tambah('Hafazan', pusing(['ممباچ اية حفظن دڠن بيمبيڠن ݢورو سچارا كومڤولن', 'ممبيمبيڠ موريد ممباچ اية حفظن سچارا ڤوتوڠن']), 'منيلاي باچاءن حفظن موريد')
    else tambah('Langkah 2', 'منچاتت فرستاسي باچاءن موريد')
  } else {
    const amali = ada('وضوء', 'وضو', 'تيمم', 'اذان', 'ازان', 'اقامة', 'صلاة', 'صلوة', 'عملي', 'سوجود', 'مندي')
    tambah('Langkah 1', 'مڠاءيتكن ايندوكسي', 'سكرين LCD')
    if (amali) {
      const jenis = ada('تيمم') ? 'عملي تيمم' : ada('وضوء', 'وضو') ? 'عملي بروضوء' : ada('اذان', 'ازان', 'اقامة') ? 'عملي ادان' : ada('صلاة', 'صلوة') ? 'عملي صلاة' : 'ملاكوكن عملي دڠن بيمبيڠن ݢورو'
      tambah('Amali', jenis, 'منونجوقکن چونتوه عملي', 'منچاتت ريكود ڤلقساناءن')
    } else {
      const variasi = [
        ['دبهاݢيكن كڤد', 'ممبنتڠكن حاصيل', 'منيلاي ڤمبنتڠن موريد دان'],
        ['ڤتا ڤميکيرن', 'منرڠكن ايديا دان ڤنداڠن'],
        ['gallery walk', 'منيلاي حاصيل كرجا موريد'],
        ['منوليس دكرتس مهجوڠ', 'ممبنتڠكن حاصيل'],
        ['ڤربينچڠن ايسو', 'ممبوات نوتا دان چاتتن ريڠكس'],
      ]
      const [k1, ...k2] = pusing(variasi)
      tambah('Langkah 1', k1)
      tambah('Langkah 2', ...k2)
    }
  }
  tambah('Penutup', pusing(['ڤ.ب.د', 'سوءال جواب', 'ملڠكڤكن بوكو لاتيهن', 'كسيمڤولن دان اولسن']))
  const unik = new Set<string>()
  return hasil.filter(a => a.teks && !unik.has(a.teks) && unik.add(a.teks))
}

/** Cadangan aktiviti RPT Tingkatan 4 (templat RPH Tingkatan 4). */
export function cadanganAktiviti(p: PelajaranRptT4, i: number, pelajaran?: PelajaranTemplat): BarisAktiviti[] {
  const teks = [pelajaran?.nama, pelajaran?.bidang, ...(pelajaran?.topik ?? []), ...(pelajaran?.sk ?? []), ...(pelajaran?.sp ?? []).filter(s => p.sp.some(k => s.startsWith(k + ' ')))].join(' ')
  return susunAktiviti({ tingkatan: '4', quran: p.sk.startsWith('1.'), teks }, i)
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
    const b = boleh[Math.round(i * (Math.min(boleh.length, pelajaranMinggu.length) - 1) / Math.max(1, pelajaranMinggu.length - 1))]
    if (!b) return
    if (b.pelajaran.length) b.lebihan = true
    b.pelajaran.push(...m.pelajaran)
    b.nilai ||= m.nilai
  })
  return baris
}
/** Teks minggu tanpa pelajaran (peperiksaan, cuti atau orientasi). */
export const labelTanpaPelajaran = (b: BarisRptT4) => b.peperiksaan.length ? b.peperiksaan.map(p => p.nama).join(' / ') : (b.w.jenis === 'ujian' ? '' : b.w.nota?.split('\n')[0]) || (b.w.jenis === 'orientasi' ? 'MINGGU ORIENTASI' : b.w.jenis === 'cuti' ? 'CUTI' : 'PENGUKUHAN')

/** Cadangan aktiviti RPT Tingkatan 1 (templat RPH Tingkatan 1). */
export function cadanganAktivitiT1(s: SpRpt, i: number): BarisAktiviti[] {
  return susunAktiviti({ tingkatan: '1', quran: s.bidangKod === '1.0', teks: [s.bidang, s.subbidang, s.tajuk, ...s.objektif].join(' ') }, i)
}

/** Satu baris pelajaran dalam RPT bercetak (lajur seperti RPT rasmi). */
export type PelajaranRpt = { tajukRumi?: string; tajuk: string[]; sk: string; sp: string[]; objektif: string[]; aktiviti: string[]; catatan: string[] }
export type BarisRpt = { w: MingguSekolah; peperiksaan: TarikhPeperiksaan[]; lebihan?: boolean; label: string; pelajaran: PelajaranRpt[] }

const nombor = (senarai: string[]) => senarai.map((s, i) => (i + 1) + '. ' + s)
const OBJ = 'ڤد اخير ڤمبلاجرن، موريد داڤت:'
const labelMinggu = (w: MingguSekolah, pep: TarikhPeperiksaan[]) => peperiksaanMinggu(w, pep).map(p => p.nama).join(' / ') || (w.jenis === 'ujian' ? '' : w.nota?.split('\n')[0]) || (w.jenis === 'orientasi' ? 'MINGGU ORIENTASI' : w.jenis === 'cuti' ? 'CUTI' : 'PENGUKUHAN')

/** RPT bercetak bagi Tingkatan 1 atau 4, selaras dengan tarikh peperiksaan. */
export function rptTingkatan(tingkatan: string, pep: TarikhPeperiksaan[]): BarisRpt[] {
  return rptAsas(tingkatan, pep).map(b => {
    const cuti = cutiUmumMinggu(b.w).map(c => c.tarikh.slice(8, 10) + '/' + c.tarikh.slice(5, 7) + ': CUTI UMUM (' + c.nama + ')')
    const acara = aktivitiDalamJulat(b.w.mula, b.w.tamat).filter(a => a.utama && !['ELH SPM 2027','Kelas Academic Excellent 5 2027 (ADEX)'].includes(a.nama)).map(a => a.nama)
    if (b.pelajaran[0]) b.pelajaran[0] = { ...b.pelajaran[0], catatan: [...cuti, ...acara, ...b.pelajaran[0].catatan] }
    else if (cuti.length || acara.length) b.label = [b.label, ...cuti, ...acara].filter(Boolean).join(' · ')
    return b
  })
}
function rptAsas(tingkatan: string, pep: TarikhPeperiksaan[]): BarisRpt[] {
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
  const nilai = nilaiSivikT1(pep)
  const sasaran = new Set(agihan.keys())
  return senaraiMinggu.map((w, i) => {
    const sp = (agihan.get(w.minggu) ?? []).map(k => spRpt[k]).filter(Boolean)
    return {
      w, peperiksaan: peperiksaanMinggu(w, pep), label: labelMinggu(w, pep), lebihan: sasaran.has(w.minggu) && w.jenis === 'pengukuhan',
      pelajaran: sp.map(s => ({
        tajuk: [s.bidang, s.tajuk], sk: s.subbidangKod + ' ' + s.subbidang, sp: [s.kod + ' ' + s.tajuk],
        objektif: [OBJ, ...nombor(s.objektif.map(o => o.replace(/^[ivx]+\.\s*/, '').split('\n')[0].trim()))],
        aktiviti: nombor(cadanganAktivitiT1(s, i).map(a => a.teks)),
        catatan: [...(nilai.get(w.minggu) ? ['ميڠݢو سيۏيق: ' + nilai.get(w.minggu)] : []), ...s.catatan.split('\n').filter(Boolean)],
      })),
    }
  })
}
