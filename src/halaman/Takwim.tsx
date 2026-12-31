import { useState } from 'react'
import { KalendarBulanan } from '../KalendarBulanan.tsx'
import { aktivitiDalamJulat } from '../takwimSekolah2027.ts'
import type { Konteks } from '../Ruang.tsx'
import { mingguRpt } from '../rpt2027.ts'
import { posterCutiPenggal, posterMinggu } from '../poster.ts'
import { ButangPoster } from '../PratontonPoster.tsx'
import { agihanSpT1, jenisMinggu, julatMinggu, julatTarikh, labelJenis, mingguSemasa, cutiUmumMinggu, labelTarikhCuti, peperiksaanMinggu, senaraiMinggu, tarikhPeperiksaan, type MingguSekolah } from '../minggu.ts'

export function Takwim({ k }: { k: Konteks }) {
  const [tapis, setTapis] = useState<'semua' | 'cuti' | 'ujian'>('semua')
  const semasa = mingguSemasa()
  const pep = tarikhPeperiksaan(k.operasi.peperiksaan)
  const jenisBagi = (m: (typeof mingguRpt)[number]) => m.cuti ? 'cuti' : jenisMinggu(m as MingguSekolah, pep)
  const baris = mingguRpt.filter(m => tapis === 'semua' || (tapis === 'cuti' ? (m.cuti || m.jenis === 'cuti' || cutiUmumMinggu(m).length) : jenisBagi(m) === 'ujian'))

  return <div className="halaman-takwim">
    <KalendarBulanan k={k} pep={pep} />
    <section className="kad takwim">
      <div className="kepala-kad">
        <div><h2>Senarai minggu persekolahan</h2><p className="redup">Kumpulan B (Isnin–Jumaat) · takwim sekolah &amp; jadual akademik KPM</p></div>
        <div className="segmen">{([['semua', 'Semua'], ['cuti', 'Cuti'], ['ujian', 'Peperiksaan']] as const).map(([id, label]) =>
          <button key={id} className={tapis === id ? 'aktif' : ''} onClick={() => setTapis(id)}>{label}</button>)}</div>
      </div>
      <ul className="senarai-takwim">{baris.map((m, i) => {
        if (m.cuti) { const p = posterCutiPenggal(m); return <li key={i} className="cuti-penggal"><span className="cip cuti">Cuti sekolah</span><strong>{m.nota}</strong>{p && <ButangPoster k={k} poster={p} kecil />}</li> }
        const w = m as MingguSekolah
        const jenis = jenisMinggu(w, pep)
        const ujian = peperiksaanMinggu(w, pep)
        return <li key={i} className={w === semasa ? 'semasa' : ''}>
          <div className="tarikh-takwim"><b>Minggu {w.minggu}</b><small>{julatMinggu(w)}</small></div>
          <div className="isi-takwim">
            <strong>{ujian.length ? ujian.map(p => p.nama).join(' · ') : (agihanSpT1(pep).get(w.minggu)?.length ?? 0) > 0 ? agihanSpT1(pep).get(w.minggu)!.length + ' SP dirancang' : w.jenis === 'pdp' ? 'Tiada SP dirancang' : w.jenis === 'ujian' ? 'Tiada SP dirancang (peperiksaan dialih ke tarikh lain)' : w.nota?.split('\n')[0]}</strong>
            {ujian.map(p => <small key={p.kod} className="redup">{p.kod}: {julatTarikh(p.mula, p.tamat)}{p.lalai ? ' · takwim sekolah' : ''}</small>)}
            {(k.operasi.program ?? []).filter(p => p.mula <= w.tamat && w.mula <= p.tamat).map(p => <small key={p.id} className="program-kecil">Program: {p.nama} · {julatTarikh(p.mula, p.tamat)}</small>)}
            {aktivitiDalamJulat(w.mula, w.tamat).filter(a => a.utama).map(a => <small key={a.id} className="program-kecil">{a.nama}</small>)}
            {cutiUmumMinggu(w).map(c => <small key={c.tarikh} className="amaran-kecil">{c.nama} · {labelTarikhCuti(c.tarikh)}</small>)}
          </div>
          <span className={'cip ' + (jenis === 'cuti' ? 'cuti' : jenis === 'ujian' ? 'ujian' : jenis === 'pdp' ? 'siap' : 'neutral')}>{labelJenis(w, jenis)}</span>
          {posterMinggu(w, pep).length > 0 && <span className="poster-takwim">{posterMinggu(w, pep).map(p => <ButangPoster key={p.jenis + p.mula} k={k} poster={p} kecil />)}</span>}
          {w.jenis !== 'cuti' && senaraiMinggu.includes(w) && <button className="pautan kecil" onClick={() => { k.setMinggu(w); k.buka('jana') }}>Jana →</button>}
        </li>
      })}</ul>
    </section>
  </div>
}
