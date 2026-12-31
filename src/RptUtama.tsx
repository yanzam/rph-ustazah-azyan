import { aktivitiDalamJulat } from './takwimSekolah2027.ts'
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, BookOpenCheck, Download, FileDown, Search, X } from 'lucide-react'
import { barisRptT4, cadanganAktiviti, labelTanpaPelajaran, pelajaranSk, teksSp as teksSpT4, type BarisRptT4 } from './rptAktiviti.ts'
import type { Konteks } from './Ruang.tsx'
import { spRpt, type SpRpt } from './rpt2027.ts'
import { pelajaranTemplat, type PelajaranTemplat } from './pelajaranT34.ts'
import { agihanSpT1, julatMinggu, labelJenis, mingguSemasa, peperiksaanMinggu, cutiUmumMinggu, senaraiMinggu, tarikhPeperiksaan, type MingguSekolah } from './minggu.ts'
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
  const [pratonton, setPratonton] = useState(false)
  const q = normal(cari)
  return <div className="lapisan" role="dialog" aria-modal="true" aria-label={'RPT Tingkatan ' + tingkatan} onClick={e => { if (e.target === e.currentTarget) tutup() }}>
    <div className="panel-kecil panel-rpt">
      <header className="kepala-borang">
        <div><h2>RPT Tingkatan {tingkatan}</h2><p className="redup kecil">{tingkatan === '1' ? 'KP2027 · mengikut minggu persekolahan' : tingkatan === '4' ? 'RPT 2027 · KSSM · mengikut minggu persekolahan' : 'Senarai pelajaran mengikut templat RPH'}</p></div>
        <div className="tindakan-rpt"><button type="button" className="btn-garis" onClick={() => setPratonton(true)}><FileDown size={16} />PDF</button>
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
    {pratonton && <PratontonRpt k={k} tingkatan={tingkatan} tutup={() => setPratonton(false)} />}
  </div>
}

