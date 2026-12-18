import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { randomUUID } from 'node:crypto'

const code = readFileSync(new URL('../backend/Operasi.gs', import.meta.url), 'utf8')
function setup() {
  const tables = Object.fromEntries(
    ['Senarai_Kelas', 'Senarai_Tempat', 'Jadual_Waktu', 'Sejarah_Perubahan_Jadual'].map(name => [name, [[]]]),
  )
  const api = runInNewContext(code + '\nurusOperasiRph_', {
    Utilities: { getUuid: randomUUID },
    SpreadsheetApp: {
      openById: () => ({
        insertSheet(name) { tables[name] = [[]]; return this.getSheetByName(name) },
        getSheetByName: name => {
          const table = tables[name]
          return table && {
            getLastRow: () => table.length,
            getRange: (row, column, count, width) => ({
              getValues: () => table.slice(row - 1, row - 1 + count).map(line => width ? line.slice(column - 1, column - 1 + width) : line),
              setValues: values => table.splice(row - 1, values.length, ...values),
            }),
            appendRow: values => table.push(values),
            deleteRow: row => table.splice(row - 1, 1),
          }
        },
      }),
      flush() {},
    },
  })
  const call = (action, fields) => api({ action, ...fields }, { getProperty: () => 'ujian' })
  return { call, tables }
}
test('kelas dan tempat boleh ditambah, diedit dan dipadam melalui helaian tetapan', () => {
  const { call } = setup()
  for (const [jenis, nama] of [['kelas','KAB'],['tempat','Surau']]) {
    const item = { nama, tingkatan: '1' }
    const created = call('operasi.simpan', { jenis, item })
    assert.ok(created.ok)
    assert.ok(call('operasi.simpan', { jenis, item }).error)
    assert.ok(call('operasi.simpan', { jenis, id: created.id, item: { ...item, nama: 'Baharu' } }).ok)
    assert.equal(call('operasi.senarai').operasi[jenis][0].nama, 'Baharu')
    assert.ok(call('operasi.padam', { jenis, id: created.id }).ok)
    assert.equal(call('operasi.senarai').operasi[jenis].length, 0)
  }
})
test('jadual membenarkan dua slot bersambung, menolak pertindihan dan merekod sejarah', () => {
  const { call, tables } = setup()
  const kelasId = call('operasi.simpan', { jenis: 'kelas', item: { nama: 'KAB', tingkatan: '1' } }).id
  const jenis = 'jadual'
  const item = { kelasId, hari: 1, mula: '07:30', tamat: '08:30' }
  const slot = call('operasi.simpan', { jenis, item })
  assert.ok(slot.ok)
  const kedua = call('operasi.simpan', { jenis, item: { ...item, mula: '08:30', tamat: '09:30' } })
  assert.ok(kedua.ok)
  assert.match(call('operasi.simpan', { jenis, id: kedua.id, item: { ...item, mula: '08:00', tamat: '09:30' } }).error, /bertindih/)
  assert.match(call('operasi.padam', { jenis: 'kelas', id: kelasId }).error, /masih digunakan/)
  assert.ok(call('operasi.simpan', { jenis, id: kedua.id, item: { ...item, hari: 2 } }).ok)
  assert.ok(call('operasi.padam', { jenis, id: slot.id }).ok)
  const sejarah = tables.Sejarah_Perubahan_Jadual.slice(1).map(row => JSON.parse(row[1]))
  assert.equal(sejarah.length, 4)
  assert.equal(sejarah[2].sebelum.hari, 1)
  assert.equal(sejarah[2].selepas.hari, 2)
  assert.equal(sejarah[3].selepas, null)
})

test('tarikh UPSA dan UASA disimpan dalam helaian baharu dan disahkan', () => {
  const { call, tables } = setup()
  assert.equal(tables.Tarikh_Peperiksaan, undefined)
  assert.equal(call('operasi.senarai').operasi.peperiksaan.length, 0)
  assert.ok(tables.Tarikh_Peperiksaan, 'helaian dicipta automatik')
  const jenis = 'peperiksaan'
  const upsa = call('operasi.simpan', { jenis, item: { kod: 'UPSA', mula: '2027-05-10', tamat: '2027-05-14' } })
  assert.ok(upsa.ok)
  assert.match(call('operasi.simpan', { jenis, item: { kod: 'UPSA', mula: '2027-05-10', tamat: '2027-05-14' } }).error, /sudah ditetapkan/)
  assert.match(call('operasi.simpan', { jenis, item: { kod: 'UASA', mula: '2027-10-22', tamat: '2027-10-18' } }).error, /selepas/)
  assert.match(call('operasi.simpan', { jenis, item: { kod: 'UASA', mula: '2027-02-30', tamat: '2027-03-02' } }).error, /sah/)
  assert.match(call('operasi.simpan', { jenis, item: { kod: 'PAT', mula: '2027-10-18', tamat: '2027-10-22' } }).error, /tidak sah/)
  assert.ok(call('operasi.simpan', { jenis, id: upsa.id, item: { kod: 'UPSA', mula: '2027-05-11', tamat: '2027-05-13' } }).ok)
  assert.equal(JSON.stringify(call('operasi.senarai').operasi.peperiksaan.map(p => [p.kod, p.mula, p.tamat])), JSON.stringify([['UPSA', '2027-05-11', '2027-05-13']]))
  assert.ok(call('operasi.padam', { jenis, id: upsa.id }).ok)
  assert.equal(call('operasi.senarai').operasi.peperiksaan.length, 0)
})
