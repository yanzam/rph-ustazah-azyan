// Pembantu AI (Google Gemini API, free tier sahaja).
// Pendekatan hibrid: SK, SP dan objektif datang daripada pangkalan data RPT/templat (tidak diubah oleh AI).
// AI hanya menyusun kriteria kejayaan, aktiviti (daripada senarai aktiviti templat RPH) dan elemen RPH
// (dipilih daripada senarai pilihan templat). Dipanggil hanya apabila guru menekan butang Jana AI.
//
// Free tier: gunakan kunci API daripada Google AI Studio bagi projek TANPA akaun pengebilan (billing).
// Had tambahan di bawah memastikan penggunaan kekal jauh di bawah kuota percuma.

// gemini-3.6-flash dahulu (model ringan kerap memulangkan senarai kosong); yang lain sebagai sandaran apabila kuota habis.
const MODEL_AI_ = ['gemini-3.6-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite'];
const MASA_AI_MS_ = 100000;
const HAD_AI_HARIAN_ = 40;
const HAD_AI_MINIT_ = 5;

function urusAi_(body, store) {
  if (body.action === 'ai.status') return { aktif: !!store.getProperty('GEMINI_KEY'), kiraan: kiraanAi_(store).kiraan, had: HAD_AI_HARIAN_ };
  if (body.action === 'ai.kunci') {
    const kunci = typeof body.kunci === 'string' ? body.kunci.trim() : '';
    if (!kunci) { store.deleteProperty('GEMINI_KEY'); return { aktif: false }; }
    // Format kunci Google berubah dari semasa ke semasa (contoh "AIza…" atau "AQ.…"); terima aksara boleh cetak tanpa ruang.
    if (!/^[\x21-\x7E]{20,200}$/.test(kunci)) return { error: 'Kunci API tidak sah: pastikan tiada ruang atau baris baharu.' };
    // Uji kunci terus dengan Google (senarai model, tidak menggunakan kuota jana).
    const uji = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { muteHttpExceptions: true, headers: { 'x-goog-api-key': kunci } });
    const kod = uji.getResponseCode();
    if (kod === 400 || kod === 401 || kod === 403) return { error: 'Kunci ditolak oleh Google (' + kod + '). Salin semula kunci penuh daripada Google AI Studio.' };
    store.setProperty('GEMINI_KEY', kunci);
    return { aktif: true, diuji: kod === 200 };
  }
  if (body.action === 'ai.jana') return janaAi_(body, store);
  return { error: 'Tindakan tidak dikenali.' };
}

function kiraanAi_(store) {
  const hari = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  const [tarikh, n] = String(store.getProperty('AI_KIRAAN') || '').split('|');
  return { hari, kiraan: tarikh === hari ? Number(n) || 0 : 0 };
}

