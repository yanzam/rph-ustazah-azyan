import { jsPDF } from 'jspdf'
import logoKpm from './aset-rph/kpm.png'
import logoSekolah from './aset-rph/sekolah.png'
import tajukJawi from './aset-rph/tajuk.jpeg'
import { labelKelas, namaKelas, namaSekolah, type Rph } from './rph.ts'
export { namaSekolah }
import { barisTeks, hariJawi, masaRph, tarikhRph, wordDaripadaTemplat } from './wordTemplat.ts'

const aset = [logoKpm, tajukJawi, logoSekolah]

const FON = '"Noto Naskh Arabic", "Traditional Arabic", Arial, sans-serif'
const LEBAR = 1240, TINGGI = 1754, KIRI = 65, KANAN = 1175, BAWAH = 1690
const SAIZ = 19, JARAK = 9

export function balut(teks: string, muat: (line: string) => boolean): string[] {
  return teks.split(/\r?\n/).flatMap(paragraph => {
    const lines: string[] = []
    let line = ''
    for (const word of paragraph.match(/\S+|\s+/gu) ?? []) {
      if (muat(line + word)) {
        line += word
      } else {
        if (line.trim()) lines.push(line.trim())
        line = ''
        for (const char of word.trim()) {
          if (line && !muat(line + char)) { lines.push(line); line = '' }
          line += char
        }
      }
    }
    return [...lines, line.trim()]
  })
}

type Sel = { teks: string; lebar: number; label?: boolean; tengah?: boolean }
type Baris = { sel: Sel[]; kumpulan?: { label: string; mula: boolean } }

/** Susunan jadual sama seperti template RPH (kanan ke kiri). */
export function barisDokumen(r: Rph): Baris[] {
  const L = 210, isi = KANAN - KIRI - L
  const l2 = L * 0.72
  const separuh = (isi - l2) / 2
  const pasangan = (a: string, nilaiA: string, b: string, nilaiB: string): Baris => ({ sel: [{ teks: a, lebar: L, label: true }, { teks: nilaiA, lebar: separuh }, { teks: b, lebar: l2, label: true }, { teks: nilaiB, lebar: separuh }] })
  const kumpulan = (label: string, senarai: string[], minimum = 1): Baris[] => {
    const item = senarai.length ? senarai : Array(minimum).fill('')
    return item.map((teks, i) => ({ sel: [{ teks: i === 0 ? label : '', lebar: L, label: true }, { teks: String(i + 1), lebar: 42, tengah: true }, { teks, lebar: isi - 42 }], kumpulan: { label, mula: i === 0 } }))
  }
  const tp = ['6', '5', '4', '3', '2', '1'].map(n => n === r.tp ? '[ ' + n + ' ✓ ]' : n).join('     ')
  const sebaris = (label: string, nilai: string): Baris => ({ sel: [{ teks: label, lebar: L, label: true }, { teks: nilai, lebar: isi }] })
  const sisa = (isi - 2 * l2) / 3
  return [
    { sel: [{ teks: 'ميڠݢو', lebar: L, label: true }, { teks: r.minggu, lebar: sisa * 0.6, tengah: true }, { teks: 'تاريخ', lebar: l2, label: true }, { teks: tarikhRph(r.tarikh), lebar: sisa * 1.2, tengah: true }, { teks: 'هاري', lebar: l2, label: true }, { teks: hariJawi(r.tarikh), lebar: sisa * 1.2, tengah: true }] },
    { sel: [{ teks: 'كلس \\ تيڠكتن', lebar: L, label: true }, { teks: r.tingkatan, lebar: sisa * 0.3, tengah: true }, { teks: namaKelas(r.tingkatan, r.kelas), lebar: sisa * 0.7, tengah: true }, { teks: 'موريد حاضير', lebar: l2, label: true }, { teks: r.kehadiran, lebar: sisa, tengah: true }, { teks: 'تمڤت', lebar: l2, label: true }, { teks: r.tempat, lebar: sisa, tengah: true }] },
    { sel: [{ teks: 'مات ڤلاجرن', lebar: L, label: true }, { teks: 'ڤنديديقن إسلام', lebar: sisa, tengah: true }, { teks: 'ماس', lebar: l2, label: true }, { teks: masaRph(r), lebar: sisa, tengah: true }, { teks: 'بيدڠ \\ ڤركارا', lebar: l2, label: true }, { teks: r.bidang, lebar: sisa, tengah: true }] },
    sebaris('توڤيک', r.tajuk),
    sebaris('ستندرد کاندوڠن', r.sk),
    ...kumpulan('ستندرد ڤمبلاجرن', barisTeks(r.sp)),
    ...kumpulan('اوبجيکتيف ڤمبلاجرن', barisTeks(r.objektif)),
    ...kumpulan('كريتيريا كجاياءن', barisTeks(r.kriteria)),
    ...kumpulan('ريڠكسن اكتيۏيتي', barisTeks(r.aktiviti)),
    pasangan('ڤتا ڤميكيرن', r.peta, 'ارس ڤمبلاجرن', r.aras),
    pasangan('كبات (KBAT)', r.kbat, 'ڤنتكسيرن دان ڤنيلاين', r.pentaksiran),
    pasangan('ڤمبلاجرن ابد ك-21', r.pak21, 'ايليمن مرنتس كوريكولوم (EMK)', r.emk),
    pasangan('باهن بنتو مڠاجر', r.bbm, 'نيلاي \\ كماهيرن انسانية', r.nilai),
    pasangan('روجوعن\\سومبر', r.rujukan, 'تاهڤ ڤڠواساءن', tp),
    sebaris('ريفليكسي', r.refleksi || 'ڤنچاڤاين اوبجيكتيف :'),
  ]
}

