import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../backend/Drive.gs', import.meta.url), 'utf8')
const versi = '2027-01-11T00:00:00.000Z'
const pdf = Buffer.from('%PDF-1.4\n').toString('base64')
const asas = { status: 'Lengkap', tarikh: '2027-01-11', minggu: '2', tingkatan: '1', kelas: '1 Arif', mula: '08:00' }

function setup(rekod = [asas]) {
  const records = rekod.map((data, i) => ['rph-' + i, JSON.stringify(data), versi])
  const folderRows = []
  let next = 0
  let created = 0
  function folder() {
    const id = 'folder-' + next++
    const children = new Map()
    const files = []
    const iterator = list => { let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] } }
    return {
      getId: () => id, children, files,
      getFoldersByName: name => iterator(children.has(name) ? [children.get(name)] : []),
      createFolder: name => { const child = folder(); children.set(name, child); return child },
      getFilesByName: name => iterator(files.filter(f => f.name === name && !f.trashed)),
      createFile: blob => {
        const fileId = 'fail-' + ++created
        const file = { name: blob.name, trashed: false, getId: () => fileId, getName: () => blob.name, getUrl: () => 'https://drive.google.com/open?id=' + fileId, setTrashed(v) { this.trashed = v } }
        files.push(file)
        return file
      },
    }
  }
  const roots = [folder()]
  const sheets = {
    Rekod_RPH: {
      getLastRow: () => records.length + 1,
      getRange: (row, col, count) => ({
        getValues: () => records.slice(row - 2, row - 2 + count),
        setValues: ([[value]]) => { records[row - 2][col - 1] = value },
      }),
    },
    Folder_Google_Drive: {
      getLastRow: () => folderRows.length + 1,
      getRange: () => ({ getValues: () => folderRows.map(row => [row[0]]) }),
      appendRow: row => folderRows.push(row),
    },
  }
  const ctx = {
    DriveApp: { getFolderById: id => roots[Number(id)] },
    SpreadsheetApp: { openById: () => ({ getSheetByName: name => sheets[name] }), flush() {} },
    Utilities: { base64Decode: data => Buffer.from(data, 'base64'), newBlob: (data, type, name) => ({ data, type, name }) },
  }
  runInNewContext(source + '\nthis.satu = muatNaikPdfRph_; this.minggu = muatNaikPdfMinggu_; this.poster = muatNaikPoster_', ctx)
  const store = { getProperty: key => key === 'DRIVE_FOLDER_ID' ? '0' : 'sheets' }
  const folderMinggu = () => roots[0].children.get('2027').children.get('MINGGU 2')
  return {
    roots, folderRows, records, folderMinggu,
    data: i => JSON.parse(records[i][1]),
    upload: (overwrite = {}) => ctx.satu({ id: 'rph-0', versi, pdf, ...overwrite }, store),
    poster: body => ctx.poster(body, store),
    uploadMinggu: (overwrite = {}) => ctx.minggu({ rph: records.map(r => ({ id: r[0], versi })), mula: '2027-01-11', tamat: '2027-01-15', minggu: 2, pdf, ...overwrite }, store),
  }
}

test('nama fail RPH ialah "KELAS TARIKH (MINGGU) PAI" dalam folder tahun/minggu', () => {
  const { folderRows, folderMinggu, upload } = setup()
  const result = upload()
  assert.equal(result.drive.nama, '1 Arif 11-01-2027 (MINGGU 2) PAI.pdf')
  assert.equal(folderMinggu().getId(), result.drive.folderId)
  assert.equal(folderRows.length, 1)
  assert.equal(upload().drive.url, result.drive.url, 'versi sama tidak dimuat naik semula')
})

test('muat naik semula versi baharu menggantikan fail lama, bukan menambah pendua', () => {
  const { folderMinggu, records, upload } = setup()
  upload()
  const baru = '2027-01-12T00:00:00.000Z'
  records[0][2] = baru
  const kedua = upload({ versi: baru })
  assert.equal(kedua.drive.versi, baru)
  assert.equal(folderMinggu().files.filter(f => !f.trashed).length, 1)
})

test('dua RPH kelas sama pada hari sama tidak menimpa fail satu sama lain', () => {
  const { folderMinggu, upload } = setup([asas, { ...asas, mula: '10:00' }])
  upload({ id: 'rph-0' })
  const kedua = upload({ id: 'rph-1' })
  assert.equal(kedua.drive.nama, '1 Arif 11-01-2027 (MINGGU 2) PAI 10.00.pdf')
  assert.equal(folderMinggu().files.filter(f => !f.trashed).length, 2)
})

test('menolak versi lapuk, draf dan data yang bukan PDF', () => {
  const { records, upload } = setup()
  assert.ok(upload({ versi: '2020-01-01' }).error)
  assert.ok(upload({ pdf: 'invalid' }).error)
  records[0][1] = JSON.stringify({ ...asas, status: 'Draf' })
  assert.match(upload().error, /Lengkap/)
})

test('upload sekaligus menyimpan satu PDF "MINGGU n (mula - tamat)" dan semua RPH merujuk fail itu', () => {
  const { folderMinggu, data, uploadMinggu } = setup([asas, { ...asas, tarikh: '2027-01-12', kelas: 'Bestari', tingkatan: '3' }])
  const hasil = uploadMinggu()
  assert.equal(hasil.drive.nama, 'MINGGU 2 (11-01-2027 - 15-01-2027).pdf')
  assert.equal(data(0).drive.failId, hasil.drive.failId)
  assert.equal(data(1).drive.failId, hasil.drive.failId)
  assert.equal(data(1).drive.gabungan, true)
  uploadMinggu()
  assert.equal(folderMinggu().files.filter(f => !f.trashed).length, 1, 'muat naik semula menggantikan gabungan lama')
})

test('upload sekaligus ditolak jika ada RPH belum lengkap atau di luar minggu', () => {
  const draf = setup([asas, { ...asas, status: 'Belum lengkap' }])
  assert.match(draf.uploadMinggu().error, /Lengkap/)
  const luar = setup([asas, { ...asas, tarikh: '2027-01-20' }])
  assert.match(luar.uploadMinggu().error, /luar minggu/)
  assert.match(setup().uploadMinggu({ rph: [] }).error, /tidak sah/)
})

test('poster PNG masuk folder TAHUN / MINGGU n dan menggantikan poster sama nama', () => {
  const { roots, poster } = setup()
  const png = Buffer.from('\x89PNG\r\n\x1a\n0000', 'latin1').toString('base64')
  const badan = { png, nama: 'CUTI PENGGAL 1 06-03-2027 - 14-03-2027.png', tarikh: '2027-03-06', minggu: 9 }
  assert.equal(poster(badan).drive.nama, 'CUTI PENGGAL 1 06-03-2027 - 14-03-2027.png')
  poster(badan)
  const folder = roots[0].children.get('2027').children.get('MINGGU 9')
  assert.equal(folder.files.filter(f => !f.trashed).length, 1)
  assert.match(poster({ ...badan, minggu: undefined }).error, /tidak sah/)
  assert.match(poster({ ...badan, png: 'JVBERi0x' }).error, /tidak sah/)
})
