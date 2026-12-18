const HELAIAN_RPH = {
  Tetapan_Pengguna: ['id', 'data', 'dikemasKini'],
  Profil_Guru: ['id', 'data', 'dikemasKini'],
  Rekod_RPH: ['id', 'data', 'dikemasKini'],
  Data_DSKP: ['id', 'data', 'dikemasKini'],
  Takwim_KPM: ['id', 'data', 'dikemasKini'],
  Jadual_Waktu: ['id', 'data', 'dikemasKini'],
  Senarai_Kelas: ['id', 'data', 'dikemasKini'],
  Senarai_Tempat: ['id', 'data', 'dikemasKini'],
  Aktiviti_Kegemaran: ['id', 'data', 'dikemasKini'],
  Tetapan_Google_Drive: ['id', 'data', 'dikemasKini'],
  Folder_Google_Drive: ['id', 'data', 'dikemasKini'],
  Tetapan_Notifikasi: ['id', 'data', 'dikemasKini'],
  Langganan_Notifikasi: ['id', 'data', 'dikemasKini'],
  Sejarah_Perubahan_Jadual: ['id', 'data', 'dikemasKini'],
  Tarikh_Peperiksaan: ['id', 'data', 'dikemasKini'],
};

function sediakanPangkalanData() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (!id) throw new Error('Tetapkan SPREADSHEET_ID dalam Script Properties.');
    const book = SpreadsheetApp.openById(id);
    for (const [name, columns] of Object.entries(HELAIAN_RPH)) {
      const sheet = book.getSheetByName(name) || book.insertSheet(name);
      if (sheet.getLastRow() === 0) {
        sheet.getRange(1, 1, 1, columns.length).setValues([columns]);
        sheet.setFrozenRows(1);
      } else {
        const header = sheet.getRange(1, 1, 1, columns.length).getValues()[0];
        if (columns.some((column, index) => column !== header[index])) {
          throw new Error('Tajuk lajur tidak sepadan pada helaian ' + name);
        }
      }
    }
    sediakanTempatAsalRph_(book);
  } finally {
    lock.releaseLock();
  }
}
