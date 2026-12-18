import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../backend/Drive.gs', import.meta.url), 'utf8')
const versi = '2027-01-04T00:00:00.000Z'
const pdf = Buffer.from('%PDF-1.4\n').toString('base64')
function setup() {
  const record = ['rph-id', JSON.stringify({ status: 'Lengkap', tarikh: '2027-01-04', minggu: '1' }), versi]
  const folderRows = []
  let next = 0
  let created = 0
  function folder() {
    const id = 'folder-' + next++
    const children = new Map()
    const files = new Map()
    const iterator = value => ({ hasNext: () => Boolean(value), next: () => value })
    return {
      getId: () => id, children, files,
      getFoldersByName: name => iterator(children.get(name)),
      createFolder: name => { const child = folder(); children.set(name, child); return child },
      getFilesByName: name => iterator(files.get(name)),
      createFile: blob => {
        const fileId = 'fail-' + ++created
        const file = { getId: () => fileId, getUrl: () => 'https://drive.google.com/open?id=' + fileId }
        files.set(blob.name, file)
        return file
      },
    }
  }
  const roots = [folder(), folder()]
  let root = 0
  const sheets = {
    Rekod_RPH: {
      getLastRow: () => 2,
      getRange: (row, col) => ({
        getValues: () => [record],
        setValues: ([[value]]) => { record[col - 1] = value },
      }),
    },
    Folder_Google_Drive: {
      getLastRow: () => folderRows.length + 1,
      getRange: () => ({ getValues: () => folderRows.map(row => [row[0]]) }),
      appendRow: row => folderRows.push(row),
    },
  }
  const call = runInNewContext(source + '\nmuatNaikPdfRph_', {
    DriveApp: { getFolderById: id => roots[Number(id)] },
    SpreadsheetApp: { openById: () => ({ getSheetByName: name => sheets[name] }), flush() {} },
    Utilities: { base64Decode: data => Buffer.from(data, 'base64'), newBlob: (data, type, name) => ({ data, type, name }) },
  })
  return {
    roots, folderRows, record, switchRoot: () => { root = 1 },
    upload: (overwrite = {}) => call({ id: record[0], versi, pdf, ...overwrite }, {
      getProperty: key => key === 'DRIVE_FOLDER_ID' ? String(root) : 'sheets',
    }),
  }
}
test('menyusun folder ikut tarikh dan menggunakan semula fail versi sama selepas lokasi berubah', () => {
  const { roots, folderRows, switchRoot, upload } = setup()
  const result = upload()
  const folder = roots[0].children.get('2027').children.get('JANUARI').children.get('MINGGU 1')
  assert.equal(folder.getId(), result.drive.folderId)
  assert.equal(folder.files.size, 1)
  assert.equal(folderRows.length, 1)
  switchRoot()
  assert.equal(upload().drive.url, result.drive.url)
  assert.equal(roots[1].children.size, 0)
})
test('menolak versi lapuk, draf dan data yang bukan PDF', () => {
  const { record, upload } = setup()
  assert.ok(upload({ versi: '2020-01-01' }).error)
  assert.ok(upload({ pdf: 'invalid' }).error)
  record[1] = JSON.stringify({ status: 'Draf' })
  assert.match(upload().error, /Lengkap/)
})
