import { useMemo, useState } from 'react'
import { BookOpenCheck, Search, X } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import { spRpt, type SpRpt } from './rpt2027.ts'
import { pelajaranTemplat, type PelajaranTemplat } from './pelajaranT34.ts'
import { julatMinggu, labelJenis, mingguSemasa, senaraiMinggu, type MingguSekolah } from './minggu.ts'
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
  const q = normal(cari)
  return <div className="lapisan" role="dialog" aria-modal="true" aria-label={'RPT Tingkatan ' + tingkatan} onClick={e => { if (e.target === e.currentTarget) tutup() }}>
    <div className="panel-kecil panel-rpt">
      <header className="kepala-borang">
        <div><h2>RPT Tingkatan {tingkatan}</h2><p className="redup kecil">{tingkatan === '1' ? 'KP2027 · mengikut minggu persekolahan' : 'Senarai pelajaran mengikut templat RPH'}</p></div>
        <button type="button" className="btn-ikon" aria-label="Tutup" onClick={tutup}><X /></button>
      </header>
      <div className="isi-panel-rpt">
        <label className="cari-rpt">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={cari} onChange={e => setCari(e.target.value)} placeholder={tingkatan === '1' ? 'Cari SP, tajuk, bidang atau minggu 5' : 'Cari tajuk, bidang atau SP'} aria-label="Cari dalam RPT" />
          {cari && <button type="button" className="btn-x" aria-label="Kosongkan carian" onClick={() => setCari('')}><X size={16} /></button>}
        </label>
        {tingkatan === '1' ? <RptT1 k={k} q={q} tutup={tutup} /> : <RptTemplat tingkatan={tingkatan} q={q} />}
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
