import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Eye, Save, X } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import { bolehLengkap, medan, type Medan, type Rph, type Status } from './rph.ts'
import { pilihanTemplat } from './pilihanTemplat.ts'
import { spRpt, type SpRpt } from './rpt2027.ts'
import { isiDaripadaSp, isiTajuk, pilihSp, topikKurikulum } from './kurikulum.ts'
import { mingguBagiTarikh, namaHari, hariDalamMinggu, spMinggu } from './minggu.ts'
import { slotPadaTarikh, tempoh } from './jadual.ts'
import { slotRph } from './operasi.ts'

const semuaSp = Object.values(spRpt)
const bidangLatin = ['Al-Quran', 'Hadis', 'Akidah', 'Fikah', 'Sirah', 'Akhlak']

function kumpulAktiviti(): { tajuk: string; item: string[] }[] {
  const hasil: { tajuk: string; item: string[] }[] = []
  for (const baris of pilihanTemplat.aktiviti) {
    if (/^[A-Z&\s]+$/.test(baris)) hasil.push({ tajuk: baris, item: [] })
    else if (hasil.length) hasil[hasil.length - 1].item.push(baris)
  }
  return hasil
}
const aktivitiTemplat = kumpulAktiviti()

function Medan({ label, children, lebar }: { label: string; children: ReactNode; lebar?: boolean }) {
  return <label className={'medan' + (lebar ? ' lebar' : '')}><span>{label}</span>{children}</label>
}

/** Input dengan senarai pilihan daripada template; pilihan ditambah dengan tanda koma. */
function MedanPilihan({ nama, nilai, ubah, pilihan }: { nama: Medan; nilai: string; ubah: (v: string) => void; pilihan: string[] }) {
  return <div className="medan-pilihan">
    <input dir="auto" id={nama} value={nilai} onChange={e => ubah(e.target.value)} />
    <select aria-label={'Tambah ' + medan[nama]} value="" onChange={e => { const v = e.target.value; if (v) ubah(nilai.trim() ? nilai.trim() + '، ' + v : v) }}>
      <option value="">＋</option>
      {pilihan.map(p => <option key={p} value={p}>{p}</option>)}
    </select>
  </div>
}

