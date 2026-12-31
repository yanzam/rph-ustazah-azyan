import { mingguRpt, spRpt, type MingguRpt, type SpRpt } from './rpt2027.ts'
import { pentaksiranSekolah, aktivitiSekolah2027 } from './takwimSekolah2027.ts'
import { rptT1 } from './rptT1.ts'

export type MingguSekolah = MingguRpt & { minggu: number; mula: string; tamat: string }
/** Minggu persekolahan 2027 (Kumpulan B, Isnin–Jumaat) mengikut RPT. */
export const senaraiMinggu = mingguRpt.filter(m => m.minggu != null && m.mula && m.tamat) as MingguSekolah[]

const bulanPendek = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis']
const bulanPenuh = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember']
export const namaHari = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']

export function tambahHari(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export function hariDalamMinggu(iso: string): number {
  return new Date(iso + 'T00:00:00Z').getUTCDay()
}
export function tarikhHariIni(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' }).format(new Date())
}
export function formatTarikh(iso: string, penuh = false): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  const [t, b, h] = iso.split('-').map(Number)
  return h + ' ' + (penuh ? bulanPenuh : bulanPendek)[b - 1] + ' ' + t
}
export function julatMinggu(m: MingguSekolah): string {
  return julatTarikh(m.mula, m.tamat)
}
export function julatTarikh(mula: string, tamat: string): string {
  if (mula === tamat) return formatTarikh(mula, true)
  const [, b1, h1] = mula.split('-').map(Number)
  const [t2, b2, h2] = tamat.split('-').map(Number)
  return b1 === b2 ? `${h1}–${h2} ${bulanPenuh[b2 - 1]} ${t2}` : `${h1} ${bulanPendek[b1 - 1]} – ${h2} ${bulanPendek[b2 - 1]} ${t2}`
}
/** Minggu yang mengandungi tarikh (Sabtu/Ahad dikira bersama minggu sebelumnya). */
export function mingguBagiTarikh(iso: string): MingguSekolah | undefined {
  if (cutiPenggalPada(iso)) return undefined
  return senaraiMinggu.find(m => m.mula <= iso && iso <= tambahHari(m.tamat, 2))
}
/** Minggu semasa, atau minggu persekolahan seterusnya jika hari ini cuti / sebelum sesi. */
export function mingguSemasa(hariIni = tarikhHariIni()): MingguSekolah {
  return senaraiMinggu.find(m => hariIni <= m.tamat || (hariIni <= tambahHari(m.tamat, 2) && !cutiPenggalPada(hariIni))) ?? senaraiMinggu[senaraiMinggu.length - 1]
}
export function tarikhSlot(m: MingguSekolah, hari: number): string {
  return tambahHari(m.mula, hari - 1)
}
const bulanLatin: Record<string, number> = { JANUARI: 1, FEBRUARI: 2, MAC: 3, APRIL: 4, MEI: 5, JUN: 6, JULAI: 7, OGOS: 8, SEPTEMBER: 9, OKTOBER: 10, NOVEMBER: 11, DISEMBER: 12 }
export type CutiUmum = { tarikh: string; nama: string }
/**
 * Cuti umum negeri Johor 2027 yang jatuh pada hari persekolahan (Isnin–Jumaat) dan tiada dalam RPT.
 * Rujukan: https://www.johor.gov.my/rakyat/cuti-umum-2-2 (surat edaran 7 Disember 2026).
 */
