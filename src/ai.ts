import type { Medan, Rph } from './rph.ts'

/** Elemen RPH yang dipilih AI daripada senarai pilihan templat. */
export const elemenAi = ['peta', 'aras', 'kbat', 'pentaksiran', 'pak21', 'emk', 'bbm', 'nilai', 'rujukan'] as const satisfies readonly Medan[]
export type HasilAi = { kriteria: string[]; aktiviti: string[]; tp?: string } & Partial<Record<(typeof elemenAi)[number], string[]>>

/**
 * Data yang dihantar kepada Gemini (pendekatan hibrid): kurikulum daripada RPT/templat dan senarai aktiviti serta
 * pilihan elemen templat. Tiada nama kelas, nama murid atau maklumat peribadi dihantar.
 */
export function dataAi(r: Rph, minit: number, aktiviti: { tajuk: string; item: string[] }[], pilihan: Record<string, string[]>) {
  return {
    tingkatan: r.tingkatan, bidang: r.bidang, tajuk: r.tajuk, sk: r.sk, sp: r.sp, objektif: r.objektif, minit,
    aktiviti: aktiviti.flatMap(g => [g.tajuk, ...g.item.map(bersihAktiviti).filter(a => a && !/:\s*$/.test(a))]),
    pilihan: Object.fromEntries(elemenAi.map(m => [m, (pilihan[m] ?? []).map(p => p.trim()).filter(Boolean)])),
  }
}
const bersihAktiviti = (teks: string) => teks.replace(/^[-\s\d.]+/, '').trim()

/**
 * Masukkan hasil AI ke dalam RPH. SK, SP dan objektif tidak disentuh (kekal daripada RPT).
 * Elemen hanya menerima nilai yang ada dalam senarai pilihan templat. Semua medan kekal boleh diubah secara manual.
 */
export function gunaHasilAi(r: Rph, hasil: HasilAi, pilihan: Record<string, string[]>): Rph {
  const baru: Rph = { ...r }
  const kriteria = (hasil.kriteria ?? []).map(s => s.trim()).filter(Boolean)
  const aktiviti = (hasil.aktiviti ?? []).map(bersihAktiviti).filter(Boolean)
  if (kriteria.length) baru.kriteria = kriteria.join('\n')
  if (aktiviti.length) baru.aktiviti = aktiviti.join('\n')
  for (const m of elemenAi) {
    const sah = new Set((pilihan[m] ?? []).map(p => p.trim()))
    const nilai = [...new Set((hasil[m] ?? []).map(v => v.trim()).filter(v => sah.has(v)))]
    if (nilai.length) baru[m] = nilai.join('، ')
  }
  if (hasil.tp && /^[1-6]$/.test(hasil.tp)) baru.tp = hasil.tp
  return baru
}
