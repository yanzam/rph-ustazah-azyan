const TEMPAT_ASAL_RPH = ['Kelas', 'Surau', 'Makmal Komputer', 'Bilik Pendidikan Islam', 'Dewan', 'Pusat Sumber', 'Padang', 'Lain-lain'];
const HELAIAN_OPERASI_RPH = { kelas: 'Senarai_Kelas', tempat: 'Senarai_Tempat', jadual: 'Jadual_Waktu', peperiksaan: 'Tarikh_Peperiksaan', program: 'Program_Sekolah' };
const PEPERIKSAAN_RPH = ['UPSA', 'UASA'];

function urusOperasiRph_(body, store) {
  const id = store.getProperty('SPREADSHEET_ID');
  if (!id) return { error: 'Pangkalan data Google Sheets belum dikonfigurasi.' };
  const book = SpreadsheetApp.openById(id);
  const sheets = {};
  const data = {};
  for (const [key, name] of Object.entries(HELAIAN_OPERASI_RPH)) {
    let sheet = book.getSheetByName(name);
    if (!sheet && (key === 'peperiksaan' || key === 'program')) {
      sheet = book.insertSheet(name);
      sheet.getRange(1, 1, 1, 3).setValues([['id', 'data', 'dikemasKini']]);
    }
    if (!sheet) return { error: 'Jalankan sediakanPangkalanData dahulu.' };
    sheets[key] = sheet;
    const count = sheet.getLastRow() - 1;
    data[key] = count > 0 ? sheet.getRange(2, 1, count, 2).getValues().map(row => ({
      ...JSON.parse(row[1]), id: row[0],
    })) : [];
  }
  if (body.action === 'operasi.senarai') return { operasi: data };
  const jenis = body.jenis;
  if (!Object.hasOwn(HELAIAN_OPERASI_RPH, jenis)) return { error: 'Jenis tetapan tidak sah.' };
  const index = body.id ? data[jenis].findIndex(item => item.id === body.id) : -1;
  if (body.id && index < 0) return { error: 'Rekod tidak ditemui. Muat semula tetapan.' };
  const sebelum = index >= 0 ? data[jenis][index] : null;
  const isDelete = body.action === 'operasi.padam';
  let seterusnya = null;
  if (isDelete) {
    if (index < 0) return { error: 'Rekod tidak ditemui.' };
    if (jenis === 'kelas' && data.jadual.some(slot => slot.kelasId === body.id)) {
      return { error: 'Kelas masih digunakan dalam jadual waktu. Kemas kini jadual terlebih dahulu.' };
    }
  } else {
    const item = body.item;
    if (!item || typeof item !== 'object') return { error: 'Maklumat belum lengkap.' };
    if (jenis === 'jadual') {
      if (!Number.isInteger(item.hari) || item.hari < 0 || item.hari > 6) return { error: 'Pilih hari yang sah.' };
      if (!data.kelas.some(kelas => kelas.id === item.kelasId)) return { error: 'Pilih kelas yang telah didaftarkan.' };
      const masa = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
      if (typeof item.mula !== 'string' || typeof item.tamat !== 'string' ||
          !masa.test(item.mula) || !masa.test(item.tamat) || item.mula >= item.tamat) {
        return { error: 'Masa tamat mesti selepas masa mula.' };
      }
      const overlap = data.jadual.find(slot => slot.id !== body.id && slot.hari === item.hari &&
        slot.mula < item.tamat && item.mula < slot.tamat);
      if (overlap) return { error: 'Waktu bertindih dengan slot ' + overlap.mula + '–' + overlap.tamat + '.' };
      seterusnya = { hari: item.hari, kelasId: item.kelasId, mula: item.mula, tamat: item.tamat, mataPelajaran: 'Pendidikan Islam' };
    } else if (jenis === 'program') {
      const nama = typeof item.nama === 'string' ? item.nama.trim() : '';
      if (!nama || nama.length > 100) return { error: 'Masukkan nama program antara 1 hingga 100 aksara.' };
      const sah = t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && new Date(t + 'T00:00:00Z').toISOString().slice(0, 10) === t;
      if (!sah(item.mula) || !sah(item.tamat)) return { error: 'Masukkan tarikh program yang sah.' };
      if (item.mula > item.tamat) return { error: 'Tarikh tamat mesti pada atau selepas tarikh mula.' };
      seterusnya = { nama, mula: item.mula, tamat: item.tamat };
    } else if (jenis === 'peperiksaan') {
      if (!PEPERIKSAAN_RPH.includes(item.kod)) return { error: 'Jenis peperiksaan tidak sah.' };
      const sah = t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && new Date(t + 'T00:00:00Z').toISOString().slice(0, 10) === t;
      if (!sah(item.mula) || !sah(item.tamat)) return { error: 'Masukkan tarikh peperiksaan yang sah.' };
      if (item.mula > item.tamat) return { error: 'Tarikh tamat mesti pada atau selepas tarikh mula.' };
      if (data.peperiksaan.some(other => other.id !== body.id && other.kod === item.kod)) return { error: 'Tarikh ' + item.kod + ' sudah ditetapkan.' };
      seterusnya = { kod: item.kod, mula: item.mula, tamat: item.tamat };
    } else {
      const nama = typeof item.nama === 'string' ? item.nama.trim() : '';
      if (!nama || nama.length > 100) return { error: 'Masukkan nama antara 1 hingga 100 aksara.' };
      const tingkatan = typeof item.tingkatan === 'string' ? item.tingkatan.trim() : '';
      if (jenis === 'kelas' && !/^[1-9]\d?$/.test(tingkatan)) return { error: 'Masukkan nombor tingkatan yang sah.' };
      if (data[jenis].some(other => other.id !== body.id && other.nama.toLowerCase() === nama.toLowerCase() &&
          (jenis === 'tempat' || other.tingkatan === tingkatan))) return { error: 'Nama ini sudah digunakan.' };
      const murid = Number(item.murid);
      if (jenis === 'kelas' && item.murid !== undefined && item.murid !== '' && (!Number.isInteger(murid) || murid < 0 || murid > 99)) return { error: 'Bilangan murid mesti antara 0 hingga 99.' };
      seterusnya = jenis === 'kelas' ? (Number.isInteger(murid) && murid > 0 ? { nama, tingkatan, murid } : { nama, tingkatan }) : { nama };
    }
  }
  const sekarang = new Date().toISOString();
  const key = sebelum ? sebelum.id : Utilities.getUuid();
  const sheet = sheets[jenis];
  const history = jenis === 'jadual' ? book.getSheetByName('Sejarah_Perubahan_Jadual') : null;
  if (jenis === 'jadual' && !history) return { error: 'Helaian sejarah jadual belum disediakan.' };
  if (isDelete) sheet.deleteRow(index + 2);
  else {
    const row = [key, JSON.stringify(seterusnya), sekarang];
    if (index < 0) sheet.appendRow(row);
    else sheet.getRange(index + 2, 1, 1, row.length).setValues([row]);
  }
  if (history) history.appendRow([Utilities.getUuid(), JSON.stringify({ slotId: key, sebelum, selepas: seterusnya }), sekarang]);
  SpreadsheetApp.flush();
  return { ok: true, id: key };
}

function sediakanTempatAsalRph_(book) {
  const sheet = book.getSheetByName('Senarai_Tempat');
  const store = PropertiesService.getScriptProperties();
  if (store.getProperty('TEMPAT_ASAL_RPH_DISEDIAKAN') === book.getId()) return;
  if (sheet.getLastRow() === 1) {
    const now = new Date().toISOString();
    const rows = TEMPAT_ASAL_RPH.map(nama => [Utilities.getUuid(), JSON.stringify({ nama }), now]);
    sheet.getRange(2, 1, rows.length, 3).setValues(rows);
  }
  SpreadsheetApp.flush();
  store.setProperty('TEMPAT_ASAL_RPH_DISEDIAKAN', book.getId());
}
