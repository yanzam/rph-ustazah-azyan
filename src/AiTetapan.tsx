import { useEffect, useState } from 'react'
import { ExternalLink, Sparkles } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import type { Balasan } from './api.ts'

/** Tetapan Pembantu AI: kunci Gemini API disimpan di pelayan (Script Properties), tidak pernah dipaparkan semula. */
export function AiTetapan({ k }: { k: Konteks }) {
  const [status, setStatus] = useState<Balasan>()
  const [kunci, setKunci] = useState('')
  const [sibuk, setSibuk] = useState(false)
  useEffect(() => { void k.akses('ai.status').then(setStatus).catch(() => setStatus({ aktif: false })) }, [])

  async function simpan(nilai: string) {
    if (!nilai && !window.confirm('Padam kunci Gemini API? Butang Jana dengan AI tidak akan berfungsi.')) return
    setSibuk(true)
    try {
      const hasil = await k.akses('ai.kunci', { kunci: nilai })
      setStatus(s => ({ ...s, aktif: hasil.aktif }))
      setKunci('')
      k.maklum(hasil.aktif ? 'Kunci Gemini API disimpan.' : 'Kunci Gemini API dipadam.')
    } catch (error) { k.maklum(error instanceof Error ? error.message : 'Kunci tidak dapat disimpan.', true) }
    finally { setSibuk(false) }
  }

  return <section className="kad">
    <h3><Sparkles size={17} aria-hidden="true" /> Pembantu AI (Google Gemini)</h3>
    <p className="redup">Butang <b>Jana dengan AI</b> dalam borang RPH menyusun kriteria kejayaan, aktiviti dan elemen RPH berdasarkan SK, SP dan objektif daripada RPT. AI dipanggil hanya apabila butang ditekan; semua medan kekal boleh diubah secara manual.</p>
    <div className={'status-drive' + (status?.aktif ? ' ok' : '')}>
      <span><small>Status</small><b>{!status ? 'Menyemak…' : status.aktif ? 'Kunci API disimpan' : 'Belum ditetapkan'}</b></span>
      {status?.aktif && status.had !== undefined && <span><small>Penggunaan hari ini</small><b>{status.kiraan ?? 0} / {status.had}</b></span>}
    </div>
    <label className="medan"><span>{status?.aktif ? 'Tukar kunci API' : 'Kunci Gemini API'}</span>
      <div className="kunci-ai">
        <input type="password" autoComplete="off" spellCheck={false} placeholder="Tampal kunci daripada Google AI Studio" value={kunci} onChange={e => setKunci(e.target.value)} />
        <button type="button" className="btn-utama kecil" disabled={sibuk || !kunci.trim()} onClick={() => void simpan(kunci.replace(/\s+/g, ''))}>Simpan</button>
        {status?.aktif && <button type="button" className="btn-garis kecil bahaya" disabled={sibuk} onClick={() => void simpan('')}>Padam</button>}
      </div>
    </label>
    <ul className="nota-ai redup">
      <li>Free tier sahaja: cipta kunci di <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio <ExternalLink size={12} /></a> dalam projek <b>tanpa akaun pengebilan (billing)</b>, jadi tiada caj dikenakan.</li>
      <li>Had dalam aplikasi: 40 kali sehari dan 5 kali seminit, di bawah kuota percuma.</li>
      <li>Hanya data kurikulum dihantar (tingkatan, SK, SP, objektif, senarai templat). Tiada nama kelas atau murid. Data free tier boleh digunakan Google untuk menambah baik produk.</li>
    </ul>
  </section>
}
