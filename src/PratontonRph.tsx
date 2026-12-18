import { useEffect, useState } from 'react'
import type { Rph } from './ModulRph'

type Penjana = typeof import('./dokumen')
type Dokumen = Awaited<ReturnType<Penjana['sediakanDokumen']>>

function muatTurun(blob: Blob, nama: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nama
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function PratontonRph({ rekod, tutup, muatNaik }: { rekod: Rph; tutup: () => void; muatNaik?: (pdf: string) => Promise<void> }) {
  const [hasil, setHasil] = useState<{ penjana: Penjana; dokumen: Dokumen }>()
  const [ralat, setRalat] = useState('')
  const [maklum, setMaklum] = useState('')
  const [sibuk, setSibuk] = useState(false)
  useEffect(() => {
    let aktif = true
    void import('./dokumen').then(async penjana => {
      const dokumen = await penjana.sediakanDokumen(rekod)
      if (aktif) setHasil({ penjana, dokumen })
    }).catch(error => {
      if (aktif) setRalat(error instanceof Error ? error.message : 'Pratonton gagal.')
    })
    return () => { aktif = false }
  }, [rekod])

  async function eksport(format: 'pdf' | 'docx') {
    if (!hasil) return
    setSibuk(true)
    setRalat('')
    try {
      const { penjana, dokumen } = hasil
      const blob = format === 'pdf' ? penjana.pdfRph(dokumen.canvas) : await penjana.wordRph(rekod, dokumen)
      muatTurun(blob, 'RPH-' + (rekod.tarikh || 'Draf') + '-T' + (rekod.tingkatan || 'X') + '.' + format)
    } catch (error) {
      setRalat(error instanceof Error ? error.message : 'Eksport gagal.')
    } finally {
      setSibuk(false)
    }
  }

  async function simpanDrive() {
    if (!hasil || !muatNaik) return
    setSibuk(true)
    setRalat('')
    setMaklum('')
    try {
      const pdf = await hasil.penjana.kodPdfRph(hasil.dokumen.canvas)
      await muatNaik(pdf)
      setMaklum('PDF disimpan ke Google Drive.')
    } catch (error) {
      setRalat(error instanceof Error ? error.message : 'Muat naik gagal.')
    } finally {
      setSibuk(false)
    }
  }

  return <section aria-labelledby="pratonton-rph" className="pratonton-rph">
    <h2 id="pratonton-rph">Pratonton RPH A4</h2>
    {ralat && <p role="alert">{ralat}</p>}
    {maklum && <p role="status">{maklum}</p>}
    {!hasil && !ralat && <p role="status">Menyediakan pratonton...</p>}
    <div className="actions">
      <button type="button" onClick={tutup}>Kembali</button>
      <button type="button" disabled={!hasil || sibuk} onClick={() => eksport('pdf')}>Muat turun PDF</button>
      <button type="button" disabled={!hasil || sibuk} onClick={() => eksport('docx')}>Muat turun Word</button>
      {muatNaik && rekod.status === 'Lengkap' && <button type="button" disabled={!hasil || sibuk} onClick={simpanDrive}>Simpan PDF ke Google Drive</button>}
    </div>
    {hasil && <img className="helaian-rph" src={hasil.dokumen.canvas.toDataURL('image/png')} alt="Pratonton cetakan RPH satu halaman A4" />}
  </section>
}
