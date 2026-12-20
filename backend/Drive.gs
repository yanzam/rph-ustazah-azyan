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

const BULAN_DRIVE_ = ['JANUARI','FEBRUARI','MAC','APRIL','MEI','JUN','JULAI','OGOS','SEPTEMBER','OKTOBER','NOVEMBER','DISEMBER'];

function tarikhSahDrive_(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const date = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === iso;
}
/** 2027-01-11 -> 11-01-2027 */
function tarikhNamaDrive_(iso) {
  return iso.slice(8, 10) + '-' + iso.slice(5, 7) + '-' + iso.slice(0, 4);
}
function bersihNamaDrive_(nama) {
  return nama.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim();
}
/** Nama fail RPH: "KELAS TARIKH (MINGGU n) PAI.pdf", contoh "1 Arif 11-01-2027 (MINGGU 2) PAI.pdf". */
function namaFailRphDrive_(data) {
  const tingkatan = String(data.tingkatan || '').trim();
  const kelas = String(data.kelas || '').trim().replace(/^\d+\s*/, '');
  const label = [tingkatan, kelas].filter(Boolean).join(' ') || 'KELAS';
  return bersihNamaDrive_(label + ' ' + tarikhNamaDrive_(data.tarikh) + ' (MINGGU ' + Number(data.minggu) + ') PAI') + '.pdf';
}
/** Nama fail gabungan: "MINGGU n (mula - tamat).pdf". */
function namaFailMingguDrive_(minggu, mula, tamat) {
  return 'MINGGU ' + Number(minggu) + ' (' + tarikhNamaDrive_(mula) + ' - ' + tarikhNamaDrive_(tamat) + ').pdf';
}
function pdfSahDrive_(pdf, had) {
  return typeof pdf === 'string' && pdf.length <= had && /^JVBERi0[A-Za-z0-9+/=]+$/.test(pdf);
}

function konteksDrive_(store) {
  const bookId = store.getProperty('SPREADSHEET_ID');
  if (!bookId) return { error: 'Pangkalan data belum dikonfigurasi.' };
  const book = SpreadsheetApp.openById(bookId);
  const sheet = book.getSheetByName('Rekod_RPH');
  const folderSheet = book.getSheetByName('Folder_Google_Drive');
  if (!sheet || !folderSheet) return { error: 'Jalankan sediakanPangkalanData dahulu.' };
  const rootId = store.getProperty('DRIVE_FOLDER_ID');
  if (!rootId) return { error: 'Sambungkan folder Google Drive dahulu (Tetapan).' };
  const count = sheet.getLastRow() - 1;
  const rows = count > 0 ? sheet.getRange(2, 1, count, 3).getValues() : [];
  return { sheet, folderSheet, rootId, rows };
}

/** Folder TAHUN / BULAN / MINGGU n di bawah folder utama; direkod dalam Folder_Google_Drive. */
function folderMingguDrive_(ctx, tarikh, minggu) {
  function anak(parent, name) {
    const iterator = parent.getFoldersByName(name);
    return iterator.hasNext() ? iterator.next() : parent.createFolder(name);
  }
  const tahun = tarikh.slice(0, 4);
  const bulan = BULAN_DRIVE_[Number(tarikh.slice(5, 7)) - 1];
  const nama = 'MINGGU ' + Number(minggu);
  const folder = anak(anak(anak(DriveApp.getFolderById(ctx.rootId), tahun), bulan), nama);
  const folderId = folder.getId();
  const folderCount = ctx.folderSheet.getLastRow() - 1;
  const folderIds = folderCount > 0 ? ctx.folderSheet.getRange(2, 1, folderCount, 1).getValues().flat() : [];
  if (!folderIds.includes(folderId)) {
    ctx.folderSheet.appendRow([folderId, JSON.stringify({ rootId: ctx.rootId, tahun, bulan, minggu: nama }), new Date().toISOString()]);
  }
  return folder;
}

/** Fail lain dengan nama sama digantikan (dibuang ke tong sampah), kecuali fail milik RPH lain. */
function gantiFailDrive_(folder, name, pdf, milikLain) {
  const matches = folder.getFilesByName(name);
  const lama = [];
  while (matches.hasNext()) lama.push(matches.next());
  if (lama.some(file => milikLain(file.getId()))) return null;
  lama.forEach(file => file.setTrashed(true));
  return folder.createFile(Utilities.newBlob(Utilities.base64Decode(pdf), 'application/pdf', name));
}
function failDrive_(rows) {
  return rows.map(row => {
    try { return JSON.parse(row[1]).drive || null; } catch (error) { return null; }
  });
}

