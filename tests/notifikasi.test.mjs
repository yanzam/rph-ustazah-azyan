import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createHash, createHmac, createPublicKey, randomUUID, verify } from 'node:crypto'

const source = readFileSync(new URL('../backend/Notifikasi.gs', import.meta.url), 'utf8')
const signed = b => [...b].map(x => (x > 127 ? x - 256 : x))
const buf = b => Buffer.from(b.map(x => x & 255))

function setup() {
  const props = new Map()
  const store = { getProperty: k => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v), deleteProperty: k => props.delete(k) }
  const Utilities = {
    DigestAlgorithm: { SHA_256: 'sha256' }, MacAlgorithm: { HMAC_SHA_256: 'sha256' },
    computeDigest: (_a, b) => signed(createHash('sha256').update(buf(b)).digest()),
    computeHmacSignature: (_a, v, k) => signed(createHmac('sha256', buf(k)).update(buf(v)).digest()),
    base64EncodeWebSafe: b => buf(b).toString('base64url') + '==',
    newBlob: s => ({ getBytes: () => signed(Buffer.from(s, 'utf8')) }),
    getUuid: () => randomUUID(),
  }
  const ctx = { Utilities, console, BigInt }
  runInNewContext(source, ctx)
  return { ctx, store, props }
}

test('tandatangan VAPID ES256 sah menurut Node crypto', () => {
  const { ctx, store } = setup()
  const kunci = ctx.kunciVapid_(store)
  const pub = Buffer.from(kunci.pub, 'base64url')
  assert.equal(pub.length, 65)
  const jwk = { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }
  const key = createPublicKey({ key: jwk, format: 'jwk' })
  for (let i = 0; i < 5; i++) {
    const jwt = ctx.jwtVapid_('https://web.push.apple.com/abc' + i, kunci, Date.UTC(2027, 0, 11))
    const [h, p, s] = jwt.split('.')
    assert.deepEqual(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://web.push.apple.com')
    assert.ok(verify('sha256', Buffer.from(h + '.' + p), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')))
  }
  assert.equal(ctx.kunciVapid_(store).pub, kunci.pub, 'kunci disimpan dan diguna semula')
})

test('langganan: hos push sahaja, rahsia diperlukan untuk ambil mesej', () => {
  const { ctx, store } = setup()
  assert.ok(ctx.urusNotifikasi_({ action: 'noti.langgan', endpoint: 'https://contoh.com/x', kunci: { p256dh: 'a', auth: 'b' } }, store).error)
  const r = ctx.urusNotifikasi_({ action: 'noti.langgan', endpoint: 'https://fcm.googleapis.com/fcm/send/x', kunci: { p256dh: 'a', auth: 'b' }, jenis: { kelas: false }, hariSekolah: ['2027-01-11'] }, store)
  assert.equal(r.jenis.kelas, false)
  assert.equal(r.jenis.harian, true)
  ctx.beratur_(store, { id: r.id }, [{ tajuk: 'T', isi: 'I', tag: 'x' }])
  assert.ok(ctx.ambilNotifikasi_({ id: r.id, rahsia: 'salah' }, store).error)
  assert.equal(ctx.ambilNotifikasi_({ id: r.id, rahsia: r.rahsia }, store).mesej.length, 1)
  assert.equal(ctx.ambilNotifikasi_({ id: r.id, rahsia: r.rahsia }, store).mesej.length, 0, 'baris gilir dikosongkan')
})

const slot = [
  { id: 's1', hari: 1, mula: '08:00', tamat: '09:00', kelas: 'Arif', tingkatan: '1' },
  { id: 's2', hari: 1, mula: '10:00', tamat: '11:00', kelas: '3 Cemerlang', tingkatan: '3' },
  { id: 's3', hari: 2, mula: '08:00', tamat: '09:00', kelas: 'Arif', tingkatan: '1' },
]
const hariSekolah = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-18', '2027-01-19']

test('kelas 10 minit sebelum, dengan status RPH', () => {
  const { ctx } = setup()
  const rekod = [{ tarikh: '2027-01-11', slotId: 's1', status: 'Lengkap', tajuk: 'Solat' }]
  const m = ctx.mesejNotifikasi_({ tarikh: '2027-01-11', masa: '07:50', hariSekolah, slot, rekod, dihantar: ['pagi'] })
  assert.equal(m.length, 1)
  assert.equal(m[0].tajuk, 'Kelas 1 Arif dalam 10 minit')
  assert.match(m[0].isi, /RPH lengkap: Solat/)
  assert.equal(ctx.mesejNotifikasi_({ tarikh: '2027-01-11', masa: '07:49', hariSekolah, slot, rekod, dihantar: ['pagi'] }).length, 0)
  assert.equal(ctx.mesejNotifikasi_({ tarikh: '2027-01-11', masa: '07:55', hariSekolah, slot, rekod, dihantar: ['pagi', 'kelas:s1'] }).length, 0)
  assert.equal(ctx.mesejNotifikasi_({ tarikh: '2027-01-10', masa: '07:55', hariSekolah, slot, rekod, dihantar: [] }).filter(x => !x.senyap).length, 0, 'tiada pada hari bukan sekolah')
})

test('peringatan pagi dan malam menyenaraikan RPH yang belum siap', () => {
  const { ctx } = setup()
  const rekod = [{ tarikh: '2027-01-11', kelas: 'Arif', mula: '08:00', status: 'Draf' }]
  const pagi = ctx.mesejNotifikasi_({ tarikh: '2027-01-11', masa: '06:45', hariSekolah, slot, rekod, dihantar: ['kelas:s1', 'kelas:s2'] })
  assert.equal(pagi[0].tajuk, 'RPH hari ini belum lengkap (2)')
  assert.match(pagi[0].isi, /Belum dibuat: 3 Cemerlang \(10:00\)\. Belum lengkap: 1 Arif \(08:00\)/)
  const malam = ctx.mesejNotifikasi_({ tarikh: '2027-01-11', masa: '20:30', hariSekolah, slot, rekod, dihantar: ['pagi'] })
  assert.equal(malam[0].tajuk, 'RPH Selasa (12 Jan) belum siap: 1')
  const siap = ctx.mesejNotifikasi_({ tarikh: '2027-01-11', masa: '20:30', hariSekolah, slot, rekod: [{ tarikh: '2027-01-12', slotId: 's3', status: 'Lengkap' }], dihantar: ['pagi'] })
  assert.equal(siap[0].senyap, true, 'tiada notifikasi jika semua lengkap')
})

test('Jumaat: ringkasan minggu depan', () => {
  const { ctx } = setup()
  const m = ctx.mesejNotifikasi_({ tarikh: '2027-01-15', masa: '15:00', hariSekolah, slot, rekod: [{ tarikh: '2027-01-18', slotId: 's1', status: 'Lengkap' }], dihantar: ['pagi'] })
  const j = m.find(x => x.jenis === 'jumaat')
  assert.match(j.isi, /Minggu depan \(18 Jan–19 Jan\): 2 daripada 3 RPH belum lengkap/)
  assert.match(j.isi, /Minggu ini masih 3 RPH belum lengkap/)
})
