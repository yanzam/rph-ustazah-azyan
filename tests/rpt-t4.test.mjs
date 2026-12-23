import test from 'node:test'
import assert from 'node:assert/strict'
import { rptT4 } from '../src/rptT4.ts'
import { barisRptT4, cadanganAktiviti, pelajaranSk, teksSp } from '../src/rptAktiviti.ts'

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

test('RPT Tingkatan 4 dipadankan dengan minggu aplikasi dan aktiviti lengkap', () => {
  assert.equal(barisRptT4.filter(b => b.pelajaran.length).length, 39)
  const quran = barisRptT4[1].pelajaran[0]
  const a = cadanganAktiviti(quran, 1, pelajaranSk(quran.sk))
  assert.deepEqual(a.map(x => x.peringkat), ['Induksi', 'Langkah 1', 'Langkah 2', 'PAK21', 'Penutup'])
  assert.ok(a.every(x => x.teks))
})
