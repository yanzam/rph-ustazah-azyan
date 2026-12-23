import { labelKelas } from '../rph.ts'
import { ArrowRight, BookOpen, CalendarCheck, CalendarDays, Clock, Plus } from 'lucide-react'
import type { Konteks } from '../Ruang.tsx'
import gambarUstazah from '../aset-rph/ustazah-azyan.webp'
import { formatTarikh, hariDalamMinggu, jenisMinggu, julatMinggu, namaHari, labelJenis, mingguSemasa, namaCuti, peperiksaanMinggu, senaraiPeristiwa, spMinggu, tambahHari, tarikhHariIni, tarikhPeperiksaan } from '../minggu.ts'
import { slotMinggu } from './JanaRph.tsx'
import { statusDrive } from '../DriveRph.tsx'
import { warnaKelas } from '../warnaKelas.ts'
import { RptUtama } from '../RptUtama.tsx'

export function Utama({ k }: { k: Konteks }) {
  const semasa = mingguSemasa()
  const slot = slotMinggu(k, semasa)
  const belum = slot.filter(s => !s.rekod && !s.cuti && !s.program)
  // Status RPH minggu ini. Hantar = PDF terkini sudah dihantar ke Google Drive.
  const dijana = slot.filter(s => s.rekod)
  const dihantar = (s: typeof slot[number]) => !!s.rekod && statusDrive(s.rekod) === 'terkini'
  const kiraan = [
    { label: 'Draf', kelas: 'draf', n: dijana.filter(s => !dihantar(s) && s.rekod!.status === 'Draf').length },
    { label: 'Belum lengkap', kelas: 'belum-lengkap', n: dijana.filter(s => !dihantar(s) && s.rekod!.status === 'Belum lengkap').length },
    { label: 'Lengkap', kelas: 'lengkap', n: dijana.filter(s => !dihantar(s) && s.rekod!.status === 'Lengkap').length },
    { label: 'Hantar', kelas: 'hantar', n: dijana.filter(dihantar).length },
  ]
  const tunggu = dijana.filter(s => !dihantar(s))
  const sp = spMinggu(semasa, tarikhPeperiksaan(k.operasi.peperiksaan))
  const pep = tarikhPeperiksaan(k.operasi.peperiksaan)
  const ujian = peperiksaanMinggu(semasa, pep)
  const hariIni = tarikhHariIni()
  const akanDatang = senaraiPeristiwa(pep).filter(p => tambahHari(p.rujukan, 6) >= hariIni).slice(0, 4)
  const kelasHariIni = slot.filter(s => s.tarikh === hariIni).sort((a, b) => a.slot.mula.localeCompare(b.slot.mula))

  return <div className="grid-utama">
    <section className="kad-hero">
      <span className="cip-terang"><Plus size={13} />TINDAKAN UTAMA</span>
      <h2>Jana RPH Baru</h2>
      <p>Sesi minggu ini disenaraikan ikut jadual anda. Tekan Jana untuk menyediakan RPH dengan maklumat kelas dan tarikh, kemudian pilih SK dan SP dalam borang.</p>
      <button className="btn-putih" onClick={() => { k.setMinggu(semasa); k.buka('jana') }}>Mula jana <ArrowRight size={16} /></button>
      <hr />
      <p className="kecil-terang">MENUNGGU DIJANA · {belum.length}</p>
      {!slot.length && <p className="kecil-terang">Tiada slot jadual. <button className="pautan-terang" onClick={() => k.buka('jadual')}>Tetapkan jadual mengajar →</button></p>}
      <ul className="senarai-hero">{belum.slice(0, 5).map(s => <li key={s.slot.id + s.tarikh}>
        <span className="masa-hero"><small>{s.hariPendek}</small>{s.slot.mula}</span>
        <span><strong>Pendidikan Islam</strong><small>{labelKelas(s.slot.tingkatan, s.slot.kelas)}</small></span>
      </li>)}</ul>
      <p className="kecil-terang jarak-atas">MENUNGGU DIHANTAR · {tunggu.length}</p>
      <ul className="senarai-hero">{tunggu.slice(0, 5).map(s => <li key={s.slot.id + s.tarikh}>
        <span className="masa-hero"><small>{s.hariPendek}</small>{s.slot.mula}</span>
        <span><strong>Pendidikan Islam</strong><small>{labelKelas(s.slot.tingkatan, s.slot.kelas)} · {s.rekod!.status}</small></span>
      </li>)}</ul>
      <img className="hero-gambar" src={gambarUstazah} alt="" width={460} height={717} decoding="async" />
    </section>

    <div className="lajur">
      <section className="kad">
        <p className="kad-label"><BookOpen size={15} />KURIKULUM MINGGU INI</p>
        <p className="hari-ini"><CalendarDays size={14} />{namaHari[hariDalamMinggu(hariIni)]}, {formatTarikh(hariIni, true)}</p>
        <h3>Minggu {semasa.minggu} · {julatMinggu(semasa)}</h3>
        {sp.length ? <ul className="senarai-sp">{sp.map(item => <li key={item.kod}><b>{item.kod}</b><span dir="rtl">{item.tajuk}</span></li>)}</ul>
          : <p className="redup">{ujian.length ? ujian.map(p => p.nama).join(' · ') : (semasa.jenis === 'orientasi' || semasa.jenis === 'pengukuhan' || semasa.jenis === 'cuti') ? semasa.nota?.split('\n')[0] : labelJenis(semasa, jenisMinggu(semasa, pep))}</p>}
        {namaCuti(semasa) && <p className="amaran-kecil">{namaCuti(semasa)}</p>}
      </section>
      <section className="kad">
        <div className="kepala-kad"><p className="kad-label"><Clock size={15} />JADUAL MENGAJAR HARI INI</p><button className="pautan" onClick={() => k.buka('jadual')}>Lihat penuh</button></div>
        {kelasHariIni.length ? <ul className="jadual-hari-ini">{kelasHariIni.map(s => <li key={s.slot.id} className="berwarna" style={warnaKelas(k.operasi.kelas, s.slot.tingkatan, s.slot.kelas)}>
          <span className="masa-hari">{s.slot.mula}<small>{s.slot.tamat}</small></span>
          <span><strong>{labelKelas(s.slot.tingkatan, s.slot.kelas)}</strong><small>Pendidikan Islam</small></span>
          <span className={'cip ' + (s.cuti ? 'cuti' : s.rekod ? 'siap' : s.program ? 'program' : 'belum')}>{s.cuti ? 'Cuti' : s.rekod ? 'Dijana' : s.program ? 'Program sekolah' : 'Belum dijana'}</span>
        </li>)}</ul> : <p className="tiada-kelas">Tiada kelas</p>}
      </section>
      <section className="kad">
        <p className="kad-label"><CalendarCheck size={15} />MINGGU SAYA</p>
        <h3 className="besar">{slot.length ? `${slot.length - belum.length} / ${slot.length} RPH` : '—'}</h3>
        <p className="redup">{semasa.jenis === 'cuti' ? 'Minggu cuti. Selamat bercuti, ustazah.' : 'RPH telah dijana untuk minggu ini.'}</p>
        <ul className="status-minggu">{kiraan.map(c => <li key={c.label} className={c.kelas}><b>{c.n}</b><span>{c.label}</span></li>)}</ul>
      </section>
    </div>

    <RptUtama k={k} />

    <section className="kad lebar-penuh">
      <p className="kad-label"><CalendarDays size={15} />TAKWIM</p>
      <ul className="garis-masa melintang">{akanDatang.map((p, i) => <li key={i}><span className={'titik ' + p.jenis} />
        <div><strong>{p.tajuk}</strong><small>{p.tarikh}</small></div></li>)}</ul>
      <button className="pautan" onClick={() => k.buka('takwim')}>Lihat takwim penuh →</button>
    </section>
  </div>
}
