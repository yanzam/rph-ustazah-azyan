import type { CSSProperties } from 'react'
import type { Kelas } from './operasi.ts'

// Satu rona asas bagi setiap tingkatan; kelas dalam tingkatan yang sama dianjak sedikit supaya berbeza tetapi masih sekeluarga.
const ronaTingkatan: Record<string, number> = { '1': 268, '2': 330, '3': 205, '4': 152, '5': 28 }

/** Pemboleh ubah CSS warna pastel bagi satu kelas (latar, sempadan, jalur tepi dan teks). */
export function warnaKelas(semua: Kelas[], tingkatan: string, nama: string): CSSProperties {
  const sekumpulan = semua.filter(c => c.tingkatan === tingkatan).map(c => c.nama).sort((a, b) => a.localeCompare(b, 'ms'))
  const i = Math.max(0, sekumpulan.indexOf(nama)), n = sekumpulan.length
  const anjak = n > 1 ? (i / (n - 1) - 0.5) * Math.min(44, 14 * (n - 1)) : 0
  const h = Math.round((ronaTingkatan[tingkatan] ?? 268) + anjak)
  const cerah = n > 1 && i % 2 ? 92 : 95
  return {
    '--kelas-latar': `hsl(${h} 72% ${cerah}%)`,
    '--kelas-sempadan': `hsl(${h} 50% 84%)`,
    '--kelas-tepi': `hsl(${h} 48% 58%)`,
    '--kelas-teks': `hsl(${h} 38% 30%)`,
  } as CSSProperties
}
