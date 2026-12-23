import { jsPDF } from 'jspdf'
import { spRpt } from './rpt2027.ts'
import { pelajaranTemplat } from './pelajaranT34.ts'
import { barisRptT4, cadanganAktiviti, labelTanpaPelajaran, pelajaranSk, teksSk, teksSp } from './rptAktiviti.ts'
import { julatMinggu, labelJenis, senaraiMinggu, type TarikhPeperiksaan } from './minggu.ts'
import logoKpm from './aset-rph/logo-kpm.webp'
import logoSekolah from './aset-rph/logo-sekolah.webp'

/** Satu sel: setiap unsur teks ialah satu perenggan. */
type Sel = { teks: string[]; rtl?: boolean; tebal?: boolean; tengah?: boolean }
/** Baris jadual. kumpulan: baris berturut dengan kumpulan sama berkongsi sel pertama dan terakhir (seperti rowspan). */
type Baris = { sel: Sel[]; kumpulan: string; cuti?: boolean; skJawi?: string }
type Jadual = { lajur: { nama: string; lebar: number }[]; baris: Baris[]; kongsi: number[] }

const W = 1754, H = 1240, M = 48 // A4 landskap ~150 dpi
const FON = '"Plus Jakarta Sans", sans-serif', FON_JAWI = '"Noto Naskh Arabic", serif'
const SAIZ = 14, SAIZ_JAWI = 17, PAD = 7

const ltr = (...teks: string[]): Sel => ({ teks })
const jawi = (...teks: string[]): Sel => ({ teks, rtl: true })
const kosong = (s: string) => s.replace(/\s+/g, ' ').trim()

function jadualBagi(tingkatan: string, pep: TarikhPeperiksaan[]): Jadual {
  if (tingkatan === '4') return {
    lajur: [{ nama: 'Minggu', lebar: .075 }, { nama: 'Tajuk / Standard Kandungan', lebar: .2 }, { nama: 'Standard Pembelajaran', lebar: .26 }, { nama: 'Cadangan Aktiviti', lebar: .365 }, { nama: 'Nilai / Catatan', lebar: .1 }],
    kongsi: [0, 4],
    baris: barisRptT4(pep).flatMap((b, i): Baris[] => {
      const minggu: Sel = { teks: ['M' + b.w.minggu, julatMinggu(b.w)], tengah: true, tebal: true }
      if (!b.pelajaran.length) return [{ kumpulan: 'w' + b.w.minggu, cuti: true, sel: [minggu, { teks: [labelTanpaPelajaran(b)], tengah: true, tebal: true }] }]
      return b.pelajaran.map((p): Baris => {
        const t = pelajaranSk(p.sk)
        return { kumpulan: 'w' + b.w.minggu, sel: [minggu,
          { teks: [t?.nama ?? 'SK ' + p.sk], tebal: true }, // tajuk rumi; SK jawi ditambah di bawah
          jawi(...p.sp.map(s => kosong(s + ' ' + teksSp(t, s)))),
          jawi(...cadanganAktiviti(p, i, t).map((a, n) => (n + 1) + '. ' + a.teks)),
          ltr(...[b.nilai, b.lebihan ? 'Pelajaran lebihan' : ''].filter(Boolean))],
          skJawi: kosong(p.sk + ' ' + teksSk(t)) }
      })
    }),
  }
  if (tingkatan === '1') return {
    lajur: [{ nama: 'Minggu', lebar: .075 }, { nama: 'Bidang / Tajuk', lebar: .2 }, { nama: 'Standard Pembelajaran', lebar: .2 }, { nama: 'Objektif', lebar: .525 }],
    kongsi: [0],
    baris: senaraiMinggu.flatMap((w): Baris[] => {
      const minggu: Sel = { teks: ['M' + w.minggu, julatMinggu(w)], tengah: true, tebal: true }
      const sp = (w.sp ?? []).map(k => spRpt[k]).filter(Boolean)
      if (!sp.length) return [{ kumpulan: 'w' + w.minggu, cuti: true, sel: [minggu, { teks: [w.nota?.split('\n')[0] || labelJenis(w)], tengah: true, tebal: true }] }]
      return sp.map(s => ({ kumpulan: 'w' + w.minggu, sel: [minggu, jawi(s.bidang, s.tajuk), jawi(kosong(s.kod + ' ' + s.subbidang)), jawi(...s.objektif.map(o => kosong(o.split('\n')[0])))] }))
    }),
  }
  return {
    lajur: [{ nama: 'No', lebar: .05 }, { nama: 'Tajuk', lebar: .2 }, { nama: 'Standard Kandungan', lebar: .3 }, { nama: 'Standard Pembelajaran', lebar: .45 }],
    kongsi: [],
    baris: (pelajaranTemplat[tingkatan] ?? []).map(p => ({ kumpulan: 'p' + p.no, sel: [{ teks: [String(p.no)], tengah: true }, { teks: [p.nama], tebal: true }, jawi(...p.sk.map(kosong)), jawi(...p.sp.map(kosong))] })),
  }
}

