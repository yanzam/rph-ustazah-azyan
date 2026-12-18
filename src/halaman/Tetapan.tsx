import { useState } from 'react'
import { LogOut } from 'lucide-react'
import type { Konteks } from '../Ruang.tsx'
import type { Balasan } from '../api.ts'
import { namaSekolah } from '../rph.ts'

export function Tetapan({ k, keluar }: { k: Konteks; keluar: () => void }) {
  const [pautan, setPautan] = useState('')
  const [drive, setDrive] = useState<Balasan>({ status: 'Belum disemak' })
  const [sibuk, setSibuk] = useState(false)

  async function jalankan(tugas: () => Promise<void>) {
    setSibuk(true)
    try { await tugas() } catch (error) { k.maklum(error instanceof Error ? error.message : 'Operasi gagal.', true) }
    finally { setSibuk(false) }
  }
  const urusDrive = (action: string) => jalankan(async () => {
    const hasil = await k.akses(action, { pautan: action === 'drive.status' ? '' : pautan })
    setDrive(action === 'drive.putus' ? { status: 'Belum disambungkan' } : hasil)
    if (action === 'drive.putus') setPautan('')
  })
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
        <li><strong>Tingkatan 2 dan 5</strong><span className="redup">Menggunakan susun atur template Tingkatan 1</span></li>
      </ul>
    </section>

    <section className="kad">
      <h3>Google Drive</h3>
      <p className="redup">Lokasi simpanan PDF RPH. Status: <b>{drive.status}{drive.nama ? ' · ' + drive.nama : ''}</b></p>
      <label className="medan"><span>Pautan folder Google Drive</span><input type="url" value={pautan} onChange={e => setPautan(e.target.value)} /></label>
      <div className="kumpulan-btn">
        <button className="btn-garis kecil" disabled={sibuk} onClick={() => urusDrive('drive.status')}>Semak</button>
        <button className="btn-garis kecil" disabled={sibuk} onClick={() => urusDrive('drive.uji')}>Uji sambungan</button>
        <button className="btn-utama kecil" disabled={sibuk || !pautan.trim()} onClick={() => urusDrive('drive.simpan')}>Simpan pautan</button>
        <button className="btn-garis kecil bahaya" disabled={sibuk} onClick={() => urusDrive('drive.putus')}>Putuskan</button>
      </div>
      <label className="medan"><span>Muat naik PDF</span>
        <select disabled={sibuk} value={k.autoPdf ? 'auto' : 'semak'} onChange={e => {
          const pilihan = e.target.value === 'auto'
          void jalankan(async () => { const hasil = await k.akses('drive.mod', { autoPdf: pilihan }); k.setAutoPdf(hasil.autoPdf === true); k.maklum('Tetapan muat naik disimpan.') })
        }}>
          <option value="semak">Semak dahulu, kemudian muat naik</option>
          <option value="auto">Muat naik PDF secara automatik bila RPH Lengkap</option>
        </select></label>
    </section>

    <section className="kad">
      <h3>Data DSKP tambahan</h3>
      <p className="redup">Untuk Tingkatan 2 dan 5. Tingkatan 1 menggunakan RPT 2027; Tingkatan 3 dan 4 menggunakan template. {k.dskp.length} entri tersedia.</p>
      <label className="medan"><span>Import fail JSON kurikulum</span><input type="file" accept=".json,application/json" disabled={sibuk} onChange={e => { importDskp(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
    </section>

    <button className="btn-garis bahaya" onClick={keluar}><LogOut size={16} />Log keluar</button>
  </div>
}
