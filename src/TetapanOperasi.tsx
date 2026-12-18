import { useState, type FormEvent } from 'react'
import { hariMelayu, type Operasi } from './operasi'
import { tempoh } from './jadual'

type Jenis = keyof Operasi
const label = { kelas: 'Pengurusan kelas', tempat: 'Tempat pengajaran', jadual: 'Jadual waktu kelas' }
const awal = { nama: '', tingkatan: '1', hari: 1, kelasId: '', mula: '', tamat: '' }

export function TetapanOperasi({ data, akses, kemasKini }: {
  data: Operasi
  akses: (action: string, payload?: Record<string, unknown>) => Promise<unknown>
  kemasKini: () => Promise<void>
}) {
  const [jenis, setJenis] = useState<Jenis>('kelas')
  const [id, setId] = useState('')
  const [borang, setBorang] = useState(awal)
  const [ralat, setRalat] = useState('')
  const [maklum, setMaklum] = useState('')
  const [sibuk, setSibuk] = useState(false)

  function reset() { setId(''); setBorang(awal) }
  async function jalankan(tugas: () => Promise<unknown>, mesej: string) {
    setSibuk(true); setRalat(''); setMaklum('')
    try {
      await tugas()
      reset()
      await kemasKini()
      setMaklum(mesej)
    } catch (error) {
      setRalat(error instanceof Error ? error.message : 'Tetapan tidak dapat diproses.')
    } finally { setSibuk(false) }
  }
  function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void jalankan(() => akses('operasi.simpan', { jenis, id: id || undefined, item: borang }), 'Tetapan disimpan.')
  }
  function padam(itemId: string) {
    if (window.confirm('Padam tetapan ini?')) {
      void jalankan(() => akses('operasi.padam', { jenis, id: itemId }), 'Tetapan dipadam.')
    }
  }
  const ubah = (key: keyof typeof awal, value: string | number) => setBorang({ ...borang, [key]: value })
  const tindakan = (item: Operasi[Jenis][number]) => <div className="actions">
    <button disabled={sibuk} onClick={() => { setId(item.id); setBorang({ ...awal, ...item }) }}>Edit</button>
    {jenis === 'jadual' && <button disabled={sibuk} onClick={() => { setId(''); setBorang({ ...awal, ...item }) }}>Salin waktu</button>}
    <button disabled={sibuk} onClick={() => padam(item.id)}>Padam</button>
  </div>

  return <section className="tetapan-operasi">
    <h2>Tetapan pengajaran</h2>
    <div className="actions">{(Object.keys(label) as Jenis[]).map(key => <button key={key} disabled={sibuk}
      aria-pressed={jenis === key} onClick={() => { setJenis(key); reset(); setRalat(''); setMaklum('') }}>{label[key]}</button>)}</div>
    <h3>{id ? 'Edit' : 'Tambah'} {jenis === 'jadual' ? 'waktu' : jenis}</h3>
    <form onSubmit={simpan}>
      <div className="medan-rph">
      {jenis === 'jadual' ? <>
        <label>Hari<select value={borang.hari} onChange={e => ubah('hari', Number(e.target.value))}>
          {hariMelayu.map((hari, index) => <option key={hari} value={index}>{hari}</option>)}
        </select></label>
        <label>Kelas<select required value={borang.kelasId} onChange={e => ubah('kelasId', e.target.value)}>
          <option value="">Pilih kelas</option>
          {data.kelas.map(item => <option key={item.id} value={item.id}>{item.tingkatan} {item.nama}</option>)}
        </select></label>
        <label>Masa mula<input type="time" required value={borang.mula} onChange={e => ubah('mula', e.target.value)} /></label>
        <label>Masa tamat<input type="time" required value={borang.tamat} onChange={e => ubah('tamat', e.target.value)} /></label>
      </> : <>
        <label>{jenis === 'kelas' ? 'Nama kelas' : 'Nama tempat'}<input required maxLength={100} value={borang.nama} onChange={e => ubah('nama', e.target.value)} /></label>
        {jenis === 'kelas' && <label>Tingkatan<input required type="number" min={1} max={99} value={borang.tingkatan} onChange={e => ubah('tingkatan', e.target.value)} /></label>}
      </>}
      </div>
      <div className="actions"><button disabled={sibuk}>Simpan</button>{id && <button type="button" onClick={reset}>Batal edit</button>}</div>
    </form>
    {ralat && <p role="alert">{ralat}</p>}
    {maklum && <p role="status">{maklum}</p>}
    {jenis === 'jadual' ? <div className="grid-jadual">
      {[1,2,3,4,5,6,0].map(hari => <section key={hari}>
        <h3>{hariMelayu[hari]}</h3>
        {data.jadual.filter(item => item.hari === hari).sort((a, b) => a.mula.localeCompare(b.mula)).map(item => {
          const kelas = data.kelas.find(k => k.id === item.kelasId)
          return <article key={item.id}>
            <p><strong>{kelas?.tingkatan} {kelas?.nama}</strong></p>
            <p>{item.mula}–{item.tamat} · {tempoh(item.mula, item.tamat)} minit</p>
            <p>{item.mataPelajaran}</p>
            {tindakan(item)}
          </article>
        })}
      </section>)}
    </div> : <ul className="senarai-rph">{data[jenis].map(item => <li key={item.id}>
      <strong>{'tingkatan' in item ? item.tingkatan + ' ' : ''}{item.nama}</strong>
      {tindakan(item)}
    </li>)}</ul>}
  </section>
}