function muatNaikPdfRph_(body, store) {
  if (typeof body.id !== 'string' || typeof body.versi !== 'string' || !pdfSahDrive_(body.pdf, 6000000)) {
    return { error: 'Fail PDF tidak sah atau melebihi saiz yang dibenarkan.' };
  }
  const ctx = konteksDrive_(store);
  if (ctx.error) return ctx;
  const index = ctx.rows.findIndex(row => row[0] === body.id);
  if (index < 0 || new Date(ctx.rows[index][2]).toISOString() !== body.versi) {
    return { error: 'Muat semula senarai dan pilih versi terkini RPH.' };
  }
  const data = JSON.parse(ctx.rows[index][1]);
  if (data.status !== 'Lengkap') return { error: 'Tandakan dan simpan RPH sebagai Lengkap sebelum memuat naik PDF.' };
  if (data.drive && data.drive.versi === body.versi && !data.drive.gabungan) return { drive: data.drive };
  if (!tarikhSahDrive_(data.tarikh) || !/^\d{1,2}$/.test(data.minggu) || Number(data.minggu) < 1) {
    return { error: 'Isi tarikh dan minggu persekolahan sebelum memuat naik PDF.' };
  }
  const drives = failDrive_(ctx.rows);
  const milikLain = fileId => drives.some((drive, i) => i !== index && drive && drive.failId === fileId);
  const folder = folderMingguDrive_(ctx, data.tarikh, data.minggu);
  const asas = namaFailRphDrive_(data);
  let file = gantiFailDrive_(folder, asas, body.pdf, milikLain);
  if (!file) {
    const masa = String(data.mula || '').replace(':', '.');
    file = gantiFailDrive_(folder, asas.replace(/\.pdf$/, ' ' + (masa || body.id.slice(0, 4)) + '.pdf'), body.pdf, milikLain);
  }
  if (!file) return { error: 'Fail dengan nama yang sama sudah digunakan oleh RPH lain.' };
  data.drive = { url: file.getUrl(), failId: file.getId(), folderId: folder.getId(), versi: body.versi, nama: file.getName() };
  ctx.sheet.getRange(index + 2, 2, 1, 1).setValues([[JSON.stringify(data)]]);
  SpreadsheetApp.flush();
  return { drive: data.drive };
}

/** Satu PDF gabungan bagi semua RPH Lengkap dalam satu minggu. */
function muatNaikPdfMinggu_(body, store) {
  if (!Array.isArray(body.rph) || !body.rph.length || body.rph.length > 80 ||
      body.rph.some(item => !item || typeof item.id !== 'string' || typeof item.versi !== 'string')) {
    return { error: 'Senarai RPH minggu ini tidak sah.' };
  }
  if (!tarikhSahDrive_(body.mula) || !tarikhSahDrive_(body.tamat) || body.mula > body.tamat ||
      !/^\d{1,2}$/.test(String(body.minggu)) || Number(body.minggu) < 1) {
    return { error: 'Maklumat minggu tidak sah.' };
  }
  if (!pdfSahDrive_(body.pdf, 40000000)) return { error: 'Fail PDF gabungan tidak sah atau melebihi saiz yang dibenarkan.' };
  const ctx = konteksDrive_(store);
  if (ctx.error) return ctx;
  const indeks = [];
  for (const item of body.rph) {
    const index = ctx.rows.findIndex(row => row[0] === item.id);
    if (index < 0 || new Date(ctx.rows[index][2]).toISOString() !== item.versi) {
      return { error: 'Ada RPH yang telah berubah. Muat semula halaman dan cuba lagi.' };
    }
    const data = JSON.parse(ctx.rows[index][1]);
    if (data.status !== 'Lengkap') return { error: 'Semua RPH minggu ini mesti Lengkap sebelum dimuat naik.' };
    if (data.tarikh < body.mula || data.tarikh > body.tamat) return { error: 'Ada RPH di luar minggu ini.' };
    if (indeks.some(x => x.index === index)) return { error: 'Senarai RPH berulang.' };
    indeks.push({ index, data, versi: item.versi });
  }
  const folder = folderMingguDrive_(ctx, body.mula, body.minggu);
  const file = gantiFailDrive_(folder, namaFailMingguDrive_(body.minggu, body.mula, body.tamat), body.pdf, () => false);
  for (const { index, data, versi } of indeks) {
    data.drive = { url: file.getUrl(), failId: file.getId(), folderId: folder.getId(), versi, nama: file.getName(), gabungan: true };
    ctx.sheet.getRange(index + 2, 2, 1, 1).setValues([[JSON.stringify(data)]]);
  }
  SpreadsheetApp.flush();
  return { drive: { url: file.getUrl(), failId: file.getId(), folderId: folder.getId(), nama: file.getName(), gabungan: true } };
}

/** Poster cuti / peperiksaan (PNG) ke folder TAHUN / POSTER; fail lama yang sama nama digantikan. */
function muatNaikPoster_(body, store) {
  const png = body.png;
  if (typeof png !== 'string' || png.length > 8000000 || !/^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(png)) {
    return { error: 'Fail poster tidak sah atau melebihi saiz yang dibenarkan.' };
  }
  const asas = bersihNamaDrive_(String(body.nama || '').replace(/\.png$/i, '')).slice(0, 150);
  if (!asas || !tarikhSahDrive_(body.tarikh)) return { error: 'Maklumat poster tidak sah.' };
  const rootId = store.getProperty('DRIVE_FOLDER_ID');
  if (!rootId) return { error: 'Sambungkan folder Google Drive dahulu (Tetapan).' };
  function anak(parent, name) {
    const iterator = parent.getFoldersByName(name);
    return iterator.hasNext() ? iterator.next() : parent.createFolder(name);
  }
  const folder = anak(anak(DriveApp.getFolderById(rootId), body.tarikh.slice(0, 4)), 'POSTER');
  const nama = asas + '.png';
  const lama = folder.getFilesByName(nama);
  while (lama.hasNext()) lama.next().setTrashed(true);
  const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(png), 'image/png', nama));
  return { drive: { url: file.getUrl(), failId: file.getId(), folderId: folder.getId(), nama } };
}
