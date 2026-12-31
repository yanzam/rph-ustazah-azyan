const KPM_2027_B_SUMBER = 'https://www.moe.gov.my/storage/files/shares/Takwim/Takwim%20Persekolahan/Kalendar%20Akademik%20Tahun%202027.pdf';

function barisKpm2027B_(negeri) {
  if (!negeri || typeof negeri !== 'string' || !negeri.trim()) {
    throw new Error('Tetapkan NEGERI_SEKOLAH dalam Script Properties untuk cuti Deepavali.');
  }
  const sarawak = negeri.trim().toLowerCase() === 'sarawak';
  const johor = negeri.trim().toLowerCase() === 'johor';
  const penggal = [
    ['2027-01-04', '2027-03-05', 1],
    ['2027-03-15', '2027-05-21', 10],
    ['2027-06-07', '2027-08-27', 20],
    ['2027-09-06', '2027-12-03', 32],
  ];
  const cuti = new Set([
    '2027-02-05', '2027-02-06', '2027-02-07', '2027-02-09',
    '2027-02-10', '2027-02-11', '2027-02-12',
    '2027-03-10', '2027-03-11',
    '2027-05-17', '2027-05-18', '2027-05-19', '2027-05-20', '2027-05-21',
    ...(johor ? ['2027-01-22', '2027-02-08', '2027-03-23', '2027-06-07', '2027-06-08', '2027-07-12', '2027-08-16', '2027-09-16'] : []),
    ...(sarawak ? ['2027-10-28'] : ['2027-10-27', '2027-10-28', '2027-10-29']),
  ]);
  const hariMs = 86400000;
  const hasil = [];
  for (let waktu = Date.parse('2027-01-04'); waktu <= Date.parse('2027-12-31'); waktu += hariMs) {
    const date = new Date(waktu);
    const tarikh = date.toISOString().slice(0, 10);
    const sesi = penggal.find(([mula, tamat]) => tarikh >= mula && tarikh <= tamat);
    const minggu = sesi ? sesi[2] + Math.floor((waktu - Date.parse(sesi[0])) / (7 * hariMs)) : null;
    const perluSemakan = tarikh === '2027-02-08' && !johor;
    const sekolah = !perluSemakan && Boolean(sesi) && date.getUTCDay() >= 1 && date.getUTCDay() <= 5 && !cuti.has(tarikh);
    hasil.push({ tarikh, minggu, sekolah, perluSemakan, kumpulan: 'B', sumber: KPM_2027_B_SUMBER });
  }
  return hasil;
}

function importKpm2027B() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const store = PropertiesService.getScriptProperties();
    const id = store.getProperty('SPREADSHEET_ID');
    if (!id) throw new Error('Tetapkan SPREADSHEET_ID dalam Script Properties.');
    const sheet = SpreadsheetApp.openById(id).getSheetByName('Takwim_KPM');
    if (!sheet) throw new Error('Jalankan sediakanPangkalanData dahulu.');
    const hasil = barisKpm2027B_(store.getProperty('NEGERI_SEKOLAH'));
    const count = sheet.getLastRow() - 1;
    const existing = new Map();
    if (count > 0) sheet.getRange(2, 1, count, 2).getValues().forEach(([key, data], i) => {
      const item = JSON.parse(data);
      existing.set(item.kumpulan + ':' + item.tarikh, { key, data, row: i + 2 });
    });
    const now = new Date().toISOString();
    const rows = [];
    for (const item of hasil) {
      const key = 'KPM-B-' + item.tarikh;
      const data = JSON.stringify(item);
      const lama = existing.get('B:' + item.tarikh);
      if (!lama) rows.push([key, data, now]);
      else if (lama.key === key && lama.data !== data) sheet.getRange(lama.row, 1, 1, 3).setValues([[key, data, now]]);
    }
    if (rows.length) sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
    SpreadsheetApp.flush();
    return rows.length;
  } finally {
    lock.releaseLock();
  }
}
