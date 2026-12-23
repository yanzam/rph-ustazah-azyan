import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Eye, Save, Sparkles, Undo2, Wand2, X } from 'lucide-react'
import { dataAi, gunaHasilAi } from './ai.ts'
import type { Konteks } from './Ruang.tsx'
import { belumLengkap, labelKelas, medan, type Medan, type Rph, type Status } from './rph.ts'
import { pilihanTemplat } from './pilihanTemplat.ts'
import { spRpt, type SpRpt } from './rpt2027.ts'
import { kurikulumRpt } from './rphRpt.ts'
import { cariPelajaran, isiDaripadaSp, isiTajuk, kriteriaDaripadaObjektif, objektifPelajaran, pilihSp, topikKurikulum } from './kurikulum.ts'
import { aktivitiTingkatan, pelajaranTemplat, topikLainTemplat } from './pelajaranT34.ts'
import { ChipPilihan, SenaraiBaris } from './SenaraiBaris.tsx'
import { hariKhas, mingguBagiTarikh, namaHari, hariDalamMinggu, spMinggu, tarikhPeperiksaan } from './minggu.ts'
import { slotPadaTarikh, tempoh } from './jadual.ts'
import { slotRph } from './operasi.ts'
import { kurikulumSlot as kurikulumBagiSlot, slotMinggu, TEMPAT_LALAI } from './halaman/JanaRph.tsx'
import { elemenKosong, elemenSesuai } from './elemenRph.ts'

const semuaSp = Object.values(spRpt)
/** Baris aktiviti templat tanpa tanda "-" di hadapan (sama seperti dalam RPH yang dijana). */
const bersihAkt = (t: string) => t.replace(/^[-\s]+/, '').trim()
const bidangLatin = ['Al-Quran', 'Hadis', 'Akidah', 'Fikah', 'Sirah', 'Akhlak']

function kumpulAktiviti(senarai: string[]): { tajuk: string; item: string[] }[] {
  const hasil: { tajuk: string; item: string[] }[] = []
  for (const baris of senarai) {
    if (/^[A-Z&\s]+$/.test(baris)) hasil.push({ tajuk: baris, item: [] })
    else if (hasil.length) hasil[hasil.length - 1].item.push(baris)
  }
  return hasil
}
const aktivitiT1 = kumpulAktiviti(pilihanTemplat.aktiviti)
const aktivitiBagi = (tingkatan: string) => aktivitiTingkatan[tingkatan] ? kumpulAktiviti(aktivitiTingkatan[tingkatan]) : aktivitiT1

/** Butang × untuk mengosongkan medan dengan satu klik (bukan padam huruf satu per satu). */
function Kosongkan({ nilai, kosongkan, label }: { nilai: string; kosongkan: () => void; label: string }) {
  return nilai ? <button type="button" className="btn-kosongkan" aria-label={'Kosongkan ' + label} title="Kosongkan" onClick={e => { e.preventDefault(); kosongkan() }}><X size={15} /></button> : null
}

function Medan({ label, children, lebar }: { label: string; children: ReactNode; lebar?: boolean }) {
  return <label className={'medan' + (lebar ? ' lebar' : '')}><span>{label}</span>{children}</label>
}

/** Seperti Medan, tetapi bukan <label> kerana mengandungi beberapa kawalan. */
function Kumpulan({ label, children, lebar }: { label: string; children: ReactNode; lebar?: boolean }) {
  return <div className={'medan' + (lebar ? ' lebar' : '')} role="group" aria-label={label}><span>{label}</span>{children}</div>
}

