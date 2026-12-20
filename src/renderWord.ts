/**
 * Renderer ringkas fail Word (docx) ke kanvas, khusus untuk template RPH:
 * kepala halaman (gambar, bentuk, teks), satu jadual utama (sel bercantum, warna, sempadan,
 * jadual bersarang, kotak teks) dan kumpulan bentuk selepas jadual (kotak tandatangan).
 * Hasilnya mengikut reka bentuk Word supaya PDF sama dengan fail Word.
 */
import { strFromU8 } from 'fflate'

type Fail = Record<string, Uint8Array>
type Gaya = { fon?: string; fonCs?: string; sz?: number; szCs?: number; b?: boolean; bCs?: boolean; i?: boolean; warna?: string }
type Run = { teks: string; gaya: Gaya }
type Para = { run: Run[]; jc: string; bidi: boolean; tanda: Gaya; lukisan: Lukisan[] }
type Garis = { jenis: string; lebar: number; warna: string }
type Sisi = 'top' | 'bottom' | 'left' | 'right'
type Sempadan = Partial<Record<Sisi | 'insideH' | 'insideV', Garis>>
type Blok = { para: Para } | { jadual: Jadual }
type Sel = { mula: number; span: number; vMerge?: 'restart' | 'continue'; isi?: string; sempadan: Sempadan; vAlign: string; blok: Blok[] }
type Baris = { sel: Sel[]; tinggi: number; tepat: boolean }
type Jadual = { grid: number[]; rtl: boolean; baris: Baris[]; sempadan: Sempadan; mar: { l: number; r: number; t: number; b: number }; jc: string; atas?: number }
type Bentuk = {
  x: number; y: number; w: number; h: number
  geom: string; titik?: [number, number][]; isi?: string; alpha?: number; garis?: { warna: string; lebar: number }
  gambar?: string; potong?: { t: number; l: number; r: number; b: number }; teks?: Para[]; inset: { l: number; r: number; t: number; b: number }
}
type Lukisan = { anchor: boolean; lapisan: number; posH: { rel: string; off: number; align?: string }; posV: { rel: string; off: number; align?: string }; w: number; h: number; bentuk: Bentuk[] }

const TWIP_EMU = 635
const DPI = 150
const S = DPI / 1440 // px setiap twip

// ---------- bantu XML ----------
const anak1 = (el: Element | undefined | null, tag: string) => el ? Array.from(el.children).find(c => c.tagName === tag) : undefined
const at = (el: Element | undefined | null, nama: string) => el?.getAttribute(nama) ?? undefined
const nombor = (v: string | undefined, lalai = 0) => v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : lalai
const hidup = (el: Element | undefined) => !!el && !['0', 'false', 'off'].includes(at(el, 'w:val') ?? '')
const plcHdr = new WeakSet<Element>()

/** Anak berkesan: buka w:sdt, w:customXml, w:smartTag, w:ins, w:hyperlink dan mc:AlternateContent (pilih mc:Choice). */
function anak(el: Element, tag?: string, dalamPlc = false): Element[] {
  const hasil: Element[] = []
  for (const c of Array.from(el.children)) {
    const n = c.tagName
    if (n === 'w:sdt') {
      const plc = dalamPlc || !!anak1(anak1(c, 'w:sdtPr'), 'w:showingPlcHdr')
      const isi = anak1(c, 'w:sdtContent')
      if (isi) for (const x of anak(isi, tag, plc)) { if (plc) plcHdr.add(x); hasil.push(x) }
      continue
    }
    if (['w:customXml', 'w:smartTag', 'w:ins', 'w:hyperlink', 'w:fldSimple'].includes(n)) { hasil.push(...anak(c, tag, dalamPlc)); continue }
    if (n === 'mc:AlternateContent') { const pilih = anak1(c, 'mc:Choice'); if (pilih) hasil.push(...anak(pilih, tag, dalamPlc)); continue }
    if (!tag || n === tag) { if (dalamPlc) plcHdr.add(c); hasil.push(c) }
  }
  return hasil
}
const dom = (teks: string) => new DOMParser().parseFromString(teks, 'application/xml')

// ---------- konteks dokumen ----------
type Konteks = {
  fail: Fail
  gayaPara: Map<string, { asas?: string; rPr?: Element; pPr?: Element; tblPr?: Element }>
  lalai: Gaya
  tema: { minor: string; minorCs: string; major: string; warna: Record<string, string> }
  gambar: Map<string, HTMLImageElement | HTMLCanvasElement>
  jawi: { fon: string; skala: number }
}

function bacaGaya(rPr: Element | undefined, k: Konteks): Gaya {
  const g: Gaya = {}
  if (!rPr) return g
  const f = anak1(rPr, 'w:rFonts')
  if (f) {
    const tema = (t?: string) => t ? (/Bidi/.test(t) ? k.tema.minorCs : /major/.test(t) ? k.tema.major : k.tema.minor) : undefined
    g.fon = at(f, 'w:ascii') ?? at(f, 'w:hAnsi') ?? tema(at(f, 'w:asciiTheme'))
    g.fonCs = at(f, 'w:cs') ?? tema(at(f, 'w:cstheme'))
  }
  const sz = anak1(rPr, 'w:sz'), szCs = anak1(rPr, 'w:szCs')
  if (sz) g.sz = nombor(at(sz, 'w:val'))
  if (szCs) g.szCs = nombor(at(szCs, 'w:val'))
  const b = anak1(rPr, 'w:b'), bCs = anak1(rPr, 'w:bCs'), i = anak1(rPr, 'w:i')
  if (b) g.b = hidup(b)
  if (bCs) g.bCs = hidup(bCs)
  if (i) g.i = hidup(i)
  const c = at(anak1(rPr, 'w:color'), 'w:val')
  if (c && c !== 'auto') g.warna = '#' + c
  return g
}
const gabung = (...senarai: Gaya[]): Gaya => Object.assign({}, ...senarai.map(g => Object.fromEntries(Object.entries(g).filter(([, v]) => v !== undefined))))

