import { kurikulumTemplate } from './kurikulumTemplate.ts'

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