async function imej(url: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

function halamanBaru(): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = LEBAR
  canvas.height = TINGGI
  const c = canvas.getContext('2d')
  if (!c) throw new Error('Pelayar tidak dapat menyediakan dokumen.')
  c.fillStyle = '#fff'
  c.fillRect(0, 0, LEBAR, TINGGI)
  return c
}

export async function sediakanDokumen(r: Rph) {
  try { await document.fonts.load(SAIZ + 'px "Noto Naskh Arabic"', 'ميڠݢو') } catch { /* guna fon sistem */ }
  const ukur = halamanBaru()
  ukur.font = SAIZ + 'px ' + FON
  const tinggiBaris = SAIZ + JARAK
  const susunan = barisDokumen(r).map(baris => {
    const sel = baris.sel.map(s => ({ ...s, baris: balut(s.teks ?? '', line => ukur.measureText(line).width <= s.lebar - 16) }))
    return { ...baris, sel, tinggi: Math.max(...sel.map(s => s.baris.length)) * tinggiBaris + 14 }
  })
  const gambar = await Promise.all(aset.map(imej))
  const halaman: HTMLCanvasElement[] = []
  let c = halamanBaru()
  let y = 0
  const mulaHalaman = (pertama: boolean) => {
    if (pertama) {
      const kotak = [[65, 45, 185, 82], [306, 50, 622, 100], [1030, 38, 145, 100]]
      gambar.forEach((img, i) => {
        const [x, yy, w, h] = kotak[i]
        const skala = Math.min(w / img.width, h / img.height)
        c.drawImage(img, x + (w - img.width * skala) / 2, yy, img.width * skala, img.height * skala)
      })
      c.font = '22px Arial'
      c.fillStyle = '#172f48'
      c.textAlign = 'center'
      c.direction = 'ltr'
      c.fillText(namaSekolah + ' · Tingkatan ' + (r.tingkatan || '—'), LEBAR / 2, 172)
      y = 190
    } else y = 60
  }
  mulaHalaman(true)
  const tulis = (lines: string[], x: number, w: number, yy: number, tengah?: boolean) => {
    lines.forEach((line, i) => {
      const rtl = /[\u0600-\u06ff]/u.test(line) && !/^[\x20-\x7e]+$/.test(line)
      c.direction = rtl ? 'rtl' : 'ltr'
      c.textAlign = tengah ? 'center' : rtl ? 'right' : 'left'
      c.fillText(line, tengah ? x + w / 2 : rtl ? x + w - 8 : x + 8, yy + 8 + i * tinggiBaris)
    })
  }
  let labelKumpulanDilukis = ''
  for (const baris of susunan) {
    if (y + baris.tinggi > BAWAH) {
      halaman.push(c.canvas)
      c = halamanBaru()
      mulaHalaman(false)
      labelKumpulanDilukis = ''
    }
    c.font = SAIZ + 'px ' + FON
    c.textBaseline = 'top'
    let x = KANAN
    baris.sel.forEach((sel, i) => {
      x -= sel.lebar
      const labelKumpulan = baris.kumpulan && i === 0
      if (sel.label) { c.fillStyle = '#ede4f7'; c.fillRect(x, y, sel.lebar, baris.tinggi) }
      c.strokeStyle = '#3b2c4a'
      c.lineWidth = 1.2
      if (labelKumpulan) {
        c.beginPath()
        c.moveTo(x, y); c.lineTo(x, y + baris.tinggi)
        c.moveTo(x + sel.lebar, y); c.lineTo(x + sel.lebar, y + baris.tinggi)
        if (baris.kumpulan!.mula || labelKumpulanDilukis !== baris.kumpulan!.label) { c.moveTo(x, y); c.lineTo(x + sel.lebar, y) }
        c.stroke()
      } else c.strokeRect(x, y, sel.lebar, baris.tinggi)
      c.fillStyle = sel.label ? '#3b1f4f' : '#111'
      const teks = labelKumpulan && labelKumpulanDilukis === baris.kumpulan!.label ? [] : sel.baris
      tulis(teks, x, sel.lebar, y, sel.tengah)
    })
    if (baris.kumpulan) labelKumpulanDilukis = baris.kumpulan.label
    else labelKumpulanDilukis = ''
    y += baris.tinggi
  }
  // garis bawah kumpulan terakhir dan ruang tandatangan
  c.strokeStyle = '#3b2c4a'
  c.beginPath(); c.moveTo(KIRI, y); c.lineTo(KANAN, y); c.stroke()
  if (y + 120 > BAWAH) { halaman.push(c.canvas); c = halamanBaru(); mulaHalaman(false) }
  c.font = '18px Arial'
  c.fillStyle = '#222'
  c.direction = 'ltr'
  c.textAlign = 'left'
  c.textBaseline = 'top'
  c.fillText('Tandatangan Guru:', KIRI, y + 30)
  c.fillText('...........................................', KIRI, y + 80)
  c.fillText('Tandatangan Pengetua:', 760, y + 30)
  c.fillText('...........................................', 760, y + 80)
  halaman.push(c.canvas)
  return { halaman }
}