export function BorangRph({ k, asal, tutup }: { k: Konteks; asal: Rph; tutup: () => void }) {
  const [r, setR] = useState<Rph>(asal)
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')
  const minggu = mingguBagiTarikh(r.tarikh)
  const slotHari = slotPadaTarikh(r.tarikh, slotRph(k.operasi))
  const minit = tempoh(r.mula, r.tamat)
  const kodDipilih = useMemo(() => new Set(r.sp.split('\n').map(l => l.trim().split(' ')[0]).filter(kod => spRpt[kod])), [r.sp])
  const spCadangan = spMinggu(minggu)
  const topik = topikKurikulum(k.dskp, r.tingkatan, r.bidang)
  const standard = topik.find(item => item.tajuk === r.tajuk && item.sk === r.sk)
  const tempat = [...new Set([...pilihanTemplat.tempat, ...k.operasi.tempat.map(t => t.nama)])]

  const ubah = (kunci: Medan, nilai: string) => setR(semasa => {
    const baru = { ...semasa, [kunci]: nilai }
    if (kunci === 'tarikh') {
      const m = mingguBagiTarikh(nilai)
      if (m) baru.minggu = String(m.minggu)
      baru.slotId = undefined
    }
    return baru
  })
  const pilihSpRpt = (item: SpRpt, pilih: boolean) => {
    const kod = new Set(kodDipilih)
    if (pilih) kod.add(item.kod); else kod.delete(item.kod)
    const sp = semuaSp.filter(s => kod.has(s.kod))
    setR(semasa => ({ ...semasa, ...(sp.length ? isiDaripadaSp(sp) : { bidang: '', tajuk: '', sk: '', sp: '', objektif: '', kriteria: '' }) }))
  }

  async function simpan(event: FormEvent) {
    event.preventDefault()
    setRalat('')
    if (r.status === 'Lengkap' && !bolehLengkap(r)) { setRalat('Untuk status Lengkap, isi kelas, masa, tempat, bidang, topik, SK, SP, objektif, kriteria dan aktiviti.'); return }
    setSibuk(true)
    try {
      await k.simpan(r)
      k.maklum('RPH disimpan dalam Arkib.')
      tutup()
    } catch (error) {
      setRalat(error instanceof Error ? error.message : 'RPH tidak dapat disimpan.')
    } finally { setSibuk(false) }
  }

  const teks = (kunci: Medan, baris = 3, lebar = true) => <Medan label={medan[kunci]} lebar={lebar}>
    <textarea dir="auto" rows={baris} value={r[kunci]} maxLength={1500} onChange={e => ubah(kunci, e.target.value)} /></Medan>

  return <div className="lapisan" role="dialog" aria-modal="true" aria-labelledby="tajuk-borang">
    <form className="panel-borang" onSubmit={simpan}>
      <header className="kepala-borang">
        <div><h2 id="tajuk-borang">{r.id ? 'Edit RPH' : 'RPH baharu'}</h2>
          <p className="redup">{r.tarikh ? namaHari[hariDalamMinggu(r.tarikh)] + ' · ' : ''}{minggu ? 'Minggu ' + minggu.minggu : 'Luar takwim 2027'}{minit ? ' · ' + minit + ' minit' : ''}</p></div>
        <button type="button" className="btn-ikon" aria-label="Tutup" onClick={tutup}><X /></button>
      </header>

      <div className="isi-borang">
        <fieldset><legend>Maklumat kelas</legend>
          <div className="grid-medan">
            <Medan label="Tarikh"><input type="date" required value={r.tarikh} onChange={e => ubah('tarikh', e.target.value)} /></Medan>
            <Medan label="Minggu"><input inputMode="numeric" value={r.minggu} onChange={e => ubah('minggu', e.target.value)} /></Medan>
            {slotHari.length > 0 && <Medan label="Slot jadual"><select value={r.slotId ?? ''} onChange={e => {
              const s = slotHari.find(x => x.id === e.target.value)
              setR(s ? { ...r, slotId: s.id, kelas: s.kelas, tingkatan: s.tingkatan, mula: s.mula, tamat: s.tamat } : { ...r, slotId: undefined })
            }}><option value="">Isi secara manual</option>{slotHari.map(s => <option key={s.id} value={s.id}>{s.tingkatan} {s.kelas} · {s.mula}–{s.tamat}</option>)}</select></Medan>}
            <Medan label="Tingkatan"><select value={r.tingkatan} onChange={e => ubah('tingkatan', e.target.value)}><option value="">Pilih</option>{['1', '2', '3', '4', '5'].map(t => <option key={t}>{t}</option>)}</select></Medan>
            <Medan label="Kelas"><input value={r.kelas} maxLength={100} onChange={e => ubah('kelas', e.target.value)} /></Medan>
            <Medan label="Murid hadir (hadir \ jumlah)"><input value={r.kehadiran} onChange={e => ubah('kehadiran', e.target.value)} placeholder="28 \ 30" /></Medan>
            <Medan label="Tempat"><input dir="auto" list="senarai-tempat" value={r.tempat} onChange={e => ubah('tempat', e.target.value)} /><datalist id="senarai-tempat">{tempat.map(t => <option key={t} value={t} />)}</datalist></Medan>
            <Medan label="Masa mula"><input type="time" value={r.mula} onChange={e => ubah('mula', e.target.value)} /></Medan>
            <Medan label="Masa tamat"><input type="time" value={r.tamat} onChange={e => ubah('tamat', e.target.value)} /></Medan>
          </div>
        </fieldset>

        <fieldset><legend>Kurikulum</legend>
          {r.tingkatan === '1' ? <div className="pemilih-sp">
            <p className="redup">Pilih Standard Pembelajaran daripada RPT Pendidikan Islam Tingkatan 1 KP2027 (2027). SK, SP, objektif dan kriteria diisi secara automatik.</p>
            {spCadangan.length > 0 && <p className="cadangan">Minggu {minggu?.minggu}: {spCadangan.map(s => <button type="button" key={s.kod} className={'cip-sp' + (kodDipilih.has(s.kod) ? ' dipilih' : '')} onClick={() => pilihSpRpt(s, !kodDipilih.has(s.kod))}>{s.kod}</button>)}</p>}
            <details><summary>Semua SP Tingkatan 1 ({kodDipilih.size} dipilih)</summary>
              {[...new Set(semuaSp.map(s => s.bidangKod))].map(bk => <div key={bk} className="bidang-sp">
                <p dir="rtl"><b>{bk} {semuaSp.find(s => s.bidangKod === bk)?.bidang}</b></p>
                {semuaSp.filter(s => s.bidangKod === bk).map(s => <label key={s.kod} className="pilihan-sp" dir="rtl">
                  <input type="checkbox" checked={kodDipilih.has(s.kod)} onChange={e => pilihSpRpt(s, e.target.checked)} />{s.kod} {s.tajuk}</label>)}
              </div>)}
            </details>
          </div> : <div className="pemilih-sp">
            <div className="grid-medan">
              <Medan label="Bidang (dokumen kurikulum)"><select value={bidangLatin.includes(r.bidang) ? r.bidang : ''} onChange={e => setR({ ...r, bidang: e.target.value, tajuk: '', sk: '', sp: '' })}>
                <option value="">Pilih bidang</option>{bidangLatin.map(b => <option key={b}>{b}</option>)}</select></Medan>
              {topik.length > 0 && <Medan label="Tajuk"><select value={standard ? topik.indexOf(standard) : ''} onChange={e => { const item = topik[Number(e.target.value)]; if (item) setR({ ...r, ...isiTajuk(item) }) }}>
                <option value="">Pilih tajuk</option>{topik.map((item, i) => <option key={i} value={i}>{item.tajuk} · {item.sk}</option>)}</select></Medan>}
            </div>
            {standard && <div>{standard.catatan && <p className="redup">{standard.catatan}</p>}{standard.sp.map(sp => <label key={sp} className="pilihan-sp" dir="rtl">
              <input type="checkbox" checked={r.sp.split('\n').includes(sp)} onChange={e => ubah('sp', pilihSp(r.sp, sp, e.target.checked))} />{sp}</label>)}</div>}
          </div>}
          <div className="grid-medan">
            <Medan label={medan.bidang}><input dir="auto" list="senarai-bidang" value={r.bidang} onChange={e => ubah('bidang', e.target.value)} /><datalist id="senarai-bidang">{pilihanTemplat.bidang.map(t => <option key={t} value={t} />)}</datalist></Medan>
            <Medan label={medan.tajuk} lebar><input dir="auto" value={r.tajuk} onChange={e => ubah('tajuk', e.target.value)} /></Medan>
            {teks('sk', 2)}
            {teks('sp', 3)}
          </div>
        </fieldset>

        <fieldset><legend>Kandungan pengajaran</legend>
          <p className="redup">Satu baris = satu item dalam jadual RPH.</p>
          <div className="grid-medan">
            {teks('objektif', 4)}
            {teks('kriteria', 3)}
            <Medan label={medan.aktiviti} lebar>
              <textarea dir="auto" rows={4} value={r.aktiviti} maxLength={1500} onChange={e => ubah('aktiviti', e.target.value)} />
              <select className="tambah-baris" value="" onChange={e => { const v = e.target.value; if (v) ubah('aktiviti', r.aktiviti.trim() ? r.aktiviti.trim() + '\n' + v : v) }}>
                <option value="">＋ Tambah aktiviti daripada senarai template</option>
                {aktivitiTemplat.map(g => <optgroup key={g.tajuk} label={g.tajuk}>{g.item.map(i => <option key={i} value={i}>{i}</option>)}</optgroup>)}
              </select>
            </Medan>
          </div>
        </fieldset>

        <fieldset><legend>Elemen RPH</legend>
          <div className="grid-medan">
            {(['peta', 'aras', 'kbat', 'pentaksiran', 'pak21', 'emk', 'bbm', 'nilai', 'rujukan'] as Medan[]).map(kunci =>
              <Medan key={kunci} label={medan[kunci]}><MedanPilihan nama={kunci} nilai={r[kunci]} ubah={v => ubah(kunci, v)} pilihan={pilihanTemplat[kunci] ?? []} /></Medan>)}
            <Medan label={medan.tp}><div className="segmen">{['1', '2', '3', '4', '5', '6'].map(tp => <button type="button" key={tp} className={r.tp === tp ? 'aktif' : ''} onClick={() => ubah('tp', r.tp === tp ? '' : tp)}>{tp}</button>)}</div></Medan>
            <Medan label={medan.refleksi} lebar>
              <select className="tambah-baris" value="" onChange={e => { const v = e.target.value; if (v) ubah('refleksi', r.refleksi.trim() ? r.refleksi.trim() + '\n' + v : v) }}>
                <option value="">＋ Permulaan refleksi daripada template</option>{pilihanTemplat.refleksi.map(p => <option key={p}>{p}</option>)}</select>
              <textarea dir="auto" rows={3} value={r.refleksi} maxLength={1500} onChange={e => ubah('refleksi', e.target.value)} />
            </Medan>
          </div>
        </fieldset>
      </div>

      <footer className="kaki-borang">
        {ralat && <p role="alert">{ralat}</p>}
        <label className="status-borang">Status<select value={r.status} onChange={e => setR({ ...r, status: e.target.value as Status })}><option>Draf</option><option>Belum lengkap</option><option>Lengkap</option></select></label>
        <button type="button" className="btn-garis" onClick={() => k.pratonton({ ...r })}><Eye size={16} />Pratonton</button>
        <button className="btn-utama" disabled={sibuk}><Save size={16} />{sibuk ? 'Menyimpan…' : 'Simpan RPH'}</button>
      </footer>
    </form>
  </div>
}
