import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import { formatTarikh, hariDalamMinggu, mingguBagiTarikh, senaraiPeristiwa, tambahHari, tarikhHariIni, type TarikhPeperiksaan, type Peristiwa } from './minggu.ts'

const bulan = ['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember']
const tajukJenis: Record<Peristiwa['jenis'], string> = { cuti: 'Cuti sekolah', umum: 'Cuti umum', ujian: 'Pentaksiran', aktiviti: 'Aktiviti / makluman' }
const iso = (b: number, h = 1) => '2027-' + String(b + 1).padStart(2, '0') + '-' + String(h).padStart(2, '0')

export function KalendarBulanan({ k, pep }: { k: Konteks; pep: TarikhPeperiksaan[] }) {
  const kini = tarikhHariIni()
  const awal = kini.startsWith('2027-') ? kini : '2027-01-04'
  const [b, setB] = useState(Number(awal.slice(5, 7)) - 1)
  const [pilih, setPilih] = useState(awal)
  const [tapis, setTapis] = useState<'semua' | 'cuti' | 'ujian' | 'aktiviti'>('semua')
  const peristiwa = senaraiPeristiwa(pep, k.operasi.program)
  const ditapis = (p: Peristiwa) => tapis === 'semua' || p.jenis === tapis || (tapis === 'cuti' && p.jenis === 'umum')
  const perHari = (t: string) => peristiwa.filter(p => p.rujukan <= t && t <= p.tamat && ditapis(p))
  const mula = iso(b)
  const offset = (hariDalamMinggu(mula) + 6) % 7
  const bil = new Date(Date.UTC(2027, b + 1, 0)).getUTCDate()
  const petak = Array.from({ length: Math.ceil((offset + bil) / 7) * 7 }, (_, i) => tambahHari(mula, i - offset))
  const detail = perHari(pilih)
  const w = mingguBagiTarikh(pilih)
  const tukarBulan = (n: number) => { if (n >= 0 && n <= 11) { setB(n); setPilih(iso(n)) } }
  return <section className="kad takwim-bulanan">
    <div className="kepala-kad"><div><h2>Kalendar sekolah 2027</h2><p className="redup kecil">Takwim sekolah &amp; KPM Kumpulan B</p></div></div>
    <div className="navigasi-kalendar"><button className="btn-ikon" aria-label="Bulan sebelumnya" disabled={b === 0} onClick={() => tukarBulan(b - 1)}><ChevronLeft /></button>
      <select value={b} aria-label="Pilih bulan" onChange={e => tukarBulan(Number(e.target.value))}>{bulan.map((nama, i) => <option key={nama} value={i}>{nama} 2027</option>)}</select>
      <button className="btn-ikon" aria-label="Bulan seterusnya" disabled={b === 11} onClick={() => tukarBulan(b + 1)}><ChevronRight /></button>
    </div>
    <div className="segmen">{([['semua','Semua'],['cuti','Cuti'],['ujian','UPSA/UASA'],['aktiviti','Aktiviti']] as const).map(([id, label]) => <button key={id} className={id === tapis ? 'aktif' : ''} onClick={() => setTapis(id)}>{label}</button>)}</div>
    <div className="petak-kalendar">{['Isn','Sel','Rab','Kha','Jum','Sab','Ahd'].map(h => <div key={h} className="nama-hari-kalendar">{h}</div>)}
      {petak.map(t => {
        const luar = t.slice(0,7) !== mula.slice(0,7)
        const minggu = mingguBagiTarikh(t)
        const semua = peristiwa.filter(p => p.rujukan <= t && t <= p.tamat)
        const acara = perHari(t)
        const cuti = semua.some(p => p.jenis === 'cuti' || p.jenis === 'umum')
        return <button key={t} disabled={luar} aria-pressed={t === pilih} aria-label={formatTarikh(t,true) + (minggu ? ', Minggu ' + minggu.minggu : '') + ', ' + acara.length + ' acara'} className={'hari-kalendar' + (luar ? ' luar' : '') + (cuti ? ' hari-cuti' : '') + (t === pilih ? ' dipilih' : '') + (t === kini ? ' hari-ini-kalendar' : '')} onClick={() => setPilih(t)}>
          <div className="atas-hari-kalendar"><b>{Number(t.slice(8))}</b>{!luar && minggu && <span className="nombor-minggu-kalendar" title={'Minggu ' + minggu.minggu}>M{minggu.minggu}</span>}</div>
          {!luar && <div className="acara-kalendar">{acara.slice(0,2).map((p,i) => <span key={i} className={'acara-hari ' + p.jenis} title={p.tajuk}>{p.jenis === 'ujian' ? 'UPSA/UASA' : p.tajuk}</span>)}{acara.length > 2 && <small>+{acara.length - 2}</small>}</div>}
        </button>
      })}
    </div>
    <div className="legenda-kalendar">{Object.entries(tajukJenis).map(([id, label]) => <span key={id}><i className={'titik ' + id}/>{label}</span>)}<span><b className="nombor-minggu-kalendar">M1</b>Nombor minggu</span></div>
    <div className="butiran-kalendar"><div className="kepala-kad"><div><h3>{formatTarikh(pilih, true)}</h3><small className="redup">{w ? 'Minggu ' + w.minggu : 'Di luar minggu persekolahan'}</small></div>{w && w.jenis !== 'cuti' && <button className="btn-garis kecil" onClick={() => { k.setMinggu(w); k.buka('jana') }}>Jana RPH →</button>}</div>
      {detail.length ? <ul className="garis-masa">{detail.map((p,i) => <li key={i}><i className={'titik ' + p.jenis}/><div><strong>{p.tajuk}</strong><small>{p.tarikh} · {tajukJenis[p.jenis]}</small></div></li>)}</ul> : <p className="redup kecil">Tiada acara untuk pilihan ini.</p>}
    </div>
    <p className="redup kecil">Aktiviti sekolah ialah makluman. Hanya cuti, UPSA/UASA dan program tanpa PdP yang ditetapkan dalam Jadual Mengajar mengubah penjanaan RPH. Label ringkas mengikut buku takwim.</p>
  </section>
}
