import { jsPDF } from 'jspdf'
import { pelajaranTemplat } from './pelajaranT34.ts'
import { rptTingkatan } from './rptAktiviti.ts'
import { cutiPenggal, julatTarikh, type TarikhPeperiksaan } from './minggu.ts'
import logoKpm from './aset-rph/logo-kpm.webp'
import logoSekolah from './aset-rph/logo-sekolah.webp'

/** Satu sel: setiap unsur teks ialah satu perenggan. */
type Sel = { teks: string[]; rtl?: boolean; tebal?: boolean; tengah?: boolean }
/** Baris jadual. kumpulan: baris berturut dengan kumpulan sama berkongsi lajur `kongsi` (seperti rowspan). */
type Baris = { sel: Sel[][]; kumpulan: string; penuh?: boolean }
type Jadual = { lajur: { nama: string; lebar: number }[]; baris: Baris[]; kongsi: number[] }

const W = 1754, H = 1240, M = 46 // A4 landskap ~150 dpi
const FON = '"Plus Jakarta Sans", sans-serif', FON_JAWI = '"Noto Naskh Arabic", serif'
const SAIZ = 13, SAIZ_JAWI = 15, PAD = 7

const jawi = (...teks: string[]): Sel => ({ teks: teks.filter(Boolean), rtl: true })
const kosong = (s: string) => s.replace(/\s+/g, ' ').trim()
const tarikhPendek = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7)

/** Lajur RPT (dari kanan ke kiri) seperti RPT rasmi. */
const LAJUR_RPT = [
  { nama: 'ميڠݢو', lebar: .065 }, { nama: 'تيما / تاجوق', lebar: .11 }, { nama: 'ستندرد کاندوڠن', lebar: .15 },
  { nama: 'ستندرد ڤمبلاجرن', lebar: .16 }, { nama: 'اوبجيکتيف', lebar: .17 }, { nama: 'چادڠن اکتيۏيتي', lebar: .235 }, { nama: 'چاتتن', lebar: .11 },
]

function jadualBagi(tingkatan: string, pep: TarikhPeperiksaan[]): Jadual {
  if (tingkatan === '1' || tingkatan === '4') return {
    lajur: LAJUR_RPT, kongsi: [0],
    baris: [...rptTingkatan(tingkatan, pep).map(b => ({ mula: b.w.mula, b })), ...cutiPenggal.map(c => ({ mula: c.mula, c }))].sort((a,b) => a.mula.localeCompare(b.mula)).flatMap((item): Baris[] => {
      if ('c' in item) return [{ kumpulan: 'cuti-' + item.c.mula, penuh: true, sel: [[{ teks: ['—'], tengah: true }], [{ teks: [item.c.nama, julatTarikh(item.c.mula, item.c.tamat)], tengah: true, tebal: true }]] }]
      const b = item.b
      const minggu: Sel[] = [{ teks: ['M' + b.w.minggu, tarikhPendek(b.w.mula) + ' - ' + tarikhPendek(b.w.tamat)], tengah: true, tebal: true }]
      if (!b.pelajaran.length) return [{ kumpulan: 'w' + b.w.minggu, penuh: true, sel: [minggu, [{ teks: [b.label], tengah: true, tebal: true }]] }]
      return b.pelajaran.map(p => ({
        kumpulan: 'w' + b.w.minggu,
        sel: [minggu,
          [...(p.tajukRumi ? [{ teks: [p.tajukRumi], tebal: true }] : []), jawi(...p.tajuk)],
          [jawi(kosong(p.sk))], [jawi(...p.sp.map(kosong))], [jawi(...p.objektif.map(kosong))], [jawi(...p.aktiviti.map(kosong))],
          [{ teks: p.catatan.map(kosong), rtl: p.catatan.some(c => /[\u0600-\u06ff]/.test(c)) }]],
      }))
    }),
  }
  return {
    lajur: [{ nama: 'بيل', lebar: .05 }, { nama: 'تاجوق', lebar: .2 }, { nama: 'ستندرد کاندوڠن', lebar: .3 }, { nama: 'ستندرد ڤمبلاجرن', lebar: .45 }],
    kongsi: [],
    baris: (pelajaranTemplat[tingkatan] ?? []).map(p => ({ kumpulan: 'p' + p.no, sel: [[{ teks: [String(p.no)], tengah: true }], [{ teks: [p.nama], tebal: true }, jawi(p.bidang)], [jawi(...p.sk.map(kosong))], [jawi(...p.sp.map(kosong))]] })),
  }
}

function muatImej(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = src })
}
function fon(ctx: CanvasRenderingContext2D, s: { rtl?: boolean; tebal?: boolean }) {
  ctx.font = `${s.tebal ? 700 : 400} ${s.rtl ? SAIZ_JAWI : SAIZ}px ${s.rtl ? FON_JAWI : FON}`
}
const tinggiBaris = (s: { rtl?: boolean }) => Math.round(s.rtl ? SAIZ_JAWI * 1.7 : SAIZ * 1.45)

