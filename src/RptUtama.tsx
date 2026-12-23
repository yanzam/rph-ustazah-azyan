import { useMemo, useState } from 'react'
import { BookOpenCheck, FileDown, Search, X } from 'lucide-react'
import { barisRptT4, cadanganAktiviti, labelTanpaPelajaran, pelajaranSk, teksSp as teksSpT4, type BarisRptT4 } from './rptAktiviti.ts'
import type { Konteks } from './Ruang.tsx'
import { spRpt, type SpRpt } from './rpt2027.ts'
import { pelajaranTemplat, type PelajaranTemplat } from './pelajaranT34.ts'
import { julatMinggu, labelJenis, mingguSemasa, senaraiMinggu, tarikhPeperiksaan, type MingguSekolah } from './minggu.ts'
import logoKpm from './aset-rph/logo-kpm.webp'
import logoSekolah from './aset-rph/logo-sekolah.webp'

/** Nama rumi bidang supaya carian boleh ditaip dalam tulisan rumi. */
const bidangRumi: Record<string, string> = {
  'القرءان': 'al-quran quran tilawah hafazan', 'حديث': 'hadis hadith', 'عقيدة': 'akidah aqidah', 'فقه': 'fiqh feqah ibadah',
  'اخلاق': 'akhlak tasawuf adab', 'سيرة': 'sirah tamadun islam', 'جاوي': 'jawi',
}
const rumi = (bidang: string) => Object.entries(bidangRumi).filter(([a]) => bidang.includes(a)).map(([, b]) => b).join(' ')
const normal = (s: string) => s.toLowerCase().replace(/[\u064b-\u065f\u0670]/g, '').replace(/ک/g, 'ك').replace(/ی/g, 'ي').trim()
const teksSp = (sp: SpRpt) => normal([sp.kod, sp.tajuk, sp.bidang, sp.subbidang, rumi(sp.bidang)].join(' '))
const teksPelajaran = (p: PelajaranTemplat) => normal([String(p.no), p.nama, p.bidang, rumi(p.bidang), ...p.topik, ...p.sk, ...p.sp].join(' '))

/** Kad RPT di Utama: kepala logo dan butang RPT bagi tingkatan yang diajar. */
export function RptUtama({ k }: { k: Konteks }) {
  const [buka, setBuka] = useState<string>()
  const tingkatan = [...new Set(k.operasi.kelas.map(c => c.tingkatan))].filter(t => t === '1' || pelajaranTemplat[t]).sort()
  return <section className="kad lebar-penuh kad-rpt">
    <header className="kepala-rpt">
      <img src={logoKpm} alt="Kementerian Pendidikan Malaysia" className="logo-kpm" />
      <div>
        <p className="kad-label"><BookOpenCheck size={15} />RANCANGAN PENGAJARAN TAHUNAN</p>
        <h3>RPT Pendidikan Islam</h3>
      </div>
      <img src={logoSekolah} alt="Logo sekolah" className="logo-sekolah" />
    </header>
    {tingkatan.length ? <div className="butang-rpt">{tingkatan.map(t =>
      <button key={t} className="btn-garis" onClick={() => setBuka(t)}><BookOpenCheck size={16} />RPT Tingkatan {t}</button>)}</div>
      : <p className="redup">Tambah kelas dalam Jadual untuk memaparkan RPT tingkatan anda.</p>}
    {buka && <PanelRpt k={k} tingkatan={buka} tutup={() => setBuka(undefined)} />}
  </section>
}