export const cutiJohor: CutiUmum[] = [
  { tarikh: '2027-01-22', nama: 'HARI THAIPUSAM' },
  { tarikh: '2027-03-23', nama: 'HARI KEPUTERAAN SULTAN JOHOR' },
  { tarikh: '2027-06-08', nama: 'CUTI GANTI AWAL MUHARRAM' },
  { tarikh: '2027-07-12', nama: 'CUTI GANTI HARI HOL ALMARHUM SULTAN ISKANDAR' },
  { tarikh: '2027-10-27', nama: 'CUTI TAMBAHAN DEEPAVALI' },
  { tarikh: '2027-10-28', nama: 'HARI DEEPAVALI' },
  { tarikh: '2027-10-29', nama: 'CUTI TAMBAHAN DEEPAVALI' },
]
const namaHariPenuh = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']
/** Semua cuti umum dalam minggu (RPT dan cuti negeri Johor), mengikut tarikh. */
export function cutiUmumMinggu(m: MingguRpt): CutiUmum[] {
  if (!m.mula || !m.tamat) return []
  const hasil: CutiUmum[] = []
  const padan = m.cutiSebahagian?.match(/CUTI: (\d+) ([A-Z]+)/)
  if (padan && bulanLatin[padan[2]]) hasil.push({
    tarikh: m.mula.slice(0, 4) + '-' + String(bulanLatin[padan[2]]).padStart(2, '0') + '-' + padan[1].padStart(2, '0'),
    nama: m.cutiSebahagian!.replace(/^CUTI: [^:]+: /, '').replace(/ ·.*$/, ''),
  })
  for (const c of cutiJohor) if (m.mula <= c.tarikh && c.tarikh <= m.tamat && !hasil.some(h => h.tarikh === c.tarikh)) hasil.push(c)
  return hasil.sort((a, b) => a.tarikh.localeCompare(b.tarikh))
}
/** Label tarikh cuti umum, contoh "23 Mac (Selasa)". */
export function labelTarikhCuti(tarikh: string): string {
  const [y, b, h] = tarikh.split('-').map(Number)
  const nama = Object.keys(bulanLatin).find(k => bulanLatin[k] === b) ?? ''
  return h + ' ' + nama.charAt(0) + nama.slice(1).toLowerCase() + ' (' + namaHariPenuh[new Date(Date.UTC(y, b - 1, h)).getUTCDay()] + ')'
}
/** Tarikh cuti umum pertama dalam minggu. */
export function tarikhCuti(m: MingguSekolah): string | undefined {
  return cutiUmumMinggu(m)[0]?.tarikh
}
export function tarikhCutiSemua(m: MingguSekolah): string[] {
  return cutiUmumMinggu(m).map(c => c.tarikh)
}
export function namaCuti(m: MingguSekolah): string {
  return cutiUmumMinggu(m).map(c => c.nama).join(' · ')
}
/**
 * Agihan SP RPT Tingkatan 1 selepas mengambil kira tarikh peperiksaan sebenar. Minggu yang ada peperiksaan
 * (walaupun sehari) dilangkau dan SP berganjak ke minggu PdP seterusnya; jika tidak cukup, minggu pengukuhan
 * digunakan, dan baki digabung pada minggu terakhir. Kunci: nombor minggu.
 */
const cacheAgihan = new Map<string, Map<number, string[]>>()
const cacheNilai = new Map<string, Map<number, string>>()
export function agihanSpT1(pep: TarikhPeperiksaan[] = tarikhPeperiksaan()): Map<number, string[]> {
  const kunci = pep.map(p => p.kod + p.mula + p.tamat).join('|')
  const ada = cacheAgihan.get(kunci)
  if (ada) return ada
  // Pemilihan SP seminggu mengikut RPT Tingkatan 1 rasmi (3 SP: al-Quran, satu bidang lain, Jawi).
  const urutan = rptT1.map(w => w.sp)
  const pdp = senaraiMinggu.filter(w => jenisMinggu(w, pep) === 'pdp')
  const lebih = senaraiMinggu.filter(w => jenisMinggu(w, pep) === 'pengukuhan')
  const sasaran = [...pdp, ...lebih.slice(0, Math.max(0, urutan.length - pdp.length))]
  const hasil = new Map<number, string[]>()
  const nilai = new Map<number, string>()
  urutan.forEach((sp, i) => {
    const w = sasaran[Math.round(i * (Math.min(sasaran.length, urutan.length) - 1) / Math.max(1, urutan.length - 1))]
    if (!w) return
    hasil.set(w.minggu, [...(hasil.get(w.minggu) ?? []), ...sp.filter(k => !(hasil.get(w.minggu) ?? []).includes(k))])
    if (rptT1[i].nilai && !nilai.has(w.minggu)) nilai.set(w.minggu, rptT1[i].nilai)
  })
  cacheAgihan.set(kunci, hasil)
  cacheNilai.set(kunci, nilai)
  return hasil
}
/** Nilai Minggu Sivik RPT Tingkatan 1 yang bermula pada minggu itu (selaras dengan agihan SP). */
export function nilaiSivikT1(pep: TarikhPeperiksaan[] = tarikhPeperiksaan()): Map<number, string> {
  agihanSpT1(pep)
  return cacheNilai.get(pep.map(p => p.kod + p.mula + p.tamat).join('|'))!
}
/** SP RPT Tingkatan 1 bagi minggu ini, selaras dengan tarikh peperiksaan. */
export function spMinggu(m: MingguSekolah | undefined, pep?: TarikhPeperiksaan[]): SpRpt[] {
  if (!m) return []
  return (agihanSpT1(pep).get(m.minggu) ?? []).map(kod => spRpt[kod]).filter(Boolean)
}
export function labelJenis(m: MingguSekolah, jenis = m.jenis): string {
  return jenis === 'cuti' ? 'Cuti' : jenis === 'orientasi' ? 'Orientasi' : jenis === 'ujian' ? 'Peperiksaan' : jenis === 'pengukuhan' ? 'Pengukuhan' : 'PdP'
}
/** Bahagikan SP minggu kepada slot kelas secara berturutan. */
export function agihSp<T>(slot: T[], sp: SpRpt[]): Map<T, SpRpt[]> {
  const hasil = new Map<T, SpRpt[]>()
  if (!slot.length) return hasil
  const n = sp.length, k = slot.length
  slot.forEach((s, i) => {
    if (!n) hasil.set(s, [])
    else if (n >= k) hasil.set(s, sp.slice(Math.floor(i * n / k), Math.floor((i + 1) * n / k)))
    else hasil.set(s, [sp[Math.floor(i * n / k)]])
  })
  return hasil
}

