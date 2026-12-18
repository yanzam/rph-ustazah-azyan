import { strToU8, zipSync } from 'fflate'
import { jsPDF } from 'jspdf'
import logoKpm from './aset-rph/kpm.png'
import logoSekolah from './aset-rph/sekolah.png'
import tajukJawi from './aset-rph/tajuk.jpeg'
import type { Rph } from './ModulRph'

const aset = [logoKpm, tajukJawi, logoSekolah]
const namaSekolah = 'SMK Palong Timur, Segamat, Johor'
const xml = (s: string) => s.replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!)
const gabung = (...s: string[]) => s.filter(Boolean).join(' | ')

export function barisDokumen(r: Rph): [string, string][] {
  const date = new Date(r.tarikh + 'T00:00:00Z')
  const hari = Number.isFinite(date.valueOf()) ? new Intl.DateTimeFormat('ms-MY', { weekday: 'long', timeZone: 'UTC' }).format(date) : ''
  return [
    ['Minggu / Tarikh / Hari', gabung(r.minggu, r.tarikh, hari)],
    ['Tingkatan / Kelas', gabung(r.tingkatan, r.kelas)],
    ['Kehadiran / Tempat', gabung(r.kehadiran, r.tempat)],
    ['Mata pelajaran / Masa', gabung('Pendidikan Islam', r.mula, r.tamat)],
    ['Bidang / Tajuk', gabung(r.bidang, r.tajuk)],
    ['Standard Kandungan', r.sk], ['Standard Pembelajaran', r.sp],
    ['Objektif pembelajaran', r.objektif], ['Kriteria kejayaan', r.kriteria],
    ['Ringkasan aktiviti PdP', r.aktiviti],
    ['Aras / KBAT / PAK-21', gabung(r.aras, r.kbat, r.pak21)],
    ['Pentaksiran / EMK / Nilai', gabung(r.pentaksiran, r.emk, r.nilai)],
    ['BBM / Sumber', gabung(r.bbm, r.rujukan)],
    ['Tahap penguasaan', ['1', '2', '3', '4', '5', '6'].map(tp => '[' + (tp === r.tp ? 'X' : ' ') + '] ' + tp).join('   ')],
    ['Refleksi', r.refleksi], ['Catatan / Tandatangan', ''],
  ]
}

export function balut(teks: string, muat: (line: string) => boolean): string[] {
  return teks.split(/\r?\n/).flatMap(paragraph => {
    const lines: string[] = []
    let line = ''
    for (const word of paragraph.match(/\S+|\s+/gu) ?? []) {
      if (muat(line + word)) {
        line += word
      } else {
        if (line) lines.push(line)
        line = ''
        for (const char of word) {
          if (line && !muat(line + char)) {
            lines.push(line)
            line = ''
          }
          line += char
        }
      }
    }
    return [...lines, line]
  })
}

