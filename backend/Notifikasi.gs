// Notifikasi push (Web Push tanpa muatan). Apps Script tiada ECDSA, jadi tandatangan VAPID ES256 (P-256)
// dilaksanakan di sini dengan BigInt. Telefon menerima "ketukan" push, kemudian service worker mengambil
// mesej sebenar melalui tindakan noti.ambil menggunakan rahsia langganan.

const P256_ = {
  p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
  n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  gx: BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),
  gy: BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'),
};
const NOTI_JENIS_ = ['harian', 'jumaat', 'kelas'];
const NOTI_HOS_ = /^https:\/\/(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const NOTI_ZON_ = 'Asia/Kuala_Lumpur';
const NOTI_MASA_ = { pagi: '06:45', malam: '20:30', jumaat: '15:00' };

function modP_(a, m) { const r = a % m; return r < BigInt(0) ? r + m : r; }
function powMod_(b, e, m) {
  let r = BigInt(1); b = modP_(b, m);
  while (e > BigInt(0)) { if (e & BigInt(1)) r = r * b % m; b = b * b % m; e >>= BigInt(1); }
  return r;
}
function invMod_(a, m) { return powMod_(a, m - BigInt(2), m); }
// Titik dalam koordinat Jacobian [X, Y, Z]; Z = 0 ialah titik infiniti.
function ecDouble_(P) {
  const p = P256_.p, [X, Y, Z] = P;
  if (Z === BigInt(0) || Y === BigInt(0)) return [BigInt(0), BigInt(1), BigInt(0)];
  const YY = Y * Y % p, S = BigInt(4) * X * YY % p, ZZ = Z * Z % p;
  const M = BigInt(3) * (X - ZZ) * (X + ZZ) % p;
  const X3 = modP_(M * M - BigInt(2) * S, p);
  const Y3 = modP_(M * (S - X3) - BigInt(8) * YY * YY, p);
  return [X3, Y3, BigInt(2) * Y * Z % p];
}
function ecAdd_(P, Q) {
  const p = P256_.p;
  if (P[2] === BigInt(0)) return Q;
  if (Q[2] === BigInt(0)) return P;
  const Z1Z1 = P[2] * P[2] % p, Z2Z2 = Q[2] * Q[2] % p;
  const U1 = P[0] * Z2Z2 % p, U2 = Q[0] * Z1Z1 % p;
  const S1 = P[1] * Q[2] % p * Z2Z2 % p, S2 = Q[1] * P[2] % p * Z1Z1 % p;
  if (U1 === U2) return S1 === S2 ? ecDouble_(P) : [BigInt(0), BigInt(1), BigInt(0)];
  const H = modP_(U2 - U1, p), R = modP_(S2 - S1, p), HH = H * H % p, HHH = H * HH % p, V = U1 * HH % p;
  const X3 = modP_(R * R - HHH - BigInt(2) * V, p);
  const Y3 = modP_(R * (V - X3) - S1 * HHH, p);
  return [X3, Y3, P[2] * Q[2] % p * H % p];
}
function ecMul_(k) {
  let R = [BigInt(0), BigInt(1), BigInt(0)], A = [P256_.gx, P256_.gy, BigInt(1)];
  while (k > BigInt(0)) { if (k & BigInt(1)) R = ecAdd_(R, A); A = ecDouble_(A); k >>= BigInt(1); }
  const p = P256_.p, zi = invMod_(R[2], p), zi2 = zi * zi % p;
  return [R[0] * zi2 % p, R[1] * zi2 % p * zi % p];
}
function bytesKeBig_(b) { let r = BigInt(0); for (const x of b) r = (r << BigInt(8)) | BigInt(x & 255); return r; }
function bigKeBytes_(v, len) {
  const out = new Array(len);
  for (let i = len - 1; i >= 0; i--) { out[i] = Number(v & BigInt(255)); v >>= BigInt(8); }
  return out;
}
function keSigned_(b) { return b.map(x => (x > 127 ? x - 256 : x)); }
function b64url_(bytes) { return Utilities.base64EncodeWebSafe(keSigned_(bytes)).replace(/=+$/, ''); }
function teksKeBytes_(s) { return Utilities.newBlob(s).getBytes().map(x => x & 255); }

/** Tandatangan ES256 (r||s, 64 bait) bagi teks; k = HMAC(d, cincang || rawak) mod n. */
function tandatanganEs256_(teks, dHex) {
  const n = P256_.n, d = BigInt('0x' + dHex);
  const cincang = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, keSigned_(teksKeBytes_(teks))).map(x => x & 255);
  const e = bytesKeBig_(cincang) % n;
  for (let cuba = 0; cuba < 8; cuba++) {
    const rawak = teksKeBytes_(Utilities.getUuid() + cuba);
    const kb = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, keSigned_(cincang.concat(rawak)), keSigned_(bigKeBytes_(d, 32)));
    const k = bytesKeBig_(kb) % n;
    if (k === BigInt(0)) continue;
    const r = ecMul_(k)[0] % n;
    if (r === BigInt(0)) continue;
    const s = invMod_(k, n) * ((e + r * d) % n) % n;
    if (s === BigInt(0)) continue;
    return bigKeBytes_(r, 32).concat(bigKeBytes_(s, 32));
  }
  throw new Error('Tandatangan gagal.');
}

