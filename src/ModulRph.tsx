import { Plus, BookOpen, Copy, FileText, CalendarDays, Settings, ChartNoAxesColumnIncreasing } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import gambarUstazah from './aset-rph/ustazah-azyan.png'
import { slotPadaTarikh, tempoh, belumLengkap } from './jadual'
import { operasiKosong, slotRph, type Operasi } from './operasi'
import { TetapanOperasi } from './TetapanOperasi'
import { PratontonRph } from './PratontonRph'
import { topikKurikulum, isiTajuk, pilihSp, type Dskp } from './kurikulum'
export type { Dskp } from './kurikulum'

const medan = {
  tarikh: 'Tarikh', minggu: 'Minggu persekolahan', tingkatan: 'Tingkatan', kelas: 'Kelas',
  mula: 'Masa mula', tamat: 'Masa tamat', kehadiran: 'Kehadiran', tempat: 'Tempat PdP',
  bidang: 'Bidang', tajuk: 'Tajuk', sk: 'Standard Kandungan', sp: 'Standard Pembelajaran',
  objektif: 'Objektif pembelajaran', kriteria: 'Kriteria kejayaan', aktiviti: 'Ringkasan aktiviti PdP',
  aras: 'Aras pemikiran', pentaksiran: 'Kaedah pentaksiran', kbat: 'KBAT', pak21: 'PAK-21',
  emk: 'EMK', nilai: 'Nilai murni', bbm: 'Bahan bantu mengajar', rujukan: 'Sumber rujukan',
  tp: 'Tahap penguasaan', refleksi: 'Refleksi',
}
type Medan = keyof typeof medan
type Status = 'Draf' | 'Belum lengkap' | 'Lengkap'
export type Rph = Record<Medan, string> & { status: Status; id?: string; versi?: string; slotId?: string; drive?: { url: string; versi: string } }

export type Takwim = { tarikh: string; minggu: number | null; sekolah: boolean; kumpulan: string; sumber: string; perluSemakan?: boolean }
type Balasan = { id?: string; versi?: string; autoPdf?: boolean; operasi?: Operasi; diimport?: number; dilangkau?: number; rekod?: Rph[]; dskp?: Dskp[]; takwim?: Takwim[] }
const kunci = Object.keys(medan) as Medan[]
const pilihan: Partial<Record<Medan, string[]>> = {
  tingkatan: ['1','2','3','4','5'],
  bidang: ['Al-Quran','Hadis','Akidah','Fikah','Sirah','Akhlak'],
  tp: ['1','2','3','4','5','6'],
}
const panjang = ['sk','sp','objektif','kriteria','aktiviti','refleksi']
const hari = new Intl.DateTimeFormat('ms-MY', { weekday: 'long', timeZone: 'UTC' })

export function salinRph(asal: Rph): Rph {
  return { ...Object.fromEntries(kunci.map(key => [key, asal[key]])), status: 'Draf' } as Rph
}
function kosong(): Rph {
  return { ...Object.fromEntries(kunci.map(key => [key, ''])), status: 'Draf' } as Rph
}

