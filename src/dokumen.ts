import { jsPDF } from 'jspdf'
import { labelKelas, namaSekolah, type Rph } from './rph.ts'
export { namaSekolah }
import { failWordDiisi, wordDaripadaTemplat } from './wordTemplat.ts'

/** Halaman PDF dilukis daripada fail Word yang sama (reka bentuk template Word). */
export async function sediakanDokumen(r: Rph) {
  const { halamanDaripadaWord } = await import('./renderWord.ts')
  return { halaman: await halamanDaripadaWord(await failWordDiisi(r)) }
}

export type Dokumen = Awaited<ReturnType<typeof sediakanDokumen>>

/** PDF daripada halaman kanvas. ringan = JPEG (untuk muat naik ke Drive supaya saiz fail kecil). */
export function pdfRph(halaman: HTMLCanvasElement[], ringan = false): Blob {
  // Saiz halaman ikut kanvas (template Word bersaiz Letter 8.5 x 11 inci).
  const lebar = 215.9, tinggi = halaman.length ? lebar * halaman[0].height / halaman[0].width : 279.4
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [lebar, tinggi], compress: true })
  halaman.forEach((canvas, i) => {
    if (i) pdf.addPage([lebar, tinggi], 'portrait')
    if (ringan) pdf.addImage(canvas.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, lebar, tinggi)
    else pdf.addImage(canvas, 'PNG', 0, 0, lebar, tinggi)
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
