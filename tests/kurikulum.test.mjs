import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import { topikKurikulum, isiTajuk, pilihSp } from '../src/kurikulum.ts'

const data = runInNewContext(readFileSync(new URL('../backend/DskpDisemak.gs', import.meta.url), 'utf8') + '\nDSKP_DISEMAK').map(row => row[1])
test('menapis tajuk sebenar untuk setiap tingkatan dan bidang tanpa silang tingkatan', () => {
  for (const [tingkatan, bidang, jumlah] of [['1','Hadis',3],['1','Akidah',5],['1','Al-Quran',9],['1','Fikah',7],['1','Akhlak',3],['1','Sirah',4],['1','Jawi',3],['3','Al-Quran',1],['4','Al-Quran',1],['5','Al-Quran',6]]) {
    const topik = topikKurikulum(data, tingkatan, bidang)
    assert.equal(topik.length, jumlah)
    assert.ok(topik.every(item=>item.tingkatan===tingkatan && item.bidang===bidang))
  }
  assert.equal(topikKurikulum(data, '5', 'Fikah').length, 0)
})
test('mengisi tajuk, SK dan sumber serta membolehkan pilihan dan nyahpilihan SP', () => {
  const t = topikKurikulum(data, '5', 'Al-Quran').find(item => item.sk.startsWith('1.33 '))
  const isi = isiTajuk(t)
  assert.equal(isi.tajuk, t.tajuk)
  assert.match(isi.sk, /^1\.33 /)
  assert.match(isi.rujukan, /PDF 63/)
  assert.equal(isi.sp, '')
  const dipilih = pilihSp(pilihSp('', t.sp[0], true), t.sp[1], true)
  assert.equal(pilihSp(dipilih, t.sp[0], true), dipilih)
  assert.equal(pilihSp(dipilih, t.sp[0], false), t.sp[1])
})



test('setiap kod KSSM diimport mempunyai padanan halaman dalam indeks PDF', () => {
  const index = JSON.parse(readFileSync(new URL('../data/indeks-kod-kssm.json', import.meta.url), 'utf8'))
  const seen = new Set()
  for (const entr of data.filter(item => item.tingkatan !== '1')) {
    const source = /\(PDF (\d+)(?:[–-](\d+))?\)/.exec(entr.sumber)
    assert.ok(source, entr.sumber)
    const min = Number(source[1])
    const max = Number(source[2] ?? source[1])
    const sk = entr.sk.split(' ')[0]
    for (const text of [entr.sk, ...entr.sp]) {
      const code = text.split(' ')[0]
      assert.ok(code === sk || code.startsWith(sk + '.'), code)
      const key = entr.tingkatan + ':' + code
      assert.ok(!seen.has(key), key)
      seen.add(key)
      assert.ok(index[entr.tingkatan][code]?.some(page => page >= min && page <= max), key + ' ' + entr.sumber)
    }
  }
})


test('mengambil SK dan SP Tingkatan 3 dan 4 hanya daripada template asal', () => {
  const t3 = topikKurikulum(data, '3', 'Al-Quran')[0]
  const t4 = topikKurikulum(data, '4', 'Al-Quran')[0]
  assert.match(t3.sk, /^1\.18\./)
  assert.equal(t3.sp.length, 1)
  assert.match(t3.sp[0], /^6\.14\.5 /)
  assert.match(t3.catatan, /adab bermusafir/)
  assert.match(isiTajuk(t3).rujukan, /TG\.3 P\.ISLAM TS25\.docx/)
  assert.match(t4.sk, /^1\.26 /)
  assert.deepEqual(t4.sp.map(text => text.split(' ')[0]), ['1.26.1','1.26.2','1.26.3'])
  assert.equal(topikKurikulum(data, '4', 'Fikah').length, 0)
  assert.equal(topikKurikulum(data, '3', 'Al-Quran').some(item => item.sk.startsWith('1.21 ')), false)
})


test('semua 34 kod SP KP2027 mempunyai subbidang serta halaman tercetak dan halaman fail', () => {
  const jadual = [
    ['1.1',30,[31,31,32,32]], ['1.2',34,[35,36]], ['1.3',38,[39,39,39]],
    ['2.1',42,[43,44,45]], ['3.1',48,[49,49,50,50,51]],
    ['4.1',54,[55]], ['4.2',57,[58,58,59,59,60]], ['4.3',62,[63]],
    ['5.1',66,[67,67,68]], ['6.1',72,[73,73,74,74]], ['7.1',78,[79,79,79]],
  ]
  const tingkatan1=data.filter(item=>item.tingkatan==='1')
  assert.equal(tingkatan1.length,34)
  for(const [subbidang,pdfSub,pdfSp] of jadual){
    for(const [index,pdf] of pdfSp.entries()){
      const code=subbidang+'.'+(index+1)
      const padan=tingkatan1.filter(item=>item.sp[0].startsWith(code+' '))
      assert.equal(padan.length,1,code)
      assert.ok(padan[0].sk.startsWith(subbidang+' '),code)
      assert.ok(padan[0].sumber.includes(String(pdfSub)) && padan[0].sumber.includes(String(pdf)),code)
      assert.match(padan[0].sp[0],/i\. .+ii\. .+iii\. /u)
    }
  }
})
