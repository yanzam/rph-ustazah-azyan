import { useEffect, useState } from 'react'
import { ArrowLeft, CloudUpload, FileDown, FileText, Pencil } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import type { Rph } from './rph.ts'

type Penjana = typeof import('./dokumen.ts')
type Dokumen = Awaited<ReturnType<Penjana['sediakanDokumen']>>

export function PratontonRph({ k, rekod, tutup }: { k: Konteks; rekod: Rph; tutup: () => void }) {
  const [hasil, setHasil] = useState<{ penjana: Penjana; dokumen: Dokumen; imej: string[] }>()
  const [ralat, setRalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  useEffect(() => {
    let aktif = true
    void import('./dokumen.ts').then(async penjana => {
      const dokumen = await penjana.sediakanDokumen(rekod)
      if (aktif) setHasil({ penjana, dokumen, imej: dokumen.halaman.map(c => c.toDataURL('image/png')) })
    }).catch(error => { if (aktif) setRalat(error instanceof Error ? error.message : 'Pratonton gagal.') })
    return () => { aktif = false }
  }, [rekod])

  async function eksport(format: 'pdf' | 'docx') {
    if (!hasil) return
    setSibuk(true); setRalat('')
    try {
      const { penjana, dokumen } = hasil
      const blob = format === 'pdf' ? penjana.pdfRph(dokumen.halaman) : await penjana.wordRph(rekod)
      penjana.muatTurun(blob, penjana.namaFail(rekod, format))
    } catch (error) { setRalat(error instanceof Error ? error.message : 'Eksport gagal.') }
    finally { setSibuk(false) }
  }
  async function simpanDrive() {
    if (!hasil || !rekod.id || !rekod.versi) return
    setSibuk(true); setRalat('')
    try {
      await k.akses('drive.pdf', { id: rekod.id, versi: rekod.versi, pdf: await hasil.penjana.kodPdfRph(hasil.dokumen.halaman) })
      await k.muatRekod()
      k.maklum('PDF disimpan ke Google Drive.')
    } catch (error) { setRalat(error instanceof Error ? error.message : 'Muat naik gagal.') }
    finally { setSibuk(false) }
  }

  return <div className="lapisan gelap" role="dialog" aria-modal="true" aria-label="Pratonton RPH">
    <div className="panel-pratonton">
      <header className="alat-pratonton">
        <button className="btn-garis" onClick={tutup}><ArrowLeft size={16} />Kembali</button>
        <div className="kumpulan-btn">
          {rekod.id && <button className="btn-garis" onClick={() => { tutup(); k.edit(rekod) }}><Pencil size={16} />Edit</button>}
          <button className="btn-garis" disabled={!hasil || sibuk} onClick={() => eksport('docx')}><FileText size={16} />Word</button>
          <button className="btn-utama" disabled={!hasil || sibuk} onClick={() => eksport('pdf')}><FileDown size={16} />PDF</button>
          {rekod.id && rekod.status === 'Lengkap' && <button className="btn-garis" disabled={!hasil || sibuk} onClick={simpanDrive}><CloudUpload size={16} />Hantar GDrive</button>}
        </div>
      </header>
      {ralat && <p role="alert" className="ralat-blok">{ralat}</p>}
      {!hasil && !ralat && <p role="status" className="memuat">Menyediakan pratonton…</p>}
      {rekod.drive?.url && <p className="redup tengah"><a href={rekod.drive.url} target="_blank" rel="noreferrer">Buka PDF dalam Google Drive</a></p>}
      <div className="helaian-senarai">{hasil?.imej.map((src, i) => <img key={i} className="helaian-rph" src={src} alt={'Halaman ' + (i + 1) + ' RPH'} />)}</div>
    </div>
  </div>
}