function gayaRantai(id: string | undefined, k: Konteks, jenis: 'rPr' | 'pPr'): Element[] {
  const hasil: Element[] = []
  let semasa = id
  for (let i = 0; semasa && i < 10; i++) {
    const s = k.gayaPara.get(semasa)
    if (!s) break
    const el = s[jenis]
    if (el) hasil.unshift(el)
    semasa = s.asas
  }
  return hasil
}

function bacaPara(p: Element, k: Konteks): Para {
  const pPr = anak1(p, 'w:pPr')
  const gayaId = at(anak1(pPr, 'w:pStyle'), 'w:val') ?? 'Normal'
  const pPrRantai = [...gayaRantai(gayaId, k, 'pPr'), ...(pPr ? [pPr] : [])]
  let jc = 'start', bidi = false
  for (const el of pPrRantai) {
    const j = at(anak1(el, 'w:jc'), 'w:val'); if (j) jc = j
    const bd = anak1(el, 'w:bidi'); if (bd) bidi = hidup(bd)
  }
  const asas = gabung(k.lalai, ...gayaRantai(gayaId, k, 'rPr').map(e => bacaGaya(e, k)))
  const tanda = gabung(asas, bacaGaya(anak1(pPr, 'w:rPr'), k))
  const para: Para = { run: [], jc, bidi, tanda, lukisan: [] }
  for (const r of anak(p, 'w:r')) {
    const rPr = anak1(r, 'w:rPr')
    const gaya = gabung(asas, ...gayaRantai(at(anak1(rPr, 'w:rStyle'), 'w:val'), k, 'rPr').map(e => bacaGaya(e, k)), bacaGaya(rPr, k))
    let teks = ''
    for (const c of anak(r)) {
      if (c.tagName === 'w:t') teks += plcHdr.has(r) ? '' : c.textContent ?? ''
      else if (c.tagName === 'w:tab') teks += ' '
      else if (c.tagName === 'w:br' || c.tagName === 'w:cr') teks += '\n'
      else if (c.tagName === 'w:noBreakHyphen') teks += '-'
      else if (c.tagName === 'w:drawing') { const l = bacaLukisan(c, k); if (l) para.lukisan.push(l) }
    }
    if (teks) para.run.push({ teks, gaya })
  }
  return para
}

