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

test('RPT Tingkatan 4: minggu peperiksaan cadangan (17, 38) dilangkau dan aktiviti lengkap', () => {
  const b = barisRptT4(tarikhPeperiksaan())
  const minggu = b.filter(x => x.pelajaran.length).map(x => x.w.minggu)
  assert.equal(minggu.length, 39)
  for (const m of [1, 6, 17, 19, 38]) assert.ok(!minggu.includes(m), 'minggu ' + m)
  assert.deepEqual(b.find(x => x.w.minggu === 17).peperiksaan.map(p => p.kod), ['UPSA'])
  assert.equal(minggu.at(-1), 44)
  assert.ok(!b.some(x => x.lebihan))
  const quran = b[1].pelajaran[0]
  const a = cadanganAktiviti(quran, 1, pelajaranSk(quran.sk))
  assert.deepEqual(a.map(x => x.peringkat), ['Induksi', 'Langkah 1', 'Langkah 2', 'PAK21', 'Penutup'])
  assert.ok(a.every(x => x.teks))
})

test('RPT Tingkatan 4 berganjak apabila tarikh peperiksaan berubah', () => {
  const asal = barisRptT4(tarikhPeperiksaan())
  // UPSA dianjak ke minggu 18 (10-14 Mei); peperiksaan sehari pun mengira seminggu
  const baru = barisRptT4(tarikhPeperiksaan([{ id: 'u', kod: 'UPSA', mula: '2027-05-12', tamat: '2027-05-12' }]))
  const di = (b, m) => b.find(x => x.w.minggu === m)
  assert.equal(di(baru, 18).pelajaran.length, 0)
  assert.deepEqual(di(baru, 17).pelajaran, di(asal, 18).pelajaran)
  assert.deepEqual(di(baru, 20).pelajaran, di(asal, 20).pelajaran)
  // UASA dua minggu: pelajaran terakhir digabung pada minggu PdP terakhir
  const panjang = barisRptT4(tarikhPeperiksaan([{ id: 'a', kod: 'UASA', mula: '2027-10-18', tamat: '2027-10-29' }]))
  assert.equal(di(panjang, 39).pelajaran.length, 0)
  assert.ok(di(panjang, 44).lebihan)
  assert.equal(di(panjang, 44).pelajaran.length, 4)
})

test('RPT Tingkatan 1 berganjak ikut tarikh peperiksaan', async () => {
  const { agihanSpT1, tarikhPeperiksaan: tp, senaraiMinggu } = await import('../src/minggu.ts')
  const asal = agihanSpT1(tp())
  // tarikh cadangan: sama seperti RPT asal
  for (const w of senaraiMinggu) assert.deepEqual(asal.get(w.minggu) ?? [], w.sp ?? [])
  const baru = agihanSpT1(tp([{ id: 'u', kod: 'UPSA', mula: '2027-05-12', tamat: '2027-05-12' }]))
  assert.equal(baru.get(18), undefined)
  assert.deepEqual(baru.get(17), senaraiMinggu.find(w => w.minggu === 18).sp)
  assert.deepEqual(baru.get(20), senaraiMinggu.find(w => w.minggu === 20).sp)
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