/** Pecah perenggan kepada baris yang muat dalam lebar. */
function balut(ctx: CanvasRenderingContext2D, teks: string, lebar: number): string[] {
  const hasil: string[] = []
  let baris = ''
  for (const kata of teks.split(' ')) {
    const cuba = baris ? baris + ' ' + kata : kata
    if (ctx.measureText(cuba).width <= lebar || !baris) baris = cuba
    else { hasil.push(baris); baris = kata }
  }
  if (baris) hasil.push(baris)
  return hasil
}

type SelSusun = { kepingan: { baris: string[]; gaya: Sel }[]; tinggi: number }
function susunSel(ctx: CanvasRenderingContext2D, kepingan: Sel[], lebar: number): SelSusun {
  let tinggi = PAD * 2
  const hasil = kepingan.filter(k => k.teks.length).map(gaya => {
    fon(ctx, gaya)
    const baris = gaya.teks.flatMap(p => balut(ctx, p, lebar - PAD * 2))
    tinggi += baris.length * tinggiBaris(gaya) + 2
    return { baris, gaya }
  })
  return { kepingan: hasil, tinggi }
}
function lukisSel(ctx: CanvasRenderingContext2D, sel: SelSusun, x: number, y: number, lebar: number) {
  let yy = y + PAD
  for (const { baris, gaya } of sel.kepingan) {
    fon(ctx, gaya)
    ctx.direction = gaya.rtl ? 'rtl' : 'ltr'
    ctx.textAlign = gaya.tengah ? 'center' : gaya.rtl ? 'right' : 'left'
    const tx = gaya.tengah ? x + lebar / 2 : gaya.rtl ? x + lebar - PAD : x + PAD
    const lh = tinggiBaris(gaya)
    for (const b of baris) { ctx.fillText(b, tx, yy + lh * .76); yy += lh }
    yy += 2
  }
}

