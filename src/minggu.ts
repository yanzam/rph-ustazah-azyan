import { mingguRpt, spRpt, type MingguRpt, type SpRpt } from './rpt2027.ts'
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
  return senaraiMinggu.find(m => m.mula <= iso && iso <= tambahHari(m.tamat, 2))
}
/** Minggu semasa, atau minggu persekolahan seterusnya jika hari ini cuti / sebelum sesi. */
export function mingguSemasa(hariIni = tarikhHariIni()): MingguSekolah {
  return senaraiMinggu.find(m => hariIni <= tambahHari(m.tamat, 2)) ?? senaraiMinggu[senaraiMinggu.length - 1]
}
export function tarikhSlot(m: MingguSekolah, hari: number): string {
  return tambahHari(m.mula, hari - 1)
}
const bulanLatin: Record<string, number> = { JANUARI: 1, FEBRUARI: 2, MAC: 3, APRIL: 4, MEI: 5, JUN: 6, JULAI: 7, OGOS: 8, SEPTEMBER: 9, OKTOBER: 10, NOVEMBER: 11, DISEMBER: 12 }
export type CutiUmum = { tarikh: string; nama: string }
/**
 * Cuti umum negeri Johor 2027 yang jatuh pada hari persekolahan (Isnin–Jumaat) dan tiada dalam RPT.
 * Cuti Johor lain jatuh dalam minggu cuti atau hujung minggu: Awal Ramadan (8 Feb), Hari Raya Aidilfitri (10–11 Mac),
 * Hari Hol Almarhum Sultan Iskandar (10 Julai, Sabtu).
 */
export const cutiJohor: CutiUmum[] = [
  { tarikh: '2027-01-22', nama: 'HARI THAIPUSAM' },
  { tarikh: '2027-03-23', nama: 'HARI KEPUTERAAN SULTAN JOHOR' },
  { tarikh: '2027-06-08', nama: 'CUTI GANTI AWAL MUHARRAM' },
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
    const w = sasaran[Math.min(i, sasaran.length - 1)]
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
/** Tarikh cadangan RPT bagi UPSA dan UASA (digunakan jika pengguna belum menetapkan tarikh sendiri). */
const peperiksaanLalai: TarikhPeperiksaan[] = KOD_PEPERIKSAAN.flatMap(kod => {
  const w = senaraiMinggu.find(m => m.jenis === 'ujian' && m.nota?.includes('(' + kod + ')'))
  return w ? [{ kod, nama: (w.nota ?? kod).split('\n')[0], mula: w.mula, tamat: w.tamat, lalai: true }] : []
})
/** Tarikh UPSA dan UASA: tarikh yang disimpan pengguna, jika tiada tarikh cadangan RPT. */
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
  return m?.jenis === 'orientasi' || m?.jenis === 'cuti' || (!!m && tarikhCutiSemua(m).includes(tarikh)) || !!peperiksaanPada(tarikh, senarai) || !!programPada(tarikh, program)
}
export function peperiksaanMinggu(m: MingguSekolah, senarai: TarikhPeperiksaan[]): TarikhPeperiksaan[] {
  return senarai.filter(p => p.mula <= tambahHari(m.tamat, 2) && m.mula <= p.tamat)
}
/** Jenis minggu selepas mengambil kira tarikh peperiksaan sebenar: minggu ujian RPT tanpa peperiksaan menjadi PdP. */
export function jenisMinggu(m: MingguSekolah, senarai: TarikhPeperiksaan[]): MingguRpt['jenis'] {
  if (m.jenis === 'cuti') return 'cuti'
  if (peperiksaanMinggu(m, senarai).length) return 'ujian'
  return m.jenis === 'ujian' ? 'pdp' : m.jenis
}

export type Peristiwa = { tajuk: string; tarikh: string; jenis: 'cuti' | 'ujian' | 'umum'; rujukan: string }
/** Senarai cuti (RPT 2027) dan peperiksaan (tarikh ditetapkan atau cadangan RPT), mengikut tarikh. */
export function senaraiPeristiwa(peperiksaan: TarikhPeperiksaan[] = tarikhPeperiksaan()): Peristiwa[] {
  const hasil: Peristiwa[] = []
  mingguRpt.forEach((m, i) => {
    const rujukan = m.mula ?? mingguRpt.slice(i + 1).find(n => n.mula)?.mula ?? '2027-12-31'
    if (m.cuti && m.nota) {
      const [tajuk, tarikh = ''] = m.nota.split('·').map(s => s.trim())
      hasil.push({ tajuk, tarikh, jenis: 'cuti', rujukan })
    } else if (m.jenis === 'cuti') {
      hasil.push({ tajuk: (m.nota ?? '').split('\n')[0], tarikh: julatMinggu(m as MingguSekolah), jenis: 'cuti', rujukan })
    }
    for (const c of cutiUmumMinggu(m)) hasil.push({ tajuk: c.nama, tarikh: labelTarikhCuti(c.tarikh), jenis: 'umum', rujukan: c.tarikh })
  })
  for (const p of peperiksaan) hasil.push({ tajuk: p.nama, tarikh: julatTarikh(p.mula, p.tamat), jenis: 'ujian', rujukan: p.mula })
  return hasil.map((p, i) => [p, i] as const).sort((a, b) => a[0].rujukan.localeCompare(b[0].rujukan) || a[1] - b[1]).map(([p]) => p)
}

/** Semua hari persekolahan (Isnin–Jumaat) dalam takwim, tanpa minggu cuti dan cuti umum. Untuk notifikasi di pelayan. */
export function hariSekolahSetahun(): string[] {
  return senaraiMinggu.filter(m => m.jenis !== 'cuti').flatMap(m => {
    const cuti = tarikhCutiSemua(m)
    return [0, 1, 2, 3, 4].map(i => tambahHari(m.mula, i)).filter(t => t <= m.tamat && !cuti.includes(t))
  })
}