// ---------- lukisan (gambar, bentuk, kumpulan, kotak teks) ----------
function warnaA(el: Element | undefined, k: Konteks): { warna?: string; alpha?: number } {
  if (!el) return {}
  const c = anak1(el, 'a:srgbClr') ?? anak1(el, 'a:schemeClr')
  if (!c) return {}
  const v = at(c, 'val') ?? ''
  const warna = c.tagName === 'a:srgbClr' ? '#' + v : k.tema.warna[v] ?? '#000000'
  const a = anak1(c, 'a:alpha')
  return { warna, alpha: a ? nombor(at(a, 'val'), 100000) / 100000 : 1 }
}
function bacaBentuk(el: Element, k: Konteks, rel: Record<string, string>, kotak: { x: number; y: number; w: number; h: number }): Bentuk[] {
  if (el.tagName === 'pic:pic') {
    const blip = el.getElementsByTagName('a:blip')[0]
    const src = el.getElementsByTagName('a:srcRect')[0]
    const potong = src ? { t: nombor(at(src, 't')) / 1e5, l: nombor(at(src, 'l')) / 1e5, r: nombor(at(src, 'r')) / 1e5, b: nombor(at(src, 'b')) / 1e5 } : undefined
    // a:clrChange putih -> lutsinar (tajuk Jawi): tanda '#putih' supaya latar putih gambar dibuang.
    const putih = at(blip?.getElementsByTagName('a:clrFrom')[0]?.getElementsByTagName('a:srgbClr')[0], 'val') === 'FFFFFF'
    return [{ ...kotak, geom: 'rect', gambar: (rel[at(blip, 'r:embed') ?? ''] ?? '') + (putih ? '#putih' : ''), potong, inset: { l: 0, r: 0, t: 0, b: 0 } }]
  }
  if (el.tagName === 'wpg:wgp' || el.tagName === 'wpg:grpSp') {
    const x = anak1(anak1(el, 'wpg:grpSpPr'), 'a:xfrm')
    const chOff = anak1(x, 'a:chOff'), chExt = anak1(x, 'a:chExt')
    const ox = nombor(at(chOff, 'x')), oy = nombor(at(chOff, 'y'))
    const sx = kotak.w / (nombor(at(chExt, 'cx'), 1) / TWIP_EMU), sy = kotak.h / (nombor(at(chExt, 'cy'), 1) / TWIP_EMU)
    const hasil: Bentuk[] = []
    for (const c of anak(el)) {
      if (!['wps:wsp', 'pic:pic', 'wpg:grpSp'].includes(c.tagName)) continue
      const sp = anak1(c, c.tagName === 'wpg:grpSp' ? 'wpg:grpSpPr' : c.tagName === 'pic:pic' ? 'pic:spPr' : 'wps:spPr')
      const xf = anak1(sp, 'a:xfrm')
      const off = anak1(xf, 'a:off'), ext = anak1(xf, 'a:ext')
      hasil.push(...bacaBentuk(c, k, rel, {
        x: kotak.x + (nombor(at(off, 'x')) - ox) / TWIP_EMU * sx, y: kotak.y + (nombor(at(off, 'y')) - oy) / TWIP_EMU * sy,
        w: nombor(at(ext, 'cx')) / TWIP_EMU * sx, h: nombor(at(ext, 'cy')) / TWIP_EMU * sy,
      }))
    }
    return hasil
  }
  if (el.tagName !== 'wps:wsp') return []
  const sp = anak1(el, 'wps:spPr')
  const prst = at(anak1(sp, 'a:prstGeom'), 'prst')
  const cust = anak1(sp, 'a:custGeom')
  const bentuk: Bentuk = { ...kotak, geom: prst ?? (cust ? 'poly' : 'rect'), inset: { l: 144, r: 144, t: 72, b: 72 } }
  if (cust) {
    const path = cust.getElementsByTagName('a:path')[0]
    const pw = nombor(at(path, 'w'), 1), ph = nombor(at(path, 'h'), 1)
    bentuk.titik = Array.from(path?.getElementsByTagName('a:pt') ?? []).map(pt => [nombor(at(pt, 'x')) / pw, nombor(at(pt, 'y')) / ph])
  }
  const gaya = anak1(el, 'wps:style')
  const fill = anak1(sp, 'a:solidFill'), noFill = anak1(sp, 'a:noFill'), blipFill = anak1(sp, 'a:blipFill')
  if (blipFill) bentuk.gambar = rel[at(blipFill.getElementsByTagName('a:blip')[0], 'r:embed') ?? '']
  else if (fill) { const w = warnaA(fill, k); bentuk.isi = w.warna; bentuk.alpha = w.alpha }
  else if (!noFill && gaya && at(anak1(gaya, 'a:fillRef'), 'idx') !== '0') bentuk.isi = warnaA(anak1(gaya, 'a:fillRef'), k).warna
  const ln = anak1(sp, 'a:ln')
  if (ln && !anak1(ln, 'a:noFill')) {
    const w = warnaA(anak1(ln, 'a:solidFill'), k).warna ?? (gaya ? warnaA(anak1(gaya, 'a:lnRef'), k).warna : undefined)
    if (w) bentuk.garis = { warna: w, lebar: Math.max(nombor(at(ln, 'w'), 12700) / TWIP_EMU, 10) }
  } else if (!ln && gaya && at(anak1(gaya, 'a:lnRef'), 'idx') !== '0') {
    const w = warnaA(anak1(gaya, 'a:lnRef'), k).warna
    if (w) bentuk.garis = { warna: w, lebar: 20 }
  }
  const body = anak1(el, 'wps:bodyPr')
  if (body) bentuk.inset = { l: nombor(at(body, 'lIns'), 91440) / TWIP_EMU, r: nombor(at(body, 'rIns'), 91440) / TWIP_EMU, t: nombor(at(body, 'tIns'), 45720) / TWIP_EMU, b: nombor(at(body, 'bIns'), 45720) / TWIP_EMU }
  const txbx = anak1(anak1(el, 'wps:txbx'), 'w:txbxContent')
  if (txbx) bentuk.teks = anak(txbx, 'w:p').map(p => bacaPara(p, k))
  return [bentuk]
}
let relSemasa: Record<string, string> = {}
function bacaLukisan(drawing: Element, k: Konteks): Lukisan | undefined {
  const anchor = anak1(drawing, 'wp:anchor'), inline = anak1(drawing, 'wp:inline')
  const bekas = anchor ?? inline
  if (!bekas) return
  const ext = anak1(bekas, 'wp:extent')
  const w = nombor(at(ext, 'cx')) / TWIP_EMU, h = nombor(at(ext, 'cy')) / TWIP_EMU
  const pos = (tag: string) => {
    const el = anak1(bekas, tag)
    return { rel: at(el, 'relativeFrom') ?? 'column', off: nombor(anak1(el, 'wp:posOffset')?.textContent ?? '') / TWIP_EMU, align: anak1(el, 'wp:align')?.textContent ?? undefined }
  }
  const data = bekas.getElementsByTagName('a:graphicData')[0]
  const isi = data ? anak(data)[0] : undefined
  if (!isi) return
  const lapisan = anchor ? nombor(at(anchor, 'relativeHeight')) - (at(anchor, 'behindDoc') === '1' ? 1e10 : 0) : 0
  return { anchor: !!anchor, lapisan, posH: pos('wp:positionH'), posV: pos('wp:positionV'), w, h, bentuk: bacaBentuk(isi, k, relSemasa, { x: 0, y: 0, w, h }) }
}

