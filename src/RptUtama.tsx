import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpenCheck, Printer, Search, X } from 'lucide-react'
import { barisRptT4, cadanganAktiviti, pelajaranSk, teksSk, teksSp as teksSpT4, type BarisRptT4 } from './rptAktiviti.ts'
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
        <div><h2>RPT Tingkatan {tingkatan}</h2><p className="redup kecil">{tingkatan === '1' ? 'KP2027 · mengikut minggu persekolahan' : tingkatan === '4' ? 'RPT 2027 · KSSM · mengikut minggu persekolahan' : 'Senarai pelajaran mengikut templat RPH'}</p></div>
        <div className="tindakan-rpt"><button type="button" className="btn-garis" onClick={() => window.print()}><Printer size={16} />Cetak</button>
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
    {createPortal(<CetakRpt tingkatan={tingkatan} />, document.body)}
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

const teksBarisT4 = (b: BarisRptT4) => normal([String(b.w.minggu), b.nilai, labelJenis(b.w), b.w.nota ?? '', ...b.pelajaran.flatMap(p => { const t = pelajaranSk(p.sk); return [p.sk, ...p.sp, ...p.teknik, t?.nama ?? '', t?.bidang ?? '', rumi(t?.bidang ?? ''), ...(t?.topik ?? []), ...p.sp.map(s => teksSpT4(t, s))] })].join(' '))

function RptT4({ k, q, tutup }: { k: Konteks; q: string; tutup: () => void }) {
  const semasa = mingguSemasa()
  const nombor = q.replace(/^minggu\s*/, '')
  const padan = !q ? barisRptT4 : barisRptT4.filter(b => (/^minggu/.test(q) && /^\d{1,2}$/.test(nombor)) ? b.w.minggu === Number(nombor) : teksBarisT4(b).includes(q) || (/^\d{1,2}$/.test(q) && b.w.minggu === Number(q)))
  return <>
    {q && <p className="redup kecil">{padan.length ? padan.length + ' minggu sepadan' : 'Tiada padanan dalam RPT.'}</p>}
    <ol className="senarai-rpt">{padan.map((b, i) => <li key={b.w.minggu} className={b.w === semasa ? 'semasa' : ''}>
      <div className="minggu-rpt">
        <b>Minggu {b.w.minggu}</b><small>{julatMinggu(b.w)}</small>
        {b.w.jenis !== 'pdp' && <span className={'cip ' + (b.w.jenis === 'cuti' ? 'cuti' : b.w.jenis === 'ujian' ? 'ujian' : 'neutral')}>{labelJenis(b.w)}</span>}
        {b.w === semasa && <span className="cip siap">Minggu ini</span>}
        {b.nilai && <small className="nilai-rpt">Nilai: {b.nilai.toLowerCase()}</small>}
      </div>
      <div className="isi-rpt">
        {b.pelajaran.length ? b.pelajaran.map(p => { const t = pelajaranSk(p.sk); return <div key={p.sk} className="pelajaran-t4">
          <p className="nama-pelajaran">{t?.nama ?? 'SK ' + p.sk} <small dir="rtl">{t?.bidang}</small></p>
          <ul>{p.sp.map(s => <li key={s}><span className="kod-sp">{s}</span><span dir="rtl">{teksSpT4(t, s)}</span></li>)}</ul>
          <details><summary>Cadangan aktiviti</summary><ol className="aktiviti-rpt">{cadanganAktiviti(p, i, t).map((a, j) => <li key={j}><small>{a.peringkat}</small><span dir={/^Teknik /.test(a.teks) ? 'ltr' : 'rtl'}>{a.teks}</span></li>)}</ol></details>
        </div> }) : <p className="redup">{b.w.nota?.split('\n')[0] || labelJenis(b.w)}</p>}
      </div>
      {b.w.jenis !== 'cuti' && <button className="pautan kecil" onClick={() => { k.setMinggu(b.w); k.buka('jana'); tutup() }}>Jana →</button>}
    </li>)}</ol>
  </>
}

