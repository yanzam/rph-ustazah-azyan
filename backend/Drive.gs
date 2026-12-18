function folderDrive_(body, store) {
  const lama = store.getProperty('DRIVE_FOLDER_ID');
  if (body.action === 'drive.putus') {
    store.deleteProperty('DRIVE_FOLDER_ID');
    return { ok: true };
  }
  const pautan = typeof body.pautan === 'string' ? body.pautan.trim() : '';
  const padanan = /^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)(?:[/?#]|$)/.exec(pautan);
  const id = pautan ? padanan && padanan[1] : lama;
  if (!id) {
    if (body.action === 'drive.status' && !pautan) return { status: 'Belum disambungkan' };
    return { error: 'Tampal pautan folder Google Drive yang sah.' };
  }
  try {
    const folder = DriveApp.getFolderById(id);
    if (folder.isTrashed()) return { error: 'Folder berada dalam tong sampah.' };
    if (body.action === 'drive.simpan') store.setProperty('DRIVE_FOLDER_ID', id);
    return { id, nama: folder.getName(), pautan: folder.getUrl(), status: 'Disambungkan' };
  } catch (error) {
    return { error: 'Folder tidak dapat dibuka. Berikan akses kepada pemilik Apps Script dan cuba lagi.' };
  }
}

function muatNaikPdfRph_(body, store) {
  if (typeof body.id !== 'string' || typeof body.versi !== 'string' ||
      typeof body.pdf !== 'string' || body.pdf.length > 6000000 || !/^JVBERi0[A-Za-z0-9+/=]+$/.test(body.pdf)) {
    return { error: 'Fail PDF tidak sah atau melebihi saiz yang dibenarkan.' };
  }
  const bookId = store.getProperty('SPREADSHEET_ID');
  if (!bookId) return { error: 'Pangkalan data belum dikonfigurasi.' };
  const book = SpreadsheetApp.openById(bookId);
  const sheet = book.getSheetByName('Rekod_RPH');
  const folderSheet = book.getSheetByName('Folder_Google_Drive');
  if (!sheet || !folderSheet) return { error: 'Jalankan sediakanPangkalanData dahulu.' };
  const count = sheet.getLastRow() - 1;
  const rows = count > 0 ? sheet.getRange(2, 1, count, 3).getValues() : [];
  const index = rows.findIndex(row => row[0] === body.id);
  if (index < 0 || new Date(rows[index][2]).toISOString() !== body.versi) {
    return { error: 'Muat semula senarai dan pilih versi terkini RPH.' };
  }
  const data = JSON.parse(rows[index][1]);
  if (data.status !== 'Lengkap') return { error: 'Tandakan dan simpan RPH sebagai Lengkap sebelum memuat naik PDF.' };
  if (data.drive && data.drive.versi === body.versi) return { drive: data.drive };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.tarikh) || !/^\d{1,2}$/.test(data.minggu) || Number(data.minggu) < 1) {
    return { error: 'Isi tarikh dan minggu persekolahan sebelum memuat naik PDF.' };
  }
  const rootId = store.getProperty('DRIVE_FOLDER_ID');
  if (!rootId) return { error: 'Sambungkan folder Google Drive dahulu.' };
  function anak(parent, name) {
    const iterator = parent.getFoldersByName(name);
    return iterator.hasNext() ? iterator.next() : parent.createFolder(name);
  }
  const bulanNama = ['JANUARI','FEBRUARI','MAC','APRIL','MEI','JUN','JULAI','OGOS','SEPTEMBER','OKTOBER','NOVEMBER','DISEMBER'];
  const hariNama = ['AHAD','ISNIN','SELASA','RABU','KHAMIS','JUMAAT','SABTU'];
  const date = new Date(data.tarikh + 'T00:00:00Z');
  const tahun = data.tarikh.slice(0, 4);
  const bulan = bulanNama[date.getUTCMonth()];
  const minggu = 'MINGGU ' + Number(data.minggu);
  const hari = hariNama[date.getUTCDay()];
  const tag = body.versi.replace(/[^0-9]/g, '');
  const name = hari + '-' + data.tarikh + '-' + body.id + '-' + tag + '.pdf';
  const folder = anak(anak(anak(DriveApp.getFolderById(rootId), tahun), bulan), minggu);
  const matches = folder.getFilesByName(name);
  const file = matches.hasNext() ? matches.next() :
    folder.createFile(Utilities.newBlob(Utilities.base64Decode(body.pdf), 'application/pdf', name));
  const folderId = folder.getId();
  const folderCount = folderSheet.getLastRow() - 1;
  const folderIds = folderCount > 0 ? folderSheet.getRange(2, 1, folderCount, 1).getValues().flat() : [];
  if (!folderIds.includes(folderId)) {
    folderSheet.appendRow([folderId, JSON.stringify({ rootId, tahun, bulan, minggu }), new Date().toISOString()]);
  }
  data.drive = { url: file.getUrl(), failId: file.getId(), folderId, versi: body.versi };
  sheet.getRange(index + 2, 2, 1, 1).setValues([[JSON.stringify(data)]]);
  SpreadsheetApp.flush();
  return { drive: data.drive };
}
