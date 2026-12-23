import test from 'node:test'
import assert from 'node:assert/strict'
import { janaRph } from '../src/jana.ts'
import { elemenSesuai, medanElemen } from '../src/elemenRph.ts'
import { kurikulumRpt } from '../src/rphRpt.ts'
import { pilihanTemplat } from '../src/pilihanTemplat.ts'
import { senaraiMinggu, tarikhPeperiksaan } from '../src/minggu.ts'

const pep = tarikhPeperiksaan()
const w = n => senaraiMinggu.find(m => m.minggu === n)
const slot4 = { id: 's1', hari: 1, mula: '08:00', tamat: '09:00', kelas: '4 B', tingkatan: '4', murid: 30 }
const slot1 = { ...slot4, id: 's2', kelas: '1 C', tingkatan: '1' }

test('Jana tanpa AI: kurikulum dan aktiviti daripada RPT, elemen daripada pilihan templat', () => {
  for (const [slot, n] of [[slot4, 3], [slot1, 2], [slot4, 10], [slot1, 12]]) {
    const r = janaRph(slot, w(n), w(n).mula, 'x', 28, undefined, kurikulumRpt(slot.tingkatan, w(n), pep))
    assert.ok(r.sp && r.objektif && r.kriteria && r.aktiviti.split('\n').length >= 4, 'kurikulum minggu ' + n)
    for (const m of medanElemen.filter(m => m !== 'tp')) {
      assert.ok(r[m], m + ' diisi')
      for (const v of r[m].split('، ')) assert.ok(pilihanTemplat[m].includes(v), m + ': ' + v + ' daripada templat')
    }
    assert.match(r.tp, /^[2-6]$/)
    assert.equal(r.status, 'Lengkap')
  }
})

test('Rangka sebelum jana: elemen RPH kosong', () => {
  const r = janaRph(slot4, w(3), w(3).mula, 'x', 28, undefined, undefined, false)
  for (const m of medanElemen) assert.equal(r[m], '', m)
  assert.equal(r.kelas, '4 B')
})

test('elemenSesuai: aras, peta dan nilai ikut objektif dan bidang', () => {
  const e = elemenSesuai({ bidang: 'القرءان', tajuk: 'حکوم تجويد', sk: '', sp: '1.28.1', objektif: 'منجلسكن مقصود مد صلة', aktiviti: 'ݢورو منرڠكن تاجوق2 كچيل بربنتوكن سكرين LCD' })
  assert.equal(e.aras, 'مماهمي')
  assert.equal(e.peta, 'بوءيه')
  assert.ok(e.nilai.includes('ڤڠوروسن سڤريتوال'))
  assert.ok(e.bbm.includes('ايل-سي-دي ڤروجيکتر (LCD)'))
  const f = elemenSesuai({ bidang: 'اخلاق', tajuk: '', sk: '', sp: '', objektif: 'ممبنديڠكن ادب', aktiviti: 'موريد دبهاݢيكن كڤد 4 \\ 6 كمڤولن' })
  assert.equal(f.peta, 'بوءيه برݢندا')
  assert.ok(f.pak21.includes('كرجا سڤاسوقن'))
})

test('Hari tanpa PdP (orientasi / program): elemen kosong dan status Lengkap', () => {
  const orientasi = senaraiMinggu.find(m => m.jenis === 'orientasi')
  const r = janaRph(slot4, orientasi, orientasi.mula, 'x', 28)
  for (const m of medanElemen) assert.equal(r[m], '', m)
  assert.equal(r.status, 'Lengkap')
  const p = janaRph(slot4, w(3), w(3).mula, 'x', 28, undefined, kurikulumRpt('4', w(3), pep), true, { nama: 'HARI SUKAN' })
  assert.equal(p.tajuk, 'HARI SUKAN')
  for (const m of medanElemen) assert.equal(p[m], '', m)
  assert.equal(p.status, 'Lengkap')
})

test('Hari cuti: elemen dan kurikulum kosong', () => {
  const m = senaraiMinggu.find(x => x.jenis !== 'cuti' && x.minggu === 3)
  const r = janaRph(slot4, m, '2027-01-22', 'x', 28, undefined, kurikulumRpt('4', m, pep))
  for (const k of medanElemen) assert.equal(r[k], '', k)
  assert.equal(r.sp, '')
})