export type Dokumen = Awaited<ReturnType<typeof sediakanDokumen>>

/** PDF daripada halaman kanvas. ringan = JPEG (untuk muat naik ke Drive supaya saiz fail kecil). */
export function pdfRph(halaman: HTMLCanvasElement[], ringan = false): Blob {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
  halaman.forEach((canvas, i) => {
    if (i) pdf.addPage()
    if (ringan) pdf.addImage(canvas.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, 210, 297)
    else pdf.addImage(canvas, 'PNG', 0, 0, 210, 297)
  })
  return pdf.output('blob')
}

export function wordRph(r: Rph): Promise<Blob> {
  return wordDaripadaTemplat(r)
}

export function kodPdfRph(halaman: HTMLCanvasElement[]): Promise<string> {
  return kodBlob(pdfRph(halaman, true))
}
function kodBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('Fail PDF tidak dapat dibaca.'))
    reader.readAsDataURL(blob)
  })
}

const bersih = (nama: string) => nama.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim()
/** 2027-01-11 -> 11-01-2027 */
export const tarikhNamaFail = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.slice(8, 10) + '-' + iso.slice(5, 7) + '-' + iso.slice(0, 4) : 'DRAF'
/** "KELAS TARIKH (MINGGU n) PAI", sama seperti nama fail dalam Google Drive. */
export function namaFail(r: Rph, format: 'pdf' | 'docx'): string {
  const kelas = labelKelas(r.tingkatan, r.kelas) || 'KELAS'
  return bersih(kelas + ' ' + tarikhNamaFail(r.tarikh) + ' (MINGGU ' + (Number(r.minggu) || '-') + ') PAI') + '.' + format
}
/** "MINGGU n (mula - tamat)" untuk PDF gabungan seminggu. */
export function namaFailMinggu(minggu: number, mula: string, tamat: string): string {
  return 'MINGGU ' + minggu + ' (' + tarikhNamaFail(mula) + ' - ' + tarikhNamaFail(tamat) + ').pdf'
}
/** Satu PDF (JPEG, ringan) bagi beberapa RPH, mengikut turutan diberi; pulangkan base64. */
export async function kodPdfGabungan(senarai: Rph[], kemajuan?: (siap: number) => void): Promise<string> {
  const semua: HTMLCanvasElement[] = []
  for (const [i, r] of senarai.entries()) {
    semua.push(...(await sediakanDokumen(r)).halaman)
    kemajuan?.(i + 1)
  }
  return kodBlob(pdfRph(semua, true))
}
export function muatTurun(blob: Blob, nama: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nama
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export async function muatTurunPdf(r: Rph) {
  const { halaman } = await sediakanDokumen(r)
  muatTurun(pdfRph(halaman), namaFail(r, 'pdf'))
}
export async function muatTurunWord(r: Rph) {
  muatTurun(await wordRph(r), namaFail(r, 'docx'))
}