export const KOD_PEPERIKSAAN = ['UPSA', 'UASA'] as const
export type TarikhPeperiksaan = { kod: string; nama: string; mula: string; tamat: string; id?: string; lalai: boolean }
/** Tarikh lalai daripada takwim sekolah; tetapan manual yang berbeza masih dihormati. */
const peperiksaanLalai: TarikhPeperiksaan[] = pentaksiranSekolah
export function tarikhPeperiksaan(simpanan: { id: string; kod: string; mula: string; tamat: string }[] = []): TarikhPeperiksaan[] {
  return peperiksaanLalai.map(l => {
    const s = simpanan.find(x => x.kod === l.kod)
    return s ? { ...l, id: s.id, mula: s.mula, tamat: s.tamat, lalai: false } : l
  })
}
export function peperiksaanPada(tarikh: string, senarai: TarikhPeperiksaan[]): TarikhPeperiksaan | undefined {
  return senarai.find(p => p.mula <= tarikh && tarikh <= p.tamat)
}
export type JulatProgram = { id?: string; nama: string; mula: string; tamat: string }
/** Program sekolah yang meliputi tarikh ini (RPH tidak wajib). */
export function programPada<T extends JulatProgram>(tarikh: string, senarai: T[] = []): T | undefined {
  return senarai.find(p => p.mula <= tarikh && tarikh <= p.tamat)
}
/** RPH hari tanpa PdP: hari cuti, minggu orientasi, tarikh peperiksaan atau program sekolah (elemen dan kurikulum tidak wajib). */
export function hariKhas(tarikh: string, senarai: TarikhPeperiksaan[], program: JulatProgram[] = []): boolean {
  const m = mingguBagiTarikh(tarikh)
  return !!cutiPenggalPada(tarikh) || m?.jenis === 'orientasi' || m?.jenis === 'cuti' || (!!m && tarikhCutiSemua(m).includes(tarikh)) || !!peperiksaanPada(tarikh, senarai) || !!programPada(tarikh, program)
}
export function peperiksaanMinggu(m: MingguSekolah, senarai: TarikhPeperiksaan[]): TarikhPeperiksaan[] {
  return senarai.filter(p => p.mula <= m.tamat && m.mula <= p.tamat)
}
/** Jenis minggu selepas mengambil kira tarikh peperiksaan sebenar: minggu ujian RPT tanpa peperiksaan menjadi PdP. */
export function jenisMinggu(m: MingguSekolah, senarai: TarikhPeperiksaan[]): MingguRpt['jenis'] {
  if (m.jenis === 'cuti') return 'cuti'
  if (peperiksaanMinggu(m, senarai).length) return 'ujian'
  return m.jenis === 'ujian' ? 'pdp' : m.jenis
}