async function imej(url: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

export async function sediakanDokumen(r: Rph) {
  const canvas = document.createElement('canvas')
  canvas.width = 1240
  canvas.height = 1754
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Pelayar tidak dapat menyediakan dokumen.')
  const c = context
  const rows = barisDokumen(r)
  let ukuran = 0
  let susunan: { label: string[]; nilai: string[]; tinggi: number }[] = []
  for (let saiz = 23; saiz >= 17; saiz--) {
    c.font = saiz + 'px Arial'
    const baris = rows.map(([label, nilai]) => {
      const left = balut(label, line => c.measureText(line).width <= 245)
      const right = balut(nilai, line => c.measureText(line).width <= 815)
      return { label: left, nilai: right, tinggi: Math.max(left.length, right.length) * (saiz + 5) + 12 }
    })
    if (baris.reduce((sum, row) => sum + row.tinggi, 0) <= 1420) {
      ukuran = saiz
      susunan = baris
      break
    }
  }
  if (!ukuran) throw new Error('Kandungan melebihi ruang satu halaman A4 pada saiz tulisan minimum. Isi borang masih tersedia untuk disunting.')
  c.fillStyle = '#fff'
  c.fillRect(0, 0, canvas.width, canvas.height)
  const gambar = await Promise.all(aset.map(imej))
  const kotak = [[65, 55, 185, 82], [306, 60, 622, 100], [1030, 48, 145, 100]]
  gambar.forEach((img, i) => {
    const [x, y, w, h] = kotak[i]
    const scale = Math.min(w / img.width, h / img.height)
    c.drawImage(img, x + (w - img.width * scale) / 2, y, img.width * scale, img.height * scale)
  })
  c.font = '23px Arial'
  c.fillStyle = '#172f48'
  c.textAlign = 'center'
  c.fillText(namaSekolah + ' · Tingkatan ' + (r.tingkatan || '—'), 620, 175)
  let y = 195
  c.font = ukuran + 'px Arial'
  c.textBaseline = 'top'
  function tulis(lines: string[], x: number, w: number) {
    lines.forEach((line, i) => {
      const rtl = /^[\s\d.]*[\u0600-\u06ff]/u.test(line)
      c.direction = rtl ? 'rtl' : 'ltr'
      c.textAlign = rtl ? 'right' : 'left'
      c.fillText(line, rtl ? x + w : x, y + 6 + i * (ukuran + 5))
    })
  }
  for (const row of susunan) {
    c.fillStyle = '#ddebf7'
    c.fillRect(65, y, 270, row.tinggi)
    c.strokeStyle = '#314457'
    c.strokeRect(65, y, 270, row.tinggi)
    c.strokeRect(335, y, 840, row.tinggi)
    c.fillStyle = '#172f48'
    tulis(row.label, 74, 248)
    tulis(row.nilai, 344, 815)
    y += row.tinggi
  }
  return { canvas, susunan, ukuran }
}

export function pdfRph(canvas: HTMLCanvasElement): Blob {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
  pdf.addImage(canvas, 'PNG', 0, 0, 210, 297)
  return pdf.output('blob')
}

export async function wordRph(r: Rph, doc: Awaited<ReturnType<typeof sediakanDokumen>>): Promise<Blob> {
  const main = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships'
  const saiz = Math.floor(doc.ukuran * 0.94)
  const paragraph = (lines: string[]) => '<w:p><w:pPr><w:spacing w:after="0" w:before="0" w:line="' + (saiz * 11) + '" w:lineRule="exact"/></w:pPr>' +
    lines.map(text => '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="' + saiz + '"/><w:szCs w:val="' + saiz + '"/>' +
      (/^[\s\d.]*[\u0600-\u06ff]/u.test(text) ? '<w:rtl/>' : '') + '</w:rPr><w:t xml:space="preserve">' + xml(text) + '</w:t></w:r>').join('<w:r><w:br/></w:r>') + '</w:p>'
  const drawing = (id: number, width: number, height: number) =>
    '<w:r><w:drawing><wp:inline><wp:extent cx="' + width + '" cy="' + height + '"/><wp:docPr id="' + id + '" name="Aset template"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + id + '" name="Aset template"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + width + '" cy="' + height + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'
  const header = '<w:p><w:pPr><w:jc w:val="center"/></w:pPr>' + drawing(1, 1050000, 450000) + drawing(2, 3500000, 790000) + drawing(3, 580000, 580000) + '</w:p>' +
    paragraph([namaSekolah + ' | Tingkatan ' + r.tingkatan])
  const rows = doc.susunan.map(row => '<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:shd w:fill="DDEBF7"/></w:tcPr>' +
    paragraph(row.label) + '</w:tc><w:tc>' + paragraph(row.nilai) + '</w:tc></w:tr>').join('')
  const borders = ['top','left','bottom','right','insideH','insideV'].map(edge => '<w:' + edge + ' w:val="single"/>').join('')
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': strToU8('<Relationships xmlns="' + pkg + '"><Relationship Id="doc" Type="' + rel + '/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/_rels/document.xml.rels': strToU8('<Relationships xmlns="' + pkg + '">' + aset.map((_, i) => '<Relationship Id="img' + (i + 1) + '" Type="' + rel + '/image" Target="media/img' + i + (i === 1 ? '.jpeg' : '.png') + '"/>').join('') + '</Relationships>'),
    'word/document.xml': strToU8('<w:document xmlns:w="' + main + '" xmlns:r="' + rel + '" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>' +
      header + '<w:tbl><w:tblPr><w:tblW w:w="10600" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>' + borders + '</w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="2700"/><w:gridCol w:w="7900"/></w:tblGrid>' +
      rows + '</w:tbl><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="480" w:bottom="480" w:left="650" w:right="650"/></w:sectPr></w:body></w:document>'),
  }
  await Promise.all(aset.map(async (url, i) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error('Aset template tidak dapat dimuatkan.')
    files['word/media/img' + i + (i === 1 ? '.jpeg' : '.png')] = new Uint8Array(await response.arrayBuffer())
  }))
  const zip = zipSync(files)
  return new Blob([Uint8Array.from(zip).buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}


export function kodPdfRph(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('Fail PDF tidak dapat dibaca.'))
    reader.readAsDataURL(pdfRph(canvas))
  })
}
