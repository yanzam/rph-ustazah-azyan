import { mingguRpt, spRpt, type MingguRpt, type SpRpt } from './rpt2027.ts'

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
  const [, b1, h1] = m.mula.split('-').map(Number)
  const [t2, b2, h2] = m.tamat.split('-').map(Number)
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
/** Tarikh cuti umum dalam minggu (contoh: "CUTI: 5 FEBRUARI (Jumaat): ..."). */
export function tarikhCuti(m: MingguSekolah): string | undefined {
  const padan = m.cutiSebahagian?.match(/CUTI: (\d+) ([A-Z]+)/)
  if (!padan || !bulanLatin[padan[2]]) return undefined
  return m.mula.slice(0, 4) + '-' + String(bulanLatin[padan[2]]).padStart(2, '0') + '-' + padan[1].padStart(2, '0')
}
export function namaCuti(m: MingguSekolah): string {
  return m.cutiSebahagian?.replace(/^CUTI: [^:]+: /, '').replace(/ ·.*$/, '') ?? ''
}
export function spMinggu(m: MingguSekolah | undefined): SpRpt[] {
  return (m?.sp ?? []).map(kod => spRpt[kod]).filter(Boolean)
}
export function labelJenis(m: MingguSekolah): string {
  return m.jenis === 'cuti' ? 'Cuti' : m.jenis === 'orientasi' ? 'Orientasi' : m.jenis === 'ujian' ? 'Peperiksaan' : m.jenis === 'pengukuhan' ? 'Pengukuhan' : 'PdP'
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

export type Peristiwa = { tajuk: string; tarikh: string; jenis: 'cuti' | 'ujian' | 'umum'; rujukan: string }
/** Senarai cuti dan peperiksaan daripada RPT 2027, mengikut turutan. */
export function senaraiPeristiwa(): Peristiwa[] {
  const hasil: Peristiwa[] = []
  mingguRpt.forEach((m, i) => {
    const rujukan = m.mula ?? mingguRpt.slice(i + 1).find(n => n.mula)?.mula ?? '2027-12-31'
    if (m.cuti && m.nota) {
      const [tajuk, tarikh = ''] = m.nota.split('·').map(s => s.trim())
      hasil.push({ tajuk, tarikh, jenis: 'cuti', rujukan })
    } else if (m.jenis === 'cuti' || m.jenis === 'ujian') {
      hasil.push({ tajuk: (m.nota ?? '').split('\n')[0], tarikh: julatMinggu(m as MingguSekolah), jenis: m.jenis, rujukan })
    }
    if (m.cutiSebahagian) {
      hasil.push({ tajuk: namaCuti(m as MingguSekolah), tarikh: m.cutiSebahagian.replace(/^CUTI: /, '').split('):')[0] + ')', jenis: 'umum', rujukan })
    }
  })
  return hasil
}