export function ModulRph({ akses }: { akses: (action: string, payload?: Record<string, unknown>) => Promise<Balasan> }) {
  const [mod, setMod] = useState<'senarai' | 'borang' | 'salin' | 'dskp' | 'tetapan' | 'takwim'>('senarai')
  const [pratonton, setPratonton] = useState<Rph>()
  const [rekod, setRekod] = useState<Rph[]>([])
  const [borang, setBorang] = useState<Rph>(kosong)
  const [carian, setCarian] = useState('')
  const [dskp, setDskp] = useState<Dskp[]>([])
  const [takwim, setTakwim] = useState<Takwim[]>([])
  const [autoPdf, setAutoPdf] = useState(false)
  const [tetapan, setTetapan] = useState<Operasi>(operasiKosong)
  const slots = slotRph(tetapan)
  const slotHari = slotPadaTarikh(borang.tarikh, slots)
  const [bulanTakwim, setBulanTakwim] = useState('2027-01')
  const topik = topikKurikulum(dskp, borang.tingkatan, borang.bidang)
  const standard = topik.find(item => item.tajuk === borang.tajuk && item.sk === borang.sk)

  function ubah(key: Medan, value: string) {
    const seterusnya = { ...borang, [key]: value }
    if (['tarikh','tingkatan','kelas','mula','tamat'].includes(key)) seterusnya.slotId = undefined
    if (key === 'tarikh') {
      const hari = takwim.find(item => item.tarikh === value && item.kumpulan === 'B')
      seterusnya.minggu = hari?.sekolah && hari.minggu != null ? String(hari.minggu) : ''
    }
    if (key === 'tingkatan' && value !== '1' && seterusnya.bidang === 'Jawi') seterusnya.bidang = ''
    if (key === 'tingkatan' || key === 'bidang') {
      Object.assign(seterusnya, { tajuk: '', sk: '', sp: '', rujukan: '' })
    }
    setBorang(seterusnya)
  }
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')
  const [maklum, setMaklum] = useState('')

  async function muatTetapan() {
    const hasil = await akses('operasi.senarai')
    setTetapan(hasil.operasi ?? operasiKosong)
    setAutoPdf((await akses('drive.mod')).autoPdf === true)
  }
  async function muat() {
    const hasil = await akses('rph.senarai')
    setRekod((hasil.rekod ?? []).sort((a, b) => b.tarikh.localeCompare(a.tarikh)))
  }
  async function operasi(tugas: () => Promise<void>) {
    setSibuk(true)
    setRalat('')
    setMaklum('')
    try { await tugas() }
    catch (error) { setRalat(error instanceof Error ? error.message : 'Operasi gagal.') }
    finally { setSibuk(false) }
  }
  useEffect(() => {
    void operasi(async () => {
      await muat()
      const sumber = await akses('rph.rujukan')
      setDskp(sumber.dskp ?? [])
      setTakwim(sumber.takwim ?? [])
      await muatTetapan()
    })
  }, [])

  function importDskp(file?: File) {
    if (!file) return
    void operasi(async () => {
      if (file.size > 1500000) throw new Error('Fail JSON melebihi 1.5 MB.')
      let data: unknown
      try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, '')) }
      catch { throw new Error('Fail JSON tidak sah.') }
      const hasil = await akses('dskp.import', { dskp: data })
      const sumber = await akses('rph.rujukan')
      setDskp(sumber.dskp ?? [])
      setMaklum('Diimport ' + hasil.diimport + ' · Pendua dilangkau ' + hasil.dilangkau)
    })
  }

  function pilih(item: Rph) {
    setBorang(mod === 'salin' ? salinRph(item) : { ...item })
    setMod('borang')
  }
  function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void operasi(async () => {
      const { id, versi, drive, ...kandungan } = borang
      const hasil = await akses('rph.simpan', { id, versi, rekod: kandungan })
      setMod('senarai')
      setMaklum('RPH telah disimpan.')
      if (autoPdf && kandungan.status === 'Lengkap' && hasil.id && hasil.versi) {
        try {
          const penjana = await import('./dokumen')
          const dokumen = await penjana.sediakanDokumen(kandungan)
          await akses('drive.pdf', { id: hasil.id, versi: hasil.versi, pdf: await penjana.kodPdfRph(dokumen.canvas) })
          setMaklum('RPH dan PDF Google Drive telah disimpan.')
        } catch (error) {
          setRalat('RPH telah disimpan. PDF belum dimuat naik. ' + (error instanceof Error ? error.message : 'Cuba muat naik daripada Rekod RPH.'))
        }
      }
      await muat()
    })
  }
  function padam(item: Rph) {
    if (!window.confirm('Padam rekod RPH ini?')) return
    void operasi(async () => {
      await akses('rph.padam', { id: item.id, versi: item.versi })
      await muat()
    })
  }

  const tarikh = new Date(borang.tarikh + 'T00:00:00Z')
  const hariDipilih = Number.isFinite(tarikh.valueOf()) ? hari.format(tarikh) : ''
  const minit = tempoh(borang.mula, borang.tamat)
  const tarikhTempatan = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' }).format(new Date())
  const esok = new Date(tarikhTempatan + 'T00:00:00Z')
  esok.setUTCDate(esok.getUTCDate() + 1)
  const tarikhEsok = esok.toISOString().slice(0, 10)
  const silibusEsok = takwim.find(item => item.tarikh === tarikhEsok && item.kumpulan === 'B')
  const tertunggak = belumLengkap(tarikhEsok, slots, takwim.filter(item => item.kumpulan === 'B' && item.minggu !== null).map(item => ({ ...item, minggu: item.minggu! })), rekod)
  const bulanRekod = rekod.filter(item => item.tarikh.startsWith(tarikhTempatan.slice(0, 7)))
  const istilah = carian.toLocaleLowerCase('ms').trim().split(/\s+/)
  const hasil = rekod.filter(item => {
    const teks = [item.tarikh, item.minggu, item.tingkatan, item.kelas, item.tajuk].join(' ').toLocaleLowerCase('ms')
    return istilah.every(kata => teks.includes(kata))
  })

  if (pratonton) return <PratontonRph rekod={pratonton} tutup={() => setPratonton(undefined)} muatNaik={pratonton.id && pratonton.versi ? async pdf => { await akses('drive.pdf', { id: pratonton.id, versi: pratonton.versi, pdf }); await muat() } : undefined} />

  return <section className="rph">
    <section className="hero-rph"><div className="hero-copy"><h2>Rancang pengajaran<br />dengan lebih mudah</h2><span className="brush" /></div><div className="hero-portrait"><img src={gambarUstazah} alt="Ilustrasi Ustazah Azyan membawa buku" /></div>
      <button className="create-rph" disabled={sibuk} onClick={() => { setBorang(kosong()); setMod('borang') }}><Plus />Cipta RPH</button>
    </section>
    <nav className="dashboard-menu" aria-label="Menu utama">
      <button disabled={sibuk} onClick={() => setMod('senarai')}><FileText />Rekod RPH</button>
      <button disabled={sibuk} onClick={() => setMod('salin')}><Copy />Salin RPH</button>
      <button disabled={sibuk} onClick={() => setMod('dskp')}><BookOpen /><span>DSKP<br />Pendidikan Islam</span></button>
      <button disabled={sibuk} onClick={() => setMod('takwim')}><CalendarDays />Takwim KPM</button>
      <button disabled={sibuk} onClick={() => setMod('tetapan')}><Settings />Jadual &amp; tetapan</button>
    </nav>
    {mod === 'senarai' && <section className="ringkasan-rph">
      <h2><ChartNoAxesColumnIncreasing />Ringkasan RPH</h2><div className="stats"><div><FileText /><p><strong>{rekod.length}</strong><span>rekod</span></p></div><div><CalendarDays /><p><strong>{bulanRekod.length}</strong><span>bulan ini</span></p></div><div><CalendarDays /><p><strong>{new Set(rekod.filter(item => item.minggu).map(item => item.tarikh.slice(0, 4) + '-' + item.minggu)).size}</strong><span>minggu</span></p></div></div>
      <h3>Status RPH esok</h3>
      {silibusEsok ? <p>{silibusEsok.sekolah ? tertunggak.length + ' slot belum lengkap.' : 'Tiada sesi sekolah dalam takwim.'}</p> : <p>Tarikh ini belum tersedia dalam takwim.</p>}
      {tertunggak.length > 0 && <ul>{tertunggak.map(slot => <li key={slot.id}>{slot.kelas} · {slot.mula}</li>)}</ul>}
    </section>}
    {ralat && <p role="alert">{ralat}</p>}
    {maklum && <p role="status">{maklum}</p>}
    {mod === 'tetapan' ? <>
      <TetapanOperasi data={tetapan} akses={akses} kemasKini={muatTetapan} />
      <h2>Cara memuat naik PDF</h2>
      <label htmlFor="cara-muat-naik">Pilihan Google Drive</label>
      <select id="cara-muat-naik" disabled={sibuk} value={autoPdf ? 'auto' : 'semak'} onChange={event => {
        const pilihan = event.target.value === 'auto'
        void operasi(async () => {
          const hasil = await akses('drive.mod', { autoPdf: pilihan })
          setAutoPdf(hasil.autoPdf === true)
          setMaklum('Tetapan muat naik disimpan.')
        })
      }}>
        <option value="semak">Semak dahulu, kemudian muat naik</option>
        <option value="auto">Muat naik PDF secara automatik</option>
      </select>
    </> :
    mod === 'takwim' ? <section>
      <h2>Takwim KPM Kumpulan B</h2>
      <label htmlFor="bulan-takwim">Bulan</label>
      <input id="bulan-takwim" type="month" value={bulanTakwim} onChange={event => setBulanTakwim(event.target.value)} />
      <ul className="senarai-rph">{takwim.filter(item => item.kumpulan === 'B' && item.tarikh.startsWith(bulanTakwim))
        .sort((a, b) => a.tarikh.localeCompare(b.tarikh)).map(item => <li key={item.tarikh}>{item.tarikh} · {item.perluSemakan ? 'Perlu semakan' : item.sekolah ? 'Hari persekolahan' : 'Tiada sesi sekolah'}{item.minggu ? ' · Minggu ' + item.minggu : ''}</li>)}</ul>
    </section> :
    mod === 'dskp' ? <section aria-labelledby="tajuk-dskp">
      <h2 id="tajuk-dskp">Import Data DSKP</h2>
      <p>Pilih fail JSON yang telah disemak terhadap PDF asal. Sertakan nama dokumen dan halaman sumber bagi setiap entri.</p>
      <label htmlFor="fail-dskp">Fail JSON kurikulum</label>
      <input id="fail-dskp" type="file" accept=".json,application/json" disabled={sibuk} onChange={event => {
        importDskp(event.currentTarget.files?.[0])
        event.currentTarget.value = ''
      }} />
      <p>{dskp.length} entri tersedia.</p>
    </section> : mod === 'borang' ? <form onSubmit={simpan}>
      <h2>{borang.id ? 'Edit RPH' : 'Cipta RPH'}</h2>
      {borang.tarikh && <label>Slot jadual pada tarikh ini
        <select value={borang.slotId ?? ''} onChange={event => {
          const slot = slotHari.find(item => item.id === event.target.value)
          if (!slot) { setBorang({ ...borang, slotId: undefined }); return }
          const standardSama = slot.tingkatan === borang.tingkatan
          setBorang({
            ...borang, slotId: slot.id, kelas: slot.kelas, tingkatan: slot.tingkatan,
            mula: slot.mula, tamat: slot.tamat,
            ...(standardSama ? {} : { tajuk: '', sk: '', sp: '', rujukan: '' }),
          })
        }}>
          <option value="">Isi secara manual</option>
          {slotHari.map(slot => <option key={slot.id} value={slot.id}>{slot.tingkatan} {slot.kelas} · {slot.mula}–{slot.tamat}</option>)}
        </select>
      </label>}
      <div className="medan-rph">
        {kunci.map(key => {
          const props = { id: key, value: borang[key], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            ubah(key, event.target.value) }
          return <div key={key}>
            <label htmlFor={key}>{key === 'sk' && borang.tingkatan === '1' ? 'Subbidang pembelajaran (KP2027)' : medan[key]}</label>
            {key === 'tempat' && tetapan.tempat.length > 0 && <select aria-label="Pilih tempat pengajaran" value={tetapan.tempat.some(item => item.nama === borang.tempat) ? borang.tempat : ''} onChange={event => ubah('tempat', event.target.value)}>
              <option value="">Pilih tempat PdP</option>
              {tetapan.tempat.map(item => <option key={item.id}>{item.nama}</option>)}
            </select>}
            {key === 'tajuk' && topik.length > 0 && <select aria-label="Pilih tajuk daripada dokumen kurikulum" value={standard ? topik.indexOf(standard) : ''} onChange={event => {
              if (event.target.value === '') return
              const item = topik[Number(event.target.value)]
              if (item) setBorang({ ...borang, ...isiTajuk(item) })
            }}>
              <option value="">Pilih tajuk daripada dokumen kurikulum</option>
              {topik.map((item, index) => <option key={index} value={index}>{item.tajuk} · {item.sk}</option>)}
            </select>}
            {key === 'sp' && standard && <fieldset>
              <legend>Pilih Standard Pembelajaran</legend>
              {standard.catatan && <p role="note">{standard.catatan}</p>}
              {standard.sp.map(sp => <label key={sp} className="pilihan-sp">
                <input type="checkbox" checked={borang.sp.split('\n').includes(sp)} onChange={event => {
                  ubah('sp', pilihSp(borang.sp, sp, event.target.checked))
                }} />{sp}
              </label>)}
            </fieldset>}
            {pilihan[key] ? <select {...props}><option value="">Pilih {medan[key].toLowerCase()}</option>{(key === 'bidang' && borang.tingkatan === '1' ? [...pilihan[key], 'Jawi'] : pilihan[key]).map(value =>
              <option key={value}>{value}</option>)}</select> : panjang.includes(key) ? <textarea {...props} maxLength={1500} rows={3} /> :
              <input {...props} maxLength={1500} required={key === 'tarikh'} type={key === 'tarikh' ? 'date' : key === 'mula' || key === 'tamat' ? 'time' : 'text'} />}
          </div>
        })}
      </div>
      {hariDipilih && <p>Hari {hariDipilih} · Tahun {borang.tarikh.slice(0, 4)}</p>}
      {minit !== null && <p>Tempoh pengajaran {minit} minit</p>}
      <label htmlFor="status-rph">Status</label>
      <select id="status-rph" value={borang.status} onChange={event => setBorang({ ...borang, status: event.target.value as Status })}>
        <option>Draf</option><option>Belum lengkap</option><option>Lengkap</option>
      </select>
      <div className="actions"><button type="button" disabled={sibuk} onClick={() => setPratonton({ ...borang, id: undefined, versi: undefined, drive: undefined })}>Pratonton RPH</button><button disabled={sibuk}>Simpan RPH</button></div>
    </form> : <>
      <h2>{mod === 'salin' ? 'Pilih RPH untuk disalin' : 'Rekod terkini'}</h2>
      <label htmlFor="carian-rph">Cari tarikh, bulan (TTTT-BB), minggu, tingkatan, kelas atau tajuk</label>
      <input placeholder="Cari rekod RPH (cth: tajuk, tarikh...)" id="carian-rph" type="search" value={carian} onChange={event => setCarian(event.target.value)} />
      <button disabled={sibuk} onClick={() => operasi(muat)}>Muat semula</button>
      {!hasil.length && <p>{sibuk ? 'Memuatkan rekod…' : 'Tiada rekod sepadan.'}</p>}
      <ul className="senarai-rph record-cards">{hasil.map(item => <li key={item.id}>
        <div className="record-title"><FileText /><strong>{item.tajuk || 'RPH tanpa tajuk'}</strong><span className={'status-badge ' + (item.status === 'Lengkap' ? 'complete' : 'draft')}>{item.status}</span></div>
        <p>{item.tarikh} · Minggu {item.minggu || '—'} · {item.kelas || 'Kelas belum dipilih'} · {item.status}</p>
        <div className="actions">
          <button disabled={sibuk} onClick={() => pilih(item)}>{mod === 'salin' ? 'Salin RPH ini' : 'Lihat atau edit'}</button>
          {mod === 'senarai' && <>{item.drive && <a href={item.drive.url} target="_blank" rel="noreferrer">Buka PDF di Google Drive</a>}<button disabled={sibuk} onClick={() => setPratonton(item)}>Pratonton dan muat turun</button><button disabled={sibuk} onClick={() => padam(item)}>Padam rekod</button></>}
        </div>
      </li>)}</ul>
    </>}
  </section>
}
