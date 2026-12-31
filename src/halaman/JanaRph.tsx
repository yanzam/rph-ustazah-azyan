import { useState } from 'react'
import { aktivitiDalamJulat } from '../takwimSekolah2027.ts'
import { ChevronDown, ChevronLeft, ChevronRight, CloudUpload, Eye, FileText, Minus, Pencil, Plus, Sparkles } from 'lucide-react'
import { ButangDrive, LihatDrive } from '../DriveRph.tsx'
import type { Konteks } from '../Ruang.tsx'
import { agihSp, formatTarikh, jenisMinggu, julatMinggu, julatTarikh, labelJenis, cutiUmumMinggu, namaHari, peperiksaanMinggu, peperiksaanPada, programPada, senaraiMinggu, spMinggu, tarikhCutiSemua, tarikhPeperiksaan, tarikhSlot, type MingguSekolah, type TarikhPeperiksaan } from '../minggu.ts'
import { slotRph, type ProgramSekolah } from '../operasi.ts'
import { janaRph, type SlotJana } from '../jana.ts'
import { kosong, labelKelas, type Rph } from '../rph.ts'
import type { SpRpt } from '../rpt2027.ts'
import { templatBagi } from '../wordTemplat.ts'
import { kurikulumRpt } from '../rphRpt.ts'
import { posterMinggu, posterSelepasMinggu, tarikhPoster } from '../poster.ts'
import { ButangPoster } from '../PratontonPoster.tsx'

export type SlotMinggu = { slot: SlotJana; tarikh: string; hariPendek: string; rekod?: Rph; cuti: boolean; sp: SpRpt[]; peperiksaan?: TarikhPeperiksaan; program?: ProgramSekolah }

export const TEMPAT_LALAI = 'بيليق درجه'

export function slotMinggu(k: Konteks, m: MingguSekolah): SlotMinggu[] {
  const slot = slotRph(k.operasi).filter(s => s.hari >= 1 && s.hari <= 5)
    .sort((a, b) => a.hari - b.hari || a.mula.localeCompare(b.mula))
  const cutiHari = tarikhCutiSemua(m)
  const pep = tarikhPeperiksaan(k.operasi.peperiksaan)
  const sp = spMinggu(m, pep)
  const agihan = new Map<string, SpRpt[]>()
  for (const kelasId of new Set(slot.map(s => s.kelasId))) {
    const milik = slot.filter(s => s.kelasId === kelasId && s.tingkatan === '1' && !cutiHari.includes(tarikhSlot(m, s.hari)) && !peperiksaanPada(tarikhSlot(m, s.hari), pep) && !programPada(tarikhSlot(m, s.hari), k.operasi.program))
    agihSp(milik, sp).forEach((nilai, s) => agihan.set(s.id, nilai))
  }
  return slot.map(s => {
    const tarikh = tarikhSlot(m, s.hari)
    const rekod = k.rekod.find(r => r.tarikh === tarikh && (r.slotId ? r.slotId === s.id : r.kelas === s.kelas && r.mula === s.mula))
    return { slot: s, tarikh, hariPendek: namaHari[s.hari], rekod, cuti: m.jenis === 'cuti' || cutiHari.includes(tarikh), sp: agihan.get(s.id) ?? [], peperiksaan: m.jenis === 'cuti' || cutiHari.includes(tarikh) ? undefined : peperiksaanPada(tarikh, pep), program: programPada(tarikh, k.operasi.program) }
  })
}

/** Kurikulum RPT bagi satu slot: T1 ikut agihan SP slot; T4 pelajaran minggu dibahagi antara slot kelas yang sama. */
export function kurikulumSlot(senarai: SlotMinggu[], s: SlotMinggu, m: MingguSekolah, pep: TarikhPeperiksaan[]) {
  const kelas = senarai.filter(x => x.slot.kelas === s.slot.kelas && x.slot.tingkatan === s.slot.tingkatan && !x.cuti && !x.peperiksaan && !x.program)
  return kurikulumRpt(s.slot.tingkatan, m, pep, s.sp, Math.max(0, kelas.indexOf(s)), Math.max(1, kelas.length))
}

