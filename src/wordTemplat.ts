import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import templatT1 from './templat/rph-t1.docx?url'
import templatT3 from './templat/rph-t3.docx?url'
import templatT4 from './templat/rph-t4.docx?url'
import type { Rph } from './rph.ts'
import { isiDokumen } from './isiTemplat.ts'
export { barisTeks, hariJawi, masaRph, tarikhRph, isiDokumen } from './isiTemplat.ts'

export function templatBagi(tingkatan: string): { url: string; nama: string } {
  if (tingkatan === '3') return { url: templatT3, nama: 'RPH TG.3 P.ISLAM' }
  if (tingkatan === '4') return { url: templatT4, nama: 'RPH TG4 P ISLAM' }
  return { url: templatT1, nama: 'RPH TG.1 P.ISLAM' }
}

/** Bahagian fail Word (docx) selepas template diisi dengan RPH. Digunakan untuk Word dan PDF. */
export async function failWordDiisi(r: Rph): Promise<Record<string, Uint8Array>> {
  const { url } = templatBagi(r.tingkatan)
  const respons = await fetch(url)
  if (!respons.ok) throw new Error('Template Word tidak dapat dimuatkan.')
  const fail = unzipSync(new Uint8Array(await respons.arrayBuffer()))
  fail['word/document.xml'] = strToU8(isiDokumen(strFromU8(fail['word/document.xml']), r))
  return fail
}

export async function wordDaripadaTemplat(r: Rph): Promise<Blob> {
  const zip = zipSync(await failWordDiisi(r))
  return new Blob([Uint8Array.from(zip).buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}