export function BorangRph({ k, asal, tutup }: { k: Konteks; asal: Rph; tutup: () => void }) {
  const [r, setR] = useState<Rph>(asal)
  const [pilihObjektif, setPilihObjektif] = useState<Set<number>>(new Set())
  const [pilihKriteria, setPilihKriteria] = useState<Set<number>>(new Set())
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')
  const [janaAi, setJanaAi] = useState(false)
  const [sebelumAi, setSebelumAi] = useState<Rph>()
  const minggu = mingguBagiTarikh(r.tarikh)
  const slotHari = slotPadaTarikh(r.tarikh, slotRph(k.operasi))
  const minit = tempoh(r.mula, r.tamat)
  const kodDipilih = useMemo(() => new Set(r.sp.split('\n').map(l => l.trim().split(' ')[0]).filter(kod => spRpt[kod])), [r.sp])
  const spCadangan = spMinggu(minggu, tarikhPeperiksaan(k.operasi.peperiksaan))
  const topik = topikKurikulum(k.dskp, r.tingkatan, r.bidang)
  const standard = topik.find(item => item.tajuk === r.tajuk && item.sk === r.sk)
  const pelajaran = pelajaranTemplat[r.tingkatan]
  const [pelNo, setPelNo] = useState<number | undefined>(() => cariPelajaran(asal.tingkatan, asal.sk, asal.tajuk)?.no)
  const pel = pelajaran?.find(p => p.no === pelNo)
  const barisAda = (kunci: 'sp' | 'objektif' | 'aktiviti', teks: string) => r[kunci].split('\n').map(l => l.trim()).includes(teks.trim())
  const aktivitiTemplat = aktivitiBagi(r.tingkatan)
  /** Hari khas (orientasi, peperiksaan, ujian, program sekolah): SK dan SP tidak wajib untuk Lengkap. */
  const khas = hariKhas(r.tarikh, tarikhPeperiksaan(k.operasi.peperiksaan), k.operasi.program) || (topikLainTemplat[r.tingkatan] ?? []).includes(r.tajuk.trim())
  const kurang = belumLengkap(r, khas)
  const tempat = [...new Set([...pilihanTemplat.tempat, ...k.operasi.tempat.map(t => t.nama)])]

  const ubah = (kunci: Medan, nilai: string) => setR(semasa => {
    const baru = { ...semasa, [kunci]: nilai }
    if (kunci === 'tarikh') {
      const m = mingguBagiTarikh(nilai)
      if (m) baru.minggu = String(m.minggu)
      baru.slotId = undefined
    }
    return baru
  })
  const pilihSpRpt = (item: SpRpt, pilih: boolean) => {
    const kod = new Set(kodDipilih)
    if (pilih) kod.add(item.kod); else kod.delete(item.kod)
    const sp = semuaSp.filter(s => kod.has(s.kod))
    setR(semasa => ({ ...semasa, ...(sp.length ? isiDaripadaSp(sp) : { bidang: '', tajuk: '', sk: '', sp: '', objektif: '', kriteria: '' }) }))
  }

  const pilihPelajaran = (no: string) => {
    const p = pelajaran?.find(x => String(x.no) === no)
    setPelNo(p?.no)
    if (p) setR(semasa => ({ ...semasa, bidang: p.bidang, tajuk: p.topik[0] ?? p.nama, sk: p.sk.join('\n'), sp: '', objektif: '', kriteria: '' }))
  }
  const togolObjektif = (teks: string, pilih: boolean) => setR(semasa => ({
    ...semasa,
    objektif: pilihSp(semasa.objektif, teks, pilih),
    kriteria: pilihSp(semasa.kriteria, kriteriaDaripadaObjektif(teks), pilih),
  }))
  /** Objektif template yang sepadan dengan SP (teks SP tanpa nombor; jika tiada, ikut kedudukan). */
  const objektifBagiSp = (sp: string): string | undefined => {
    if (!pel) return
    const bersih = (t: string) => t.replace(/^\d+(?:\.\d+)*\s*/, '').replace(/[\s.،,]+$/u, '').trim()
    const semua = objektifPelajaran(pel).flatMap(g => g.item)
    return semua.find(o => bersih(o) === bersih(sp)) ?? (semua.length === pel.sp.length ? semua[pel.sp.indexOf(sp)] : undefined)
  }
  /** Tanda SP dalam Kurikulum turut menanda objektifnya, lalu mengisi objektif pembelajaran dan kriteria kejayaan. */
  const togolSp = (sp: string, pilih: boolean) => {
    const o = objektifBagiSp(sp)
    setR(semasa => ({
      ...semasa,
      sp: pilihSp(semasa.sp, sp, pilih),
      ...(o ? { objektif: pilihSp(semasa.objektif, o, pilih), kriteria: pilihSp(semasa.kriteria, kriteriaDaripadaObjektif(o), pilih) } : {}),
    }))
  }

  /** Objektif yang dipadam turut memadam kriteria yang dijana daripadanya. */
  const ubahObjektif = (baru: string) => setR(semasa => {
    // Hanya apabila baris dipadam (bukan semasa menaip dalam satu baris).
    if (baru.split('\n').length >= semasa.objektif.split('\n').length) return { ...semasa, objektif: baru }
    const kekal = new Set(baru.split('\n').map(l => l.trim()))
    const buang = new Set(semasa.objektif.split('\n').map(l => l.trim()).filter(l => l && !kekal.has(l)).map(kriteriaDaripadaObjektif))
    const kriteria = buang.size ? semasa.kriteria.split('\n').filter(l => !buang.has(l.trim())).join('\n') : semasa.kriteria
    return { ...semasa, objektif: baru, kriteria }
  })

  /** Indeks baris kriteria yang dijana daripada objektif yang ditanda (padanan teks; jika diedit, ikut kedudukan baris). */
  const kriteriaBagi = (indeks: Set<number>) => {
    const obj = r.objektif.split('\n'), kri = r.kriteria.split('\n').map(l => l.trim())
    const hasil = new Set<number>()
    for (const i of indeks) {
      const sasaran = kriteriaDaripadaObjektif(obj[i] ?? '')
      let j = sasaran ? kri.indexOf(sasaran) : -1
      if (j < 0 && r.kriteria.trim() && i < kri.length) j = i
      if (j >= 0) hasil.add(j)
    }
    return hasil
  }
  /** Tanda objektif untuk dipadam turut menanda kriteria kejayaannya. */
  const tandaObjektif = (baru: Set<number>) => {
    const lama = kriteriaBagi(pilihObjektif), kini = kriteriaBagi(baru)
    setPilihKriteria(new Set([...[...pilihKriteria].filter(j => !lama.has(j)), ...kini]))
    setPilihObjektif(baru)
  }
  const padamObjektif = (indeks: Set<number>) => {
    const kri = new Set([...kriteriaBagi(indeks), ...pilihKriteria])
    setR(semasa => ({
      ...semasa,
      objektif: semasa.objektif.split('\n').filter((_, i) => !indeks.has(i)).join('\n'),
      kriteria: semasa.kriteria.split('\n').filter((_, j) => !kri.has(j)).join('\n'),
    }))
    setPilihObjektif(new Set()); setPilihKriteria(new Set())
  }

  /** Kurikulum RPT bagi RPH ini: SP slot ini (T1) atau pelajaran RPT minggu ini dibahagi antara slot kelas (T4). */
  function kurikulumSlot() {
    const pep = tarikhPeperiksaan(k.operasi.peperiksaan)
    const senarai = minggu ? slotMinggu(k, minggu) : []
    const ini = senarai.find(s => s.slot.id === r.slotId && s.tarikh === r.tarikh)
    if (ini && minggu) return kurikulumBagiSlot(senarai, ini, minggu, pep)
    if (minggu) return kurikulumRpt(r.tingkatan, minggu, pep)
  }

  /** Jana tanpa AI: kurikulum dan aktiviti daripada RPT (jika SP belum dipilih), elemen RPH dipilih mengikut kurikulum. */
  function janaTanpaAi() {
    setRalat('')
    if (!r.tingkatan) { setRalat('Pilih tingkatan (atau slot jadual) dahulu.'); return }
    setSebelumAi(r)
    if (khas) {
      // Hari tanpa PdP: tiada kurikulum atau elemen; topik dan aktiviti daripada nota minggu orientasi jika kosong.
      const nota = minggu?.jenis === 'orientasi' ? minggu.nota?.split('\n') ?? [] : []
      setR({ ...r, tempat: r.tempat || TEMPAT_LALAI, tajuk: r.tajuk || nota[0] || '', aktiviti: r.aktiviti || nota.slice(1).join(' '), ...elemenKosong() })
      k.maklum('Hari tanpa PdP: elemen RPH dikosongkan. Isi topik dan aktiviti untuk status Lengkap.')
      return
    }
    const kur = r.sp.trim() ? undefined : kurikulumSlot()
    const baru: Rph = { ...r, ...(kur ?? {}) }
    if (!baru.tempat.trim()) baru.tempat = TEMPAT_LALAI
    setR({ ...baru, ...elemenSesuai(baru, minggu?.minggu ?? 0) })
    if (baru.tingkatan !== '1') setPelNo(cariPelajaran(baru.tingkatan, baru.sk, baru.tajuk)?.no)
    if (!baru.sp.trim()) setRalat('Tiada SP dalam RPT bagi slot ini. Elemen sudah dipilih; pilih SP secara manual.')
    else k.maklum('RPH dijana berdasarkan RPT. Semak dan ubah jika perlu, kemudian simpan.')
  }

  /**
   * Jana satu RPH dengan AI (hanya apabila butang ditekan). Hibrid: bidang, topik, SK, SP dan objektif diambil
   * daripada RPT minggu ini (jika SP belum dipilih; pilihan manual dikekalkan). Gemini menyusun kriteria, aktiviti
   * (daripada senarai templat), elemen RPH, rujukan dan TP (daripada pilihan templat). Boleh dibatalkan atau diubah.
   */
  async function janaDenganAi() {
    setRalat('')
    if (!r.tingkatan) { setRalat('Pilih tingkatan (atau slot jadual) dahulu.'); return }
    let asas = r
    if (!r.sp.trim()) { const kur = kurikulumSlot(); if (kur) asas = { ...r, ...kur } }
    if (!asas.tempat.trim()) asas = { ...asas, tempat: TEMPAT_LALAI }
    if (!asas.sp.trim() || !asas.objektif.trim()) {
      setRalat(['1', '4'].includes(r.tingkatan) ? 'Tiada SP dalam RPT bagi slot ini (cuti, orientasi atau peperiksaan). Pilih SP secara manual dahulu.' : 'Tiada RPT bagi Tingkatan ' + r.tingkatan + '. Pilih pelajaran dan SP / objektif dahulu.')
      return
    }
    setJanaAi(true)
    try {
      const hasil = await k.akses('ai.jana', { data: dataAi(asas, minit ?? 0, aktivitiTemplat, pilihanTemplat) })
      if (!hasil.ai) throw new Error('Tiada hasil daripada AI.')
      setSebelumAi(r)
      setR(gunaHasilAi(asas, hasil.ai, pilihanTemplat))
      if (asas.tingkatan !== '1') setPelNo(cariPelajaran(asas.tingkatan, asas.sk, asas.tajuk)?.no)
      k.maklum('RPH dijana dengan AI berdasarkan RPT. Semak dan ubah jika perlu, kemudian simpan.')
    } catch (error) {
      setRalat(error instanceof Error ? error.message : 'Jana AI gagal.')
    } finally { setJanaAi(false) }
  }

  async function simpan(event: FormEvent) {
    event.preventDefault()
    setRalat('')
    if (r.status === 'Lengkap' && kurang.length) { setRalat('Belum boleh Lengkap. Isi dahulu: ' + kurang.map(m => medan[m]).join(', ') + '.'); return }
    setSibuk(true)
    try {
      await k.simpan(r)
      k.maklum('RPH disimpan dalam Arkib.')
      tutup()
    } catch (error) {
      setRalat(error instanceof Error ? error.message : 'RPH tidak dapat disimpan.')
    } finally { setSibuk(false) }
  }

  const teks = (kunci: Medan, baris = 3, lebar = true) => <Medan label={medan[kunci]} lebar={lebar}>
    <span className="medan-x"><textarea dir="auto" rows={baris} value={r[kunci]} maxLength={1500} onChange={e => ubah(kunci, e.target.value)} /><Kosongkan nilai={r[kunci]} label={medan[kunci]} kosongkan={() => ubah(kunci, '')} /></span></Medan>

  return <div className="lapisan" role="dialog" aria-modal="true" aria-labelledby="tajuk-borang">
    <form className="panel-borang" onSubmit={simpan}>
      <header className="kepala-borang">
        <div><h2 id="tajuk-borang">{r.id ? 'Edit RPH' : 'RPH baharu'}</h2>
          <p className="redup">{r.tarikh ? namaHari[hariDalamMinggu(r.tarikh)] + ' · ' : ''}{minggu ? 'Minggu ' + minggu.minggu : 'Luar takwim 2027'}{minit ? ' · ' + minit + ' minit' : ''}</p></div>
        <button type="button" className="btn-ikon" aria-label="Tutup" onClick={tutup}><X /></button>
      </header>

      <div className="isi-borang">
        <div className="bar-ai">
          <button type="button" className="btn-ai" disabled={janaAi} onClick={() => void janaDenganAi()}><Sparkles size={16} />{janaAi ? 'AI sedang menjana… (sehingga 2 minit)' : 'Jana RPH dengan AI'}</button>
          <button type="button" className="btn-garis kecil" disabled={janaAi} onClick={janaTanpaAi}><Wand2 size={15} />Jana daripada RPT</button>
          {sebelumAi && !janaAi && <button type="button" className="btn-garis kecil" onClick={() => { setR(sebelumAi); setSebelumAi(undefined) }}><Undo2 size={15} />Batal hasil jana</button>}
          <small className="redup">Jana daripada RPT (tanpa AI) mengisi kurikulum, aktiviti dan elemen yang sesuai dengan serta-merta. Jana RPH dengan AI: kurikulum daripada RPT, Gemini (free tier) menyusun kriteria, aktiviti, elemen, rujukan dan TP. SP yang sudah dipilih dikekalkan, dan semua medan boleh diubah selepas itu.</small>
        </div>
        <fieldset><legend>Maklumat kelas</legend>
          <div className="grid-medan">
            <Medan label="Tarikh"><input type="date" required value={r.tarikh} onChange={e => ubah('tarikh', e.target.value)} /></Medan>
            <Medan label="Minggu"><input inputMode="numeric" value={r.minggu} onChange={e => ubah('minggu', e.target.value)} /></Medan>
            {slotHari.length > 0 && <Medan label="Slot jadual"><select value={r.slotId ?? ''} onChange={e => {
              const s = slotHari.find(x => x.id === e.target.value)
              setR(s ? { ...r, slotId: s.id, kelas: s.kelas, tingkatan: s.tingkatan, mula: s.mula, tamat: s.tamat } : { ...r, slotId: undefined })
            }}><option value="">Isi secara manual</option>{slotHari.map(s => <option key={s.id} value={s.id}>{labelKelas(s.tingkatan, s.kelas)} · {s.mula}–{s.tamat}</option>)}</select></Medan>}
            <Medan label="Tingkatan"><select value={r.tingkatan} onChange={e => ubah('tingkatan', e.target.value)}><option value="">Pilih</option>{['1', '2', '3', '4', '5'].map(t => <option key={t}>{t}</option>)}</select></Medan>
            <Medan label="Kelas"><span className="medan-x"><input value={r.kelas} maxLength={100} onChange={e => ubah('kelas', e.target.value)} /><Kosongkan nilai={r.kelas} label="kelas" kosongkan={() => ubah('kelas', '')} /></span></Medan>
            <Medan label="Murid hadir (hadir \ jumlah)"><span className="medan-x"><input value={r.kehadiran} onChange={e => ubah('kehadiran', e.target.value)} placeholder="28 \ 30" /><Kosongkan nilai={r.kehadiran} label="kehadiran" kosongkan={() => ubah('kehadiran', '')} /></span></Medan>
            <Kumpulan label="Tempat"><span className="medan-x"><input dir="auto" aria-label="Tempat" placeholder="Pilih di bawah atau taip" value={r.tempat} onChange={e => ubah('tempat', e.target.value)} /><Kosongkan nilai={r.tempat} label="tempat" kosongkan={() => ubah('tempat', '')} /></span>
              <div className="pilihan-tempat">{tempat.map(t => <button type="button" key={t} dir="auto" className={r.tempat === t ? 'dipilih' : ''} aria-pressed={r.tempat === t} onClick={() => ubah('tempat', t)}>{t}</button>)}</div></Kumpulan>
            <Medan label="Masa mula"><input type="time" value={r.mula} onChange={e => ubah('mula', e.target.value)} /></Medan>
            <Medan label="Masa tamat"><input type="time" value={r.tamat} onChange={e => ubah('tamat', e.target.value)} /></Medan>
          </div>
        </fieldset>

        <fieldset><legend>Kurikulum</legend>
          {r.tingkatan === '1' ? <div className="pemilih-sp">
            <p className="redup">Pilih Standard Pembelajaran daripada RPT Pendidikan Islam Tingkatan 1 KP2027 (2027). SK, SP, objektif dan kriteria diisi secara automatik.</p>
            {spCadangan.length > 0 && <p className="cadangan">Minggu {minggu?.minggu}: {spCadangan.map(s => <button type="button" key={s.kod} className={'cip-sp' + (kodDipilih.has(s.kod) ? ' dipilih' : '')} onClick={() => pilihSpRpt(s, !kodDipilih.has(s.kod))}>{s.kod}</button>)}</p>}
            <details><summary>Semua SP Tingkatan 1 ({kodDipilih.size} dipilih)</summary>
              {[...new Set(semuaSp.map(s => s.bidangKod))].map(bk => <div key={bk} className="bidang-sp">
                <p dir="rtl"><b>{bk} {semuaSp.find(s => s.bidangKod === bk)?.bidang}</b></p>
                {semuaSp.filter(s => s.bidangKod === bk).map(s => <label key={s.kod} className="pilihan-sp" dir="rtl">
                  <input type="checkbox" checked={kodDipilih.has(s.kod)} onChange={e => pilihSpRpt(s, e.target.checked)} />{s.kod} {s.tajuk}</label>)}
              </div>)}
            </details>
          </div> : pelajaran ? <div className="pemilih-sp">
            <p className="redup">Pilih pelajaran daripada senarai dalam template RPH Tingkatan {r.tingkatan}. Bidang, topik dan SK diisi automatik. Tanda SP yang diajar: objektifnya ditanda sekali, dan objektif pembelajaran serta kriteria kejayaan diisi automatik. Objektif boleh juga ditanda sendiri.</p>
            <div className="grid-medan">
              <Medan label="Pelajaran (template)" lebar><select value={pel ? String(pel.no) : ''} onChange={e => pilihPelajaran(e.target.value)}>
                <option value="">Pilih pelajaran</option>
                {[...new Set(pelajaran.map(p => p.bidang))].map(b => <optgroup key={b} label={b}>
                  {pelajaran.filter(p => p.bidang === b).map(p => <option key={p.no} value={p.no}>{p.no}. {p.nama}{p.topik[0] && !p.topik[0].startsWith(p.nama) ? ' — ' + p.topik[0] : ''}</option>)}</optgroup>)}
              </select></Medan>
            </div>
            <p className="cadangan">Topik lain: {(topikLainTemplat[r.tingkatan] ?? []).map(x => <button type="button" key={x} className={'cip-sp' + (r.tajuk === x ? ' dipilih' : '')} onClick={() => setR({ ...r, tajuk: x })}>{x}</button>)}</p>
            {pel && pel.topik.length > 1 && <p className="cadangan">Unit: {pel.topik.map(x => <button type="button" key={x} dir="rtl" className={'cip-sp' + (r.tajuk === x ? ' dipilih' : '')} onClick={() => setR({ ...r, tajuk: x })}>{x}</button>)}</p>}
            {pel && <details open><summary>Standard Pembelajaran ({pel.sp.filter(sp => barisAda('sp', sp)).length}/{pel.sp.length} dipilih)</summary>
              {pel.sp.map(sp => <label key={sp} className="pilihan-sp" dir="rtl"><input type="checkbox" checked={barisAda('sp', sp)} onChange={e => togolSp(sp, e.target.checked)} />{sp}</label>)}
            </details>}
            {pel && <details open><summary>Objektif ({objektifPelajaran(pel).flatMap(g => g.item).filter(o => barisAda('objektif', o)).length} dipilih)</summary>
              {objektifPelajaran(pel).map(g => <div key={g.label} className="bidang-sp">
                <p><b>{g.label}</b></p>
                {g.item.map(o => <label key={o} className="pilihan-sp" dir="rtl"><input type="checkbox" checked={barisAda('objektif', o)} onChange={e => togolObjektif(o, e.target.checked)} />{o}</label>)}
              </div>)}
            </details>}
          </div> : <div className="pemilih-sp">
            <div className="grid-medan">
              <Medan label="Bidang (dokumen kurikulum)"><select value={bidangLatin.includes(r.bidang) ? r.bidang : ''} onChange={e => setR({ ...r, bidang: e.target.value, tajuk: '', sk: '', sp: '' })}>
                <option value="">Pilih bidang</option>{bidangLatin.map(b => <option key={b}>{b}</option>)}</select></Medan>
              {topik.length > 0 && <Medan label="Tajuk"><select value={standard ? topik.indexOf(standard) : ''} onChange={e => { const item = topik[Number(e.target.value)]; if (item) setR({ ...r, ...isiTajuk(item) }) }}>
                <option value="">Pilih tajuk</option>{topik.map((item, i) => <option key={i} value={i}>{item.tajuk} · {item.sk}</option>)}</select></Medan>}
            </div>
            {standard && <div>{standard.catatan && <p className="redup">{standard.catatan}</p>}{standard.sp.map(sp => <label key={sp} className="pilihan-sp" dir="rtl">
              <input type="checkbox" checked={r.sp.split('\n').includes(sp)} onChange={e => ubah('sp', pilihSp(r.sp, sp, e.target.checked))} />{sp}</label>)}</div>}
          </div>}
          <div className="grid-medan">
            <Medan label={medan.bidang}><span className="medan-x"><input dir="auto" list="senarai-bidang" value={r.bidang} onChange={e => ubah('bidang', e.target.value)} /><Kosongkan nilai={r.bidang} label="bidang" kosongkan={() => ubah('bidang', '')} /></span><datalist id="senarai-bidang">{pilihanTemplat.bidang.map(t => <option key={t} value={t} />)}</datalist></Medan>
            <Medan label={medan.tajuk} lebar><span className="medan-x"><input dir="auto" value={r.tajuk} onChange={e => ubah('tajuk', e.target.value)} /><Kosongkan nilai={r.tajuk} label="topik" kosongkan={() => ubah('tajuk', '')} /></span></Medan>
            {teks('sk', 2)}
            <Kumpulan label={medan.sp} lebar><SenaraiBaris label="SP" nilai={r.sp} ubah={v => ubah('sp', v)} /></Kumpulan>
          </div>
        </fieldset>

        <fieldset><legend>Kandungan pengajaran</legend>
          <p className="redup">Satu baris = satu item dalam jadual RPH. Tanda kotak untuk memadam beberapa item sekali gus, atau tekan × untuk padam satu. Menanda objektif turut menanda kriteria kejayaannya.</p>
          <div className="grid-medan">
            <Kumpulan label={medan.objektif} lebar><SenaraiBaris label="Objektif" nilai={r.objektif} ubah={ubahObjektif} pilihan={pilihObjektif} setPilihan={tandaObjektif} padamDipilih={padamObjektif} /></Kumpulan>
            <Kumpulan label={medan.kriteria} lebar>
              <SenaraiBaris label="Kriteria" nilai={r.kriteria} ubah={v => ubah('kriteria', v)} pilihan={pilihKriteria} setPilihan={setPilihKriteria} />
              <button type="button" className="btn-tambah-baris" disabled={!r.objektif.trim()} onClick={() => ubah('kriteria', r.objektif.split('\n').map(kriteriaDaripadaObjektif).filter(Boolean).join('\n'))}>Jana semula kriteria daripada objektif</button>
            </Kumpulan>
            <Kumpulan label={medan.aktiviti} lebar>
              <SenaraiBaris label="Aktiviti" nilai={r.aktiviti} ubah={v => ubah('aktiviti', v)} />
              <details className="tick-aktiviti"><summary>Tanda aktiviti daripada senarai template ({aktivitiTemplat.flatMap(g => g.item).filter(i => barisAda('aktiviti', bersihAkt(i))).length} ditanda)</summary>
                {aktivitiTemplat.map(g => <div key={g.tajuk} className="bidang-sp">
                  <p><b>{g.tajuk}</b></p>
                  {g.item.filter(i => bersihAkt(i) && !/:\s*$/.test(i)).map(i => <label key={i} className="pilihan-sp" dir="rtl">
                    <input type="checkbox" checked={barisAda('aktiviti', bersihAkt(i))} onChange={e => ubah('aktiviti', pilihSp(r.aktiviti, bersihAkt(i), e.target.checked))} />{bersihAkt(i)}</label>)}
                </div>)}
              </details>
            </Kumpulan>
          </div>
        </fieldset>

        <fieldset><legend>Elemen RPH</legend>
          <div className="grid-medan">
            {(['peta', 'aras', 'kbat', 'pentaksiran', 'pak21', 'emk', 'bbm', 'nilai', 'rujukan'] as Medan[]).map(kunci =>
              <Kumpulan key={kunci} label={medan[kunci]}><ChipPilihan label={medan[kunci]} nilai={r[kunci]} ubah={v => ubah(kunci, v)} pilihan={pilihanTemplat[kunci] ?? []} /></Kumpulan>)}
            <Medan label={medan.tp}><div className="segmen">{['1', '2', '3', '4', '5', '6'].map(tp => <button type="button" key={tp} className={r.tp === tp ? 'aktif' : ''} onClick={() => ubah('tp', r.tp === tp ? '' : tp)}>{tp}</button>)}</div></Medan>
            <Medan label={medan.refleksi} lebar>
              <select className="tambah-baris" value="" onChange={e => { const v = e.target.value; if (v) ubah('refleksi', r.refleksi.trim() ? r.refleksi.trim() + '\n' + v : v) }}>
                <option value="">＋ Permulaan refleksi daripada template</option>{pilihanTemplat.refleksi.map(p => <option key={p}>{p}</option>)}</select>
              <span className="medan-x"><textarea dir="auto" rows={3} value={r.refleksi} maxLength={1500} onChange={e => ubah('refleksi', e.target.value)} /><Kosongkan nilai={r.refleksi} label="refleksi" kosongkan={() => ubah('refleksi', '')} /></span>
            </Medan>
          </div>
        </fieldset>
      </div>

      <footer className="kaki-borang">
        {ralat ? <p role="alert">{ralat}</p> : r.status === 'Lengkap' && kurang.length > 0 && <p className="belum-isi">Belum diisi: {kurang.map(m => medan[m]).join(', ')}</p>}
        {khas && <p className="nota-khas">Hari tanpa PdP (orientasi / peperiksaan / program): bidang, SK, SP, objektif, kriteria dan elemen RPH tidak wajib. Topik dan aktiviti sahaja untuk Lengkap.</p>}
        <label className="status-borang">Status<select value={r.status} onChange={e => setR({ ...r, status: e.target.value as Status })}><option>Draf</option><option>Belum lengkap</option><option>Lengkap</option></select></label>
        <button type="button" className="btn-garis" onClick={() => k.pratonton({ ...r })}><Eye size={16} />Pratonton</button>
        <button className="btn-utama" disabled={sibuk}><Save size={16} />{sibuk ? 'Menyimpan…' : 'Simpan RPH'}</button>
      </footer>
    </form>
  </div>
}