function muatImej(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = src })
}

function fon(ctx: CanvasRenderingContext2D, s: Sel | { rtl?: boolean; tebal?: boolean }) {
  ctx.font = `${s.tebal ? 700 : 400} ${s.rtl ? SAIZ_JAWI : SAIZ}px ${s.rtl ? FON_JAWI : FON}`
}
const tinggiBaris = (s: { rtl?: boolean }) => Math.round((s.rtl ? SAIZ_JAWI : SAIZ) * (s.rtl ? 1.75 : 1.45))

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
  const hasil = kepingan.map(gaya => {
    fon(ctx, gaya)
    const baris = gaya.teks.flatMap(p => balut(ctx, p, lebar - PAD * 2))
    tinggi += baris.length * tinggiBaris(gaya) + (gaya.teks.length - 1) * 3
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
    for (const b of baris) { ctx.fillText(b, tx, yy + lh * .78); yy += lh }
    yy += 3
  }
}

/** Halaman RPT (A4 landskap) sebagai kanvas. Teks Jawi dilukis oleh pelayar supaya huruf bersambung dengan betul. */
export async function halamanRpt(tingkatan: string, pep: TarikhPeperiksaan[] = []): Promise<HTMLCanvasElement[]> {
  await Promise.all([document.fonts.load(`400 ${SAIZ_JAWI}px ${FON_JAWI}`), document.fonts.load(`700 ${SAIZ}px ${FON}`), document.fonts.load(`400 ${SAIZ}px ${FON}`)])
  const [kpm, sekolah] = await Promise.all([muatImej(logoKpm), muatImej(logoSekolah)])
  const jadual = jadualBagi(tingkatan, pep)
  const ukur = document.createElement('canvas').getContext('2d')!
  const lebarDalam = W - M * 2
  const xLajur = jadual.lajur.reduce<number[]>((a, l, i) => [...a, a[i] + l.lebar * lebarDalam], [M])
  const lebarLajur = (i: number, span = 1) => xLajur[Math.min(i + span, jadual.lajur.length)] - xLajur[i]

  // Ukur setiap baris
  const ukuran = jadual.baris.map(b => {
    const sel = b.cuti
      ? [susunSel(ukur, [b.sel[0]], lebarLajur(0)), susunSel(ukur, [b.sel[1]], lebarLajur(1, jadual.lajur.length - 1))]
      : b.sel.map((s, i) => {
        const tambahan = i === 1 && b.skJawi ? [jawi(b.skJawi)] : []
        return susunSel(ukur, [s, ...tambahan], lebarLajur(i))
      })
    return { b, sel, tinggi: Math.max(...sel.map(s => s.tinggi)) }
  })

  const TINGGI_KEPALA_LAJUR = 34, TINGGI_TAJUK = 120, TINGGI_KAKI = 30, TINGGI_TTD = 150
  const halaman: (typeof ukuran)[] = [[]]
  let y = M + TINGGI_TAJUK + TINGGI_KEPALA_LAJUR
  for (const u of ukuran) {
    if (y + u.tinggi > H - M - TINGGI_KAKI && halaman[halaman.length - 1].length) { halaman.push([]); y = M + TINGGI_KEPALA_LAJUR }
    halaman[halaman.length - 1].push(u); y += u.tinggi
  }
  const ruangTtd = y + TINGGI_TTD <= H - M - TINGGI_KAKI
  const jumlah = halaman.length + (ruangTtd ? 0 : 1)

  const kanvasSemua: HTMLCanvasElement[] = []
  const tajukFail = `RPT Pendidikan Islam Tingkatan ${tingkatan} 2027`
  for (let h = 0; h < jumlah; h++) {
    const kanvas = document.createElement('canvas'); kanvas.width = W; kanvas.height = H
    const ctx = kanvas.getContext('2d')!
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#111'; ctx.strokeStyle = '#555'; ctx.lineWidth = 1
    let yy = M
    if (h === 0) {
      const tl = 86
      ctx.drawImage(kpm, M, yy, kpm.width * tl / kpm.height, tl)
      ctx.drawImage(sekolah, W - M - sekolah.width * tl / sekolah.height, yy, sekolah.width * tl / sekolah.height, tl)
      ctx.textAlign = 'center'; ctx.direction = 'ltr'
      ctx.font = `700 15px ${FON}`; ctx.fillText('KEMENTERIAN PENDIDIKAN MALAYSIA', W / 2, yy + 22)
      ctx.font = `700 26px ${FON}`; ctx.fillText('RANCANGAN PENGAJARAN TAHUNAN 2027', W / 2, yy + 56)
      ctx.font = `600 15px ${FON}`; ctx.fillText(`PENDIDIKAN ISLAM · TINGKATAN ${tingkatan}${tingkatan === '1' ? ' · KP2027' : tingkatan === '4' ? ' · KSSM' : ''}`, W / 2, yy + 82)
      yy += TINGGI_TAJUK
    }
    const isi = halaman[h]
    if (isi) {
      // Kepala lajur
      ctx.fillStyle = '#ece6f6'; ctx.fillRect(M, yy, lebarDalam, TINGGI_KEPALA_LAJUR); ctx.fillStyle = '#111'
      ctx.font = `700 13px ${FON}`; ctx.textAlign = 'left'; ctx.direction = 'ltr'
      jadual.lajur.forEach((l, i) => { ctx.fillText(l.nama, xLajur[i] + PAD, yy + 22); ctx.strokeRect(xLajur[i], yy, lebarLajur(i), TINGGI_KEPALA_LAJUR) })
      yy += TINGGI_KEPALA_LAJUR
      isi.forEach((u, n) => {
        const sebelum = isi[n - 1], selepas = isi[n + 1]
        const samaAtas = sebelum?.b.kumpulan === u.b.kumpulan, samaBawah = selepas?.b.kumpulan === u.b.kumpulan
        if (u.b.cuti) { ctx.fillStyle = '#f3f1f6'; ctx.fillRect(M, yy, lebarDalam, u.tinggi); ctx.fillStyle = '#111' }
        const sel = u.b.cuti ? [0, 1] : jadual.lajur.map((_, i) => i)
        sel.forEach((i, k) => {
          const span = u.b.cuti && k === 1 ? jadual.lajur.length - 1 : 1
          const x = xLajur[i], w = lebarLajur(i, span)
          const kongsi = !u.b.cuti && jadual.kongsi.includes(i)
          if (!(kongsi && samaAtas)) lukisSel(ctx, u.sel[k], x, yy, w)
          // garisan: sel dikongsi tiada garisan mendatar di antara baris kumpulan yang sama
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
        ctx.fillText('Nama:', x, yt + 84)
        ctx.fillText('Jawatan: ' + ['Guru Mata Pelajaran', 'Ketua Panitia', 'Pengetua'][i], x, yt + 104)
        ctx.fillText('Tarikh:', x, yt + 124)
      })
    }
    ctx.font = `400 11px ${FON}`; ctx.fillStyle = '#666'; ctx.textAlign = 'right'; ctx.direction = 'ltr'
    ctx.fillText(`${tajukFail} · Halaman ${h + 1} / ${jumlah}`, W - M, H - M + 18)
    kanvasSemua.push(kanvas)
  }
  return kanvasSemua
}

/** PDF RPT sebagai Blob. */
export async function pdfRpt(tingkatan: string, pep: TarikhPeperiksaan[] = []): Promise<Blob> {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  ;(await halamanRpt(tingkatan, pep)).forEach((kanvas, h) => {
    if (h) pdf.addPage('a4', 'landscape')
    pdf.addImage(kanvas.toDataURL('image/jpeg', 0.8), 'JPEG', 0, 0, 297, 210)
  })
  return pdf.output('blob')
}

export const namaFailRpt = (tingkatan: string) => `RPT Pendidikan Islam Tingkatan ${tingkatan} 2027.pdf`