function PanelRpt({ k, tingkatan, tutup }: { k: Konteks; tingkatan: string; tutup: () => void }) {
  const [cari, setCari] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const q = normal(cari)
  async function muatPdf() {
    setSibuk(true)
    try {
      const [{ pdfRpt, namaFailRpt }, { muatTurun }] = await Promise.all([import('./pdfRpt.ts'), import('./dokumen.ts')])
      muatTurun(await pdfRpt(tingkatan, tarikhPeperiksaan(k.operasi.peperiksaan)), namaFailRpt(tingkatan))
    } catch (error) {
      k.maklum(error instanceof Error ? error.message : 'PDF RPT tidak dapat dijana.', true)
    } finally { setSibuk(false) }
  }
  return <div className="lapisan" role="dialog" aria-modal="true" aria-label={'RPT Tingkatan ' + tingkatan} onClick={e => { if (e.target === e.currentTarget) tutup() }}>
    <div className="panel-kecil panel-rpt">
      <header className="kepala-borang">
        <div><h2>RPT Tingkatan {tingkatan}</h2><p className="redup kecil">{tingkatan === '1' ? 'KP2027 · mengikut minggu persekolahan' : tingkatan === '4' ? 'RPT 2027 · KSSM · mengikut minggu persekolahan' : 'Senarai pelajaran mengikut templat RPH'}</p></div>
        <div className="tindakan-rpt"><button type="button" className="btn-garis" disabled={sibuk} onClick={() => void muatPdf()}><FileDown size={16} />{sibuk ? 'Menjana…' : 'PDF'}</button>
        <button type="button" className="btn-ikon" aria-label="Tutup" onClick={tutup}><X /></button></div>
      </header>
      <div className="isi-panel-rpt">
        <label className="cari-rpt">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={cari} onChange={e => setCari(e.target.value)} placeholder={tingkatan === '1' ? 'Cari SP, tajuk, bidang atau minggu 5' : 'Cari tajuk, bidang atau SP'} aria-label="Cari dalam RPT" />
          {cari && <button type="button" className="btn-x" aria-label="Kosongkan carian" onClick={() => setCari('')}><X size={16} /></button>}
        </label>
        {tingkatan === '1' ? <RptT1 k={k} q={q} tutup={tutup} /> : tingkatan === '4' ? <RptT4 k={k} q={q} tutup={tutup} /> : <RptTemplat tingkatan={tingkatan} q={q} />}
      </div>
    </div>
  </div>
}

function RptT1({ k, q, tutup }: { k: Konteks; q: string; tutup: () => void }) {
  const semasa = mingguSemasa()
  const baris: { w: MingguSekolah; sp: SpRpt[] }[] = useMemo(() => senaraiMinggu.map(w => ({ w, sp: (w.sp ?? []).map(kod => spRpt[kod]).filter(Boolean) })), [])
  const nombor = q.replace(/^minggu\s*/, '')
  const padan = !q ? baris : baris.filter(({ w, sp }) => {
    if (/^minggu/.test(q) && /^\d{1,2}$/.test(nombor)) return w.minggu === Number(nombor)
    return sp.some(s => teksSp(s).includes(q)) || normal(w.nota ?? '').includes(q) || normal(labelJenis(w)).includes(q) || (/^\d{1,2}$/.test(q) && w.minggu === Number(q))
  })
  return <>
    {q && <p className="redup kecil">{padan.length ? padan.length + ' minggu sepadan' : 'Tiada padanan dalam RPT.'}</p>}
    <ol className="senarai-rpt">{padan.map(({ w, sp }) => <li key={w.minggu} className={w === semasa ? 'semasa' : ''}>
      <div className="minggu-rpt">
        <b>Minggu {w.minggu}</b><small>{julatMinggu(w)}</small>
        {w.jenis !== 'pdp' && <span className={'cip ' + (w.jenis === 'cuti' ? 'cuti' : w.jenis === 'ujian' ? 'ujian' : 'neutral')}>{labelJenis(w)}</span>}
        {w === semasa && <span className="cip siap">Minggu ini</span>}
      </div>
      <div className="isi-rpt">
        {sp.length ? <ul>{sp.map(s => <li key={s.kod}><span className="kod-sp">{s.kod}</span><span dir="rtl">{s.tajuk}</span><small dir="rtl">{s.bidang} · {s.subbidang}</small></li>)}</ul>
          : <p className="redup">{w.nota?.split('\n')[0] || 'Tiada SP dirancang.'}</p>}
      </div>
      {w.jenis !== 'cuti' && <button className="pautan kecil" onClick={() => { k.setMinggu(w); k.buka('jana'); tutup() }}>Jana →</button>}
    </li>)}</ol>
  </>
}

