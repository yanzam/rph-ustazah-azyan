import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dataAi, gunaHasilAi } from '../src/ai.ts'
import { kosong } from '../src/rph.ts'

const pilihan = { peta: ['الير', 'بولتن'], aras: ['مڠيڠتي'], kbat: [], pentaksiran: ['کوءيز'], pak21: [], emk: [], bbm: [], nilai: [] }

test('Hasil AI: SK/SP/objektif kekal, elemen hanya daripada senarai pilihan', () => {
  const r = { ...kosong(), tingkatan: '1', sk: 'SK asal', sp: 'SP asal', objektif: 'O1\nO2', peta: 'الير' }
  const baru = gunaHasilAi(r, { kriteria: ['داڤت O1', ' داڤت O2 '], aktiviti: ['- 1. aktiviti satu', 'aktiviti dua'], peta: ['بولتن', 'رekaan'], aras: [], pentaksiran: ['کوءيز', 'کوءيز'] }, pilihan)
  assert.equal(baru.sk, 'SK asal'); assert.equal(baru.sp, 'SP asal'); assert.equal(baru.objektif, 'O1\nO2')
  assert.equal(baru.kriteria, 'داڤت O1\nداڤت O2')
  assert.equal(baru.aktiviti, 'aktiviti satu\naktiviti dua')
  assert.equal(baru.peta, 'بولتن')
  assert.equal(baru.pentaksiran, 'کوءيز')
  assert.equal(baru.aras, '', 'kosong kekal kosong jika AI tidak memilih')
})

test('Data AI tidak mengandungi kelas atau maklumat peribadi', () => {
  const r = { ...kosong(), tingkatan: '1', kelas: '1 Arif', kehadiran: '28 \\ 30', sp: 'SP', objektif: 'O' }
  const d = dataAi(r, 60, [{ tajuk: 'INDUKSI', item: ['- سيت ايندوكسي :', '- سيت ايندوكسي : ݢورو'] }], pilihan)
  assert.ok(!JSON.stringify(d).includes('Arif'))
  assert.ok(!('kelas' in d) && !('kehadiran' in d))
  assert.deepEqual(d.aktiviti, ['INDUKSI', 'سيت ايندوكسي : ݢورو'])
})

test('Backend janaAi_: hibrid, had dan model sandaran', () => {
  const kod = readFileSync(new URL('../backend/Ai.gs', import.meta.url), 'utf8')
  const prop = new Map([['GEMINI_KEY', 'k'.repeat(39)]])
  const cache = new Map()
  const panggilan = []
  let jawapan = []
  const g = {
    Utilities: { formatDate: () => '2027-01-11' },
    CacheService: { getScriptCache: () => ({ get: k => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }) },
    UrlFetchApp: { fetch: (url, opt) => { panggilan.push({ url, opt }); const [kod, isi] = jawapan.shift(); return { getResponseCode: () => kod, getContentText: () => isi } } },
  }
  const store = { getProperty: k => prop.get(k) ?? null, setProperty: (k, v) => prop.set(k, v), deleteProperty: k => prop.delete(k) }
  const urusAi_ = new Function(...Object.keys(g), kod + '\nreturn urusAi_')(...Object.values(g))
  const data = { tingkatan: '1', bidang: 'B', tajuk: 'T', sk: 'SK', sp: '1.1.1 SP', objektif: 'O1', minit: 60, aktiviti: ['INDUKSI', 'a1'], pilihan }
  const isi = JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ kriteria: ['داڤت O1'], aktiviti: ['a1', 'a2', 'a3'], peta: ['بولتن', 'X'], aras: ['مڠيڠتي '], kbat: ['k'], pentaksiran: ['"کوءيز"'], pak21: ['p'], emk: ['e'], bbm: ['b'], nilai: ['n'], rujukan: ['r'] }) }] } }] })
  // model pertama 429 (kuota percuma habis) → model sandaran
  jawapan = [[429, '{}'], [200, isi]]
  const h = urusAi_({ action: 'ai.jana', data }, store)
  assert.equal(h.model, 'gemini-flash-latest')
  assert.equal(JSON.parse(panggilan[0].opt.payload).generationConfig.thinkingConfig.thinkingBudget, 0)
  assert.ok(!JSON.stringify(JSON.parse(panggilan[0].opt.payload).generationConfig.responseJsonSchema.properties.peta).includes('enum'))
  assert.deepEqual(h.ai.peta, ['بولتن'])
  assert.equal(panggilan[0].opt.headers['x-goog-api-key'], 'k'.repeat(39))
  assert.ok(!panggilan[0].url.includes('key='), 'kunci tidak dalam URL')
  const prompt = JSON.parse(panggilan[1].opt.payload).contents[0].parts[0].text
  assert.ok(prompt.includes('1.1.1 SP') && prompt.includes('Jangan ubah'))
  assert.equal(prop.get('AI_KIRAAN'), '2027-01-11|1')
  // jawapan terpotong pada model pertama → model seterusnya; teks di luar JSON diabaikan
  const potong = JSON.stringify({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"kriteria": ["دا' }] } }] })
  const berbalut = JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Berikut:\n' + JSON.parse(JSON.parse(isi).candidates[0].content.parts[0].text) && JSON.parse(isi).candidates[0].content.parts[0].text }] } }] })
  jawapan = [[200, potong], [200, berbalut]]
  const h2 = urusAi_({ action: 'ai.jana', data }, store)
  assert.equal(h2.model, 'gemini-flash-latest')
  assert.deepEqual(h2.ai.kriteria, ['داڤت O1'])
  jawapan = [[200, potong], [200, potong], [200, potong]]
  assert.match(urusAi_({ action: 'ai.jana', data }, store).error, /MAX_TOKENS/)
  panggilan.length = 2
  assert.deepEqual(h.ai.aras, ['مڠيڠتي'])
  assert.deepEqual(h.ai.pentaksiran, ['کوءيز'])
  // jawapan senarai kosong → model seterusnya
  const kosong = JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ kriteria: [], aktiviti: [], peta: [] }) }] } }] })
  prop.set('AI_KIRAAN', '2027-01-11|0'); cache.clear()
  jawapan = [[200, kosong], [200, isi]]
  assert.equal(urusAi_({ action: 'ai.jana', data }, store).model, 'gemini-flash-latest')
  const skema = JSON.parse(panggilan.at(-1).opt.payload).generationConfig.responseJsonSchema
  assert.equal(skema.properties.aktiviti.minItems, 5)
  panggilan.length = 2
  // tanpa SP / objektif: tidak memanggil Gemini
  assert.ok(urusAi_({ action: 'ai.jana', data: { ...data, sp: '' } }, store).error)
  // had harian
  prop.set('AI_KIRAAN', '2027-01-11|40')
  assert.match(urusAi_({ action: 'ai.jana', data }, store).error, /Had harian/)
  assert.equal(panggilan.length, 2)
  // kunci tidak pernah dipulangkan
  assert.ok(!JSON.stringify(urusAi_({ action: 'ai.status' }, store)).includes('kkkk'))
})