/** Versi cetak RPT (jadual penuh, landskap). Hanya kelihatan semasa mencetak. */
function CetakRpt({ tingkatan }: { tingkatan: string }) {
  const kepala = <header className="kepala-cetak">
    <img src={logoKpm} alt="" /><div><p>KEMENTERIAN PENDIDIKAN MALAYSIA</p><h1>RANCANGAN PENGAJARAN TAHUNAN 2027</h1><p>PENDIDIKAN ISLAM · TINGKATAN {tingkatan}</p></div><img src={logoSekolah} alt="" />
  </header>
  if (tingkatan === '4') return <div className="cetak-rpt">{kepala}
    <table><thead><tr><th>Minggu</th><th>Tajuk / Standard Kandungan</th><th>Standard Pembelajaran</th><th>Cadangan Aktiviti</th><th>Nilai / Catatan</th></tr></thead>
      <tbody>{barisRptT4.flatMap((b, i) => b.pelajaran.length ? b.pelajaran.map((p, j) => { const t = pelajaranSk(p.sk); return <tr key={b.w.minggu + p.sk}>
        {j === 0 && <td rowSpan={b.pelajaran.length} className="sel-minggu"><b>M{b.w.minggu}</b><br />{julatMinggu(b.w)}</td>}
        <td><b>{t?.nama}</b><div dir="rtl">{p.sk} {teksSk(t)}</div></td>
        <td dir="rtl">{p.sp.map(s => <div key={s}>{s} {teksSpT4(t, s)}</div>)}</td>
        <td dir="rtl"><ol>{cadanganAktiviti(p, i, t).map((a, n) => <li key={n} dir={/^Teknik /.test(a.teks) ? 'ltr' : undefined}>{a.teks}</li>)}</ol></td>
        {j === 0 && <td rowSpan={b.pelajaran.length}>{b.nilai}{b.w.jenis !== 'pdp' ? <><br />{labelJenis(b.w)}</> : null}</td>}
      </tr> }) : [<tr key={b.w.minggu} className="baris-cuti"><td className="sel-minggu"><b>M{b.w.minggu}</b><br />{julatMinggu(b.w)}</td><td colSpan={4}>{b.w.nota?.split('\n')[0] || labelJenis(b.w)}</td></tr>])}</tbody></table>
    <TandatanganCetak /></div>
  if (tingkatan === '1') return <div className="cetak-rpt">{kepala}
    <table><thead><tr><th>Minggu</th><th>Bidang / Tajuk</th><th>Standard Pembelajaran</th><th>Objektif</th></tr></thead>
      <tbody>{senaraiMinggu.map(w => { const sp = (w.sp ?? []).map(kod => spRpt[kod]).filter(Boolean); return sp.length ? sp.map((s, j) => <tr key={w.minggu + s.kod}>
        {j === 0 && <td rowSpan={sp.length} className="sel-minggu"><b>M{w.minggu}</b><br />{julatMinggu(w)}</td>}
        <td dir="rtl"><b>{s.bidang}</b><div>{s.tajuk}</div></td><td dir="rtl">{s.kod} {s.subbidang}</td><td dir="rtl">{s.objektif.map(o => <div key={o}>{o.split('\n')[0]}</div>)}</td>
      </tr>) : <tr key={w.minggu} className="baris-cuti"><td className="sel-minggu"><b>M{w.minggu}</b><br />{julatMinggu(w)}</td><td colSpan={3}>{w.nota?.split('\n')[0] || labelJenis(w)}</td></tr> })}</tbody></table>
    <TandatanganCetak /></div>
  return <div className="cetak-rpt">{kepala}
    <table><thead><tr><th>No</th><th>Tajuk</th><th>Standard Kandungan</th><th>Standard Pembelajaran</th></tr></thead>
      <tbody>{(pelajaranTemplat[tingkatan] ?? []).map(p => <tr key={p.no}><td className="sel-minggu">{p.no}</td><td><b>{p.nama}</b><div dir="rtl">{p.bidang}</div></td><td dir="rtl">{p.sk.join(' ')}</td><td dir="rtl">{p.sp.map(s => <div key={s}>{s}</div>)}</td></tr>)}</tbody></table>
    <TandatanganCetak /></div>
}

function TandatanganCetak() {
  return <footer className="tandatangan-cetak">{['Disediakan oleh', 'Disemak oleh', 'Disahkan oleh'].map((l, i) => <div key={l}><p>{l}:</p><p className="garis-ttd" /><p>Nama:</p><p>Jawatan: {['Guru Mata Pelajaran', 'Ketua Panitia', 'Pengetua'][i]}</p><p>Tarikh:</p></div>)}</footer>
}
