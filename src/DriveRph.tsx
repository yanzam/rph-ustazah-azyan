import { useState } from 'react'
import { CloudUpload, ExternalLink } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import type { Rph } from './rph.ts'

/** belum: tiada di Drive · terkini: PDF di Drive sama dengan versi RPH · lapuk: RPH diubah selepas dimuat naik. */
export type StatusDrive = 'belum' | 'terkini' | 'lapuk'
export function statusDrive(r: Rph): StatusDrive {
  if (!r.drive?.url) return 'belum'
  return r.drive.versi === r.versi ? 'terkini' : 'lapuk'
}

export async function uploadRph(k: Konteks, r: Rph) {
  if (!r.id || !r.versi) throw new Error('Simpan RPH dahulu.')
  const penjana = await import('./dokumen.ts')
  const { halaman } = await penjana.sediakanDokumen(r)
  await k.akses('drive.pdf', { id: r.id, versi: r.versi, pdf: await penjana.kodPdfRph(halaman) })
  await k.muatRekod()
}

export function LihatDrive({ url, label = 'Lihat Drive', tajuk }: { url: string; label?: string; tajuk?: string }) {
  return <a className="btn-drive lihat" href={url} target="_blank" rel="noreferrer" title={tajuk}><ExternalLink size={14} />{label}</a>
}

/** Butang "Upload Drive" jika belum dimuat naik; "Lihat Drive" jika sudah. */
export function ButangDrive({ k, r }: { k: Konteks; r: Rph }) {
  const [sibuk, setSibuk] = useState(false)
  const status = statusDrive(r)
  const lengkap = r.status === 'Lengkap'
  async function upload() {
    setSibuk(true)
    try { await uploadRph(k, r); k.maklum('PDF dimuat naik ke Google Drive.') }
    catch (error) { k.maklum(error instanceof Error ? error.message : 'Muat naik gagal.', true) }
    finally { setSibuk(false) }
  }
  const tajukLihat = r.drive?.gabungan ? 'PDF gabungan minggu ini' + (r.drive.nama ? ': ' + r.drive.nama : '') : r.drive?.nama
  return <span className="kumpulan-drive">
    {status !== 'belum' && <LihatDrive url={r.drive!.url} tajuk={tajukLihat} />}
    {status !== 'terkini' && <button className="btn-drive" disabled={sibuk || !lengkap}
      title={lengkap ? (status === 'lapuk' ? 'RPH diubah selepas dimuat naik' : 'Muat naik PDF ke Google Drive') : 'Tandakan RPH sebagai Lengkap dahulu'}
      onClick={upload}><CloudUpload size={14} />{sibuk ? 'Memuat naik…' : status === 'lapuk' ? 'Upload semula' : 'Upload Drive'}</button>}
  </span>
}
