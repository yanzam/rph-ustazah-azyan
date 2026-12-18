import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const baris = runInNewContext(
  readFileSync(new URL('../backend/Kpm2027.gs', import.meta.url), 'utf8') + '\nbarisKpm2027B_',
)
test('menjana minggu 1 hingga 44 dan membezakan penggal daripada cuti', () => {
  const data = new Map(baris('Johor').map(row => [row.tarikh, row]))
  assert.equal(data.get('2027-01-04').minggu, 1)
  assert.equal(data.get('2027-03-08').minggu, null)
  assert.equal(data.get('2027-03-15').minggu, 10)
  assert.equal(data.get('2027-06-07').minggu, 20)
  assert.equal(data.get('2027-09-06').minggu, 32)
  assert.equal(data.get('2027-12-03').minggu, 44)
  assert.equal(data.get('2027-12-31').sekolah, false)
})
test('menggunakan pengecualian Deepavali untuk Sarawak', () => {
  const jo = new Map(baris('Johor').map(row => [row.tarikh, row]))
  const sw = new Map(baris('Sarawak').map(row => [row.tarikh, row]))
  assert.equal(jo.get('2027-10-27').sekolah, false)
  assert.equal(sw.get('2027-10-27').sekolah, true)
  assert.equal(sw.get('2027-10-28').sekolah, false)
  assert.equal(sw.get('2027-10-29').sekolah, true)
})