export function JanaRph({ k }: { k: Konteks }) {
  const m = k.minggu
  const senarai = slotMinggu(k, m)
  const [hadir, setHadir] = useState<Record<string, number>>({})
  const [paparSp, setPaparSp] = useState(true)
  const [sibuk, setSibuk] = useState(false)
  const indeks = senaraiMinggu.indexOf(m)
  const belum = senarai.filter(s => !s.rekod && !s.cuti && !s.program)
  const tingkatan = [...new Set(senarai.map(s => s.slot.tingkatan))]
  const pep = tarikhPeperiksaan(k.operasi.peperiksaan)
  const ujianMinggu = peperiksaanMinggu(m, pep)
  const jenis = jenisMinggu(m, pep)

  // Upload sekaligus: semua slot minggu ini mesti ada RPH Lengkap (termasuk RPH luar jadual dalam minggu ini).
  // Slot pada hari program sekolah tidak wajib ada RPH.
  const slotAktif = senarai.filter(s => !s.cuti && !(s.program && !s.rekod))
  const programMinggu = (k.operasi.program ?? []).filter(p => p.mula <= m.tamat && m.mula <= p.tamat)
  const rekodMinggu = k.rekod.filter(r => r.id && r.tarikh >= m.mula && r.tarikh <= m.tamat)
    .sort((a, b) => (a.tarikh + a.mula).localeCompare(b.tarikh + b.mula))
  const belumDijana = slotAktif.filter(s => !s.rekod).length
  const belumLengkap = rekodMinggu.filter(r => r.status !== 'Lengkap').length
  const bolehUpload = slotAktif.length > 0 && !belumDijana && !belumLengkap && rekodMinggu.length > 0
  const failGabungan = rekodMinggu[0]?.drive?.gabungan ? rekodMinggu[0].drive.failId : undefined
  const gabunganTerkini = !!failGabungan && rekodMinggu.every(r => r.drive?.gabungan && r.drive.failId === failGabungan && r.drive.versi === r.versi)
  const [kemajuan, setKemajuan] = useState('')
  async function uploadSekaligus() {
    if (!bolehUpload) return
    setSibuk(true)
    try {
      const penjana = await import('../dokumen.ts')
      setKemajuan('Menyediakan PDF 0/' + rekodMinggu.length)
      const pdf = await penjana.kodPdfGabungan(rekodMinggu, n => setKemajuan('Menyediakan PDF ' + n + '/' + rekodMinggu.length))
      setKemajuan('Menghantar…')
      const hasil = await k.akses('drive.minggu', { rph: rekodMinggu.map(r => ({ id: r.id, versi: r.versi })), minggu: m.minggu, mula: m.mula, tamat: m.tamat, pdf })
      k.maklum('PDF minggu ' + m.minggu + ' dihantar ke Google Drive' + (hasil.drive?.nama ? ': ' + hasil.drive.nama : '.'))
    } catch (error) {
      k.maklum(error instanceof Error ? error.message : 'Muat naik gagal.', true)
    } finally {
      await k.muatRekod().catch(() => undefined)
      setKemajuan(''); setSibuk(false)
    }
  }

  const bina = (s: SlotMinggu) => janaRph(s.slot, m, s.tarikh, TEMPAT_LALAI, hadir[s.slot.id + s.tarikh], s.peperiksaan, kurikulumSlot(senarai, s, m, pep), true, s.program)
  /** Rangka untuk borang sebelum dijana: maklumat kelas sahaja, elemen RPH kosong sehingga Jana ditekan. */
  const rangka = (s: SlotMinggu) => janaRph(s.slot, m, s.tarikh, TEMPAT_LALAI, hadir[s.slot.id + s.tarikh], s.peperiksaan, undefined, false)
  async function jana(sasaran: SlotMinggu[]) {
    if (!sasaran.length) return
    setSibuk(true)
    let berjaya = 0
    try {
      for (const s of sasaran) { await k.simpan(bina(s), true); berjaya++ }
      k.maklum(berjaya + ' RPH dijana dan disimpan dalam Arkib.')
    } catch (error) {
      k.maklum((berjaya ? berjaya + ' RPH disimpan. ' : '') + (error instanceof Error ? error.message : 'RPH tidak dapat dijana.'), true)
    } finally {
      await k.muatRekod().catch(() => undefined)
      setSibuk(false)
    }
  }
  const tukar = (n: number) => { const baru = senaraiMinggu[indeks + n]; if (baru) k.setMinggu(baru) }

  return <div className="halaman-jana">
    <section className="kad-minggu">
      <div className="minggu-atas">
        <div>
          <p className="cip-terang-kecil"><span className="titik-oren" />SESI 2027 · {labelJenis(m, jenis)}</p>
          <h2>Minggu {m.minggu} · {julatMinggu(m)}</h2>
        </div>
        <div className="navigasi-minggu">
          <button aria-label="Minggu sebelumnya" disabled={indeks <= 0} onClick={() => tukar(-1)}><ChevronLeft /></button>
          <label className="pilih-minggu"><span className="sr">Pilih minggu</span>
            <select value={indeks} onChange={e => k.setMinggu(senaraiMinggu[Number(e.target.value)])}>
              {senaraiMinggu.map((w, i) => <option key={i} value={i}>Minggu {w.minggu} · {julatMinggu(w)}{w.jenis === 'cuti' ? ' (Cuti)' : peperiksaanMinggu(w, pep).length ? ' (' + peperiksaanMinggu(w, pep).map(p => p.kod).join(', ') + ')' : ''}</option>)}
            </select><ChevronDown size={16} /></label>
          <button aria-label="Minggu seterusnya" disabled={indeks >= senaraiMinggu.length - 1} onClick={() => tukar(1)}><ChevronRight /></button>
        </div>
      </div>
      <div className="minggu-bawah">
        <span className="cip-template"><FileText size={14} />Template <b>{(tingkatan.length ? tingkatan : ['1']).map(t => templatBagi(t).nama).join(', ')}</b></span>
        <span className="kiraan">{senarai.filter(s => s.rekod).length}/{senarai.filter(s => !s.cuti).length} RPH dijana</span>
        {belum.length > 0 && <button className="btn-putih" disabled={sibuk} title="Jana semua slot yang belum dijana minggu ini (berdasarkan RPT)" onClick={() => jana(belum)}><Sparkles size={16} />{sibuk && !kemajuan ? 'Menjana…' : 'Jana semua · ' + belum.length}</button>}
        {gabunganTerkini ? <LihatDrive url={rekodMinggu[0].drive!.url} label="Lihat Drive minggu ini" tajuk={rekodMinggu[0].drive!.nama} />
          : <button className="btn-putih" disabled={sibuk || !bolehUpload} title={bolehUpload ? 'Gabungkan semua RPH minggu ini dalam satu PDF dan hantar ke Google Drive' : 'Semua RPH minggu ini mesti Lengkap'} onClick={uploadSekaligus}><CloudUpload size={16} />{kemajuan || (failGabungan ? 'Hantar semula sekaligus' : 'Hantar GDrive sekaligus')}</button>}
      </div>
    </section>

    {ujianMinggu.map(p => <div key={p.kod} className="banner"><strong>{p.kod}:</strong> {p.nama} · {julatTarikh(p.mula, p.tamat)}{p.lalai ? ' (tarikh takwim sekolah)' : ''}. RPH pada tarikh ini diisi dengan aktiviti peperiksaan. <button className="pautan" onClick={() => k.buka('jadual')}>Ubah tarikh →</button></div>)}
    {(m.jenis === 'orientasi' || (m.jenis === 'pengukuhan' && !ujianMinggu.length && !spMinggu(m, pep).length)) && <div className="banner"><strong>{labelJenis(m)}.</strong> {m.nota?.split('\n').slice(0, 2).join(' — ')}</div>}
    {aktivitiDalamJulat(m.mula, m.tamat).length > 0 && <details className="banner"><summary><strong>Aktiviti takwim sekolah minggu ini</strong></summary><ul>{aktivitiDalamJulat(m.mula, m.tamat).map(a => <li key={a.id}>{a.nama} · {julatTarikh(a.mula, a.tamat)}</li>)}</ul><small>Makluman sahaja; PdP diteruskan melainkan ditetapkan sebaliknya.</small></details>}
    {programMinggu.map(p => <div key={p.id} className="banner"><strong>Program sekolah:</strong> {p.nama} · {julatTarikh(p.mula, p.tamat)}. RPH pada hari ini tidak wajib. <button className="pautan" onClick={() => k.buka('jadual')}>Ubah →</button></div>)}
    {cutiUmumMinggu(m).length > 0 && <div className="banner"><strong>Cuti umum:</strong> {cutiUmumMinggu(m).map(c => c.nama + ' (' + formatTarikh(c.tarikh) + ')').join(' · ')}. Slot pada hari ini tidak dijana.</div>}
    {(() => {
      const poster = [...posterMinggu(m, pep), ...[posterSelepasMinggu(m)].filter(p => !!p)]
      return poster.length > 0 && <div className="poster-minggu">{poster.map(p => <div key={p.jenis + p.mula} className={'item-poster ' + p.jenis}>
        <span><b>{p.jenis === 'ujian' ? 'Peperiksaan' : p.jenis === 'umum' ? 'Cuti umum' : 'Cuti sekolah'}</b>{p.tajuk}<small>{tarikhPoster(p)}</small></span>
        <ButangPoster k={k} poster={p} />
      </div>)}</div>
    })()}
    {slotAktif.length > 0 && !bolehUpload && <div className="banner amaran" role="status"><strong>Hantar sekaligus belum boleh.</strong> {[belumDijana ? belumDijana + ' slot belum dijana' : '', belumLengkap ? belumLengkap + ' RPH belum Lengkap' : ''].filter(Boolean).join(' dan ')}. Lengkapkan semua RPH minggu ini dahulu.</div>}
    {!senarai.length && <div className="banner kosong">Belum ada slot jadual mengajar. <button className="pautan" onClick={() => k.buka('jadual')}>Tetapkan jadual →</button></div>}

    <div className="baris-alat">
      <span>{belum.length ? <><span className="titik-oren" /> Belum dijana <b className="bilangan">{belum.length}</b></> : 'Semua RPH minggu ini telah dijana.'}</span>
      <label className="suis"><input type="checkbox" checked={paparSp} onChange={e => setPaparSp(e.target.checked)} /><span />Papar SK/SP</label>
    </div>

    {[1, 2, 3, 4, 5].map(hari => {
      const hariIni = senarai.filter(s => s.slot.hari === hari)
      if (!hariIni.length) return null
      const belumHari = hariIni.filter(s => !s.rekod && !s.cuti && !s.program)
      return <section key={hari} className="kumpulan-hari">
        <div className="kepala-hari"><h3>{namaHari[hari]} <small>{formatTarikh(hariIni[0].tarikh)}</small></h3>
          {belumHari.length > 0 && <button className="btn-garis kecil" disabled={sibuk} onClick={() => jana(belumHari)}><Plus size={14} />Jana {namaHari[hari]} · {belumHari.length}</button>}</div>
        {hariIni.map(s => {
          const kunci = s.slot.id + s.tarikh
          const bilangan = hadir[kunci] ?? s.slot.murid ?? 0
          return <article key={kunci} className={'kad-slot' + (s.rekod ? ' siap' : '') + (s.cuti ? ' cuti' : '') + (s.program && !s.rekod ? ' program' : '')}>
            <span className="masa-slot">{s.slot.mula}</span>
            <div className="isi-slot">
              <p className="tajuk-slot">Pendidikan Islam {s.slot.tingkatan === '1' && <span className="cip kp">KP2027</span>}{s.peperiksaan && <span className="cip ujian">{s.peperiksaan.kod}</span>}{s.program && <span className="cip program">Program</span>}</p>
              <p className="redup">{labelKelas(s.slot.tingkatan, s.slot.kelas)}{s.slot.murid ? ' · ' + s.slot.murid + ' murid' : ''} · {s.slot.mula}–{s.slot.tamat}</p>
              {paparSp && <p className="sp-slot">{s.cuti ? 'Cuti — tiada PdP' : s.program && !s.rekod ? s.program.nama + ' — RPH tidak wajib' : s.peperiksaan && !s.rekod ? s.peperiksaan.nama : s.rekod ? <span dir="rtl">{s.rekod.sp.split('\n')[0] || s.rekod.tajuk}</span> : s.sp.length ? <span>Takwim sekolah: <span dir="rtl">{s.sp.map(x => x.kod + ' ' + x.tajuk).join(' · ')}</span></span> : ((m.jenis === 'orientasi' || m.jenis === 'pengukuhan') && m.nota ? m.nota.split('\n')[0] : 'SK/SP dipilih dalam borang')}</p>}
            </div>
            <div className="tindakan-slot">
              {!s.rekod && !s.cuti && s.slot.murid ? <div className="stepper" aria-label="Bilangan murid hadir">
                <button aria-label="Kurang" onClick={() => setHadir({ ...hadir, [kunci]: Math.max(0, bilangan - 1) })}><Minus size={14} /></button>
                <span><b>{bilangan}</b><small>hadir</small></span>
                <button aria-label="Tambah" onClick={() => setHadir({ ...hadir, [kunci]: Math.min(s.slot.murid ?? 99, bilangan + 1) })}><Plus size={14} /></button>
              </div> : null}
              {s.rekod ? <>
                <span className={'cip ' + (s.rekod.status === 'Lengkap' ? 'siap' : 'belum')}>{s.rekod.status === 'Lengkap' ? 'Dijana' : s.rekod.status}</span>
                <button className="btn-ikon" aria-label="Edit RPH" onClick={() => k.edit(s.rekod!)}><Pencil size={16} /></button>
                <button className="btn-utama kecil" onClick={() => k.pratonton(s.rekod!)}><Eye size={15} />Lihat</button>
                <ButangDrive k={k} r={s.rekod} />
              </> : !s.cuti && <>
                <button className="btn-ikon" aria-label="Edit sebelum jana" onClick={() => k.edit(rangka(s))}><Pencil size={16} /></button>
                <button className="btn-utama kecil" disabled={sibuk} onClick={() => jana([s])}><Sparkles size={15} />Jana</button>
              </>}
            </div>
          </article>
        })}
      </section>
    })}

    <button className="btn-manual" onClick={() => k.edit({ ...kosong(), tarikh: m.mula, minggu: String(m.minggu) })}>+ Jana luar jadual (manual)</button>
  </div>
}