// ---------- jadual ----------
function bacaSempadan(el: Element | undefined): Sempadan {
  const hasil: Sempadan = {}
  if (!el) return hasil
  for (const c of Array.from(el.children)) {
    const sisi = ({ 'w:top': 'top', 'w:bottom': 'bottom', 'w:left': 'left', 'w:start': 'left', 'w:right': 'right', 'w:end': 'right', 'w:insideH': 'insideH', 'w:insideV': 'insideV' } as const)[c.tagName as 'w:top']
    if (!sisi) continue
    const warna = at(c, 'w:color')
    hasil[sisi] = { jenis: at(c, 'w:val') ?? 'single', lebar: nombor(at(c, 'w:sz'), 4), warna: !warna || warna === 'auto' ? '#000000' : '#' + warna }
  }
  return hasil
}
function bacaJadual(tbl: Element, k: Konteks): Jadual {
  const tblPr = anak1(tbl, 'w:tblPr')
  const gayaId = at(anak1(tblPr, 'w:tblStyle'), 'w:val')
  let sempadan: Sempadan = {}
  for (const id of [gayaId]) {
    let s = id ? k.gayaPara.get(id) : undefined
    const rantai: Element[] = []
    for (let i = 0; s && i < 10; i++) { if (s.tblPr) rantai.unshift(s.tblPr); s = s.asas ? k.gayaPara.get(s.asas) : undefined }
    for (const el of rantai) sempadan = { ...sempadan, ...bacaSempadan(anak1(el, 'w:tblBorders')) }
  }
  sempadan = { ...sempadan, ...bacaSempadan(anak1(tblPr, 'w:tblBorders')) }
  const marEl = anak1(tblPr, 'w:tblCellMar')
  const m = (t: string, lalai: number) => nombor(at(anak1(marEl, t), 'w:w'), lalai)
  const mar = { l: m('w:left', m('w:start', 108)), r: m('w:right', m('w:end', 108)), t: m('w:top', 0), b: m('w:bottom', 0) }
  const grid = Array.from(anak1(tbl, 'w:tblGrid')?.children ?? []).map(g => nombor(at(g, 'w:w')))
  const tblp = anak1(tblPr, 'w:tblpPr')
  const jadual: Jadual = {
    grid, rtl: hidup(anak1(tblPr, 'w:bidiVisual')), sempadan, mar, jc: at(anak1(tblPr, 'w:jc'), 'w:val') ?? (at(tblp, 'w:tblpXSpec') === 'center' ? 'center' : 'start'),
    atas: tblp && at(tblp, 'w:vertAnchor') === 'page' ? nombor(at(tblp, 'w:tblpY')) : undefined, baris: [],
  }
  for (const tr of anak(tbl, 'w:tr')) {
    const trPr = anak1(tr, 'w:trPr')
    const th = anak1(trPr, 'w:trHeight')
    let kolum = nombor(at(anak1(trPr, 'w:gridBefore'), 'w:val'))
    const sel: Sel[] = []
    for (const tc of anak(tr, 'w:tc')) {
      const tcPr = anak1(tc, 'w:tcPr')
      const span = nombor(at(anak1(tcPr, 'w:gridSpan'), 'w:val'), 1)
      const vm = anak1(tcPr, 'w:vMerge')
      const isi = at(anak1(tcPr, 'w:shd'), 'w:fill')
      const blok: Blok[] = []
      for (const c of anak(tc)) {
        if (c.tagName === 'w:p') blok.push({ para: bacaPara(c, k) })
        else if (c.tagName === 'w:tbl') blok.push({ jadual: bacaJadual(c, k) })
      }
      sel.push({
        mula: kolum, span, vMerge: vm ? (at(vm, 'w:val') === 'restart' ? 'restart' : 'continue') : undefined,
        isi: isi && isi !== 'auto' ? '#' + isi : undefined, sempadan: bacaSempadan(anak1(tcPr, 'w:tcBorders')),
        vAlign: at(anak1(tcPr, 'w:vAlign'), 'w:val') ?? 'top', blok,
      })
      kolum += span
    }
    jadual.baris.push({ sel, tinggi: nombor(at(th, 'w:val')), tepat: at(th, 'w:hRule') === 'exact' })
  }
  return jadual
}

// ---------- teks ----------
const ARAB = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/
const FON_LATIN: Record<string, string> = {
  'Times New Roman': '"Times New Roman", Times, serif', Calibri: 'Calibri, Carlito, "Segoe UI", Arial, sans-serif',
  'Calibri Light': '"Calibri Light", Calibri, Carlito, Arial, sans-serif', Arial: 'Arial, Helvetica, sans-serif', Cambria: 'Cambria, Georgia, serif',
}
type Fon = { css: string; px: number; tinggi: number; warna: string }
/** Jarak baris tunggal setiap fon dalam Word (nisbah saiz fon), supaya tinggi baris sama dengan Word. */
const JARAK: Record<string, number> = { 'Arabic Typesetting': 1.25, 'Traditional Arabic': 1.3, 'Times New Roman': 1.15, Calibri: 1.22, 'Calibri Light': 1.22, Arial: 1.15, Cambria: 1.17 }
function fonBagi(g: Gaya, teks: string, k: Konteks): Fon {
  const arab = ARAB.test(teks)
  const nama = arab ? g.fonCs ?? g.fon : g.fon
  const separuhPt = (arab ? g.szCs ?? g.sz : g.sz ?? g.szCs) || 22
  const tebal = arab ? g.bCs ?? g.b : g.b
  let px = separuhPt / 2 * 20 * S
  let keluarga: string
  if (arab || nama === 'Arabic Typesetting' || nama === 'Traditional Arabic') {
    keluarga = k.jawi.fon
    px *= arab || nama === 'Arabic Typesetting' ? k.jawi.skala : 1
  } else keluarga = FON_LATIN[nama ?? ''] ?? (nama ? `"${nama}", Calibri, Carlito, Arial, sans-serif` : 'Calibri, Carlito, Arial, sans-serif')
  return { css: `${g.i ? 'italic ' : ''}${tebal ? '700 ' : '400 '}${px.toFixed(2)}px ${keluarga}`, px, tinggi: separuhPt / 2 * 20 * S * (JARAK[nama ?? ''] ?? 1.22), warna: g.warna ?? '#000' }
}

let ukur: CanvasRenderingContext2D
function balut(teks: string, lebar: number): string[] {
  return teks.split('\n').flatMap(perenggan => {
    const baris: string[] = []
    let semasa = ''
    for (const kata of perenggan.match(/\S+|\s+/gu) ?? []) {
      if (!semasa || ukur.measureText(semasa + kata).width <= lebar) semasa += kata
      else { baris.push(semasa.trimEnd()); semasa = kata.trimStart() }
      // Perkataan yang lebih panjang daripada sel (contoh garis "-----") dipecah seperti dalam Word.
      while (ukur.measureText(semasa).width > lebar && semasa.length > 1) {
        let n = semasa.length - 1
        while (n > 1 && ukur.measureText(semasa.slice(0, n)).width > lebar) n--
        baris.push(semasa.slice(0, n)); semasa = semasa.slice(n)
      }
    }
    return [...baris, semasa.trimEnd()]
  })
}
type BarisTeks = { teks: string; fon: Fon }
function susunPara(p: Para, lebar: number, k: Konteks): BarisTeks[] {
  const teks = p.run.map(r => r.teks).join('')
  const rujuk = p.run.find(r => r.teks.trim())?.gaya ?? p.tanda
  const fon = fonBagi(rujuk, teks || 'a', k)
  ukur.font = fon.css
  return balut(teks, Math.max(lebar, 10)).map(t => ({ teks: t, fon }))
}
const tinggiBaris = (b: BarisTeks[]) => b.reduce((s, x) => s + x.fon.tinggi, 0)

