import test from 'node:test'
import assert from 'node:assert/strict'
import { belumLengkap, bertindih, slotPadaTarikh, tempoh } from '../src/jadual.ts'

const tarikh = '2027-01-11'
const pertama = { id: 'a', hari: 1, kelas: '1 A', mula: '07:30', tamat: '08:30' }
const kedua = { id: 'b', hari: 1, kelas: '1 A', mula: '08:30', tamat: '09:20' }

test('mengira tempoh dan menolak masa yang tidak sah', () => {
  assert.equal(tempoh(pertama.mula, pertama.tamat), 60)
  assert.equal(tempoh('08:30', '08:29'), null)
  assert.equal(tempoh('25:00', '26:00'), null)
})

test('mengesan pertindihan dan membenarkan slot bersambung', () => {
  assert.deepEqual(bertindih(kedua, [pertama, kedua]), [])
  assert.deepEqual(bertindih({ ...kedua, mula: '08:29' }, [pertama, kedua]), [pertama])
})

test('menyusun slot mengikut masa dan menolak tarikh yang tidak wujud', () => {
  assert.deepEqual(slotPadaTarikh(tarikh, [kedua, pertama]), [pertama, kedua])
  assert.deepEqual(slotPadaTarikh('2027-02-30', [pertama]), [])
})

test('membezakan dua slot kelas yang sama dan mengabaikan hari cuti', () => {
  const jadual = [pertama, kedua]
  const rekod = [
    { tarikh, slotId: pertama.id, status: 'Lengkap' },
    { tarikh, slotId: kedua.id, status: 'Draf' },
  ]
  assert.deepEqual(belumLengkap(tarikh, jadual, [{ tarikh, minggu: 1, sekolah: true }], rekod), [kedua])
  assert.deepEqual(belumLengkap(tarikh, jadual, [{ tarikh, minggu: 1, sekolah: false }], rekod), [])
  assert.deepEqual(belumLengkap(tarikh, jadual, [], rekod), [])
})
