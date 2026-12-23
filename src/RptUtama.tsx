import { useMemo, useState } from 'react'
import { BookOpenCheck, Search, X } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import { mingguRpt, spRpt, type SpRpt } from './rpt2027.ts'
import { julatMinggu, labelJenis, mingguSemasa, senaraiMinggu, type MingguSekolah } from './minggu.ts'
import logoKpm from './aset-rph/logo-kpm.webp'
import logoSekolah from './aset-rph/logo-sekolah.webp'

/** Nama rumi bidang supaya carian boleh ditaip dalam tulisan rumi. */
const bidangRumi: Record<string, string> = {
  '1.0': 'al-quran quran tilawah hafazan', '2.0': 'hadis hadith', '3.0': 'akidah aqidah', '4.0': 'fiqh feqah ibadah',
  '5.0': 'akhlak tasawuf adab', '6.0': 'sirah tamadun islam', '7.0': 'jawi',
}
const normal = (s: string) => s.toLowerCase().replace(/[\u064b-\u065f\u0670]/g, '').replace(/ک/g, 'ك').replace(/ی/g, 'ي').trim()
const teksSp = (sp: SpRpt) => normal([sp.kod, sp.tajuk, sp.bidang, sp.subbidang, bidangRumi[sp.bidangKod] ?? ''].join(' '))

type Baris = { w: MingguSekolah; sp: SpRpt[] }

/** Ringkasan RPT 2027 (Tingkatan 1) di halaman Utama, dengan carian. */
export function RptUtama({ k }: { k: Konteks }) {
  const [cari, setCari] = useState('')
  const [semua, setSemua] = useState(false)
  const semasa = mingguSemasa()
  const baris: Baris[] = useMemo(() => senaraiMinggu.map(w => ({ w, sp: (w.sp ?? []).map(kod => spRpt[kod]).filter(Boolean) })), [])
  const q = normal(cari)
  const padan = q
    ? baris.filter(({ w, sp }) => {
        const nombor = q.replace(/^minggu\s*/, '')
        if (/^\d{1,2}$/.test(nombor) && /^minggu/.test(q)) return w.minggu === Number(nombor)
        return sp.some(s => teksSp(s).includes(q)) || normal(w.nota ?? '').includes(q) || normal(labelJenis(w)).includes(q) || (/^\d{1,2}$/.test(q) && w.minggu === Number(q))
      })
    : semua ? baris : baris.filter(({ w }) => w.minggu >= semasa.minggu).slice(0, 4)
  const tunjukSp = (sp: SpRpt[]) => q ? sp.filter(s => teksSp(s).includes(q)).concat(sp.filter(s => !teksSp(s).includes(q))) : sp
  const jumlahSp = Object.keys(spRpt).length
  const cutiPenggal = mingguRpt.filter(m => m.cuti).length

  return <section className="kad lebar-penuh kad-rpt">
    <header className="kepala-rpt">
      <img src={logoKpm} alt="Kementerian Pendidikan Malaysia" className="logo-kpm" />
      <div>
        <p className="kad-label"><BookOpenCheck size={15} />RANCANGAN PENGAJARAN TAHUNAN</p>
        <h3>RPT Pendidikan Islam 2027</h3>
        <small className="redup">Tingkatan 1 · KP2027 · {senaraiMinggu.length} minggu · {jumlahSp} SP · {cutiPenggal} cuti penggal</small>
      </div>
      <img src={logoSekolah} alt="Logo sekolah" className="logo-sekolah" />
    </header>
    <label className="cari-rpt">
      <Search size={16} aria-hidden="true" />
      <input type="search" value={cari} onChange={e => setCari(e.target.value)} placeholder="Cari SP, tajuk, bidang (contoh: 1.2.1, akidah, minggu 5)" aria-label="Cari dalam RPT" />
      {cari && <button type="button" className="btn-x" aria-label="Kosongkan carian" onClick={() => setCari('')}><X size={16} /></button>}
    </label>
    {q && <p className="redup kecil">{padan.length ? padan.length + ' minggu sepadan' : 'Tiada padanan dalam RPT.'}</p>}
    <ol className="senarai-rpt">{padan.map(({ w, sp }) => <li key={w.minggu} className={w === semasa ? 'semasa' : ''}>
      <div className="minggu-rpt">
        <b>Minggu {w.minggu}</b><small>{julatMinggu(w)}</small>
        {w.jenis !== 'pdp' && <span className={'cip ' + (w.jenis === 'cuti' ? 'cuti' : w.jenis === 'ujian' ? 'ujian' : 'neutral')}>{labelJenis(w)}</span>}
        {w === semasa && <span className="cip siap">Minggu ini</span>}
      </div>
      <div className="isi-rpt">
        {sp.length ? <ul>{tunjukSp(sp).map(s => <li key={s.kod}><span className="kod-sp">{s.kod}</span><span dir="rtl">{s.tajuk}</span><small dir="rtl">{s.bidang} · {s.subbidang}</small></li>)}</ul>
          : <p className="redup">{w.nota?.split('\n')[0] || 'Tiada SP dirancang.'}</p>}
      </div>
      {w.jenis !== 'cuti' && <button className="pautan kecil" onClick={() => { k.setMinggu(w); k.buka('jana') }}>Jana →</button>}
    </li>)}</ol>
    {!q && <button className="pautan" onClick={() => setSemua(!semua)}>{semua ? 'Papar minggu semasa sahaja' : 'Papar semua ' + senaraiMinggu.length + ' minggu →'}</button>}
  </section>
}