test('Backend ai.kunci: terima format kunci baharu dan uji dengan Google', () => {
  const kod = readFileSync(new URL('../backend/Ai.gs', import.meta.url), 'utf8')
  const prop = new Map()
  let status = 200
  const g = { Utilities: {}, CacheService: {}, UrlFetchApp: { fetch: (url, opt) => { assert.ok(!url.includes('key=')); return { getResponseCode: () => status } } } }
  const store = { getProperty: k => prop.get(k) ?? null, setProperty: (k, v) => prop.set(k, v), deleteProperty: k => prop.delete(k) }
  const urusAi_ = new Function(...Object.keys(g), kod + '\nreturn urusAi_')(...Object.values(g))
  assert.equal(urusAi_({ action: 'ai.kunci', kunci: '  AQ.Ab8RN6Kx-yz_0123456789abcdefghij  ' }, store).aktif, true)
  assert.equal(prop.get('GEMINI_KEY'), 'AQ.Ab8RN6Kx-yz_0123456789abcdefghij')
  assert.equal(urusAi_({ action: 'ai.kunci', kunci: 'AIza' + 'x'.repeat(35) }, store).aktif, true)
  assert.match(urusAi_({ action: 'ai.kunci', kunci: 'AIza xxx xxx xxx xxx xxx xxx' }, store).error, /ruang/)
  status = 400
  assert.match(urusAi_({ action: 'ai.kunci', kunci: 'AIza' + 'y'.repeat(35) }, store).error, /ditolak/)
  assert.equal(prop.get('GEMINI_KEY'), 'AIza' + 'x'.repeat(35))
})

test('kurikulumRpt: RPH diisi daripada RPT (T1 ikut slot, T4 dibahagi antara slot kelas)', async () => {
  const { kurikulumRpt, bahagian } = await import('../src/rphRpt.ts')
  const { senaraiMinggu, tarikhPeperiksaan, spMinggu } = await import('../src/minggu.ts')
  const pep = tarikhPeperiksaan()
  const w = n => senaraiMinggu.find(m => m.minggu === n)
  const t1 = kurikulumRpt('1', w(2), pep)
  assert.deepEqual(t1.sp.split('\n').map(l => l.split(' ')[0]), ['1.1.1', '2.1.1', '7.1.1'])
  assert.ok(t1.kriteria.split('\n').every(l => l.startsWith('داڤت')))
  assert.equal(kurikulumRpt('1', w(2), pep, [spMinggu(w(2), pep)[1]]).sp.split(' ')[0], '2.1.1')
  const a = kurikulumRpt('4', w(3), pep, [], 0, 2), b = kurikulumRpt('4', w(3), pep, [], 1, 2)
  assert.ok(a.sp && b.sp && a.sp !== b.sp && a.objektif && a.sk)
  assert.equal(kurikulumRpt('4', w(6), pep), undefined)
  assert.equal(kurikulumRpt('2', w(3), pep), undefined)
  assert.deepEqual(bahagian([1, 2, 3, 4], 1, 2), [3, 4])
  assert.deepEqual(bahagian([1], 1, 3), [1])
})

test('Backend janaAi_: rujukan dan TP', () => {
  const kod = readFileSync(new URL('../backend/Ai.gs', import.meta.url), 'utf8')
  assert.ok(kod.includes("'nilai', 'rujukan']") && kod.includes("sifat.tp ="))
})