/** Kunci VAPID: dijana sekali dan disimpan dalam Script Properties (kunci peribadi tidak pernah keluar). */
function kunciVapid_(store) {
  let d = store.getProperty('VAPID_D'), pub = store.getProperty('VAPID_PUB');
  if (d && pub) return { d, pub };
  const benih = teksKeBytes_(Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now());
  let nilai = BigInt(0);
  for (let i = 0; nilai === BigInt(0) && i < 4; i++) {
    nilai = bytesKeBig_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, keSigned_(benih.concat([i]))).map(x => x & 255)) % P256_.n;
  }
  const Q = ecMul_(nilai);
  d = nilai.toString(16).padStart(64, '0');
  pub = b64url_([4].concat(bigKeBytes_(Q[0], 32), bigKeBytes_(Q[1], 32)));
  store.setProperty('VAPID_D', d);
  store.setProperty('VAPID_PUB', pub);
  return { d, pub };
}

function jwtVapid_(endpoint, kunci, sekarang) {
  const aud = endpoint.match(/^https:\/\/[^/]+/)[0];
  const kepala = b64url_(teksKeBytes_(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const isi = b64url_(teksKeBytes_(JSON.stringify({ aud, exp: Math.floor(sekarang / 1000) + 12 * 3600, sub: 'https://yanzam.github.io/rph-ustazah-azyan/' })));
  const tanda = tandatanganEs256_(kepala + '.' + isi, kunci.d);
  return kepala + '.' + isi + '.' + b64url_(tanda);
}

function bacaLangganan_(store) {
  try { return JSON.parse(store.getProperty('NOTI_LANGGANAN') || '[]'); } catch (e) { return []; }
}
function tulisLangganan_(store, senarai) { store.setProperty('NOTI_LANGGANAN', JSON.stringify(senarai)); }

/** Tindakan aplikasi (perlu sesi): kunci, langgan, status, uji, henti. */
function urusNotifikasi_(body, store) {
  const senarai = bacaLangganan_(store);
  if (body.action === 'noti.kunci') return { kunci: kunciVapid_(store).pub };
  const endpoint = typeof body.endpoint === 'string' ? body.endpoint : '';
  const index = senarai.findIndex(s => s.endpoint === endpoint);
  if (body.action === 'noti.status') return index < 0 ? { aktif: false } : { aktif: true, id: senarai[index].id, jenis: senarai[index].jenis };
  if (body.action === 'noti.henti') {
    if (index >= 0) { store.deleteProperty('NOTI_Q_' + senarai[index].id); senarai.splice(index, 1); tulisLangganan_(store, senarai); }
    return { ok: true };
  }
  if (body.action === 'noti.langgan') {
    const kunci = body.kunci || {};
    if (!NOTI_HOS_.test(endpoint) || endpoint.length > 1000) return { error: 'Alamat langganan push tidak sah.' };
    if (typeof kunci.p256dh !== 'string' || typeof kunci.auth !== 'string') return { error: 'Kunci langganan push tidak sah.' };
    const jenis = {};
    for (const j of NOTI_JENIS_) jenis[j] = !body.jenis || body.jenis[j] !== false;
    if (Array.isArray(body.hariSekolah)) {
      const hari = body.hariSekolah.filter(t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t)).slice(0, 400);
      store.setProperty('NOTI_HARI_SEKOLAH', JSON.stringify(hari));
    }
    const sedia = index >= 0 ? senarai[index] : null;
    const item = { id: sedia ? sedia.id : Utilities.getUuid(), rahsia: sedia ? sedia.rahsia : Utilities.getUuid() + Utilities.getUuid(), endpoint, jenis, dicipta: sedia ? sedia.dicipta : new Date().toISOString() };
    if (index >= 0) senarai[index] = item; else senarai.push(item);
    while (senarai.length > 6) { const lama = senarai.shift(); store.deleteProperty('NOTI_Q_' + lama.id); }
    tulisLangganan_(store, senarai);
    return { id: item.id, rahsia: item.rahsia, jenis };
  }
  if (body.action === 'noti.uji') {
    if (index < 0) return { error: 'Peranti ini belum melanggan notifikasi.' };
    beratur_(store, senarai[index], [{ tajuk: 'Notifikasi berfungsi', isi: 'Peringatan RPH dan waktu kelas akan muncul begini.', tag: 'uji' }]);
    const hasil = hantarPush_(store, senarai[index], kunciVapid_(store));
    return hasil.ok ? { ok: true } : { error: 'Push gagal dihantar (' + hasil.kod + ').' };
  }
  return { error: 'Tindakan tidak dikenali.' };
}

/** Tindakan service worker (tanpa sesi): ambil mesej beratur dengan rahsia langganan. */
function ambilNotifikasi_(body, store) {
  const sub = bacaLangganan_(store).find(s => s.id === body.id);
  if (!sub || typeof body.rahsia !== 'string' || body.rahsia !== sub.rahsia) return { error: 'Langganan tidak sah.' };
  let q = [];
  try { q = JSON.parse(store.getProperty('NOTI_Q_' + sub.id) || '[]'); } catch (e) { q = []; }
  store.deleteProperty('NOTI_Q_' + sub.id);
  const had = Date.now() - 6 * 3600 * 1000;
  return { mesej: q.filter(m => m.masa > had) };
}

function beratur_(store, sub, mesej) {
  let q = [];
  try { q = JSON.parse(store.getProperty('NOTI_Q_' + sub.id) || '[]'); } catch (e) { q = []; }
  const masa = Date.now();
  q = q.concat(mesej.map(m => ({ ...m, masa }))).slice(-8);
  store.setProperty('NOTI_Q_' + sub.id, JSON.stringify(q));
}

function hantarPush_(store, sub, kunci) {
  const jwt = jwtVapid_(sub.endpoint, kunci, Date.now());
  const res = UrlFetchApp.fetch(sub.endpoint, {
    method: 'post', muteHttpExceptions: true, payload: '',
    headers: { Authorization: 'vapid t=' + jwt + ', k=' + kunci.pub, TTL: '3600', Urgency: 'high' },
  });
  const kod = res.getResponseCode();
  if (kod === 404 || kod === 410) {
    tulisLangganan_(store, bacaLangganan_(store).filter(s => s.id !== sub.id));
    store.deleteProperty('NOTI_Q_' + sub.id);
  }
  return { ok: kod >= 200 && kod < 300, kod };
}

// ---------- Semakan berjadual ----------

/** Jalankan sekali dari editor Apps Script untuk memasang pencetus setiap minit. */
function pasangNotifikasi() {
  for (const t of ScriptApp.getProjectTriggers()) if (t.getHandlerFunction() === 'semakNotifikasi') ScriptApp.deleteTrigger(t);
  ScriptApp.newTrigger('semakNotifikasi').timeBased().everyMinutes(1).create();
  kunciVapid_(PropertiesService.getScriptProperties());
}

function tambahHariIso_(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function minit_(hhmm) { return Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)); }

