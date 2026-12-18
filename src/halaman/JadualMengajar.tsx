import { labelKelas } from '../rph.ts'
import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import type { Konteks } from '../Ruang.tsx'
import { hariMelayu, type Kelas, type Operasi } from '../operasi.ts'
import { tempoh } from '../jadual.ts'

type Jenis = keyof Operasi
type Borang = { jenis: Jenis; id?: string; nama: string; tingkatan: string; murid: string; hari: number; kelasId: string; mula: string; tamat: string }
const awal = (jenis: Jenis, lain: Partial<Borang> = {}): Borang => ({ jenis, nama: '', tingkatan: '1', murid: '', hari: 1, kelasId: '', mula: '', tamat: '', ...lain })

export function JadualMengajar({ k }: { k: Konteks }) {
  const { kelas, tempat, jadual } = k.operasi
  const [borang, setBorang] = useState<Borang>()
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')
  const hari = [1, 2, 3, 4, 5, ...[0, 6].filter(h => jadual.some(s => s.hari === h))]
  const masa = [...new Set(jadual.flatMap(s => [s.mula]))].sort()
  const kelasBagi = (id: string) => kelas.find(c => c.id === id)

  async function jalankan(tugas: () => Promise<unknown>, mesej: string) {
    setSibuk(true); setRalat('')
    try { await tugas(); await k.muatOperasi(); setBorang(undefined); k.maklum(mesej) }
    catch (error) { setRalat(error instanceof Error ? error.message : 'Tetapan tidak dapat disimpan.') }
    finally { setSibuk(false) }
  }
  function simpan(e: FormEvent) {
    e.preventDefault()
    if (!borang) return
    const { jenis, id, nama, tingkatan, murid, hari: h, kelasId, mula, tamat } = borang
    const item = jenis === 'jadual' ? { hari: h, kelasId, mula, tamat } : jenis === 'kelas' ? { nama, tingkatan, ...(murid ? { murid: Number(murid) } : {}) } : { nama }
    void jalankan(() => k.akses('operasi.simpan', { jenis, id, item }), 'Disimpan.')
  }
  function padam(jenis: Jenis, id: string) {
    if (window.confirm('Padam item ini?')) void jalankan(() => k.akses('operasi.padam', { jenis, id }), 'Dipadam.')
  }
  const ubah = (lain: Partial<Borang>) => setBorang(b => b && { ...b, ...lain })

  return <div className="halaman-jadual">
    <div className="kepala-halaman"><h2>Jadual Mengajar Mingguan</h2><p className="redup">Tetapkan kelas dan waktu mengajar. Jana RPH menyenaraikan slot ini setiap minggu.</p></div>

    <div className="kepala-kad"><h3>Jadual mingguan</h3>
      <button className="btn-utama" disabled={!kelas.length} title={kelas.length ? '' : 'Daftar kelas dahulu'} onClick={() => setBorang(awal('jadual', { kelasId: kelas[0]?.id ?? '' }))}><Plus size={16} />Tambah waktu</button></div>
    {!kelas.length && <div className="banner">Daftar kelas dahulu (bahagian <b>Kelas saya</b> di bawah), kemudian tambah waktu.</div>}
    <div className="grid-minggu" style={{ gridTemplateColumns: `repeat(${hari.length}, minmax(9rem, 1fr))` }}>
      {hari.map(h => <section key={h} className="lajur-hari">
        <header><strong>{hariMelayu[h]}</strong><button className="btn-garis mini" disabled={!kelas.length} onClick={() => setBorang(awal('jadual', { hari: h, kelasId: kelas[0]?.id ?? '' }))}>+ Tambah</button></header>
        {jadual.filter(s => s.hari === h).sort((a, b) => a.mula.localeCompare(b.mula)).map(s => {
          const c = kelasBagi(s.kelasId)
          return <button key={s.id} className="blok-slot" onClick={() => setBorang(awal('jadual', { id: s.id, hari: s.hari, kelasId: s.kelasId, mula: s.mula, tamat: s.tamat }))}>
            <small>{s.mula}–{s.tamat} · {tempoh(s.mula, s.tamat)} min</small><strong>Pendidikan Islam</strong><span>{c ? labelKelas(c.tingkatan, c.nama) : 'Kelas dipadam'}</span>
          </button>
        })}
      </section>)}
    </div>
    <p className="redup kecil">Tekan slot dalam jadual untuk mengubah atau memadamnya.{masa.length ? '' : ' Belum ada waktu.'}</p>

    <section className="kad">
      <div className="kepala-kad"><h3>Kelas saya</h3><button className="btn-garis" onClick={() => setBorang(awal('kelas'))}>+ Kelas baharu</button></div>
      <p className="redup kecil">Nama kelas dan bilangan murid dicetak pada ruang kehadiran RPH.</p>
      {!kelas.length && <p className="redup">Belum ada kelas.</p>}
      <ul className="senarai-baris">{kelas.map((c: Kelas) => <li key={c.id}>
        <strong>{c.nama}</strong><span className="redup">Tingkatan {c.tingkatan}{c.murid ? ' · ' + c.murid + ' murid' : ''} · {jadual.filter(s => s.kelasId === c.id).length} waktu</span>
        <button className="btn-garis kecil" onClick={() => setBorang(awal('kelas', { id: c.id, nama: c.nama, tingkatan: c.tingkatan, murid: c.murid ? String(c.murid) : '' }))}>Ubah</button>
      </li>)}</ul>
    </section>

    <section className="kad">
      <div className="kepala-kad"><h3>Tempat PdP</h3><button className="btn-garis" onClick={() => setBorang(awal('tempat'))}>+ Tempat baharu</button></div>
      <ul className="senarai-baris">{tempat.map(t => <li key={t.id}><strong dir="auto">{t.nama}</strong>
        <button className="btn-ikon" aria-label="Ubah tempat" onClick={() => setBorang(awal('tempat', { id: t.id, nama: t.nama }))}><Pencil size={15} /></button></li>)}</ul>
    </section>

    {borang && <div className="lapisan" role="dialog" aria-modal="true">
      <form className="panel-kecil" onSubmit={simpan}>
        <header className="kepala-borang"><h2>{borang.id ? 'Ubah' : 'Tambah'} {borang.jenis === 'jadual' ? 'waktu' : borang.jenis}</h2>
          <button type="button" className="btn-ikon" aria-label="Tutup" onClick={() => setBorang(undefined)}><X /></button></header>
        <div className="grid-medan">
          {borang.jenis === 'jadual' ? <>
            <label className="medan"><span>Hari</span><select value={borang.hari} onChange={e => ubah({ hari: Number(e.target.value) })}>{hariMelayu.map((h, i) => <option key={h} value={i}>{h}</option>)}</select></label>
            <label className="medan"><span>Kelas</span><select required value={borang.kelasId} onChange={e => ubah({ kelasId: e.target.value })}><option value="">Pilih kelas</option>{kelas.map(c => <option key={c.id} value={c.id}>{labelKelas(c.tingkatan, c.nama)}</option>)}</select></label>
            <label className="medan"><span>Masa mula</span><input type="time" required value={borang.mula} onChange={e => ubah({ mula: e.target.value })} /></label>
            <label className="medan"><span>Masa tamat</span><input type="time" required value={borang.tamat} onChange={e => ubah({ tamat: e.target.value })} /></label>
          </> : <>
            <label className="medan lebar"><span>{borang.jenis === 'kelas' ? 'Nama kelas' : 'Nama tempat'}</span><input dir="auto" required maxLength={100} value={borang.nama} onChange={e => ubah({ nama: e.target.value })} /></label>
            {borang.jenis === 'kelas' && <>
              <label className="medan"><span>Tingkatan</span><select value={borang.tingkatan} onChange={e => ubah({ tingkatan: e.target.value })}>{['1', '2', '3', '4', '5'].map(t => <option key={t}>{t}</option>)}</select></label>
              <label className="medan"><span>Bilangan murid</span><input type="number" min={0} max={99} value={borang.murid} onChange={e => ubah({ murid: e.target.value })} /></label>
            </>}
          </>}
        </div>
        {ralat && <p role="alert">{ralat}</p>}
        <footer className="kaki-borang">
          {borang.id && <button type="button" className="btn-garis bahaya" disabled={sibuk} onClick={() => padam(borang.jenis, borang.id!)}><Trash2 size={15} />Padam</button>}
          <button className="btn-utama" disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan'}</button>
        </footer>
      </form>
    </div>}
  </div>
}