function lukisTeks(c: CanvasRenderingContext2D, p: Para, baris: BarisTeks[], x: number, y: number, lebar: number) {
  let yy = y
  for (const b of baris) {
    c.font = b.fon.css
    c.fillStyle = b.fon.warna
    const rtl = ARAB.test(b.teks)
    c.direction = rtl ? 'rtl' : 'ltr'
    c.textBaseline = 'middle'
    // Dalam perenggan bidi, "left"/"start"/"both" ialah tepi permulaan (kanan); "right"/"end" ialah kiri.
    const hujung = ['right', 'end'].includes(p.jc)
    const kanan = p.bidi ? !hujung : hujung
    const ty = yy + b.fon.tinggi / 2
    if (p.jc === 'center') { c.textAlign = 'center'; c.fillText(b.teks, x + lebar / 2, ty) }
    else if (kanan) { c.textAlign = 'right'; c.fillText(b.teks, x + lebar, ty) }
    else { c.textAlign = 'left'; c.fillText(b.teks, x, ty) }
    yy += b.fon.tinggi
  }
}

// ---------- susun & lukis jadual ----------
type SelSusun = { sel: Sel; baris: number; rowspan: number; x: number; w: number; kandungan: number }
type JadualSusun = { j: Jadual; lebar: number; tinggi: number[]; sel: SelSusun[]; blok: Map<Sel, ({ para: Para; baris: BarisTeks[] } | { jadual: JadualSusun; x: number })[]> }

function susunJadual(j: Jadual, k: Konteks): JadualSusun {
  const lebar = j.grid.reduce((a, b) => a + b, 0) * S
  const xKolum = (mula: number, span: number) => {
    const kiri = j.grid.slice(0, mula).reduce((a, b) => a + b, 0) * S
    const w = j.grid.slice(mula, mula + span).reduce((a, b) => a + b, 0) * S
    return { x: j.rtl ? lebar - kiri - w : kiri, w }
  }
  const sel: SelSusun[] = []
  const blok: JadualSusun['blok'] = new Map()
  j.baris.forEach((b, bi) => {
    for (const s of b.sel) {
      if (s.vMerge === 'continue') {
        const induk = [...sel].reverse().find(x => x.sel.mula === s.mula && x.baris + x.rowspan === bi)
        if (induk) { induk.rowspan++; continue }
      }
      const { x, w } = xKolum(s.mula, s.span)
      const dalam = w - (j.mar.l + j.mar.r) * S
      const isi: ({ para: Para; baris: BarisTeks[] } | { jadual: JadualSusun; x: number })[] = []
      let kandungan = (j.mar.t + j.mar.b) * S
      for (const bl of s.blok) {
        if ('para' in bl) {
          const baris = susunPara(bl.para, dalam, k)
          isi.push({ para: bl.para, baris })
          kandungan += Math.max(tinggiBaris(baris), ...bl.para.lukisan.filter(l => !l.anchor).map(l => l.h * S))
        } else {
          const js = susunJadual(bl.jadual, k)
          isi.push({ jadual: js, x: bl.jadual.jc === 'center' ? (dalam - js.lebar) / 2 : 0 })
          kandungan += js.tinggi.reduce((a, b) => a + b, 0)
        }
      }
      blok.set(s, isi)
      sel.push({ sel: s, baris: bi, rowspan: 1, x, w, kandungan })
    }
  })
  const tinggi = j.baris.map(b => b.tinggi * S)
  j.baris.forEach((b, bi) => {
    if (b.tepat) return
    for (const s of sel) if (s.baris === bi && s.rowspan === 1) tinggi[bi] = Math.max(tinggi[bi], s.kandungan)
  })
  for (const s of sel) if (s.rowspan > 1) {
    const ada = tinggi.slice(s.baris, s.baris + s.rowspan).reduce((a, b) => a + b, 0)
    if (s.kandungan > ada) tinggi[s.baris + s.rowspan - 1] += s.kandungan - ada
  }
  return { j, lebar, tinggi, sel, blok }
}

function garisan(c: CanvasRenderingContext2D, g: Garis | undefined, x1: number, y1: number, x2: number, y2: number) {
  if (!g || ['nil', 'none'].includes(g.jenis)) return
  const w = Math.max(1, g.lebar / 8 * 20 * S)
  c.save()
  c.strokeStyle = g.warna
  c.lineWidth = w
  c.setLineDash(g.jenis === 'dotted' ? [w, w * 2] : /dash/i.test(g.jenis) ? [w * 4, w * 3] : [])
  const lukis = (dx: number, dy: number) => { c.beginPath(); c.moveTo(x1 + dx, y1 + dy); c.lineTo(x2 + dx, y2 + dy); c.stroke() }
  if (g.jenis === 'double') {
    const d = w * 1.5
    if (y1 === y2) { lukis(0, -d / 2); lukis(0, d / 2) } else { lukis(-d / 2, 0); lukis(d / 2, 0) }
  } else lukis(0, 0)
  c.restore()
}

