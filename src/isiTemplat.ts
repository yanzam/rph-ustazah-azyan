import { namaKelas, type Rph } from './rph.ts'
import { pilihanTemplat } from './pilihanTemplat.ts'

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const XML_NS = 'http://www.w3.org/XML/1998/namespace'

/** Seragamkan teks label template (ejaan ک/ك dan tanda baca berbeza antara template). */
export const normalLabel = (teks: string) => teks.replace(/ک/g, 'ك').replace(/ی/g, 'ي').replace(/[^\p{L}\p{N}]/gu, '')

type Kunci = keyof Rph | 'kelasTingkatan' | 'masa' | 'hari' | 'matapelajaran'
const label: [string, Kunci][] = [
  ['ميڠݢو', 'minggu'], ['تاريخ', 'tarikh'], ['هاري', 'hari'], ['كلس \\ تيڠكتن', 'kelasTingkatan'], ['موريد حاضير', 'kehadiran'],
  ['تمڤت', 'tempat'], ['مات ڤلاجرن', 'matapelajaran'], ['ماس', 'masa'], ['بيدڠ \\ ڤركارا', 'bidang'], ['توڤيک', 'tajuk'],
  ['ستندرد کاندوڠن', 'sk'], ['ستندرد ڤمبلاجرن', 'sp'], ['اوبجيکتيف ڤمبلاجرن', 'objektif'], ['كريتيريا كجاياءن', 'kriteria'],
  ['ريڠكسن اكتيۏيتي', 'aktiviti'], ['ڤتا ڤميكيرن', 'peta'], ['ارس ڤمبلاجرن', 'aras'], ['كبات (KBAT)', 'kbat'],
  ['ڤنتكسيرن دان ڤنيلاين', 'pentaksiran'], ['ڤمبلاجرن ابد ك-21', 'pak21'], ['ايليمن مرنتس كوريكولوم (EMK)', 'emk'],
  ['باهن بنتو مڠاجر', 'bbm'], ['نيلاي \\ كماهيرن انسانية', 'nilai'], ['روجوعن\\سومبر', 'rujukan'], ['تاهڤ ڤڠواساءن', 'tp'], ['ريفليكسي', 'refleksi'],
]
const peta = new Map(label.map(([teks, kunci]) => [normalLabel(teks), kunci]))
const kumpulan = new Set<Kunci>(['sp', 'objektif', 'kriteria', 'aktiviti'])

export function hariJawi(tarikh: string): string {
  const d = new Date(tarikh + 'T00:00:00Z')
  if (!Number.isFinite(d.valueOf())) return ''
  return pilihanTemplat.hari[(d.getUTCDay() + 6) % 7] ?? ''
}
const jam = (masa: string) => masa ? masa.replace(/^0/, '').replace(':', '.') : ''
export function masaRph(r: Rph): string {
  return r.mula || r.tamat ? jam(r.mula) + '-' + jam(r.tamat) : ''
}
export function tarikhRph(tarikh: string): string {
  const [t, b, h] = tarikh.split('-')
  return t && b && h ? `${Number(h)}/${Number(b)}/${t}` : tarikh
}
export const barisTeks = (teks: string) => teks.split(/\r?\n/).map(line => line.trim()).filter(Boolean)

/** Nilai untuk setiap label template. */
export function nilaiTemplat(r: Rph): Record<Kunci, string[]> {
  const satu = (teks: string) => [teks]
  return {
    ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'string' ? satu(v) : []])),
    hari: satu(hariJawi(r.tarikh)), tarikh: satu(tarikhRph(r.tarikh)), masa: satu(masaRph(r)),
    kelasTingkatan: [r.tingkatan, namaKelas(r.tingkatan, r.kelas)], matapelajaran: [],
    sp: barisTeks(r.sp), objektif: barisTeks(r.objektif), kriteria: barisTeks(r.kriteria), aktiviti: barisTeks(r.aktiviti),
    refleksi: barisTeks(r.refleksi),
  } as unknown as Record<Kunci, string[]>
}

const anak = (el: Element, nama: string) => [...el.children].filter(child => child.tagName === nama)
function terdekat(el: Element, nama: string): Element | null {
  let p = el.parentElement
  while (p && p.tagName !== nama) p = p.parentElement
  return p
}
const teksSel = (el: Element) => [...el.getElementsByTagName('w:t')].map(t => t.textContent).join('')

function selBaris(tr: Element): Element[] {
  return [...tr.getElementsByTagName('w:tc')].filter(tc => terdekat(tc, 'w:tr') === tr)
}

const FON_JAWI = 'Arabic Typesetting'
/** Sifat tulisan seragam untuk teks yang diisi (fon Jawi template, 15pt). */
function sifatTeks(doc: XMLDocument, teks: string, saiz: number): Element {
  const rPr = doc.createElementNS(W, 'w:rPr')
  const fon = doc.createElementNS(W, 'w:rFonts')
  for (const a of ['w:ascii', 'w:hAnsi', 'w:cs']) fon.setAttributeNS(W, a, FON_JAWI)
  rPr.appendChild(fon)
  for (const nama of ['w:sz', 'w:szCs']) {
    const el = doc.createElementNS(W, nama)
    el.setAttributeNS(W, 'w:val', String(saiz))
    rPr.appendChild(el)
  }
  if (/[\u0600-\u06ff\u0750-\u077f]/.test(teks)) rPr.appendChild(doc.createElementNS(W, 'w:rtl'))
  return rPr
}