/** Halaman RPT (A4 landskap). Jadual dari kanan ke kiri; teks Jawi dilukis oleh pelayar supaya huruf bersambung. */
export async function halamanRpt(tingkatan: string, pep: TarikhPeperiksaan[] = []): Promise<HTMLCanvasElement[]> {
  await Promise.all([document.fonts.load(`400 ${SAIZ_JAWI}px ${FON_JAWI}`), document.fonts.load(`700 ${SAIZ_JAWI}px ${FON_JAWI}`), document.fonts.load(`700 ${SAIZ}px ${FON}`), document.fonts.load(`400 ${SAIZ}px ${FON}`)])
  const [kpm, sekolah] = await Promise.all([muatImej(logoKpm), muatImej(logoSekolah)])
  const jadual = jadualBagi(tingkatan, pep)
  const ukur = document.createElement('canvas').getContext('2d')!
  const lebarDalam = W - M * 2, n = jadual.lajur.length
  // Lajur pertama di sebelah kanan.
  const kanan: number[] = [W - M]
  jadual.lajur.forEach((l, i) => kanan.push(kanan[i] - l.lebar * lebarDalam))
  const lajurX = (i: number, span = 1) => ({ x: kanan[Math.min(i + span, n)], w: kanan[i] - kanan[Math.min(i + span, n)] })

  const ukuran = jadual.baris.map(b => {
    const sel = b.penuh
      ? [susunSel(ukur, b.sel[0], lajurX(0).w), susunSel(ukur, b.sel[1], lajurX(1, n - 1).w)]
      : b.sel.map((s, i) => susunSel(ukur, s, lajurX(i).w))
    return { b, sel, tinggi: Math.max(...sel.map(s => s.tinggi)) }
  })

  const TINGGI_KEPALA_LAJUR = 38, TINGGI_TAJUK = 128, TINGGI_KAKI = 28, TINGGI_TTD = 130
  const halaman: (typeof ukuran)[] = [[]]
  let y = M + TINGGI_TAJUK + TINGGI_KEPALA_LAJUR
  for (const u of ukuran) {
    if (y + u.tinggi > H - M - TINGGI_KAKI && halaman[halaman.length - 1].length) { halaman.push([]); y = M + TINGGI_KEPALA_LAJUR }
    halaman[halaman.length - 1].push(u); y += u.tinggi
  }
  const jumlah = halaman.length + (y + TINGGI_TTD <= H - M - TINGGI_KAKI ? 0 : 1)
  const kurikulum = tingkatan === '1' ? 'KSSM (KP2027)' : 'KSSM'

  const semua: HTMLCanvasElement[] = []
  for (let h = 0; h < jumlah; h++) {
    const kanvas = document.createElement('canvas'); kanvas.width = W; kanvas.height = H
    const ctx = kanvas.getContext('2d')!
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#111'; ctx.strokeStyle = '#444'; ctx.lineWidth = 1
    let yy = M
    if (h === 0) {
      const tl = 78
      ctx.drawImage(kpm, W - M - kpm.width * tl / kpm.height, yy, kpm.width * tl / kpm.height, tl)
      ctx.drawImage(sekolah, M, yy, sekolah.width * tl / sekolah.height, tl)
      ctx.textAlign = 'center'; ctx.direction = 'ltr'
      ctx.font = `700 15px ${FON}`; ctx.fillText('KEMENTERIAN PENDIDIKAN MALAYSIA', W / 2, yy + 18)
      ctx.direction = 'rtl'
      ctx.font = `700 20px ${FON_JAWI}`; ctx.fillText('رنچڠن ڤڠاجرن تاهونن 2027', W / 2, yy + 50)
      ctx.font = `700 18px ${FON_JAWI}`; ctx.fillText('ڤنديديقن اسلام - تيڠکتن ' + tingkatan, W / 2, yy + 80)
      ctx.font = `700 15px ${FON_JAWI}`; ctx.fillText('کوريکولوم: ' + kurikulum, W / 2, yy + 112)
      yy += TINGGI_TAJUK
    }
    const isi = halaman[h]
    if (isi) {
      ctx.fillStyle = '#e9e9e9'; ctx.fillRect(M, yy, lebarDalam, TINGGI_KEPALA_LAJUR); ctx.fillStyle = '#111'
      ctx.font = `700 15px ${FON_JAWI}`; ctx.textAlign = 'center'; ctx.direction = 'rtl'
      jadual.lajur.forEach((l, i) => { const { x, w } = lajurX(i); ctx.fillText(l.nama, x + w / 2, yy + 25); ctx.strokeRect(x, yy, w, TINGGI_KEPALA_LAJUR) })
      yy += TINGGI_KEPALA_LAJUR
      isi.forEach((u, k) => {
        const samaAtas = isi[k - 1]?.b.kumpulan === u.b.kumpulan, samaBawah = isi[k + 1]?.b.kumpulan === u.b.kumpulan
        if (u.b.penuh) { ctx.fillStyle = '#f2f2f2'; ctx.fillRect(M, yy, lebarDalam, u.tinggi); ctx.fillStyle = '#111' }
        const senarai = u.b.penuh ? [[0, 1], [1, n - 1]] : jadual.lajur.map((_, i) => [i, 1])
        senarai.forEach(([i, span], j) => {
          const { x, w } = lajurX(i, span)
          const kongsi = !u.b.penuh && jadual.kongsi.includes(i)
          if (!(kongsi && samaAtas)) lukisSel(ctx, u.sel[j], x, yy, w)
          ctx.beginPath()
          ctx.moveTo(x, yy); ctx.lineTo(x, yy + u.tinggi); ctx.moveTo(x + w, yy); ctx.lineTo(x + w, yy + u.tinggi)
          if (!(kongsi && samaAtas)) { ctx.moveTo(x, yy); ctx.lineTo(x + w, yy) }
          if (!(kongsi && samaBawah)) { ctx.moveTo(x, yy + u.tinggi); ctx.lineTo(x + w, yy + u.tinggi) }
          ctx.stroke()
        })
        yy += u.tinggi
      })
    }
    if (h === jumlah - 1) {
      const yt = isi ? yy + 30 : M
      const lebarTtd = lebarDalam / 3
      ;['Disediakan oleh', 'Disemak oleh', 'Disahkan oleh'].forEach((l, i) => {
        const x = M + i * lebarTtd
        ctx.font = `400 13px ${FON}`; ctx.textAlign = 'left'; ctx.direction = 'ltr'
        ctx.fillText(l + ':', x, yt + 14)
        ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(x, yt + 62); ctx.lineTo(x + lebarTtd - 60, yt + 62); ctx.stroke(); ctx.setLineDash([])
        ctx.fillText('Jawatan: ' + ['Guru Mata Pelajaran', 'Ketua Panitia', 'Pengetua'][i], x, yt + 84)
        ctx.fillText('Tarikh:', x, yt + 104)
      })
    }
    ctx.font = `400 11px ${FON}`; ctx.fillStyle = '#666'; ctx.textAlign = 'left'; ctx.direction = 'ltr'
    ctx.fillText(`RPT Pendidikan Islam Tingkatan ${tingkatan} 2027 · Halaman ${h + 1} / ${jumlah}`, M, H - M + 16)
    semua.push(kanvas)
  }
  return semua
}

/** PDF daripada imej halaman (JPEG). */
export function pdfDaripadaImej(imej: string[]): Blob {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  imej.forEach((src, h) => { if (h) pdf.addPage('a4', 'landscape'); pdf.addImage(src, 'JPEG', 0, 0, 297, 210) })
  return pdf.output('blob')
}
export async function pdfRpt(tingkatan: string, pep: TarikhPeperiksaan[] = []): Promise<Blob> {
  return pdfDaripadaImej((await halamanRpt(tingkatan, pep)).map(k => k.toDataURL('image/jpeg', 0.8)))
}

export const namaFailRpt = (tingkatan: string) => `RPT Pendidikan Islam Tingkatan ${tingkatan} 2027.pdf`