function jadualNoti_(store) {
  const cache = CacheService.getScriptCache();
  const simpan = cache.get('noti:jadual');
  if (simpan) return JSON.parse(simpan);
  const book = SpreadsheetApp.openById(store.getProperty('SPREADSHEET_ID'));
  const baca = nama => {
    const sheet = book.getSheetByName(nama);
    const n = sheet ? sheet.getLastRow() - 1 : 0;
    return n > 0 ? sheet.getRange(2, 1, n, 2).getValues().map(r => ({ ...JSON.parse(r[1]), id: r[0] })) : [];
  };
  const kelas = baca('Senarai_Kelas');
  const slot = baca('Jadual_Waktu').flatMap(w => {
    const k = kelas.find(x => x.id === w.kelasId);
    return k ? [{ id: w.id, hari: w.hari, mula: w.mula, tamat: w.tamat, kelas: k.nama, tingkatan: k.tingkatan }] : [];
  });
  cache.put('noti:jadual', JSON.stringify(slot), 3600);
  return slot;
}
/** Program sekolah (julat tarikh): hari ini tiada peringatan RPH. */
function programNoti_(store) {
  const cache = CacheService.getScriptCache();
  const simpan = cache.get('noti:program');
  if (simpan) return JSON.parse(simpan);
  const sheet = SpreadsheetApp.openById(store.getProperty('SPREADSHEET_ID')).getSheetByName('Program_Sekolah');
  const n = sheet ? sheet.getLastRow() - 1 : 0;
  const program = n > 0 ? sheet.getRange(2, 2, n, 1).getValues().map(r => JSON.parse(r[0])).map(p => ({ mula: p.mula, tamat: p.tamat })) : [];
  cache.put('noti:program', JSON.stringify(program), 3600);
  return program;
}
function rekodNoti_(store) {
  const sheet = SpreadsheetApp.openById(store.getProperty('SPREADSHEET_ID')).getSheetByName('Rekod_RPH');
  const n = sheet ? sheet.getLastRow() - 1 : 0;
  return n > 0 ? sheet.getRange(2, 1, n, 2).getValues().map(r => JSON.parse(r[1])) : [];
}

