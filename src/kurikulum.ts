import { kurikulumTemplate } from './kurikulumTemplate.ts'
import type { SpRpt } from './rpt2027.ts'
import { pelajaranTemplat, type PelajaranTemplat } from './pelajaranT34.ts'

export type Dskp = { tingkatan: string; bidang: string; tajuk: string; sk: string; sp: string[]; sumber: string; catatan?: string }

export function topikKurikulum(data: Dskp[], tingkatan: string, bidang: string): Dskp[] {
  const sumber = tingkatan === '3' || tingkatan === '4' ? kurikulumTemplate : data
  return sumber.filter(item => item.tingkatan === tingkatan && item.bidang === bidang)
}

export function isiTajuk(item: Dskp) {
  return { tajuk: item.tajuk, sk: item.sk, sp: '', rujukan: item.sumber }
}

export function pilihSp(teks: string, sp: string, pilih: boolean): string {
  const senarai = new Set(teks.split('\n').filter(Boolean))
  if (pilih) senarai.add(sp)
  else senarai.delete(sp)
  return [...senarai].join('\n')
}

const unik = (senarai: string[]) => [...new Set(senarai.filter(Boolean))]

/** Kriteria kejayaan cara Tingkatan 1: "داڤت" + klausa pertama objektif. */
export function kriteriaDaripadaObjektif(objektif: string): string {
  const teks = objektif.trim().replace(/^[\s\-=–]+/, '')
  return teks ? 'داڤت ' + teks.split(/[.،]/)[0].trim() : ''
}
const tanpaNombor = (teks: string) => teks.replace(/^[ivx]+\.\s*/, '').replace(/\s*\n\s*/g, ' ').trim()

/** Isi kurikulum RPH Tingkatan 1 (KP2027) daripada SP dalam RPT 2027. */
export function isiDaripadaSp(sp: SpRpt[]) {
  const objektif = sp.flatMap(item => item.objektif.map(tanpaNombor))
  return {
    bidang: unik(sp.map(item => item.bidang)).join(' / '),
    tajuk: unik(sp.map(item => item.tajuk)).join(' / '),
    sk: unik(sp.map(item => item.subbidangKod + ' ' + item.subbidang)).join('\n'),
    sp: sp.map(item => item.kod + ' ' + item.tajuk).join('\n'),
    objektif: objektif.join('\n'),
    kriteria: objektif.map(kriteriaDaripadaObjektif).join('\n'),
  }
}

/** Pilihan objektif bagi satu pelajaran template; jika template tiada objektif, gunakan teks SP. */
export function objektifPelajaran(p: PelajaranTemplat): { label: string; item: string[] }[] {
  if (p.objektif.length) return p.objektif
  return [{ label: 'Daripada SP (template tiada senarai objektif)', item: p.sp.map(sp => sp.replace(/^\d+(?:\.\d+)*\s*/, '')) }]
}

/** Cari pelajaran template yang sepadan dengan RPH (melalui SK atau topik). */
export function cariPelajaran(tingkatan: string, sk: string, tajuk: string): PelajaranTemplat | undefined {
  const senarai = pelajaranTemplat[tingkatan] ?? []
  const kod = sk.trim().split(/\s/)[0]
  return senarai.find(p => kod && p.sk.some(s => s.split(' ')[0] === kod)) ?? senarai.find(p => tajuk && p.topik.includes(tajuk.trim()))
}
