export const medan = {
  tarikh: 'Tarikh', minggu: 'Minggu persekolahan', tingkatan: 'Tingkatan', kelas: 'Kelas',
  mula: 'Masa mula', tamat: 'Masa tamat', kehadiran: 'Murid hadir', tempat: 'Tempat PdP',
  bidang: 'Bidang', tajuk: 'Topik', sk: 'Standard Kandungan', sp: 'Standard Pembelajaran',
  objektif: 'Objektif pembelajaran', kriteria: 'Kriteria kejayaan', aktiviti: 'Ringkasan aktiviti',
  peta: 'Peta i-Think', aras: 'Aras pembelajaran', pentaksiran: 'Pentaksiran dan penilaian', kbat: 'KBAT',
  pak21: 'PAK-21', emk: 'EMK', nilai: 'Nilai / kemahiran insaniah', bbm: 'Bahan bantu mengajar',
  rujukan: 'Rujukan / sumber', tp: 'Tahap penguasaan', refleksi: 'Refleksi',
}
export type Medan = keyof typeof medan
export type Status = 'Draf' | 'Belum lengkap' | 'Lengkap'
export type Rph = Record<Medan, string> & { status: Status; id?: string; versi?: string; slotId?: string; drive?: DriveRph }
/** Lokasi PDF dalam Google Drive. gabungan = PDF seminggu yang mengandungi RPH ini. */
export type DriveRph = { url: string; versi: string; failId?: string; nama?: string; gabungan?: boolean }
export const kunci = Object.keys(medan) as Medan[]
export const wajibLengkap: Medan[] = ['tingkatan', 'kelas', 'mula', 'tamat', 'tempat', 'bidang', 'tajuk', 'sk', 'sp', 'objektif', 'kriteria', 'aktiviti']

export function kosong(): Rph {
  return { ...Object.fromEntries(kunci.map(key => [key, ''])), status: 'Draf' } as Rph
}
/** Lengkapkan rekod lama yang mungkin tiada medan baharu (contoh: peta). */
export function normal(rekod: Partial<Rph>): Rph {
  return { ...kosong(), ...rekod } as Rph
}
export function salinRph(asal: Rph): Rph {
  return { ...Object.fromEntries(kunci.map(key => [key, asal[key] ?? ''])), status: 'Draf' } as Rph
}
/** Medan yang tidak wajib bagi RPH hari tanpa PdP (minggu orientasi, peperiksaan, program sekolah): hanya topik dan aktiviti. */
export const tidakWajibKhas: Medan[] = ['bidang', 'sk', 'sp', 'objektif', 'kriteria']
/** Medan wajib yang masih kosong. khas = hari tanpa PdP biasa, SK dan SP tidak perlu diisi. */
export function belumLengkap(r: Rph, khas = false): Medan[] {
  return wajibLengkap.filter(key => !(khas && tidakWajibKhas.includes(key)) && !r[key]?.trim())
}
export function bolehLengkap(r: Rph, khas = false): boolean {
  return belumLengkap(r, khas).length === 0
}
export const namaSekolah = 'SMK Palong Timur, Segamat, Johor'

const awalanTingkatan = (tingkatan: string) => new RegExp('^\\s*(?:T|Tingkatan\\s*)?' + tingkatan.replace(/\D/g, '') + '(?=\\s|$)\\s*', 'i')

/** Nama kelas tanpa nombor tingkatan di hadapan ("1 Arif" → "Arif"), untuk sel kelas dalam dokumen. */
export function namaKelas(tingkatan: string, kelas: string): string {
  if (!tingkatan) return kelas.trim()
  return kelas.replace(awalanTingkatan(tingkatan), '').trim() || kelas.trim()
}

/** Label kelas untuk paparan: "1 Arif" sama ada nama kelas sudah mengandungi tingkatan atau tidak. */
export function labelKelas(tingkatan: string, kelas: string): string {
  const nama = namaKelas(tingkatan, kelas)
  return [tingkatan, nama].filter(Boolean).join(' ')
}
