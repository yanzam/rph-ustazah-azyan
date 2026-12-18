import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { randomUUID } from 'node:crypto'

const script = readFileSync(new URL('../backend/Rekod.gs', import.meta.url), 'utf8')
const keys = ['tarikh','minggu','tingkatan','kelas','mula','tamat','kehadiran','tempat','bidang','tajuk','sk','sp','objektif','kriteria','aktiviti','aras','pentaksiran','kbat','pak21','emk','nilai','bbm','rujukan','tp','refleksi']
function setup() {
  const rows = []
  const sheet = {
    getLastRow: () => rows.length + 1,
    getRange: (row, col, count) => ({
      getValues: () => rows.slice(row - 2, row - 2 + count),
      setValues: values => { rows[row - 2] = values[0] },
    }),
    appendRow: row => rows.push(row),
    deleteRow: row => rows.splice(row - 2, 1),
  }
  const store = { getProperty: () => 'helaian-ujian' }
  const handler = runInNewContext(script + '\nurusRekod_', {
    Utilities: { getUuid: randomUUID },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }), flush() {} },
  })
  return (action, data = {}) => handler({ ...data, action }, store)
}

const draf = {
  ...Object.fromEntries(keys.map(key => [key, ''])),
  tarikh: '2027-02-01', tingkatan: '1', kelas: 'KAB', status: 'Draf', tajuk: 'RPH ujian',
}

test('simpan draf, salin dengan ID baharu, edit dan padam tanpa menukar sumber', () => {
  const call = setup()
  const asal = call('rph.simpan', { rekod: draf })
  const salinan = call('rph.simpan', { rekod: { ...draf, tarikh: '2027-02-02' } })
  assert.notEqual(asal.id, salinan.id)
  assert.equal(call('rph.senarai').rekod.length, 2)
  const edit = call('rph.simpan', { ...salinan, rekod: { ...draf, tajuk: 'Diubah' } })
  assert.equal(edit.id, salinan.id)
  assert.equal(call('rph.senarai').rekod[0].tajuk, draf.tajuk)
  assert.equal(call('rph.padam', edit).ok, true)
  assert.equal(call('rph.senarai').rekod[0].id, asal.id)
})

test('tolak tarikh atau masa tidak sah, RPH lengkap tanpa kandungan, dan versi lapuk', () => {
  const call = setup()
  for (const changes of [{ tarikh: '2027-02-30' }, { mula: '09:00', tamat: '08:00' }, { status: 'Lengkap' }]) {
    assert.ok(call('rph.simpan', { rekod: { ...draf, ...changes } }).error)
  }
  const asal = call('rph.simpan', { rekod: draf })
  assert.ok(call('rph.padam', { ...asal, versi: '' }).error)
  assert.equal(call('rph.senarai').rekod.length, 1)
})
