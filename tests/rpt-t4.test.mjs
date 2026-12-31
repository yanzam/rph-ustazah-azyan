import test from 'node:test'
import assert from 'node:assert/strict'
import { rptT4 } from '../src/rptT4.ts'
import { barisRptT4, cadanganAktiviti, pelajaranSk, teksSp } from '../src/rptAktiviti.ts'
import { tarikhPeperiksaan } from '../src/minggu.ts'

test('RPT Tingkatan 4: 39 minggu PdP dengan dua pelajaran setiap minggu', () => {
  const pdp = rptT4.filter(m => m.pelajaran.length)
  assert.equal(pdp.length, 39)
  assert.ok(pdp.every(m => m.pelajaran.length === 2 && m.pelajaran.every(p => p.sp.length)))
})

test('RPT Tingkatan 4: setiap SK dan SP ada teks daripada templat RPH (kecuali 6.18.2)', () => {
  for (const m of rptT4) for (const p of m.pelajaran) {
    const t = pelajaranSk(p.sk)
    assert.ok(t, 'SK ' + p.sk)
    for (const s of p.sp) if (s !== '6.18.2') assert.ok(teksSp(t, s), 'SP ' + s)
  }
})

test('RPT Tingkatan 4: semua pelajaran kekal, minggu pentaksiran sekolah dilangkau', () => {
  const b = barisRptT4(tarikhPeperiksaan())
  const minggu = b.filter(x => x.pelajaran.length).map(x => x.w.minggu)
  assert.equal(minggu.length, 36)
  for (const m of [1, 6, 16, 17, 18, 19, 38, 39]) assert.ok(!minggu.includes(m), 'minggu ' + m)
  assert.deepEqual(b.find(x => x.w.minggu === 17).peperiksaan.map(p => p.kod), ['UPSA'])
  assert.deepEqual(b.flatMap(x => x.pelajaran), rptT4.flatMap(x => x.pelajaran))
  assert.ok(b.some(x => x.lebihan))
  assert.ok(b.every(x => x.pelajaran.length <= 4))
  const quran = b[1].pelajaran[0]
  const a = cadanganAktiviti(quran, 1, pelajaranSk(quran.sk))
  assert.deepEqual([...new Set(a.map(x => x.peringkat))], ['Induksi', 'Langkah 1', 'Langkah 2', 'Penutup'])
  assert.ok(a.every(x => x.teks))
})

test('RPT Tingkatan 4 berganjak apabila tarikh peperiksaan berubah', () => {
  const baru = barisRptT4(tarikhPeperiksaan([{ id: 'u', kod: 'UPSA', mula: '2027-05-12', tamat: '2027-05-12' }]))
  const di = m => baru.find(x => x.w.minggu === m)
  assert.equal(di(18).pelajaran.length, 0)
  assert.ok(di(16).pelajaran.length && di(17).pelajaran.length)
  assert.deepEqual(baru.flatMap(x => x.pelajaran), rptT4.flatMap(x => x.pelajaran))
})

test('RPT Tingkatan 1: semua SP asal kekal dan agihan berganjak ikut peperiksaan', async () => {
  const { agihanSpT1, nilaiSivikT1, tarikhPeperiksaan: tp } = await import('../src/minggu.ts')
  const { rptT1 } = await import('../src/rptT1.ts')
  const { spRpt } = await import('../src/rpt2027.ts')
  assert.equal(rptT1.length, 39)
  for (const w of rptT1) assert.ok(w.sp.every(k => spRpt[k]))
  const asal = agihanSpT1(tp())
  for (const m of [1, 6, 16, 17, 18, 19, 38, 39]) assert.equal(asal.get(m), undefined, 'minggu ' + m)
  assert.deepEqual(asal.get(2), ['1.1.1', '2.1.1', '7.1.1'])
  assert.equal(nilaiSivikT1(tp()).get(2), 'BERTANGGUNGJAWAB')
  assert.deepEqual(new Set([...asal.values()].flat()), new Set(rptT1.flatMap(x => x.sp)))
  const baru = agihanSpT1(tp([{ id: 'u', kod: 'UPSA', mula: '2027-05-12', tamat: '2027-05-12' }]))
  assert.equal(baru.get(18), undefined)
  assert.ok(baru.get(16)?.length && baru.get(17)?.length)
  assert.deepEqual(new Set([...baru.values()].flat()), new Set(rptT1.flatMap(x => x.sp)))
})

test('RPT bercetak: lajur lengkap bagi T1 dan T4', async () => {
  const { rptTingkatan } = await import('../src/rptAktiviti.ts')
  for (const t of ['1', '4']) {
    const b = rptTingkatan(t, tarikhPeperiksaan())
    const p = b.flatMap(x => x.pelajaran)
    assert.ok(p.length > 30)
    assert.ok(p.every(x => x.tajuk.length && x.sk && x.sp.length && x.objektif.length > 1 && x.aktiviti.length >= 3), 'T' + t)
    assert.ok(b.filter(x => !x.pelajaran.length).every(x => x.label), 'label T' + t)
  }
})

test('Cuti umum Johor dalam takwim dan hari persekolahan', async () => {
  const { cutiUmumMinggu, hariSekolahSetahun, senaraiMinggu, senaraiPeristiwa } = await import('../src/minggu.ts')
  const w = n => senaraiMinggu.find(m => m.minggu === n)
  assert.deepEqual(cutiUmumMinggu(w(3)).map(c => c.nama), ['HARI THAIPUSAM'])
  assert.deepEqual(cutiUmumMinggu(w(11)).map(c => c.tarikh), ['2027-03-23'])
  assert.deepEqual(cutiUmumMinggu(w(20)).map(c => c.tarikh), ['2027-06-07', '2027-06-08'])
  assert.deepEqual(cutiUmumMinggu(w(8)), [])
  assert.equal(cutiUmumMinggu(w(25))[0].tarikh, '2027-07-12')
  const hari = hariSekolahSetahun()
  for (const t of ['2027-01-22', '2027-03-23', '2027-06-07', '2027-06-08']) assert.ok(!hari.includes(t), t)
  assert.ok(senaraiPeristiwa().some(p => p.tajuk === 'HARI KEPUTERAAN SULTAN JOHOR' && p.tarikh === '23 Mac (Selasa)'))
})
