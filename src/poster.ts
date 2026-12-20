import { mingguRpt, type MingguRpt } from './rpt2027.ts'
import { formatTarikh, mingguBagiTarikh, namaCuti, peperiksaanMinggu, tarikhCuti, type MingguSekolah, type TarikhPeperiksaan } from './minggu.ts'
import { namaSekolah } from './rph.ts'
import logoKpm from './aset-rph/logo-kpm.webp'
import logoSekolah from './aset-rph/logo-sekolah.webp'
import corakBunga from './aset-rph/corak-bunga.svg'

export type JenisPoster = 'cuti' | 'umum' | 'ujian'
/** minggu: dipaparkan pada poster. folderMinggu: folder Drive (minggu itu, atau minggu terakhir sebelum cuti). */
export type Poster = { tajuk: string; jenis: JenisPoster; mula: string; tamat: string; minggu?: number; folderMinggu: number }

const labelPoster: Record<JenisPoster, string> = { cuti: 'CUTI SEKOLAH', umum: 'CUTI UMUM', ujian: 'PEPERIKSAAN' }
const bulan: Record<string, string> = { JANUARI: '01', FEBRUARI: '02', MAC: '03', APRIL: '04', MEI: '05', JUN: '06', JULAI: '07', OGOS: '08', SEPTEMBER: '09', OKTOBER: '10', NOVEMBER: '11', DISEMBER: '12' }
const dua = (n: string) => n.padStart(2, '0')

/** Cuti penggal (baris tanpa minggu), contoh: "CUTI PENGGAL 1 · 6 – 14 MAC 2027" atau "22 MEI – 6 JUN 2027". */
export function posterCutiPenggal(m: MingguRpt): Poster | undefined {
  if (!m.cuti || !m.nota) return undefined
  const [tajuk, julat = ''] = m.nota.split('·').map(s => s.trim())
  const p = julat.match(/(\d+)\s*([A-Z]+)?\s*[–-]\s*(\d+)\s+([A-Z]+)\s+(\d{4})/)
  if (!p || !bulan[p[4]]) return undefined
  const b1 = bulan[p[2] ?? p[4]] ?? bulan[p[4]]
  const i = mingguRpt.indexOf(m)
  const sebelum = mingguRpt.slice(0, Math.max(0, i)).reverse().find(w => w.minggu != null)?.minggu ?? 1
  return { tajuk, jenis: 'cuti', mula: `${p[5]}-${b1}-${dua(p[1])}`, tamat: `${p[5]}-${bulan[p[4]]}-${dua(p[3])}`, folderMinggu: sebelum }
}

/** Poster bagi satu minggu persekolahan: minggu cuti, cuti umum dan peperiksaan dalam minggu itu. */
export function posterMinggu(m: MingguSekolah, pep: TarikhPeperiksaan[]): Poster[] {
  const hasil: Poster[] = []
  if (m.jenis === 'cuti') hasil.push({ tajuk: (m.nota ?? 'CUTI').split('\n')[0], jenis: 'cuti', mula: m.mula, tamat: m.tamat, folderMinggu: m.minggu })
  const cuti = tarikhCuti(m)
  if (cuti) hasil.push({ tajuk: namaCuti(m), jenis: 'umum', mula: cuti, tamat: cuti, minggu: m.minggu, folderMinggu: m.minggu })
  for (const p of peperiksaanMinggu(m, pep)) {
    const minggu = mingguBagiTarikh(p.mula)?.minggu ?? m.minggu
    hasil.push({ tajuk: p.nama, jenis: 'ujian', mula: p.mula, tamat: p.tamat, minggu, folderMinggu: minggu })
  }
  return hasil
}

/** Cuti penggal yang bermula sejurus selepas minggu ini (untuk dipaparkan di halaman Jana RPH). */
export function posterSelepasMinggu(m: MingguSekolah): Poster | undefined {
  const i = mingguRpt.indexOf(m)
  return i >= 0 ? posterCutiPenggal(mingguRpt[i + 1] ?? {} as MingguRpt) : undefined
}

/** "6 Mac 2027" atau "6 Mac 2027 – 14 Mac 2027". */
export function tarikhPoster(p: Poster): string {
  return p.mula === p.tamat ? formatTarikh(p.mula, true) : formatTarikh(p.mula, true) + ' – ' + formatTarikh(p.tamat, true)
}

const tarikhNama = (iso: string) => iso.slice(8, 10) + '-' + iso.slice(5, 7) + '-' + iso.slice(0, 4)
/** Nama fail: "Tajuk Tarikh (MINGGU n)", contoh "CUTI TAHUN BARU CINA 05-02-2027 (MINGGU 5).png". */
export function namaFailPoster(p: Poster): string {
  const tarikh = p.mula === p.tamat ? tarikhNama(p.mula) : tarikhNama(p.mula) + ' - ' + tarikhNama(p.tamat)
  return (p.tajuk + ' ' + tarikh + (p.minggu ? ' (MINGGU ' + p.minggu + ')' : '')).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.png'
}

const muatImej = (src: string) => new Promise<HTMLImageElement>((ok, gagal) => {
  const img = new Image()
  img.onload = () => ok(img)
  img.onerror = () => gagal(new Error('Gambar poster tidak dapat dimuatkan.'))
  img.src = src
})

function bungkus(c: CanvasRenderingContext2D, teks: string, lebar: number): string[] {
  const baris: string[] = []
  let semasa = ''
  for (const kata of teks.split(/\s+/)) {
    const cuba = semasa ? semasa + ' ' + kata : kata
    if (c.measureText(cuba).width > lebar && semasa) { baris.push(semasa); semasa = kata } else semasa = cuba
  }
  if (semasa) baris.push(semasa)
  return baris
}

