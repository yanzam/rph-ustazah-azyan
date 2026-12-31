import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

function pengimport(file, fn) {
  const rows = [['id', 'data', 'dikemasKini']]
  const sheet = {
    getLastRow: () => rows.length,
    getRange: (row, col, count, width) => ({
      getValues: () => rows.slice(row - 1, row - 1 + count).map(r => r.slice(col - 1, col - 1 + width)),
      setValues: records => rows.splice(row - 1, records.length, ...records),
    }),
  }
  const ctx = {
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k === 'NEGERI_SEKOLAH' ? 'Johor' : 'ujian' }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }), flush() {} },
  }
  const load = runInNewContext(readFileSync(new URL('../backend/' + file, import.meta.url), 'utf8') + '\n' + fn, ctx)
  return { load, rows }
}
test('import 53 entri kurikulum dengan rujukan sumber tanpa pendua', () => {
  const {load, rows} = pengimport('DskpDisemak.gs', 'importDskpDisemak')
  assert.equal(load(), 53)
  assert.equal(load(), 0)
  for(const [,data] of rows.slice(1)){
    const item=JSON.parse(data)
    assert.ok(item.sumber.includes('PDF') && item.sp.length)
  }
})
test('import takwim tanpa pendua dan guna cuti Awal Ramadan Johor', () => {
  const {load, rows} = pengimport('Kpm2027.gs', 'importKpm2027B')
  assert.equal(load(), 362)
  assert.equal(load(), 0)
  const data=JSON.parse(rows.find(row=>row[0] === 'KPM-B-2027-02-08')[1])
  assert.equal(data.perluSemakan, false)
  assert.equal(data.sekolah, false)
})


test('import JSON mengesahkan semua baris sebelum menulis dan melangkau padanan', () => {
  const rows = []
  const sheet = {
    getLastRow: () => rows.length + 1,
    getRange: (row, col) => ({
      getValues: () => rows.map(item => [item[col - 1]]),
      setValues: values => rows.push(...values),
    }),
  }
  const code = readFileSync(new URL('../backend/Rujukan.gs', import.meta.url), 'utf8')
  const fn = runInNewContext(code + '\nimportDskpJson_', {
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }), flush() {} },
    Utilities: { getUuid: () => 'id-ujian' },
  })
  const item = { tingkatan: '3', bidang: 'Al-Quran', tajuk: 'Tajuk ujian', sk: 'Standard ujian', sp: ['Ujian'], sumber: 'Dokumen ujian, halaman 1' }
  const store = { getProperty: () => 'helaian-ujian' }
  assert.ok(fn({ dskp: [item, { ...item, sumber: '' }] }, store).error)
  assert.equal(rows.length, 0)
  assert.equal(fn({ dskp: [item, item] }, store).diimport, 1)
  assert.equal(fn({ dskp: [item] }, store).dilangkau, 1)
})
