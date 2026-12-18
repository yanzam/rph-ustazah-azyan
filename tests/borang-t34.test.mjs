import test from 'node:test'
import assert from 'node:assert/strict'
import { labelKelas, namaKelas } from '../src/rph.ts'
import { cariPelajaran, kriteriaDaripadaObjektif, objektifPelajaran } from '../src/kurikulum.ts'
import { aktivitiTingkatan, pelajaranTemplat, topikLainTemplat } from '../src/pelajaranT34.ts'

test('label kelas tidak mengulang nombor tingkatan', () => {
  assert.equal(labelKelas('1', '1 Arif'), '1 Arif')
  assert.equal(labelKelas('3', 'Bestari'), '3 Bestari')
  assert.equal(namaKelas('1', '1 Arif'), 'Arif')
  assert.equal(namaKelas('4', '4'), '4')
  assert.equal(namaKelas('1', '10 Arif'), '10 Arif')
})

test('pilihan pelajaran T3 dan T4 diambil daripada template', () => {
  assert.equal(pelajaranTemplat['3'].length, 27)
  assert.equal(pelajaranTemplat['4'].length, 25)
  for (const t of ['3', '4']) {
    for (const p of pelajaranTemplat[t]) {
      assert.ok(p.topik.length && p.sk.length && p.sp.length, `T${t} pelajaran ${p.no} lengkap`)
      assert.ok(objektifPelajaran(p).flatMap(g => g.item).length, `T${t} pelajaran ${p.no} ada objektif`)
    }
    assert.ok(topikLainTemplat[t].includes('UJIAN'))
    assert.ok(aktivitiTingkatan[t].length > 30)
  }
  const sembelihan = pelajaranTemplat['4'].find(p => p.no === 14)
  assert.ok(sembelihan.sp.every(sp => sp.startsWith('4.21.')))
})

test('kriteria kejayaan dijana daripada objektif seperti Tingkatan 1', () => {
  assert.equal(kriteriaDaripadaObjektif('- مڽاتاکن مقصود برايمان کڤد رسول.'), 'داڤت مڽاتاکن مقصود برايمان کڤد رسول')
  assert.equal(kriteriaDaripadaObjektif('  '), '')
})

test('pelajaran dikenal pasti semula daripada SK atau topik', () => {
  const p = pelajaranTemplat['3'][11]
  assert.equal(cariPelajaran('3', p.sk[0], '')?.no, p.no)
  assert.equal(cariPelajaran('3', '', p.topik[1])?.no, p.no)
  assert.equal(cariPelajaran('1', p.sk[0], ''), undefined)
})
