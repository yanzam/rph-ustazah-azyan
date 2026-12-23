function doPost(event) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(event.postData.contents);
    // Pembantu AI dijalankan tanpa kunci skrip supaya panggilan Gemini (beberapa saat) tidak menyekat permintaan lain.
    if (typeof body.action === 'string' && body.action.indexOf('ai.') === 0) {
      if (typeof body.token !== 'string' || !/^[0-9a-f-]{72}$/i.test(body.token) || !CacheService.getScriptCache().get('sesi:' + body.token)) {
        return reply_({ error: 'Sesi tamat. Sila masuk semula.', code: 'SESI_TAMAT' });
      }
      return reply_(urusAi_(body, PropertiesService.getScriptProperties()));
    }
    if (!lock.tryLock(5000)) return reply_({ error: 'Sistem sibuk. Cuba lagi.' });
    try {
      const store = PropertiesService.getScriptProperties();
      if (body.action === 'masuk') {
        const pin = store.getProperty('PIN');
        if (!pin || !/^[0-9]{6}$/.test(pin)) return reply_({ error: 'PIN belum dikonfigurasi.' });
        const now = Date.now();
        const retry = Number(store.getProperty('BUKA_SEMULA') || 0);
        if (retry > now) return reply_({ error: 'Terlalu banyak cubaan. Cuba lagi dalam 15 minit selepas sekatan bermula.' });
        if (retry) {
          store.deleteProperty('BUKA_SEMULA');
          store.deleteProperty('CUBAAN');
        }
        if (typeof body.pin !== 'string' || body.pin !== pin) {
          const attempts = Number(store.getProperty('CUBAAN') || 0) + 1;
          store.setProperty('CUBAAN', String(attempts));
          if (attempts >= 5) store.setProperty('BUKA_SEMULA', String(now + 900000));
          return reply_({ error: 'PIN salah.' });
        }
        store.deleteProperty('CUBAAN');
        const token = Utilities.getUuid() + Utilities.getUuid();
        CacheService.getScriptCache().put('sesi:' + token, 'aktif', 3600);
        return reply_({ token });
      }
      if (body.action === 'noti.ambil') return reply_(ambilNotifikasi_(body, store));
      const cache = CacheService.getScriptCache();
      if (typeof body.token !== 'string' || !/^[0-9a-f-]{72}$/i.test(body.token) || !cache.get('sesi:' + body.token)) {
        return reply_({ error: 'Sesi tamat. Sila masuk semula.', code: 'SESI_TAMAT' });
      }
      if (body.action === 'keluar') {
        cache.remove('sesi:' + body.token);
        return reply_({ ok: true });
      }
      if (['operasi.senarai', 'operasi.simpan', 'operasi.padam'].includes(body.action)) {
        if (body.action !== 'operasi.senarai') { cache.remove('noti:jadual'); cache.remove('noti:program'); }
        return reply_(urusOperasiRph_(body, store));
      }
      if (['noti.kunci', 'noti.langgan', 'noti.status', 'noti.uji', 'noti.henti'].includes(body.action)) return reply_(urusNotifikasi_(body, store));
      if (body.action === 'dskp.import') return reply_(importDskpJson_(body, store));
      if (body.action === 'rph.rujukan') return reply_(rujukanRph_(body, store));
      if (['rph.senarai', 'rph.simpan', 'rph.padam'].includes(body.action)) return reply_(urusRekod_(body, store));
      if (body.action === 'drive.mod') {
        if (typeof body.autoPdf === 'boolean') store.setProperty('DRIVE_AUTO_PDF', String(body.autoPdf));
        return reply_({ autoPdf: store.getProperty('DRIVE_AUTO_PDF') === 'true' });
      }
      if (body.action === 'drive.pdf') return reply_(muatNaikPdfRph_(body, store));
      if (body.action === 'drive.minggu') return reply_(muatNaikPdfMinggu_(body, store));
      if (body.action === 'drive.poster') return reply_(muatNaikPoster_(body, store));
      if (['drive.status', 'drive.uji', 'drive.simpan', 'drive.putus'].includes(body.action)) {
        return reply_(folderDrive_(body, store));
      }
      return reply_({ error: 'Tindakan tidak dikenali.' });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return reply_({ error: 'Permintaan tidak dapat diproses.' });
  }
}

function reply_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
