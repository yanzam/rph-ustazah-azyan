function rujukanRph_(body, store) {
  const id = store.getProperty('SPREADSHEET_ID');
  if (!id) return { error: 'Pangkalan data Google Sheets belum dikonfigurasi.' };
  const book = SpreadsheetApp.openById(id);
  function baca(nama) {
    const sheet = book.getSheetByName(nama);
    if (!sheet) throw new Error('Helaian belum disediakan.');
    return sheet.getLastRow() < 2 ? [] : sheet.getRange(2, 2, sheet.getLastRow() - 1, 1)
      .getValues().map(row => JSON.parse(row[0]));
  }
  return { dskp: baca('Data_DSKP'), takwim: baca('Takwim_KPM') };
}

function importDskpJson_(body, store) {
  const id = store.getProperty('SPREADSHEET_ID');
  if (!id) return { error: 'Pangkalan data Google Sheets belum dikonfigurasi.' };
  const items = body.dskp;
  if (!Array.isArray(items) || !items.length || items.length > 100) {
    return { error: 'Pilih antara 1 hingga 100 entri untuk setiap import.' };
  }
  const bidang = ['Al-Quran','Hadis','Akidah','Fikah','Sirah','Akhlak','Jawi'];
  const isText = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 1500;
  const clean = [];
  for (const item of items) {
    if (!item || !/^[1-5]$/.test(item.tingkatan) || !bidang.includes(item.bidang) ||
        ![item.tajuk, item.sk, item.sumber].every(isText) ||
        !Array.isArray(item.sp) || !item.sp.length || item.sp.length > 25 || !item.sp.every(isText)) {
      return { error: 'Semak tingkatan, bidang, tajuk, SK atau subbidang, senarai SP dan sumber bagi setiap entri.' };
    }
    clean.push({
      tingkatan: String(item.tingkatan), bidang: item.bidang, tajuk: item.tajuk.trim(),
      sk: item.sk.trim(), sp: [...new Set(item.sp.map(value => value.trim()))], sumber: item.sumber.trim(),
    });
  }
  const sheet = SpreadsheetApp.openById(id).getSheetByName('Data_DSKP');
  if (!sheet) return { error: 'Jalankan penyediaan pangkalan data dahulu.' };
  const key = item => JSON.stringify([item.tingkatan, item.bidang, item.tajuk, item.sk]).toLowerCase();
  const count = sheet.getLastRow() - 1;
  const seen = new Set(count > 0 ? sheet.getRange(2, 2, count, 1).getValues().map(row => key(JSON.parse(row[0]))) : []);
  const rows = [];
  const now = new Date().toISOString();
  for (const item of clean) {
    const identity = key(item);
    if (seen.has(identity)) continue;
    seen.add(identity);
    rows.push([Utilities.getUuid(), JSON.stringify(item), now]);
  }
  if (rows.length) sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
  SpreadsheetApp.flush();
  return { diimport: rows.length, dilangkau: clean.length - rows.length };
}