function isiSel(doc: XMLDocument, tc: Element, baris: string[], saiz = 30) {
  const p0 = tc.getElementsByTagName('w:p')[0]
  const pPr = p0 ? anak(p0, 'w:pPr')[0]?.cloneNode(true) as Element | undefined : undefined
  if (pPr) for (const rprDalam of [...pPr.getElementsByTagName('w:rPr')]) for (const g of [...rprDalam.getElementsByTagName('w:rStyle')]) g.remove()
  for (const child of [...tc.children]) if (child.tagName !== 'w:tcPr') child.remove()
  for (const teks of baris.length ? baris : ['']) {
    const p = doc.createElementNS(W, 'w:p')
    if (pPr) p.appendChild(pPr.cloneNode(true))
    const run = doc.createElementNS(W, 'w:r')
    run.appendChild(sifatTeks(doc, teks, saiz))
    const t = doc.createElementNS(W, 'w:t')
    t.setAttributeNS(XML_NS, 'xml:space', 'preserve')
    t.textContent = teks
    run.appendChild(t)
    p.appendChild(run)
    tc.appendChild(p)
  }
}

function isiTp(doc: XMLDocument, tc: Element, tp: string) {
  const jadual = tc.getElementsByTagName('w:tbl')[0]
  if (!jadual) return
  const baris = [...jadual.getElementsByTagName('w:tr')].filter(tr => terdekat(tr, 'w:tbl') === jadual)
  if (baris.length < 2) return
  const kepala = selBaris(baris[0]).map(teksSel).map(t => t.trim())
  selBaris(baris[1]).forEach((sel, i) => isiSel(doc, sel, kepala[i] === tp ? ['/'] : []))
}

export function isiDokumen(xml: string, r: Rph): string {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Template Word tidak dapat dibaca.')
  const jadual = [...doc.getElementsByTagName('w:tbl')].find(tbl => !terdekat(tbl, 'w:tbl'))
  if (!jadual) throw new Error('Jadual RPH tidak ditemui dalam template.')
  const nilai = nilaiTemplat(r)
  const baris = [...jadual.getElementsByTagName('w:tr')].filter(tr => terdekat(tr, 'w:tbl') === jadual)
  let semasa: Kunci | undefined
  let slot: Element[][] = []
  const tutupKumpulan = () => {
    if (!semasa || !kumpulan.has(semasa) || !slot.length) { slot = []; return }
    const teks = nilai[semasa] ?? []
    // Tambah baris jika item lebih banyak daripada slot dalam template.
    while (slot.length < teks.length) {
      const tr = terdekat(slot[slot.length - 1][0], 'w:tr')
      if (!tr) break
      const baru = tr.cloneNode(true) as Element
      tr.after(baru)
      const sel = selBaris(baru)
      const labelSel = sel[0]
      isiSel(doc, labelSel, [])
      let tcPr = anak(labelSel, 'w:tcPr')[0]
      if (!tcPr) { tcPr = doc.createElementNS(W, 'w:tcPr'); labelSel.prepend(tcPr) }
      let vm = tcPr.getElementsByTagName('w:vMerge')[0]
      if (!vm) {
        vm = doc.createElementNS(W, 'w:vMerge')
        const selepas = [...tcPr.children].find(c => ['w:tcBorders', 'w:shd', 'w:noWrap', 'w:tcMar', 'w:textDirection', 'w:tcFitText', 'w:vAlign', 'w:hideMark'].includes(c.tagName))
        tcPr.insertBefore(vm, selepas ?? null)
      }
      vm.removeAttribute('w:val')
      slot.push(sel)
    }
    slot.forEach((sel, i) => {
      const nombor = sel[sel.length - 2]
      // Lajur nombor: diisi walaupun kosong dalam template (contoh Kriteria Kejayaan T1/T3), asalkan lajurnya sempit.
      const lebar = Number(nombor.getElementsByTagName('w:tcW')[0]?.getAttribute('w:w') ?? 0)
      if (teksSel(nombor).trim() || (lebar > 0 && lebar <= 700)) isiSel(doc, nombor, [String(i + 1)])
      isiSel(doc, sel[sel.length - 1], teks[i] ? [teks[i]] : [])
    })
    slot = []
  }
  for (const tr of baris) {
    const sel = selBaris(tr)
    if (!sel.length) continue
    const kunciPertama = peta.get(normalLabel(teksSel(sel[0])))
    const sambungan = !kunciPertama && !teksSel(sel[0]).trim()
    if (sambungan && semasa && kumpulan.has(semasa)) {
      if (sel.length >= 3) slot.push(sel)
      continue
    }
    tutupKumpulan()
    if (kunciPertama && kumpulan.has(kunciPertama)) {
      semasa = kunciPertama
      if (sel.length >= 3) slot.push(sel)
      continue
    }
    semasa = undefined
    let indeks = 0
    for (const tc of sel) {
      const kunci = peta.get(normalLabel(teksSel(tc)))
      if (kunci) { semasa = kunci; indeks = 0; continue }
      if (!semasa || semasa === 'matapelajaran') continue
      if (semasa === 'tp') { isiTp(doc, tc, r.tp); continue }
      if (semasa === 'refleksi' && !r.refleksi.trim()) continue
      const senarai = nilai[semasa] ?? []
      isiSel(doc, tc, semasa === 'kelasTingkatan' ? (senarai[indeks] ? [senarai[indeks]] : []) : senarai.filter(Boolean))
      indeks++
    }
    semasa = undefined
  }
  tutupKumpulan()
  return new XMLSerializer().serializeToString(doc)
}