function teksAi_(v, had) {
  return typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, had) : '';
}
function senaraiAi_(v, hadItem, hadTeks) {
  if (typeof v === 'string') v = v.split(/\n|،|,/);
  return Array.isArray(v) ? v.map(x => teksAi_(x, hadTeks)).filter(Boolean).slice(0, hadItem) : [];
}
// Padanan longgar dengan senarai pilihan templat (abaikan ruang, tanda petik dan baris kosong); pulangkan teks asal pilihan.
function padanPilihan_(nilai, pilihan) {
  if (!pilihan.length) return nilai;
  const n = s => String(s).replace(/["'“”‘’\s\u200c\u200d]/g, '');
  const peta = {};
  pilihan.forEach(p => { peta[n(p)] = p; });
  const hasil = [];
  nilai.forEach(v => {
    const p = peta[n(v)] || pilihan.find(x => n(x) && (n(v).indexOf(n(x)) >= 0 || n(x).indexOf(n(v)) >= 0) && n(v).length >= 2);
    if (p && hasil.indexOf(p) < 0) hasil.push(p);
  });
  return hasil;
}

function janaAi_(body, store) {
  const kunci = store.getProperty('GEMINI_KEY');
  if (!kunci) return { error: 'Kunci Gemini API belum disimpan. Tetapkan dalam Tetapan.' };
  const k = kiraanAi_(store);
  if (k.kiraan >= HAD_AI_HARIAN_) return { error: 'Had harian Jana AI (' + HAD_AI_HARIAN_ + ') telah dicapai. Cuba esok.' };
  const cache = CacheService.getScriptCache();
  const minit = Number(cache.get('ai:minit') || 0);
  if (minit >= HAD_AI_MINIT_) return { error: 'Terlalu banyak permintaan AI. Tunggu seminit.' };

  const d = body.data || {};
  const data = {
    tingkatan: /^[1-5]$/.test(String(d.tingkatan)) ? String(d.tingkatan) : '',
    bidang: teksAi_(d.bidang, 300), tajuk: teksAi_(d.tajuk, 300), sk: teksAi_(d.sk, 1500), sp: teksAi_(d.sp, 1500),
    objektif: teksAi_(d.objektif, 1500), minit: Math.max(0, Math.min(180, Number(d.minit) || 0)),
    aktiviti: senaraiAi_(d.aktiviti, 120, 300),
  };
  if (!data.tingkatan || !data.sp || !data.objektif) return { error: 'SP dan objektif daripada RPT perlu diisi dahulu.' };
  const pilihan = {};
  ['peta', 'aras', 'kbat', 'pentaksiran', 'pak21', 'emk', 'bbm', 'nilai', 'rujukan'].forEach(m => { pilihan[m] = senaraiAi_((d.pilihan || {})[m], 40, 120); });

  const sifat = { kriteria: { type: 'array', items: { type: 'string' }, minItems: 1 }, aktiviti: { type: 'array', items: { type: 'string' }, minItems: 5, maxItems: 10 } };
  // Tanpa enum (senarai Jawi panjang melambatkan Gemini); pilihan ditapis semula selepas jawapan diterima.
  Object.keys(pilihan).forEach(m => { sifat[m] = { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 3 }; });
  sifat.tp = { type: 'string', enum: ['1', '2', '3', '4', '5', '6'] };
  const skema = { type: 'object', properties: sifat, required: Object.keys(sifat) };

  const arahan = [
    'Anda pembantu guru Pendidikan Islam sekolah menengah di Malaysia (KSSM / DK 2027, KPM).',
    'Sediakan bahagian RPH berdasarkan data kurikulum di bawah SAHAJA. Jangan ubah, tambah atau reka SK, SP atau objektif.',
    'Semua teks dalam tulisan Jawi, gaya bahasa RPH rasmi. WAJIB isi SEMUA medan; jangan pulangkan senarai kosong.',
    'kriteria: satu kriteria kejayaan bagi setiap objektif, mengikut turutan objektif, setiap satu bermula dengan "داڤت".',
    'aktiviti: 5 hingga 8 baris mengikut turutan Induksi, Langkah 1, Langkah 2 (dan Amali/Hafazan jika sesuai), Penutup.',
    'Setiap baris aktiviti MESTI diambil daripada SENARAI AKTIVITI TEMPLAT; boleh disesuaikan sedikit dengan menyebut tajuk atau bahan pelajaran ini, tetapi jangan reka aktiviti baharu. Jangan letak nombor atau tanda "-" di depan.',
    'Pastikan aktiviti munasabah untuk tempoh ' + (data.minit || 60) + ' minit.',
    'peta, aras, kbat, pentaksiran, pak21, emk, bbm, nilai, rujukan: pilih 1 hingga 3 nilai paling sesuai bagi setiap satu, HANYA daripada senarai pilihan yang diberi.',
    'tp: tahap penguasaan sasaran (1 hingga 6) yang sepadan dengan aras objektif pelajaran ini.',
    '',
    'DATA KURIKULUM (daripada RPT / templat RPH):',
    'Tingkatan: ' + data.tingkatan,
    'Bidang: ' + data.bidang,
    'Topik: ' + data.tajuk,
    'Standard Kandungan:\n' + data.sk,
    'Standard Pembelajaran:\n' + data.sp,
    'Objektif:\n' + data.objektif,
    '',
    'SENARAI AKTIVITI TEMPLAT (tajuk dalam huruf besar ialah peringkat):',
    data.aktiviti.join('\n'),
    '',
    'SENARAI PILIHAN ELEMEN:',
    Object.keys(pilihan).map(m => m + ': ' + pilihan[m].join(' | ')).join('\n'),
  ].join('\n');

  cache.put('ai:minit', String(minit + 1), 60);
  let akhir = '';
  const mula = Date.now();
  for (const model of MODEL_AI_) {
    if (Date.now() - mula > MASA_AI_MS_) { akhir = 'masa'; break; }
    for (const denganSkema of [true, false]) {
      const config = { responseMimeType: 'application/json', temperature: 0.4, maxOutputTokens: 8192 };
      // Tanpa "thinking" supaya jawapan pantas; jika model menolak tetapan ini (400), cuba semula tanpanya.
      if (denganSkema) { config.responseJsonSchema = skema; config.thinkingConfig = { thinkingBudget: 0 }; }
      const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { 'x-goog-api-key': kunci },
        payload: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: arahan }] }], generationConfig: config }),
      });
      const kod = res.getResponseCode();
      if (kod === 200) {
        store.setProperty('AI_KIRAAN', k.hari + '|' + (k.kiraan + 1));
        let hasil = null, sebab = '';
        try {
          const json = JSON.parse(res.getContentText());
          const calon = (json.candidates || [])[0] || {};
          sebab = calon.finishReason || (json.promptFeedback || {}).blockReason || '';
          const teks = ((calon.content || {}).parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
          const a = teks.indexOf('{'), b = teks.lastIndexOf('}');
          if (a >= 0 && b > a) hasil = JSON.parse(teks.slice(a, b + 1));
        } catch (e) { hasil = null; }
        // Jawapan tidak lengkap / tidak sah: cuba model seterusnya.
        if (!hasil || typeof hasil !== 'object') { akhir = 'baca:' + (sebab || 'format'); break; }
        const ai = { kriteria: senaraiAi_(hasil.kriteria, 12, 400), aktiviti: senaraiAi_(hasil.aktiviti, 12, 400) };
        Object.keys(pilihan).forEach(m => { ai[m] = padanPilihan_(senaraiAi_(hasil[m], 5, 120), pilihan[m]); });
        // Jawapan separuh kosong (model ringan kadangkala memulangkan senarai kosong): cuba model seterusnya.
        const elemenAda = Object.keys(pilihan).filter(m => ai[m].length).length;
        if (ai.aktiviti.length < 3 || !ai.kriteria.length || elemenAda < Object.keys(pilihan).length - 2) { akhir = 'baca:kosong'; break; }
        if (/^[1-6]$/.test(String(hasil.tp))) ai.tp = String(hasil.tp);
        return { ai, model, kiraan: k.kiraan + 1, had: HAD_AI_HARIAN_ };
      }
      if (kod === 401 || kod === 403) return { error: 'Kunci Gemini API ditolak. Semak kunci dalam Tetapan.' };
      akhir = String(kod);
      // 400 dengan skema: cuba sekali lagi tanpa skema. 404 (model tiada) / 429 (kuota percuma model ini habis): model seterusnya.
      if (!(kod === 400 && denganSkema)) break;
    }
  }
  if (akhir.indexOf('baca:') === 0) return { error: 'Jawapan AI tidak lengkap (' + akhir.slice(5) + '). Cuba lagi.' };
  if (akhir === 'masa') return { error: 'Gemini mengambil masa terlalu lama. Cuba lagi sebentar.' };
  if (akhir === '429') return { error: 'Kuota percuma Gemini telah habis buat masa ini. Cuba lagi kemudian.' };
  return { error: 'Gemini tidak dapat menjana sekarang (' + akhir + '). Cuba lagi kemudian.' };
}
