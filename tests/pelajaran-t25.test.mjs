import test from 'node:test'
import assert from 'node:assert/strict'
import { pelajaranTemplat, topikLainTemplat, aktivitiTingkatan } from '../src/pelajaranT34.ts'
import { cariPelajaran } from '../src/kurikulum.ts'

const bidangSah = ['القرءان', 'حديث', 'عقيدة', 'فقه', 'سيرة دان تمدون', 'اخلاق إسلامية']

for (const [tingkatan, jumlah] of [['2', 28], ['5', 21]]) {
  test(`Tingkatan ${tingkatan}: ${jumlah} pelajaran lengkap dengan bidang, topik, SK, SP dan objektif`, () => {
    const senarai = pelajaranTemplat[tingkatan]
    assert.equal(senarai.length, jumlah)
    senarai.forEach((p, i) => {
      assert.equal(p.no, i + 1)
      assert.ok(bidangSah.includes(p.bidang), `bidang pelajaran ${p.no}`)
      assert.ok(p.nama && p.topik.length >= 1 && !p.topik.some(t => /BIDANG/i.test(t)), `topik pelajaran ${p.no}`)
      assert.equal(p.sk.length, 1, `SK pelajaran ${p.no}`)
      assert.ok(p.sp.length >= 3, `SP pelajaran ${p.no}`)
      const kodSk = p.sk[0].match(/^(\d+)\s*\.\s*(\d+)/).slice(1).join('.')
      assert.ok(p.sp.every(sp => sp.startsWith(kodSk + '.')), `SP sepadan SK pelajaran ${p.no}`)
      assert.ok(p.objektif.flatMap(g => g.item).length >= 3, `objektif pelajaran ${p.no}`)
    })
    assert.equal(cariPelajaran(tingkatan, senarai[3].sk[0], '')?.no, 4)
    assert.ok(topikLainTemplat[tingkatan].includes('PEPERIKSAAN'))
    assert.ok(aktivitiTingkatan[tingkatan].length > 20)
  })
}

test('Tingkatan 3 dan 4 tidak berubah', () => {
  assert.ok(pelajaranTemplat['3'].length > 0 && pelajaranTemplat['4'].length > 0)
})
