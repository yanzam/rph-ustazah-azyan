import test from 'node:test'
import assert from 'node:assert/strict'
import { jenisMinggu, peperiksaanPada, senaraiMinggu, senaraiPeristiwa, tarikhPeperiksaan } from '../src/minggu.ts'
import { janaRph } from '../src/jana.ts'

const minggu = n => senaraiMinggu.find(m => m.minggu === n)
const slot = { id: 's', hari: 1, mula: '08:00', tamat: '09:00', kelas: '1 Arif', tingkatan: '1', murid: 30 }

test('tanpa tetapan, tarikh UPSA dan UASA ikut takwim sekolah', () => {
  const p = tarikhPeperiksaan()
  assert.deepEqual(p.map(x => [x.kod, x.mula, x.tamat, x.lalai]), [['UPSA', '2027-04-26', '2027-05-14', true], ['UASA', '2027-10-18', '2027-10-29', true]])
  assert.equal(jenisMinggu(minggu(17), p), 'ujian')
})

test('tarikh yang ditetapkan menggantikan cadangan RPT di Jana dan Takwim', () => {
  const p = tarikhPeperiksaan([{ id: 'a', kod: 'UPSA', mula: '2027-05-11', tamat: '2027-05-13' }])
  assert.equal(p[0].lalai, false)
  assert.equal(jenisMinggu(minggu(17), p), 'pdp', 'minggu UPSA asal kini PdP')
  assert.equal(jenisMinggu(minggu(18), p), 'ujian')
  assert.equal(peperiksaanPada('2027-05-10', p), undefined)
  assert.equal(peperiksaanPada('2027-05-12', p)?.kod, 'UPSA')
  const upsa = senaraiPeristiwa(p).find(e => e.jenis === 'ujian')
  assert.equal(upsa.rujukan, '2027-05-11')
  const rujukan = senaraiPeristiwa(p).map(e => e.rujukan)
  assert.deepEqual(rujukan, [...rujukan].sort())
})

test('RPH pada tarikh peperiksaan diisi dengan aktiviti peperiksaan; hari lain kosong', () => {
  const p = tarikhPeperiksaan([{ id: 'a', kod: 'UPSA', mula: '2027-05-11', tamat: '2027-05-13' }])
  const ujian = janaRph(slot, minggu(18), '2027-05-11', 'x', 28, peperiksaanPada('2027-05-11', p))
  assert.match(ujian.tajuk, /UPSA/)
  assert.ok(ujian.aktiviti.includes('مڠاوس'))
  const biasa = janaRph(slot, minggu(17), '2027-05-03', 'x', 28, peperiksaanPada('2027-05-03', p))
  assert.equal(biasa.tajuk, '')
  assert.equal(biasa.aktiviti, '')
})