/** Lukis baris [dari, hingga) jadual pada (x0, y0). */
function lukisJadual(c: CanvasRenderingContext2D, js: JadualSusun, x0: number, y0: number, k: Konteks, dari = 0, hingga = js.tinggi.length) {
  const { j } = js
  const yBaris = (i: number) => y0 + js.tinggi.slice(dari, i).reduce((a, b) => a + b, 0)
  const keping = js.sel.filter(s => s.baris < hingga && s.baris + s.rowspan > dari).map(s => {
    const a = Math.max(s.baris, dari), b = Math.min(s.baris + s.rowspan, hingga)
    return { s, x: x0 + s.x, y: yBaris(a), h: yBaris(b) - yBaris(a), mulaDiSini: a === s.baris, akhirDiSini: b === s.baris + s.rowspan }
  })
  for (const p of keping) if (p.s.sel.isi) { c.fillStyle = p.s.sel.isi; c.fillRect(p.x, p.y, p.s.w, p.h) }
  for (const p of keping) {
    const isi = js.blok.get(p.s.sel) ?? []
    const dalamX = p.x + j.mar.l * S, dalamW = p.s.w - (j.mar.l + j.mar.r) * S
    const tinggiIsi = p.s.kandungan - (j.mar.t + j.mar.b) * S
    const ruang = p.h - (j.mar.t + j.mar.b) * S
    let y = p.y + j.mar.t * S + (p.s.rowspan === 1 || p.mulaDiSini ? (p.s.sel.vAlign === 'center' ? Math.max(0, (ruang - tinggiIsi) / 2) : p.s.sel.vAlign === 'bottom' ? Math.max(0, ruang - tinggiIsi) : 0) : 0)
    if (p.s.rowspan > 1 && !p.mulaDiSini) continue
    for (const bl of isi) {
      if ('para' in bl) {
        const tinggi = tinggiBaris(bl.baris)
        for (const l of bl.para.lukisan) {
          // Lukisan berlabuh diletakkan ikut ofset Word dari sel/perenggan (ada yang sengaja di luar halaman).
          if (l.anchor) lukisBentuk(c, l, (l.posH.rel === 'page' ? 0 : dalamX) + l.posH.off * S, (l.posV.rel === 'page' ? 0 : y) + l.posV.off * S, k)
          else lukisBentuk(c, l, p.x + (p.s.w - l.w * S) / 2, y, k)
        }
        lukisTeks(c, bl.para, bl.baris, dalamX, y, dalamW)
        y += tinggi
      } else {
        lukisJadual(c, bl.jadual, dalamX + bl.x, y, k)
        y += bl.jadual.tinggi.reduce((a, b) => a + b, 0)
      }
    }
  }
  for (const p of keping) {
    const { sel: s } = p.s
    const akhirBaris = p.s.baris + p.s.rowspan === j.baris.length
    const kiriTepi = p.s.x <= 0.5, kananTepi = p.s.x + p.s.w >= js.lebar - 0.5
    const x1 = p.x, x2 = p.x + p.s.w, y1 = p.y, y2 = p.y + p.h
    const bawahSel = js.j.baris[p.s.baris + p.s.rowspan - 1]?.sel.find(x => x.mula === s.mula)?.sempadan.bottom ?? s.sempadan.bottom
    garisan(c, s.sempadan.top ?? (p.s.baris === 0 ? j.sempadan.top : j.sempadan.insideH), x1, y1, x2, y1)
    garisan(c, (p.akhirDiSini ? bawahSel : undefined) ?? (akhirBaris ? j.sempadan.bottom : j.sempadan.insideH), x1, y2, x2, y2)
    garisan(c, s.sempadan.left ?? (kiriTepi ? j.sempadan.left : j.sempadan.insideV), x1, y1, x1, y2)
    garisan(c, s.sempadan.right ?? (kananTepi ? j.sempadan.right : j.sempadan.insideV), x2, y1, x2, y2)
  }
}

// ---------- bentuk ----------
function lukisBentuk(c: CanvasRenderingContext2D, l: Lukisan, x0: number, y0: number, k: Konteks) {
  for (const b of l.bentuk) {
    const x = x0 + b.x * S, y = y0 + b.y * S, w = b.w * S, h = b.h * S
    c.save()
    const laluan = () => {
      c.beginPath()
      if (b.titik?.length) b.titik.forEach(([px, py], i) => i ? c.lineTo(x + px * w, y + py * h) : c.moveTo(x + px * w, y + py * h))
      else if (b.geom === 'roundRect') c.roundRect(x, y, w, h, Math.min(w, h) * 0.16667)
      else c.rect(x, y, w, h)
      c.closePath()
    }
    if (b.gambar) {
      const img = k.gambar.get(b.gambar)
      if (img) {
        const p = b.potong ?? { t: 0, l: 0, r: 0, b: 0 }
        const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width, ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height
        const sx = iw * p.l, sy = ih * p.t
        const sw = iw * (1 - p.l - p.r), sh = ih * (1 - p.t - p.b)
        c.drawImage(img, sx, sy, sw, sh, x, y, w, h)
      }
    } else if (b.isi) { laluan(); c.globalAlpha = b.alpha ?? 1; c.fillStyle = b.isi; c.fill(); c.globalAlpha = 1 }
    if (b.garis) { laluan(); c.strokeStyle = b.garis.warna; c.lineWidth = Math.max(1, b.garis.lebar * S); c.stroke() }
    if (b.teks) {
      // Teks yang melimpah keluar dari kotak teks tidak dipaparkan (seperti Word).
      c.beginPath(); c.rect(x, y, w, h); c.clip()
      let yy = y + b.inset.t * S
      const tx = x + b.inset.l * S, tw = w - (b.inset.l + b.inset.r) * S
      for (const p of b.teks) {
        const baris = susunPara(p, tw, k)
        lukisTeks(c, p, baris, tx, yy, tw)
        yy += tinggiBaris(baris)
      }
    }
    c.restore()
  }
}