function kotakBulat(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
}

const warna: Record<JenisPoster, { utama: string; lembut: string; tepi: string }> = {
  cuti: { utama: '#7d6aab', lembut: '#efe7fb', tepi: '#c9b6ec' },
  umum: { utama: '#c0558a', lembut: '#fbe3ef', tepi: '#efb0cf' },
  ujian: { utama: '#3f6fa8', lembut: '#e3eefb', tepi: '#a9c6ec' },
}

/** Poster 1080 × 1350 (nisbah 4:5, sesuai untuk WhatsApp dan media sosial). */
export async function janaPoster(p: Poster): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1350
  await Promise.all(['600 90px Fredoka', '500 40px Fredoka', '700 60px "Dancing Script"', '600 30px "Plus Jakarta Sans"'].map(f => document.fonts.load(f).catch(() => undefined)))
  const [kpm, sekolah, bunga] = await Promise.all([muatImej(logoKpm), muatImej(logoSekolah), muatImej(corakBunga)])
  const w = warna[p.jenis]
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const c = canvas.getContext('2d')!

  // Latar pastel dengan corak bunga.
  const latar = c.createLinearGradient(0, 0, W, H)
  latar.addColorStop(0, '#fcf1f6'); latar.addColorStop(1, w.lembut)
  c.fillStyle = latar; c.fillRect(0, 0, W, H)
  c.save(); c.globalAlpha = .9
  for (let y = 0; y < H; y += 220) for (let x = 0; x < W; x += 220) c.drawImage(bunga, x, y, 220, 220)
  c.restore()

  // Kad putih.
  const kx = 70, ky = 70, kw = W - 140, kh = H - 140
  c.save(); c.shadowColor = '#6a599833'; c.shadowBlur = 50; c.shadowOffsetY = 18
  kotakBulat(c, kx, ky, kw, kh, 56); c.fillStyle = '#fff'; c.fill(); c.restore()
  kotakBulat(c, kx + 14, ky + 14, kw - 28, kh - 28, 44); c.strokeStyle = w.tepi; c.lineWidth = 3; c.setLineDash([2, 12]); c.lineCap = 'round'; c.stroke(); c.setLineDash([])

  // Hiasan bunga di sudut kad.
  c.save(); kotakBulat(c, kx, ky, kw, kh, 56); c.clip(); c.globalAlpha = .75
  c.drawImage(bunga, kx - 70, ky + kh - 230, 330, 330)
  c.drawImage(bunga, kx + kw - 260, ky - 90, 330, 330)
  c.restore()

  // Kandungan disusun dua kali: ukur dahulu, kemudian lukis di tengah kad secara menegak.
  const susun = (y0: number, lukis: boolean): number => {
    let y = y0
    const tLogo = 200
    const lKpm = kpm.width * tLogo / kpm.height, lSek = sekolah.width * tLogo / sekolah.height, jarak = 56
    const xLogo = (W - lKpm - jarak - lSek) / 2
    if (lukis) { c.drawImage(kpm, xLogo, y, lKpm, tLogo); c.drawImage(sekolah, xLogo + lKpm + jarak, y, lSek, tLogo) }
    y += tLogo + 64
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'
    c.fillStyle = '#806079'; c.font = '600 30px "Plus Jakarta Sans", sans-serif'
    if (lukis) c.fillText(namaSekolah.toUpperCase(), W / 2, y)
    y += 120
    c.font = '600 36px Fredoka, sans-serif'
    const label = labelPoster[p.jenis]
    const lLabel = c.measureText(label).width + 84
    if (lukis) { kotakBulat(c, (W - lLabel) / 2, y - 50, lLabel, 74, 37); c.fillStyle = w.lembut; c.fill(); c.fillStyle = w.utama; c.fillText(label, W / 2, y) }
    y += 130
    let saiz = 100
    let baris: string[] = []
    do { c.font = `600 ${saiz}px Fredoka, sans-serif`; baris = bungkus(c, p.tajuk.toUpperCase(), kw - 160); saiz -= 6 } while ((baris.length > 3 || baris.some(b => c.measureText(b).width > kw - 120)) && saiz > 44)
    saiz += 6
    c.fillStyle = '#4b3d72'
    baris.forEach((b, i) => { if (lukis) c.fillText(b, W / 2, y); if (i < baris.length - 1) y += saiz * 1.1 })
    if (p.minggu) {
      y += 110
      c.font = '700 70px "Dancing Script", cursive'; c.fillStyle = w.utama
      if (lukis) c.fillText('Minggu ' + p.minggu, W / 2, y)
    }
    y += 70
    if (lukis) { c.strokeStyle = w.tepi; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2 - 170, y); c.lineTo(W / 2 + 170, y); c.stroke() }
    y += 90
    c.fillStyle = '#4b3d72'; c.font = '500 50px Fredoka, sans-serif'
    if (lukis) c.fillText(formatTarikh(p.mula, true), W / 2, y)
    if (p.mula !== p.tamat) {
      c.font = '500 32px Fredoka, sans-serif'; c.fillStyle = '#806079'
      if (lukis) c.fillText('hingga', W / 2, y + 56)
      y += 122
      c.font = '500 50px Fredoka, sans-serif'; c.fillStyle = '#4b3d72'
      if (lukis) c.fillText(formatTarikh(p.tamat, true), W / 2, y)
    }
    return y + 14
  }
  const tinggi = susun(0, false)
  susun(ky + Math.max(60, (kh - tinggi) / 2), true)
  return canvas
}

export function blobPoster(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, gagal) => canvas.toBlob(b => b ? ok(b) : gagal(new Error('Poster tidak dapat disimpan.')), 'image/png'))
}