/** Logik mesej (tulen, boleh diuji): hasilkan senarai mesej bagi masa semasa. */
function mesejNotifikasi_(c) {
  const { tarikh, masa, hariSekolah, slot, rekod, dihantar } = c;
  const keluar = [];
  const sekolah = new Set(hariSekolah);
  const hariMinggu = t => new Date(t + 'T00:00:00Z').getUTCDay();
  const slotPada = t => sekolah.has(t) ? slot.filter(s => s.hari === hariMinggu(t)).sort((a, b) => a.mula.localeCompare(b.mula)) : [];
  const rph = (t, s) => rekod ? rekod.find(r => r.tarikh === t && (r.slotId === s.id || (r.kelas === s.kelas && r.mula === s.mula))) : undefined;
  const nama = s => (/^\d/.test(s.kelas) ? s.kelas : s.tingkatan + ' ' + s.kelas);
  const ringkas = (t, senarai) => {
    const belum = senarai.filter(s => !rph(t, s)), draf = senarai.filter(s => { const r = rph(t, s); return r && r.status !== 'Lengkap'; });
    return { belum, draf, kurang: belum.length + draf.length };
  };
  const huraian = (t, r) => [
    r.belum.length ? 'Belum dibuat: ' + r.belum.map(s => nama(s) + ' (' + s.mula + ')').join(', ') : '',
    r.draf.length ? 'Belum lengkap: ' + r.draf.map(s => nama(s) + ' (' + s.mula + ')').join(', ') : '',
  ].filter(Boolean).join('. ');
  const formatTarikh = t => { const b = ['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis']; const [, m, h] = t.split('-').map(Number); return h + ' ' + b[m - 1]; };
  const namaHari = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];

  // 1. Kelas 10 minit lagi.
  const kini = minit_(masa);
  for (const s of slotPada(tarikh)) {
    const baki = minit_(s.mula) - kini;
    const kunci = 'kelas:' + s.id;
    if (baki > 0 && baki <= 10 && !dihantar.includes(kunci)) {
      const r = rph(tarikh, s);
      keluar.push({ jenis: 'kelas', kunci, tajuk: 'Kelas ' + nama(s) + ' dalam ' + baki + ' minit', isi: s.mula + '–' + s.tamat + ' · ' + (r ? (r.status === 'Lengkap' ? 'RPH lengkap' + (r.tajuk ? ': ' + r.tajuk : '') : 'RPH masih ' + r.status.toLowerCase()) : 'RPH belum dibuat'), tag: 'kelas-' + s.id });
    }
  }
  // 2. RPH hari ini (pagi) dan hari sekolah seterusnya (malam).
  if (masa >= NOTI_MASA_.pagi && masa < '12:00' && !dihantar.includes('pagi')) {
    const r = ringkas(tarikh, slotPada(tarikh));
    keluar.push({ jenis: 'harian', kunci: 'pagi', senyap: !r.kurang, tajuk: 'RPH hari ini belum lengkap (' + r.kurang + ')', isi: huraian(tarikh, r), tag: 'harian' });
  }
  if (masa >= NOTI_MASA_.malam && !dihantar.includes('malam')) {
    const esok = hariSekolah.filter(t => t > tarikh).sort()[0];
    if (esok && esok <= tambahHariIso_(tarikh, 4)) {
      const r = ringkas(esok, slotPada(esok));
      keluar.push({ jenis: 'harian', kunci: 'malam', senyap: !r.kurang, tajuk: 'RPH ' + namaHari[hariMinggu(esok)] + ' (' + formatTarikh(esok) + ') belum siap: ' + r.kurang, isi: huraian(esok, r), tag: 'harian' });
    } else keluar.push({ jenis: 'harian', kunci: 'malam', senyap: true });
  }
  // 3. Jumaat: persediaan minggu depan.
  if (hariMinggu(tarikh) === 5 && masa >= NOTI_MASA_.jumaat && !dihantar.includes('jumaat')) {
    const isnin = tambahHariIso_(tarikh, 3);
    const depan = hariSekolah.filter(t => t >= isnin && t <= tambahHariIso_(isnin, 4)).sort();
    const ini = hariSekolah.filter(t => t >= tambahHariIso_(tarikh, -4) && t <= tarikh);
    let kurangDepan = 0, jumlahDepan = 0, kurangIni = 0;
    for (const t of depan) { const sl = slotPada(t); jumlahDepan += sl.length; kurangDepan += ringkas(t, sl).kurang; }
    for (const t of ini) kurangIni += ringkas(t, slotPada(t)).kurang;
    let isi;
    if (!depan.length) isi = 'Minggu depan cuti persekolahan. Selamat bercuti!';
    else if (!kurangDepan) isi = 'Semua ' + jumlahDepan + ' RPH minggu depan (' + formatTarikh(depan[0]) + '–' + formatTarikh(depan[depan.length - 1]) + ') sudah lengkap. Selamat berehat!';
    else isi = 'Minggu depan (' + formatTarikh(depan[0]) + '–' + formatTarikh(depan[depan.length - 1]) + '): ' + kurangDepan + ' daripada ' + jumlahDepan + ' RPH belum lengkap. Boleh jana sekarang di menu Jana RPH.';
    if (kurangIni) isi += ' Minggu ini masih ' + kurangIni + ' RPH belum lengkap.';
    keluar.push({ jenis: 'jumaat', kunci: 'jumaat', tajuk: 'Hujung minggu: semak RPH', isi, tag: 'jumaat' });
  }
  return keluar;
}