function RptTemplat({ tingkatan, q }: { tingkatan: string; q: string }) {
  const semua = pelajaranTemplat[tingkatan] ?? []
  const padan = q ? semua.filter(p => teksPelajaran(p).includes(q)) : semua
  return <>
    {q && <p className="redup kecil">{padan.length ? padan.length + ' pelajaran sepadan' : 'Tiada padanan.'}</p>}
    <ol className="senarai-rpt">{padan.map(p => <li key={p.no} className="pelajaran-rpt">
      <div className="minggu-rpt"><b>Pelajaran {p.no}</b><small dir="rtl">{p.bidang}</small></div>
      <div className="isi-rpt">
        <p className="nama-pelajaran">{p.nama}</p>
        <ul>{p.sp.map(s => { const [kod, ...isi] = s.split(' '); return <li key={s}><span className="kod-sp">{kod}</span><span dir="rtl">{isi.join(' ')}</span></li> })}</ul>
      </div>
    </li>)}</ol>
  </>
}

const teksBarisT4 = (b: BarisRptT4) => normal([String(b.w.minggu), b.nilai, labelTanpaPelajaran(b), ...b.peperiksaan.map(p => p.kod), ...b.pelajaran.flatMap(p => { const t = pelajaranSk(p.sk); return [p.sk, ...p.sp, ...p.teknik, t?.nama ?? '', t?.bidang ?? '', rumi(t?.bidang ?? ''), ...(t?.topik ?? []), ...p.sp.map(s => teksSpT4(t, s))] })].join(' '))

function RptT4({ k, q, tutup }: { k: Konteks; q: string; tutup: () => void }) {
  const semasa = mingguSemasa()
  const semua = useMemo(() => barisRptT4(tarikhPeperiksaan(k.operasi.peperiksaan)), [k.operasi.peperiksaan])
  const nombor = q.replace(/^minggu\s*/, '')
  const padan = !q ? semua : semua.filter(b => (/^minggu/.test(q) && /^\d{1,2}$/.test(nombor)) ? b.w.minggu === Number(nombor) : teksBarisT4(b).includes(q) || (/^\d{1,2}$/.test(q) && b.w.minggu === Number(q)))
  return <>
    {q && <p className="redup kecil">{padan.length ? padan.length + ' minggu sepadan' : 'Tiada padanan dalam RPT.'}</p>}
    <ol className="senarai-rpt">{padan.map((b, i) => <li key={b.w.minggu} className={b.w === semasa ? 'semasa' : ''}>
      <div className="minggu-rpt">
        <b>Minggu {b.w.minggu}</b><small>{julatMinggu(b.w)}</small>
        {b.peperiksaan.map(p => <span key={p.kod} className="cip ujian">{p.kod}</span>)}
        {(b.w.jenis === 'cuti' || b.w.jenis === 'orientasi') && <span className={'cip ' + (b.w.jenis === 'cuti' ? 'cuti' : 'neutral')}>{labelJenis(b.w)}</span>}
        {b.lebihan && <span className="cip belum">Pelajaran lebihan</span>}
        {b.w === semasa && <span className="cip siap">Minggu ini</span>}
        {b.nilai && <small className="nilai-rpt">Nilai: {b.nilai.toLowerCase()}</small>}
      </div>
      <div className="isi-rpt">
        {b.pelajaran.length ? b.pelajaran.map(p => { const t = pelajaranSk(p.sk); return <div key={p.sk} className="pelajaran-t4">
          <p className="nama-pelajaran">{t?.nama ?? 'SK ' + p.sk} <small dir="rtl">{t?.bidang}</small></p>
          <ul>{p.sp.map(s => <li key={s}><span className="kod-sp">{s}</span><span dir="rtl">{teksSpT4(t, s)}</span></li>)}</ul>
          <details><summary>Cadangan aktiviti</summary><ol className="aktiviti-rpt">{cadanganAktiviti(p, i, t).map((a, j) => <li key={j}><small>{a.peringkat}</small><span dir={/^Teknik /.test(a.teks) ? 'ltr' : 'rtl'}>{a.teks}</span></li>)}</ol></details>
        </div> }) : <p className="redup">{labelTanpaPelajaran(b)}</p>}
      </div>
      {b.w.jenis !== 'cuti' && <button className="pautan kecil" onClick={() => { k.setMinggu(b.w); k.buka('jana'); tutup() }}>Jana →</button>}
    </li>)}</ol>
  </>
}