/** Cuti penggal KPM Kumpulan B bukan minggu persekolahan. */
export const cutiPenggal = [
  { nama: 'CUTI AWAL PERSEKOLAHAN', mula: '2027-01-03', tamat: '2027-01-03' },
  { nama: 'CUTI PENGGAL 1', mula: '2027-03-06', tamat: '2027-03-14' },
  { nama: 'CUTI PERTENGAHAN TAHUN', mula: '2027-05-22', tamat: '2027-06-06' },
  { nama: 'CUTI PENGGAL 2', mula: '2027-08-28', tamat: '2027-09-05' },
  { nama: 'CUTI AKHIR PERSEKOLAHAN', mula: '2027-12-04', tamat: '2027-12-31' },
]
export function cutiPenggalPada(tarikh: string) {
  return cutiPenggal.find(c => c.mula <= tarikh && tarikh <= c.tamat)
}
export type Peristiwa = { tajuk: string; tarikh: string; jenis: 'cuti' | 'ujian' | 'umum' | 'aktiviti'; rujukan: string; tamat: string; utama?: boolean }
export function senaraiPeristiwa(peperiksaan: TarikhPeperiksaan[] = tarikhPeperiksaan(), program: JulatProgram[] = []): Peristiwa[] {
  const hasil: Peristiwa[] = []
  const tambah = (tajuk: string, mula: string, tamat: string, jenis: Peristiwa['jenis'], utama = true) => hasil.push({ tajuk, tarikh: julatTarikh(mula, tamat), jenis, rujukan: mula, tamat, utama })
  for (const c of cutiPenggal) tambah(c.nama, c.mula, c.tamat, 'cuti')
  for (const m of senaraiMinggu) {
    if (m.jenis === 'cuti') tambah(m.nota ?? 'CUTI', m.mula, m.tamat, 'cuti')
    for (const c of cutiUmumMinggu(m)) hasil.push({ tajuk: c.nama, tarikh: labelTarikhCuti(c.tarikh), jenis: 'umum', rujukan: c.tarikh, tamat: c.tarikh, utama: true })
  }
  const cutiLain = [
    ['2027-02-06', 'TAHUN BARU CINA'], ['2027-02-07', 'TAHUN BARU CINA (HARI KEDUA)'],
    ['2027-02-08', 'AWAL RAMADAN'], ['2027-02-09', 'CUTI GANTI TAHUN BARU CINA'],
    ['2027-03-10', 'HARI RAYA AIDILFITRI'], ['2027-03-11', 'HARI RAYA AIDILFITRI (HARI KEDUA)'],
    ['2027-05-01', 'HARI PEKERJA'], ['2027-05-17', 'HARI RAYA KORBAN'], ['2027-05-20', 'HARI WESAK'],
    ['2027-06-06', 'AWAL MUHARRAM'], ['2027-07-11', 'HARI HOL ALMARHUM SULTAN ISKANDAR'],
    ['2027-08-15', 'MAULIDUR RASUL'], ['2027-08-31', 'HARI KEBANGSAAN'], ['2027-12-25', 'HARI KRISMAS'],
  ]
  for (const [t, nama] of cutiLain) tambah(nama, t, t, 'umum')
  for (const p of peperiksaan) tambah(p.nama, p.mula, p.tamat, 'ujian')
  for (const p of aktivitiSekolah2027) tambah(p.nama, p.mula, p.tamat, 'aktiviti', p.utama ?? false)
  for (const p of program) tambah(p.nama, p.mula, p.tamat, 'aktiviti')
  return hasil.sort((a, b) => a.rujukan.localeCompare(b.rujukan))
}

/** Semua hari persekolahan (Isnin–Jumaat) dalam takwim, tanpa minggu cuti dan cuti umum. Untuk notifikasi di pelayan. */
export function hariSekolahSetahun(): string[] {
  return senaraiMinggu.filter(m => m.jenis !== 'cuti').flatMap(m => {
    const cuti = tarikhCutiSemua(m)
    return [0, 1, 2, 3, 4].map(i => tambahHari(m.mula, i)).filter(t => t <= m.tamat && !cuti.includes(t))
  })
}