/** Pencetus setiap minit. */
function semakNotifikasi() {
  const store = PropertiesService.getScriptProperties();
  const senarai = bacaLangganan_(store);
  if (!senarai.length || !store.getProperty('SPREADSHEET_ID')) return;
  const sekarang = new Date();
  const tarikh = Utilities.formatDate(sekarang, NOTI_ZON_, 'yyyy-MM-dd');
  const masa = Utilities.formatDate(sekarang, NOTI_ZON_, 'HH:mm');
  if (masa < '06:00' || masa > '22:00') return;
  let hariSekolah = [];
  try { hariSekolah = JSON.parse(store.getProperty('NOTI_HARI_SEKOLAH') || '[]'); } catch (e) { hariSekolah = []; }
  const program = programNoti_(store);
  hariSekolah = hariSekolah.filter(t => !program.some(p => p.mula <= t && t <= p.tamat));
  let rekodHantar;
  try { rekodHantar = JSON.parse(store.getProperty('NOTI_DIHANTAR') || '{}'); } catch (e) { rekodHantar = {}; }
  const dihantar = rekodHantar.tarikh === tarikh ? rekodHantar.kunci : [];
  const slot = jadualNoti_(store);
  // Baca rekod RPH hanya bila ada mesej yang mungkin perlu dihantar (elak baca Sheets setiap minit).
  const awal = mesejNotifikasi_({ tarikh, masa, hariSekolah, slot, rekod: null, dihantar });
  if (!awal.length) return;
  const mesej = mesejNotifikasi_({ tarikh, masa, hariSekolah, slot, rekod: rekodNoti_(store), dihantar });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  const sasaran = [];
  try {
    store.setProperty('NOTI_DIHANTAR', JSON.stringify({ tarikh, kunci: dihantar.concat(mesej.map(m => m.kunci)) }));
    for (const sub of bacaLangganan_(store)) {
      const milik = mesej.filter(m => !m.senyap && sub.jenis && sub.jenis[m.jenis] !== false).map(m => ({ tajuk: m.tajuk, isi: m.isi, tag: m.tag }));
      if (milik.length) { beratur_(store, sub, milik); sasaran.push(sub); }
    }
  } finally { lock.releaseLock(); }
  if (!sasaran.length) return;
  const kunci = kunciVapid_(store);
  for (const sub of sasaran) {
    try { hantarPush_(store, sub, kunci); } catch (e) { console.error('Push gagal', e); }
  }
}