// ---------- dokumen ----------
async function muatGambar(fail: Fail, laluan: string): Promise<HTMLImageElement | undefined> {
  const data = fail[laluan]
  if (!data) return
  const jenis = /\.png$/i.test(laluan) ? 'image/png' : /\.gif$/i.test(laluan) ? 'image/gif' : 'image/jpeg'
  const url = URL.createObjectURL(new Blob([Uint8Array.from(data).buffer], { type: jenis }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } catch { return undefined } finally { window.setTimeout(() => URL.revokeObjectURL(url), 1000) }
}
function bacaRel(fail: Fail, bahagian: string): Record<string, string> {
  const nama = bahagian.split('/').pop()!
  const teks = fail[bahagian.replace(nama, '_rels/' + nama + '.rels')]
  if (!teks) return {}
  const doc = dom(strFromU8(teks))
  return Object.fromEntries(Array.from(doc.getElementsByTagName('Relationship')).map(r => [r.getAttribute('Id') ?? '', 'word/' + (r.getAttribute('Target') ?? '').replace(/^\.?\//, '')]))
}

async function fonJawi(): Promise<{ fon: string; skala: number }> {
  const c = document.createElement('canvas').getContext('2d')!
  const uji = 'ميڠݢو ڤنديديقن'
  c.font = '40px monospace'; const asas = c.measureText(uji).width
  c.font = '40px "Arabic Typesetting", monospace'
  if (Math.abs(c.measureText(uji).width - asas) > 0.5) return { fon: '"Arabic Typesetting", "Noto Naskh Arabic", serif', skala: 1 }
  try { await Promise.all([document.fonts.load('400 20px "Noto Naskh Arabic"', uji), document.fonts.load('700 20px "Noto Naskh Arabic"', uji)]) } catch { /* fon sistem */ }
  return { fon: '"Noto Naskh Arabic", "Traditional Arabic", serif', skala: 0.62 }
}

export async function halamanDaripadaWord(fail: Fail): Promise<HTMLCanvasElement[]> {
  const docXml = dom(strFromU8(fail['word/document.xml']))
  const gayaXml = fail['word/styles.xml'] ? dom(strFromU8(fail['word/styles.xml'])) : undefined
  const temaXml = fail['word/theme/theme1.xml'] ? dom(strFromU8(fail['word/theme/theme1.xml'])) : undefined
  const tema = { minor: 'Calibri', minorCs: 'Times New Roman', major: 'Cambria', warna: { accent1: '#4F81BD', bg1: '#FFFFFF', lt1: '#FFFFFF', tx1: '#000000', dk1: '#000000' } as Record<string, string> }
  if (temaXml) {
    const minor = temaXml.getElementsByTagName('a:minorFont')[0], major = temaXml.getElementsByTagName('a:majorFont')[0]
    tema.minor = at(anak1(minor, 'a:latin'), 'typeface') || tema.minor
    tema.minorCs = at(anak1(minor, 'a:cs'), 'typeface') || tema.minorCs
    tema.major = at(anak1(major, 'a:latin'), 'typeface') || tema.major
    const skema = temaXml.getElementsByTagName('a:clrScheme')[0]
    for (const c of Array.from(skema?.children ?? [])) {
      const v = anak1(c, 'a:srgbClr') ? at(anak1(c, 'a:srgbClr'), 'val') : at(anak1(c, 'a:sysClr'), 'lastClr')
      if (v) tema.warna[c.tagName.replace('a:', '')] = '#' + v
    }
    tema.warna.bg1 = tema.warna.lt1 ?? '#FFFFFF'; tema.warna.tx1 = tema.warna.dk1 ?? '#000000'
    tema.warna.bg2 = tema.warna.lt2 ?? tema.warna.bg1; tema.warna.tx2 = tema.warna.dk2 ?? tema.warna.tx1
  }
  const k: Konteks = { fail, gayaPara: new Map(), lalai: {}, tema, gambar: new Map(), jawi: await fonJawi() }
  if (gayaXml) {
    for (const s of Array.from(gayaXml.getElementsByTagName('w:style'))) {
      k.gayaPara.set(at(s, 'w:styleId') ?? '', { asas: at(anak1(s, 'w:basedOn'), 'w:val'), rPr: anak1(s, 'w:rPr'), pPr: anak1(s, 'w:pPr'), tblPr: anak1(s, 'w:tblPr') })
    }
    k.lalai = bacaGaya(gayaXml.getElementsByTagName('w:rPrDefault')[0]?.getElementsByTagName('w:rPr')[0], k)
  }
  ukur = document.createElement('canvas').getContext('2d')!

  const body = docXml.getElementsByTagName('w:body')[0]
  const sect = anak1(body, 'w:sectPr')
  const pg = anak1(sect, 'w:pgSz'), mar = anak1(sect, 'w:pgMar')
  const lebarHalaman = nombor(at(pg, 'w:w'), 12240), tinggiHalaman = nombor(at(pg, 'w:h'), 15840)
  const m = { l: nombor(at(mar, 'w:left'), 720), r: nombor(at(mar, 'w:right'), 720), t: nombor(at(mar, 'w:top'), 720), b: nombor(at(mar, 'w:bottom'), 720), header: nombor(at(mar, 'w:header'), 720) }

  // Kepala halaman (header jenis "default").
  const relDoc = bacaRel(fail, 'word/document.xml')
  const idHeader = Array.from(sect?.getElementsByTagName('w:headerReference') ?? []).find(h => at(h, 'w:type') === 'default')
  const laluanHeader = idHeader ? relDoc[at(idHeader, 'r:id') ?? ''] : undefined
  let paraHeader: Para[] = []
  if (laluanHeader && fail[laluanHeader]) {
    relSemasa = bacaRel(fail, laluanHeader)
    paraHeader = anak(dom(strFromU8(fail[laluanHeader])).documentElement, 'w:p').map(p => bacaPara(p, k))
  }
  relSemasa = relDoc
  const blokBody = anak(body)
  const jadualEl = blokBody.find(el => el.tagName === 'w:tbl')
  if (!jadualEl) throw new Error('Jadual RPH tidak ditemui dalam template.')
  const jadual = bacaJadual(jadualEl, k)
  const selepas = blokBody.slice(blokBody.indexOf(jadualEl) + 1).filter(el => el.tagName === 'w:p').map(p => bacaPara(p, k))
  const kakiLukisan = selepas.flatMap(p => p.lukisan.filter(l => l.anchor))

  // Muat semua gambar yang dirujuk.
  const semuaBentuk = [...paraHeader, ...selepas].flatMap(p => p.lukisan.flatMap(l => l.bentuk))
  const kumpulGambar = (j: Jadual): Bentuk[] => j.baris.flatMap(b => b.sel.flatMap(s => s.blok.flatMap(bl => 'para' in bl ? bl.para.lukisan.flatMap(l => l.bentuk) : kumpulGambar(bl.jadual))))
  for (const b of [...semuaBentuk, ...kumpulGambar(jadual)]) if (b.gambar && !k.gambar.has(b.gambar)) {
    const [laluan, putih] = b.gambar.split('#')
    const img = await muatGambar(fail, laluan)
    if (img && putih) {
      const kanvas = document.createElement('canvas')
      kanvas.width = img.naturalWidth; kanvas.height = img.naturalHeight
      const g = kanvas.getContext('2d')!
      g.drawImage(img, 0, 0)
      const data = g.getImageData(0, 0, kanvas.width, kanvas.height)
      for (let i = 0; i < data.data.length; i += 4) if (data.data[i] > 245 && data.data[i + 1] > 245 && data.data[i + 2] > 245) data.data[i + 3] = 0
      g.putImageData(data, 0, 0)
      k.gambar.set(b.gambar, kanvas)
    } else if (img) k.gambar.set(b.gambar, img)
  }

  const W = Math.round(lebarHalaman * S), H = Math.round(tinggiHalaman * S)
  // Kanvas dipanjangkan jika RPH melebihi satu halaman, kemudian dikecilkan supaya muat satu halaman.
  let tinggiKanvas = H
  const halaman: HTMLCanvasElement[] = []
  const halamanBaru = () => {
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = tinggiKanvas
    const c = canvas.getContext('2d')!
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, tinggiKanvas)
    // Kepala: perenggan disusun dari jarak header; lukisan berlabuh pada perenggannya.
    let y = m.header * S
    const lebarTeks = (lebarHalaman - m.l - m.r) * S
    const lukisanHeader: { l: Lukisan; x: number; y: number }[] = []
    for (const p of paraHeader) {
      const baris = susunPara(p, lebarTeks, k)
      const tinggi = p.run.some(r => r.teks.trim()) ? tinggiBaris(baris) : Math.min(tinggiBaris(baris), 12 * 20 * S)
      for (const l of p.lukisan) {
        const x = (l.posH.rel === 'page' ? 0 : m.l * S) + (l.posH.align === 'center' ? (lebarTeks - l.w * S) / 2 : l.posH.off * S)
        const yy = (l.posV.rel === 'page' ? 0 : l.posV.rel === 'margin' ? m.t * S : y) + l.posV.off * S
        lukisanHeader.push({ l, x, y: yy })
      }
      if (p.run.some(r => r.teks.trim())) lukisTeks(c, p, baris, m.l * S, y, lebarTeks)
      y += tinggi
    }
    for (const { l, x, y: yy } of lukisanHeader.sort((a, b) => a.l.lapisan - b.l.lapisan)) lukisBentuk(c, l, x, yy, k)
    halaman.push(canvas)
    return c
  }

  // Jadual utama: dipecah ikut halaman; kumpulan baris bercantum dikekalkan bersama jika muat.
  const js = susunJadual(jadual, k)
  const xJadual = jadual.jc === 'center' ? (W - js.lebar) / 2 : jadual.rtl ? (lebarHalaman - m.r) * S - js.lebar : m.l * S
  const atas = (jadual.atas ?? m.t) * S
  let bawah = (tinggiHalaman - m.b) * S
  const kumpulan: [number, number][] = []
  for (let i = 0; i < js.tinggi.length;) {
    let akhir = i + 1
    for (const s of js.sel) if (s.baris >= i && s.baris < akhir && s.baris + s.rowspan > akhir) akhir = s.baris + s.rowspan
    kumpulan.push([i, akhir]); i = akhir
  }
  const jarakKaki = 6 * 20 * S
  const tinggiKaki = kakiLukisan.length ? Math.max(...kakiLukisan.map(l => l.h * S)) + jarakKaki : 0
  const perlu = atas + js.tinggi.reduce((x, z) => x + z, 0) + tinggiKaki
  if (perlu > bawah) { tinggiKanvas = Math.ceil(perlu + H - bawah); bawah = tinggiKanvas - m.b * S }
  let c = halamanBaru()
  let y = atas
  let mulaHalaman = 0
  const jumlah = (a: number, b: number) => js.tinggi.slice(a, b).reduce((x, z) => x + z, 0)
  const tutupHalaman = (hingga: number) => { lukisJadual(c, js, xJadual, atas, k, mulaHalaman, hingga); mulaHalaman = hingga }
  // Ruang untuk kotak tandatangan selepas jadual: kumpulan terakhir dibawa ke halaman baru bersamanya jika tidak muat.
  for (const [a, b] of kumpulan) {
    const tinggi = jumlah(a, b) + (b === js.tinggi.length ? tinggiKaki : 0)
    if (y + tinggi <= bawah) { y += jumlah(a, b); continue }
    if (tinggi <= bawah - atas && a > mulaHalaman) { tutupHalaman(a); c = halamanBaru(); y = atas + jumlah(a, b); continue }
    for (let i = a; i < b; i++) {
      if (y + js.tinggi[i] > bawah && i > mulaHalaman) { tutupHalaman(i); c = halamanBaru(); y = atas }
      y += js.tinggi[i]
    }
  }
  tutupHalaman(js.tinggi.length)

  // Kotak tandatangan / catatan selepas jadual: di bawah halaman, atau terus selepas jadual jika jadual panjang.
  for (const l of kakiLukisan) {
    const h = l.h * S, w = l.w * S
    const x = l.posH.align === 'center' ? (m.l * S) + ((lebarHalaman - m.l - m.r) * S - w) / 2 : m.l * S + l.posH.off * S
    // Seperti Word: di bahagian bawah halaman; terus selepas jadual jika jadual sampai ke situ.
    let yy = Math.max(tinggiKanvas - 1612 * S - h, y + jarakKaki)
    if (yy + h > bawah) { c = halamanBaru(); yy = tinggiKanvas - 1612 * S - h }
    lukisBentuk(c, l, x, yy, k)
  }
  if (tinggiKanvas === H) return halaman
  // Kecilkan secara berkadar ke saiz halaman sebenar, di tengah secara mendatar.
  return halaman.map(besar => {
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const g = canvas.getContext('2d')!
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H)
    g.imageSmoothingQuality = 'high'
    const w = W * H / tinggiKanvas
    g.drawImage(besar, (W - w) / 2, 0, w, H)
    return canvas
  })
}