/** Pratonton PDF RPT (seperti pratonton RPH), dengan butang muat turun. */
function PratontonRpt({ k, tingkatan, tutup }: { k: Konteks; tingkatan: string; tutup: () => void }) {
  const [imej, setImej] = useState<string[]>()
  const [ralat, setRalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const pep = useMemo(() => tarikhPeperiksaan(k.operasi.peperiksaan), [k.operasi.peperiksaan])
  useEffect(() => {
    let aktif = true
    void import('./pdfRpt.ts').then(async penjana => {
      const halaman = await penjana.halamanRpt(tingkatan, pep)
      if (aktif) setImej(halaman.map(c => c.toDataURL('image/jpeg', 0.8)))
    }).catch(error => { if (aktif) setRalat(error instanceof Error ? error.message : 'Pratonton gagal.') })
    return () => { aktif = false }
  }, [tingkatan, pep])
  async function muatTurunPdf() {
    if (!imej) return
    setSibuk(true); setRalat('')
    try {
      const [{ pdfDaripadaImej, namaFailRpt }, { muatTurun }] = await Promise.all([import('./pdfRpt.ts'), import('./dokumen.ts')])
      muatTurun(pdfDaripadaImej(imej), namaFailRpt(tingkatan))
    } catch (error) { setRalat(error instanceof Error ? error.message : 'PDF tidak dapat dijana.') }
    finally { setSibuk(false) }
  }
  return <div className="lapisan gelap" role="dialog" aria-modal="true" aria-label={'Pratonton RPT Tingkatan ' + tingkatan}>
    <div className="panel-pratonton">
      <header className="alat-pratonton">
        <button className="btn-garis" onClick={tutup}><ArrowLeft size={16} />Kembali</button>
        <div className="kumpulan-btn">
          <button className="btn-utama" disabled={!imej || sibuk} onClick={() => void muatTurunPdf()}><Download size={16} />{sibuk ? 'Menyediakan…' : 'Muat turun PDF'}</button>
        </div>
      </header>
      {ralat && <p role="alert" className="ralat-blok">{ralat}</p>}
      {!imej && !ralat && <p role="status" className="memuat">Menyediakan pratonton RPT…</p>}
      <div className="helaian-senarai">{imej?.map((src, i) => <img key={i} className="helaian-rph helaian-rpt" src={src} alt={'Halaman ' + (i + 1) + ' RPT'} />)}</div>
    </div>
  </div>
}

function RptT1({ k, q, tutup }: { k: Konteks; q: string; tutup: () => void }) {
  const semasa = mingguSemasa()
  const pep = useMemo(() => tarikhPeperiksaan(k.operasi.peperiksaan), [k.operasi.peperiksaan])
  const baris: { w: MingguSekolah; sp: SpRpt[]; ujian: string[] }[] = useMemo(() => { const agihan = agihanSpT1(pep); return senaraiMinggu.map(w => ({ w, sp: (agihan.get(w.minggu) ?? []).map(kod => spRpt[kod]).filter(Boolean), ujian: peperiksaanMinggu(w, pep).map(p => p.kod) })) }, [pep])
  const nombor = q.replace(/^minggu\s*/, '')
  const padan = !q ? baris : baris.filter(({ w, sp, ujian }) => {
    if (/^minggu/.test(q) && /^\d{1,2}$/.test(nombor)) return w.minggu === Number(nombor)
    return sp.some(s => teksSp(s).includes(q)) || ujian.some(u => normal(u).includes(q)) || normal(w.nota ?? '').includes(q) || normal(labelJenis(w)).includes(q) || (/^\d{1,2}$/.test(q) && w.minggu === Number(q))
  })
  return <>
    {q && <p className="redup kecil">{padan.length ? padan.length + ' minggu sepadan' : 'Tiada padanan dalam RPT.'}</p>}
    <ol className="senarai-rpt">{padan.map(({ w, sp, ujian }) => <li key={w.minggu} className={w === semasa ? 'semasa' : ''}>
      <div className="minggu-rpt">
        <b>Minggu {w.minggu}</b><small>{julatMinggu(w)}</small>
        {ujian.map(u => <span key={u} className="cip ujian">{u}</span>)}
        {(w.jenis === 'cuti' || w.jenis === 'orientasi' || (w.jenis === 'pengukuhan' && !sp.length)) && <span className={'cip ' + (w.jenis === 'cuti' ? 'cuti' : 'neutral')}>{labelJenis(w)}</span>}
        {w === semasa && <span className="cip siap">Minggu ini</span>}
      </div>
      <div className="isi-rpt">
        {cutiUmumMinggu(w).map(c => <small className="amaran-kecil" key={c.tarikh}>{c.nama} ({c.tarikh.slice(8)}/{c.tarikh.slice(5,7)})</small>)}
        {aktivitiDalamJulat(w.mula,w.tamat).filter(a => a.utama && !a.nama.startsWith('ELH') && !a.nama.includes('ADEX')).map(a => <small key={a.id} className="program-kecil">{a.nama}</small>)}
        {sp.length ? <ul>{sp.map(s => <li key={s.kod}><span className="kod-sp">{s.kod}</span><span dir="rtl">{s.tajuk}</span><small dir="rtl">{s.bidang} · {s.subbidang}</small></li>)}</ul>
          : <p className="redup">{peperiksaanMinggu(w, pep).map(p => p.nama).join(' / ') || w.nota?.split('\n')[0] || 'Tiada SP dirancang.'}</p>}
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
        {cutiUmumMinggu(b.w).map(c => <small className="amaran-kecil" key={c.tarikh}>{c.nama} ({c.tarikh.slice(8)}/{c.tarikh.slice(5,7)})</small>)}
        {aktivitiDalamJulat(b.w.mula,b.w.tamat).filter(a => a.utama && !a.nama.startsWith('ELH') && !a.nama.includes('ADEX')).map(a => <small key={a.id} className="program-kecil">{a.nama}</small>)}
        {b.pelajaran.length ? b.pelajaran.map((p, j) => { const t = pelajaranSk(p.sk); return <div key={p.sk + j} className="pelajaran-t4">
          <p className="nama-pelajaran">{t?.nama ?? 'SK ' + p.sk} <small dir="rtl">{t?.bidang}</small></p>
          <ul>{p.sp.map(s => <li key={s}><span className="kod-sp">{s}</span><span dir="rtl">{teksSpT4(t, s)}</span></li>)}</ul>
          <details><summary>Cadangan aktiviti</summary><ol className="aktiviti-rpt">{cadanganAktiviti(p, i, t).map((a, j) => <li key={j}><small>{a.peringkat}</small><span dir="rtl">{a.teks}</span></li>)}</ol></details>
        </div> }) : <p className="redup">{labelTanpaPelajaran(b)}</p>}
      </div>
      {b.w.jenis !== 'cuti' && <button className="pautan kecil" onClick={() => { k.setMinggu(b.w); k.buka('jana'); tutup() }}>Jana →</button>}
    </li>)}</ol>
  </>
}
