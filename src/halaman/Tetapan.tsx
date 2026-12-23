import { useEffect, useState } from 'react'
import { ExternalLink, LogOut } from 'lucide-react'
import type { Konteks } from '../Ruang.tsx'
import type { Balasan } from '../api.ts'
import { namaSekolah } from '../rph.ts'
import { NotifikasiTetapan } from '../NotifikasiTetapan.tsx'
import { AiTetapan } from '../AiTetapan.tsx'

export function Tetapan({ k, keluar }: { k: Konteks; keluar: () => void }) {
  const [pautan, setPautan] = useState('')
  const [drive, setDrive] = useState<Balasan>({ status: 'Menyemak…' })
  const [ubahPautan, setUbahPautan] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const disambung = !!drive.id

  async function jalankan(tugas: () => Promise<void>) {
    setSibuk(true)
    try { await tugas() } catch (error) { k.maklum(error instanceof Error ? error.message : 'Operasi gagal.', true) }
    finally { setSibuk(false) }
  }
  const urusDrive = (action: string) => jalankan(async () => {
    if (action === 'drive.putus' && !window.confirm('Putuskan folder Google Drive? PDF yang sudah dimuat naik tidak dipadam.')) return
    const hasil = await k.akses(action, { pautan: action === 'drive.status' ? '' : pautan })
    if (action === 'drive.uji') { k.maklum('Folder boleh dibuka: ' + (hasil.nama ?? '')); return }
    setDrive(action === 'drive.putus' ? { status: 'Belum disambungkan' } : hasil)
    if (action !== 'drive.status') { setPautan(''); setUbahPautan(false) }
    if (action === 'drive.simpan') k.maklum('Pautan folder Google Drive disimpan.')
  })
  // Semak pautan yang tersimpan setiap kali Tetapan dibuka; pautan kekal sehingga diubah.
  useEffect(() => {
    void k.akses('drive.status', { pautan: '' }).then(setDrive).catch(error => setDrive({ status: error instanceof Error ? error.message : 'Tidak dapat disemak' }))
  }, [])
  function importDskp(file?: File) {
    if (!file) return
    void jalankan(async () => {
      if (file.size > 1500000) throw new Error('Fail JSON melebihi 1.5 MB.')
      let data: unknown
      try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, '')) } catch { throw new Error('Fail JSON tidak sah.') }
      const hasil = await k.akses('dskp.import', { dskp: data })
      k.maklum('Diimport ' + hasil.diimport + ' · Pendua dilangkau ' + hasil.dilangkau)
    })
  }

  return <div className="grid-tetapan">
    <section className="kad">
      <h3>Profil</h3>
      <dl className="profil">
        <dt>Guru</dt><dd>Ustazah Azyan</dd>
        <dt>Sekolah</dt><dd>{namaSekolah}</dd>
        <dt>Kumpulan</dt><dd>Kumpulan B (Isnin–Jumaat)</dd>
        <dt>Mata pelajaran</dt><dd><span className="cip siap">Pendidikan Islam</span></dd>
      </dl>
    </section>

    <section className="kad">
      <h3>Template RPH</h3>
      <p className="redup">RPH dijana dalam template Word asal mengikut tingkatan kelas.</p>
      <ul className="senarai-baris">
        <li><strong>Tingkatan 1</strong><span className="redup">RPH TG.1 P.ISLAM · SK/SP ikut RPT KP2027 (2027)</span></li>
        <li><strong>Tingkatan 3</strong><span className="redup">RPH TG.3 P.ISLAM</span></li>
        <li><strong>Tingkatan 4</strong><span className="redup">RPH TG4 P ISLAM</span></li>
        <li><strong>Tingkatan 2 dan 5</strong><span className="redup">Pelajaran ikut template TG.2 dan TG.5 · susun atur Word: T2 seperti T3, T5 seperti T4</span></li>
      </ul>
    </section>

    <section className="kad">
      <h3>Google Drive</h3>
      <p className="redup">Lokasi simpanan PDF RPH. Pautan disimpan dan digunakan terus; ubah hanya jika perlu.</p>
      <div className={'status-drive' + (disambung ? ' ok' : '')}>
        <span><small>Status</small><b>{drive.status}</b></span>
        {drive.nama && <span><small>Folder</small><b>{drive.nama}</b></span>}
        {drive.pautan && <a className="btn-drive lihat" href={drive.pautan} target="_blank" rel="noreferrer"><ExternalLink size={14} />Buka folder</a>}
      </div>
      {ubahPautan || (!disambung && drive.status !== 'Menyemak…') ? <>
        <label className="medan"><span>{disambung ? 'Pautan folder baharu' : 'Pautan folder Google Drive'}</span><input type="url" placeholder="https://drive.google.com/drive/folders/…" value={pautan} onChange={e => setPautan(e.target.value)} /></label>
        <div className="kumpulan-btn">
          <button className="btn-garis kecil" disabled={sibuk || !pautan.trim()} onClick={() => urusDrive('drive.uji')}>Uji pautan</button>
          <button className="btn-utama kecil" disabled={sibuk || !pautan.trim()} onClick={() => urusDrive('drive.simpan')}>Simpan pautan</button>
          {disambung && <button className="btn-garis kecil" disabled={sibuk} onClick={() => { setUbahPautan(false); setPautan('') }}>Batal</button>}
        </div>
      </> : <div className="kumpulan-btn">
        <button className="btn-garis kecil" disabled={sibuk} onClick={() => urusDrive('drive.status')}>Semak semula</button>
        <button className="btn-garis kecil" disabled={sibuk || drive.status === 'Menyemak…'} onClick={() => setUbahPautan(true)}>Ubah pautan</button>
        {disambung && <button className="btn-garis kecil bahaya" disabled={sibuk} onClick={() => urusDrive('drive.putus')}>Putuskan</button>}
      </div>}
      <label className="medan"><span>Muat naik PDF</span>
        <select disabled={sibuk} value={k.autoPdf ? 'auto' : 'semak'} onChange={e => {
          const pilihan = e.target.value === 'auto'
          void jalankan(async () => { const hasil = await k.akses('drive.mod', { autoPdf: pilihan }); k.setAutoPdf(hasil.autoPdf === true); k.maklum('Tetapan muat naik disimpan.') })
        }}>
          <option value="semak">Semak dahulu, kemudian muat naik</option>
          <option value="auto">Muat naik PDF secara automatik bila RPH Lengkap</option>
        </select></label>
    </section>

    <AiTetapan k={k} />

    <NotifikasiTetapan k={k} />

    <section className="kad">
      <h3>Data DSKP tambahan</h3>
      <p className="redup">Pilihan tambahan sahaja. Tingkatan 1 menggunakan RPT 2027; Tingkatan 2 hingga 5 menggunakan senarai dalam template. {k.dskp.length} entri tersedia.</p>
      <label className="medan"><span>Import fail JSON kurikulum</span><input type="file" accept=".json,application/json" disabled={sibuk} onChange={e => { importDskp(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
    </section>

    <button className="btn-garis bahaya" onClick={keluar}><LogOut size={16} />Log keluar</button>
  </div>
}
