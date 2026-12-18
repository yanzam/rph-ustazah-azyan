import { useState } from 'react'
import type { Konteks } from '../Ruang.tsx'
import { mingguRpt } from '../rpt2027.ts'
import { julatMinggu, labelJenis, mingguSemasa, namaCuti, senaraiMinggu, type MingguSekolah } from '../minggu.ts'

export function Takwim({ k }: { k: Konteks }) {
  const [tapis, setTapis] = useState<'semua' | 'cuti' | 'ujian'>('semua')
  const semasa = mingguSemasa()
  const baris = mingguRpt.filter(m => tapis === 'semua' || (tapis === 'cuti' ? (m.cuti || m.jenis === 'cuti' || m.cutiSebahagian) : m.jenis === 'ujian'))

  return <div className="halaman-takwim">
    <section className="kad takwim">
      <div className="kepala-kad">
        <div><h2>Takwim 2027</h2><p className="redup">Kumpulan B (Isnin–Jumaat) · mengikut RPT Pendidikan Islam Tingkatan 1 KP2027</p></div>
        <div className="segmen">{([['semua', 'Semua'], ['cuti', 'Cuti'], ['ujian', 'Peperiksaan']] as const).map(([id, label]) =>
          <button key={id} className={tapis === id ? 'aktif' : ''} onClick={() => setTapis(id)}>{label}</button>)}</div>
      </div>
      <ul className="senarai-takwim">{baris.map((m, i) => {
        if (m.cuti) return <li key={i} className="cuti-penggal"><span className="cip cuti">Cuti penggal</span><strong>{m.nota}</strong></li>
        const w = m as MingguSekolah
        return <li key={i} className={w === semasa ? 'semasa' : ''}>
          <div className="tarikh-takwim"><b>Minggu {w.minggu}</b><small>{julatMinggu(w)}</small></div>
          <div className="isi-takwim">
            <strong>{w.jenis === 'pdp' ? (w.sp?.length ?? 0) + ' SP dirancang' : w.nota?.split('\n')[0]}</strong>
            {w.cutiSebahagian && <small className="amaran-kecil">{namaCuti(w)} · {w.cutiSebahagian.replace(/^CUTI: /, '').split('):')[0]})</small>}
          </div>
          <span className={'cip ' + (w.jenis === 'cuti' ? 'cuti' : w.jenis === 'ujian' ? 'ujian' : w.jenis === 'pdp' ? 'siap' : 'neutral')}>{labelJenis(w)}</span>
          {w.jenis !== 'cuti' && senaraiMinggu.includes(w) && <button className="pautan kecil" onClick={() => { k.setMinggu(w); k.buka('jana') }}>Jana →</button>}
        </li>
      })}</ul>
    </section>
  </div>
}
