import test from 'node:test'
import assert from 'node:assert/strict'
import { cutiPenggalPada, mingguBagiTarikh, mingguSemasa, hariSekolahSetahun, tarikhPeperiksaan, senaraiPeristiwa, peperiksaanPada, jenisMinggu, senaraiMinggu } from '../src/minggu.ts'
import { aktivitiDalamJulat } from '../src/takwimSekolah2027.ts'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

test('cuti penggal tidak ada nombor minggu; minggu selepas cuti tepat', () => {
  for (const t of ['2027-01-03','2027-03-06','2027-03-14','2027-05-22','2027-06-06','2027-08-28','2027-09-05','2027-12-04','2027-12-31']) {
    assert.ok(cutiPenggalPada(t), t)
    assert.equal(mingguBagiTarikh(t), undefined, t)
  }
  assert.equal(senaraiMinggu.length,44)
  assert.equal(mingguSemasa('2027-03-06').minggu,10)
  assert.equal(mingguBagiTarikh('2027-06-07').minggu,20)
})

test('aktiviti sekolah tidak mengubah kelas semua tingkatan; pentaksiran UPSA/UASA mengikut foto', () => {
  const pep = tarikhPeperiksaan()
  assert.equal(peperiksaanPada('2027-04-26',pep)?.kod,'UPSA')
  assert.equal(peperiksaanPada('2027-05-14',pep)?.kod,'UPSA')
  assert.equal(peperiksaanPada('2027-10-29',pep)?.kod,'UASA')
  assert.equal(peperiksaanPada('2027-08-02',pep),undefined)
  assert.ok(aktivitiDalamJulat('2027-08-02').some(a => a.nama.includes('Percubaan SPM')))
  assert.ok(aktivitiDalamJulat('2027-12-15').some(a => a.nama.includes('PEP.')))
  assert.equal(jenisMinggu(mingguBagiTarikh('2027-08-02'),pep),'pdp')
  assert.ok(senaraiPeristiwa(pep).some(e => e.rujukan === '2027-12-04' && e.jenis === 'cuti'))
})

test('hari sekolah frontend sama dengan backend bagi Johor', () => {
  const back = runInNewContext(readFileSync(new URL('../backend/Kpm2027.gs',import.meta.url),'utf8')+'\nbarisKpm2027B_')
  assert.deepEqual(hariSekolahSetahun(), Array.from(back('Johor').filter(r => r.sekolah),r => r.tarikh))
})
