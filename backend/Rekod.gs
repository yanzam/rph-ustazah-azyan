function urusRekod_(body, store) {
  const id = store.getProperty('SPREADSHEET_ID');
  if (!id) return { error: 'Pangkalan data Google Sheets belum dikonfigurasi.' };
  const sheet = SpreadsheetApp.openById(id).getSheetByName('Rekod_RPH');
  if (!sheet) return { error: 'Jalankan penyediaan pangkalan data terlebih dahulu.' };
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues() : [];
  if (body.action === 'rph.senarai') return { rekod: rows.map(row => ({
    ...JSON.parse(row[1]), id: row[0], versi: new Date(row[2]).toISOString(),
  })) };
  const index = body.id ? rows.findIndex(row => row[0] === body.id) : -1;
  if (body.id && index < 0) return { error: 'Rekod RPH tidak ditemui.' };
  if (index >= 0 && new Date(rows[index][2]).toISOString() !== body.versi) {
    return { error: 'Rekod telah berubah. Muat semula senarai dan cuba lagi.' };
  }
  if (body.action === 'rph.padam') {
    if (index < 0) return { error: 'Rekod RPH tidak ditemui.' };
    sheet.deleteRow(index + 2);
    SpreadsheetApp.flush();
    return { ok: true };
  }
  const medan = ['tarikh','minggu','tingkatan','kelas','mula','tamat','kehadiran','tempat','bidang','tajuk','sk','sp','objektif','kriteria','aktiviti','aras','pentaksiran','kbat','pak21','emk','nilai','bbm','rujukan','tp','refleksi','peta'];
  const input = body.rekod;
  if (!input || !['Draf','Belum lengkap','Lengkap'].includes(input.status)) return { error: 'Status RPH tidak sah.' };
  const rekod = { status: input.status };
  if (typeof input.slotId === 'string' && /^[0-9a-f-]{36}$/i.test(input.slotId)) rekod.slotId = input.slotId;
  for (const key of medan) {
    if (key === 'peta' && input[key] === undefined) { rekod[key] = ''; continue; }
    if (typeof input[key] !== 'string' || input[key].length > 1500) return { error: 'Medan RPH tidak sah atau terlalu panjang.' };
    rekod[key] = input[key].trim();
  }
  if (JSON.stringify(rekod).length > 45000) return { error: 'Kandungan RPH terlalu panjang untuk disimpan.' };
  const date = new Date(rekod.tarikh + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rekod.tarikh) || !Number.isFinite(date.valueOf()) || date.toISOString().slice(0,10) !== rekod.tarikh) {
    return { error: 'Tarikh RPH tidak sah.' };
  }
  const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if ((rekod.mula && !clock.test(rekod.mula)) || (rekod.tamat && !clock.test(rekod.tamat)) || (rekod.mula && rekod.tamat && rekod.mula >= rekod.tamat)) {
    return { error: 'Semak masa mula dan masa tamat.' };
  }
  // SK dan SP tidak wajib di sini: RPH hari khas (orientasi / peperiksaan) boleh Lengkap tanpanya; aplikasi menyemak hari biasa.
  if (rekod.status === 'Lengkap' && ['tingkatan','kelas','mula','tamat','tempat','bidang','tajuk','objektif','kriteria','aktiviti'].some(key => !rekod[key])) {
    return { error: 'Isi semua maklumat asas dan kandungan pengajaran sebelum menandakan RPH lengkap.' };
  }
  if (index >= 0) {
    const asal = JSON.parse(rows[index][1]);
    if (asal.drive) rekod.drive = asal.drive;
  }
  const recordId = index < 0 ? Utilities.getUuid() : rows[index][0];
  const versi = new Date().toISOString();
  const row = [recordId, JSON.stringify(rekod), versi];
  if (index < 0) sheet.appendRow(row);
  else sheet.getRange(index + 2, 1, 1, 3).setValues([row]);
  SpreadsheetApp.flush();
  return { id: recordId, versi };
}
