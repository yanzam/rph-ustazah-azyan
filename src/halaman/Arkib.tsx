import { useState } from 'react'
import { Copy, Eye, FileDown, FileText, Pencil, Search, Trash2 } from 'lucide-react'
import type { Konteks } from '../Ruang.tsx'
import { labelKelas, salinRph, type Rph } from '../rph.ts'
import { formatTarikh, hariDalamMinggu, namaHari } from '../minggu.ts'

export function Arkib({ k }: { k: Konteks }) {
  const [carian, setCarian] = useState('')
  const [tapis, setTapis] = useState<'semua' | 'Lengkap' | 'draf'>('semua')
  const [tingkatan, setTingkatan] = useState('')
  const [sibuk, setSibuk] = useState('')

  const istilah = carian.toLocaleLowerCase('ms').trim().split(/\s+/).filter(Boolean)
  const hasil = k.rekod.filter(r => {
    if (tapis === 'Lengkap' && r.status !== 'Lengkap') return false
    if (tapis === 'draf' && r.status === 'Lengkap') return false
    if (tingkatan && r.tingkatan !== tingkatan) return false
    const teks = [r.tarikh, 'minggu ' + r.minggu, r.tingkatan, r.kelas, r.tajuk, r.sp, r.bidang].join(' ').toLocaleLowerCase('ms')
    return istilah.every(kata => teks.includes(kata))
  })
  const kumpulan = new Map<string, Rph[]>()
  for (const r of hasil) {
    const kunci = r.minggu ? 'Minggu ' + r.minggu + ' · ' + r.tarikh.slice(0, 4) : r.tarikh.slice(0, 7)
    kumpulan.set(kunci, [...(kumpulan.get(kunci) ?? []), r])
  }

  async function muatTurun(r: Rph, format: 'pdf' | 'docx') {
    setSibuk(r.id + format)
    try {
      const penjana = await import('../dokumen.ts')
      await (format === 'pdf' ? penjana.muatTurunPdf(r) : penjana.muatTurunWord(r))
    } catch (error) { k.maklum(error instanceof Error ? error.message : 'Muat turun gagal.', true) }
    finally { setSibuk('') }
  }
  async function padam(r: Rph) {
    if (!window.confirm('Padam RPH ' + formatTarikh(r.tarikh) + ' (' + r.kelas + ')? Tindakan ini tidak boleh dibatalkan.')) return
    setSibuk(r.id + 'padam')
    try {
      await k.akses('rph.padam', { id: r.id, versi: r.versi })
      await k.muatRekod()
      k.maklum('RPH dipadam.')
    } catch (error) { k.maklum(error instanceof Error ? error.message : 'RPH tidak dapat dipadam.', true) }
    finally { setSibuk('') }
  }

  return <div className="halaman-arkib">
    <div className="kepala-halaman"><h2>Semua RPH Tersimpan</h2><p className="redup">Semua RPH yang dijana, dikumpul ikut minggu persekolahan. Muat turun PDF atau Word bila-bila masa.</p></div>
    <div className="alat-arkib">
      <label className="cari"><Search size={16} /><input type="search" placeholder="Cari topik, kelas, tarikh atau minggu…" value={carian} onChange={e => setCarian(e.target.value)} /></label>
      <div className="segmen">{([['semua', 'Semua'], ['Lengkap', 'Lengkap'], ['draf', 'Draf']] as const).map(([id, label]) =>
        <button key={id} className={tapis === id ? 'aktif' : ''} onClick={() => setTapis(id)}>{label}</button>)}</div>
      <select value={tingkatan} onChange={e => setTingkatan(e.target.value)} aria-label="Tapis tingkatan"><option value="">Semua tingkatan</option>{['1', '2', '3', '4', '5'].map(t => <option key={t} value={t}>Tingkatan {t}</option>)}</select>
    </div>

    {!hasil.length && <div className="kosong-besar"><Search /><p>{k.rekod.length ? 'Tiada RPH sepadan.' : 'Belum ada RPH tersimpan.'}</p>
      <button className="pautan" onClick={() => k.buka('jana')}>Jana RPH pertama anda →</button></div>}

    {[...kumpulan].map(([tajuk, senarai]) => <section key={tajuk} className="kumpulan-arkib">
      <h3>{tajuk} <small>{senarai.length} RPH</small></h3>
      {senarai.map(r => <article key={r.id} className="kad-arkib">
        <div className="ikon-fail"><FileText /></div>
        <div className="isi-arkib">
          <p className="tajuk-arkib" dir="auto">{r.tajuk || 'RPH tanpa topik'}</p>
          <p className="redup">{r.tarikh ? namaHari[hariDalamMinggu(r.tarikh)] + ', ' + formatTarikh(r.tarikh) : 'Tiada tarikh'} · {r.mula || '—'} · {labelKelas(r.tingkatan, r.kelas)}</p>
          {r.sp && <p className="sp-arkib" dir="rtl">{r.sp.split('\n')[0]}</p>}
        </div>
        <span className={'cip ' + (r.status === 'Lengkap' ? 'siap' : 'belum')}>{r.status}</span>
        <div className="tindakan-arkib">
          <button className="btn-utama kecil" disabled={!!sibuk} onClick={() => muatTurun(r, 'pdf')}><FileDown size={15} />{sibuk === r.id + 'pdf' ? '…' : 'PDF'}</button>
          <button className="btn-garis kecil" disabled={!!sibuk} onClick={() => muatTurun(r, 'docx')}><FileText size={15} />{sibuk === r.id + 'docx' ? '…' : 'Word'}</button>
          <button className="btn-ikon" aria-label="Lihat" title="Lihat" onClick={() => k.pratonton(r)}><Eye size={16} /></button>
          <button className="btn-ikon" aria-label="Edit" title="Edit" onClick={() => k.edit(r)}><Pencil size={16} /></button>
          <button className="btn-ikon" aria-label="Salin sebagai RPH baharu" title="Salin" onClick={() => k.edit(salinRph(r))}><Copy size={16} /></button>
          <button className="btn-ikon bahaya" aria-label="Padam" title="Padam" disabled={!!sibuk} onClick={() => padam(r)}><Trash2 size={16} /></button>
          {r.drive?.url && <a className="pautan kecil" href={r.drive.url} target="_blank" rel="noreferrer">Drive</a>}
        </div>
      </article>)}
    </section>)}
  </div>
}
