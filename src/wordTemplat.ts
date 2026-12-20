import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import templatT1 from './templat/rph-t1.docx?url'
import templatT3 from './templat/rph-t3.docx?url'
import templatT4 from './templat/rph-t4.docx?url'
import type { Rph } from './rph.ts'
import { isiDokumen } from './isiTemplat.ts'
export { barisTeks, hariJawi, masaRph, tarikhRph, isiDokumen } from './isiTemplat.ts'

export function templatBagi(tingkatan: string): { url: string; nama: string } {
  // Tingkatan 2 guna susun atur template T3, Tingkatan 5 guna template T4 (tajuk kepala ditukar ikut tingkatan).
  if (tingkatan === '3' || tingkatan === '2') return { url: templatT3, nama: 'RPH TG.' + tingkatan + ' P.ISLAM' }
  if (tingkatan === '4' || tingkatan === '5') return { url: templatT4, nama: 'RPH TG' + tingkatan + ' P ISLAM' }
  return { url: templatT1, nama: 'RPH TG.1 P.ISLAM' }
}

/** Bahagian fail Word (docx) selepas template diisi dengan RPH. Digunakan untuk Word dan PDF. */
export async function failWordDiisi(r: Rph): Promise<Record<string, Uint8Array>> {
  const { url } = templatBagi(r.tingkatan)
  const respons = await fetch(url)
  if (!respons.ok) throw new Error('Template Word tidak dapat dimuatkan.')
  const fail = unzipSync(new Uint8Array(await respons.arrayBuffer()))
  let xml = strFromU8(fail['word/document.xml'])
  if (url !== templatT1) xml = gantiKaki(xml, strFromU8(unzipSync(new Uint8Array(await (await fetch(templatT1)).arrayBuffer()))['word/document.xml']))
  fail['word/document.xml'] = strToU8(isiDokumen(kemasCatatan(xml), r))
  if (/^[1-5]$/.test(r.tingkatan)) {
    for (const nama of Object.keys(fail).filter(k => /^word\/header\d*\.xml$/.test(k))) {
      fail[nama] = strToU8(tukarTingkatanKepala(strFromU8(fail[nama]), r.tingkatan))
    }
  }
  return fail
}

/** Bahagian selepas jadual utama (kotak Tandatangan Pengetua dan Catatan). */
const bahagianKaki = (xml: string) => {
  const a = xml.lastIndexOf('</w:tbl>') + '</w:tbl>'.length, b = xml.lastIndexOf('<w:sectPr')
  return a > 7 && b > a ? [a, b] as const : undefined
}

/** Kotak tandatangan dan catatan template T3/T4 diganti dengan reka bentuk Tingkatan 1. */
export function gantiKaki(xml: string, xmlT1: string): string {
  const kaki = bahagianKaki(xmlT1), sini = bahagianKaki(xml)
  if (!kaki || !sini) return xml
  let [a, b] = sini
  // Template T3: kotak tandatangan berada dalam baris terakhir jadual; buang baris itu.
  const akhirJadual = a - '</w:tbl>'.length
  const mulaBaris = Math.max(xml.lastIndexOf('<w:tr ', akhirJadual), xml.lastIndexOf('<w:tr>', akhirJadual))
  if (mulaBaris > 0 && /Tandatangan/.test(xml.slice(mulaBaris, akhirJadual)) && /<\/w:tr>\s*$/.test(xml.slice(mulaBaris, akhirJadual))) {
    xml = xml.slice(0, mulaBaris) + xml.slice(akhirJadual)
    ;[a, b] = bahagianKaki(xml)!
  }
  const isi = xmlT1.slice(kaki[0], kaki[1]).replace(/(<wp:docPr id=")(\d+)/g, (_, p: string, n: string) => p + (Number(n) + 9000))
  return xml.slice(0, a) + isi + xml.slice(b)
}

/** Garisan catatan dipendekkan supaya tepat dua baris dalam kotak. */
export function kemasCatatan(xml: string): string {
  return xml.replace(/-{318}/g, '-'.repeat(232)).replace(/(?<=>)-{12}(?=<)/g, '')
}

/** Tukar "Tingkatan N" dalam kepala template (nombor mungkin dalam run berasingan). */
export function tukarTingkatanKepala(xml: string, tingkatan: string): string {
  return xml.replace(/(Tingkatan\s*(?:<[^>]+>)*)[1-5](?=<\/w:t>)/g, (_, awal: string) => awal + tingkatan)
}

export async function wordDaripadaTemplat(r: Rph): Promise<Blob> {
  const zip = zipSync(await failWordDiisi(r))
  return new Blob([Uint8Array.from(zip).buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}
