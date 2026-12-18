# RPH Ustazah Azyan

Aplikasi pengurusan Rancangan Pengajaran Harian Pendidikan Islam dalam pembangunan.

## Antara muka baharu (2027)

Aplikasi kini mempunyai menu sisi (laptop) dan bar bawah (telefon): Utama, Jana RPH, Arkib RPH, Jadual Mengajar, Takwim 2027 dan Tetapan.

- **Jana RPH** menyenaraikan slot jadual bagi setiap minggu persekolahan 2027 (Kumpulan B). Tekan Jana bagi satu slot, satu hari atau seminggu. RPH yang dijana mengandungi tarikh, hari, masa, kelas, bilangan murid dan elemen lalai sahaja (status Draf). SK, SP, objektif dan kriteria tidak diisi automatik bagi mana-mana tingkatan: pilih dalam borang. Bagi Tingkatan 1, SP RPT minggu itu dipaparkan sebagai cadangan. Minggu orientasi, ujian dan pengukuhan mengambil topik daripada nota RPT.
- **SK dan SP Tingkatan 1** mengikut "RPT PI Tingkatan 1 KP2027 (Kump B)". Data dijana sekali daripada fail DOCX itu (34 SP, 48 baris minggu). Tingkatan 3 dan 4 kekal menggunakan SK/SP daripada template.
- **Word** mengisi terus template asal (`src/templat/rph-t1.docx`, `rph-t3.docx`, `rph-t4.docx`) mengikut tingkatan. Tingkatan 2 dan 5 menggunakan template Tingkatan 1. Pilihan dropdown dalam borang (Peta i-Think, Aras, KBAT, PAK-21, EMK, BBM, Nilai, Aktiviti, Refleksi) diambil daripada kawalan dropdown template (`src/pilihanTemplat.ts`).
- **Tingkatan 3 dan 4** memilih pelajaran daripada senarai dropdown dalam template TG3/TG4 (`src/pelajaranT34.ts`): topik, SK, SP, objektif dan ringkasan aktiviti setiap tingkatan. Template tidak menyediakan senarai kriteria kejayaan, jadi kriteria dijana daripada objektif seperti Tingkatan 1 ("داڤت" + objektif). Fail data dijana semula daripada template jika template berubah.
- **Borang**: SP, objektif, kriteria dan aktiviti dipaparkan satu baris setiap item. Tanda beberapa item untuk dipadam sekali gus, atau tekan × untuk padam satu. Elemen RPH dipaparkan sebagai cip yang boleh dipadam dengan satu klik.
- **PDF** kekal menggunakan cara lama (kanvas → imej → jsPDF), tetapi kini dilukis terus daripada fail Word yang sama (`src/renderWord.ts`): template diisi, kemudian kepala (logo, tajuk, bentuk biru), jadual (lebar lajur, sel bercantum, warna label, sempadan berganda/bertitik, jadual TP) dan kotak tandatangan dilukis ikut XML Word. Jadi reka bentuk PDF sama dengan Word bagi T1, T3 dan T4. Saiz halaman ialah Letter seperti template. Fon Jawi ialah Arabic Typesetting jika ada pada peranti (Windows); jika tiada, Noto Naskh Arabic digunakan dengan saiz diselaraskan. Kotak tandatangan tidak lagi bertindih dengan jadual: ia diletakkan di bawah halaman, dan baris terakhir dibawa ke halaman baharu bersamanya jika tidak muat.
- **Arkib** menyimpan rekod dalam Google Sheets seperti dahulu. PDF dan Word boleh dimuat turun semula pada bila-bila masa, dan PDF boleh disimpan ke Google Drive.

### Kemas kini Apps Script

Salin versi terkini `backend/Rekod.gs` (medan baharu `peta` untuk Peta i-Think) dan `backend/Operasi.gs` (bilangan murid bagi setiap kelas), kemudian terbitkan versi baharu. Aplikasi masih berfungsi dengan backend lama, tetapi kedua-dua medan itu tidak akan disimpan.

## Jalankan secara setempat

Gunakan Node.js 24 bersama npm. Jalankan `npm ci` selepas fail kunci tersedia, kemudian `npm run dev`. Tanpa `VITE_API_URL`, mod pembangunan menggunakan backend olok-olok dalam `localStorage` (PIN `123456`). Backend olok-olok ini tidak dimasukkan dalam binaan produksi. Jalankan `npm run build` untuk menyemak TypeScript dan membina folder `dist`.

## Sambungkan backend pengesahan

1. Cipta projek Google Apps Script dan salin kandungan `backend/Code.gs`.
2. Tetapkan zon waktu kepada Asia/Kuala_Lumpur.
3. Dalam Project Settings, tambah Script Property bernama `PIN` dengan PIN enam digit pilihan anda.
4. Terbitkan sebagai Web app yang berjalan sebagai pemilik. Untuk capaian daripada GitHub Pages, pilih pilihan capaian yang membenarkan permintaan tanpa log masuk Google jika dasar akaun membenarkannya.
5. Salin URL deployment yang berakhir dengan `/exec` ke `VITE_API_URL` dalam `.env.local` untuk binaan setempat. Simpan PIN dalam Script Properties.

## GitHub Pages

Cipta repositori GitHub, tambah remote untuk repositori tersebut dan tolak cawangan `main`. Dalam Settings → Pages, pilih GitHub Actions. Dalam Settings → Secrets and variables → Actions → Variables, tambah `VITE_API_URL` menggunakan URL deployment Apps Script. Aliran kerja membina dan menerbitkan kandungan `dist`.

Semak kebenaran untuk menerbitkan fail rujukan sebelum memasukkannya ke GitHub. Fail dalam `Rujukan` digunakan untuk pembangunan setempat.

## Sediakan Google Sheets

Cipta fail Google Sheets milik akaun yang menerbitkan Apps Script. Salin kandungan `backend/Sheets.gs` ke projek yang sama. Tetapkan Script Property `SPREADSHEET_ID` kepada ID fail Sheets, jalankan `sediakanPangkalanData` dari editor Apps Script, kemudian benarkan akses apabila Google memintanya. Fungsi itu menyediakan 14 helaian yang diperlukan dan boleh dijalankan semula.

## Lokasi Google Drive

Salin kandungan `backend/Drive.gs` dan versi terkini `backend/Code.gs` ke projek Apps Script dan terbitkan versi baharu. Pemilik Apps Script mesti mempunyai akses ke folder tersebut.

- **Tetapan → Google Drive**: pautan folder disimpan dan disemak sendiri setiap kali Tetapan dibuka (status, nama folder, butang *Buka folder*). Medan pautan hanya dipaparkan selepas menekan **Ubah pautan**. Mod muat naik lalai ialah *Semak dahulu, kemudian muat naik*.
- **Nama fail**: `KELAS TARIKH (MINGGU n) PAI.pdf`, contoh `1 Arif 11-01-2027 (MINGGU 2) PAI.pdf`. Nama yang sama digunakan untuk muat turun PDF/Word. Jika dua RPH kelas yang sama berlaku pada hari yang sama, masa mula ditambah pada nama fail. Muat naik semula menggantikan fail lama (fail lama ke tong sampah Drive).
- **Jana RPH dan Arkib**: setiap RPH ada butang **Upload Drive**, yang hanya boleh ditekan bagi RPH Lengkap. Selepas dimuat naik, butang itu menjadi **Lihat Drive**. Jika RPH diubah selepas dimuat naik, butang **Upload semula** turut dipaparkan.
- **Upload GDrive sekaligus** (Jana RPH, menggantikan *Jana semua*): semua RPH minggu itu digabungkan dalam satu PDF bernama `MINGGU n (mula - tamat).pdf`, contoh `MINGGU 2 (11-01-2027 - 15-01-2027).pdf`. Butang ini hanya boleh ditekan apabila setiap slot minggu itu ada RPH Lengkap. Jika tidak, satu peringatan dipaparkan. Selepas dimuat naik, semua RPH minggu itu merujuk PDF gabungan, dan butang menjadi **Lihat Drive minggu ini**.

Fail disusun dalam folder `TAHUN / BULAN / MINGGU n` di bawah folder utama.

## Rekod RPH

Salin `backend/Rekod.gs` dan versi terkini `backend/Code.gs` ke projek Apps Script. Jalankan penyediaan helaian sebelum menerbitkan versi baharu.

## Data rujukan

Salin `backend/Rujukan.gs` sebelum menerbitkan backend. Setiap baris Data_DSKP menyimpan objek JSON dalam lajur data dengan medan tingkatan, bidang, tajuk, sk, sp (senarai teks) dan sumber. Setiap baris Takwim_KPM menggunakan medan tarikh (TTTT-BB-HH), minggu (nombor atau null), sekolah (boolean), kumpulan dan sumber. Borang mengambil minggu bagi Kumpulan B daripada data yang tersedia.

## Import takwim KPM 2027 Kumpulan B

Salin `backend/Kpm2027.gs` ke Apps Script. Tetapkan `NEGERI_SEKOLAH` kepada nama negeri sekolah, jalankan `sediakanPangkalanData`, kemudian jalankan `importKpm2027B`. Import mengisi tarikh yang belum wujud. Nombor minggu ialah turutan minggu penggal yang dikira daripada Lampiran B. Semak cuti umum negeri dan cuti gantian terhadap takwim negeri sebelum menggunakan data ini untuk peringatan automatik. Status 8 Februari ditanda perlu semakan kerana Lampiran C hanya menyatakan cuti tambahan Kumpulan B. Tarikh ini dikecualikan daripada pengisian automatik sehingga cuti gantian disemak.

## Import entri kurikulum yang disemak

Salin `backend/DskpDisemak.gs` lalu jalankan `importDskpDisemak` selepas penyediaan pangkalan data. Import setempat meliputi 53 entri yang disemak dengan rujukan halaman. KP2027 menggunakan subbidang dan Standard Pembelajaran, jadi nilai subbidang 2.1 dilabelkan sedemikian apabila dibawa ke medan SK borang. Entri lain perlu ditranskripsi dan disemak sebelum diimport.


## Eksport dokumen setempat

Jalankan `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/Export-RphDocx.ps1 -Data tests/rph-eksport.json -Output RPH-Ujian.docx` dengan nama output baharu. Penjana menggunakan pakej Word asal mengikut tingkatan, mengekalkan aset kepala dokumen dan membina jadual A4 potret yang boleh diedit. Untuk eksport PDF setempat, buka DOCX di LibreOffice Writer atau jalankan `soffice --headless --convert-to pdf RPH-Ujian.docx`. Semak kedudukan kepala dokumen dan bilangan halaman untuk kandungan lebih panjang. Skrip ini masih berasingan daripada aplikasi web.


## Pratonton dan eksport dalam aplikasi

Buka borang atau rekod RPH, kemudian pilih Pratonton RPH. Pratonton dan PDF dilukis daripada fail Word yang sama (saiz Letter), dengan PDF berasaskan imej. Fail Word mengandungi jadual dan teks yang boleh disunting. Untuk kandungan yang melebihi saiz minimum, eksport meminta guru memendekkan atau menyusun teks sebelum menjana fail.

## Import fail JSON DSKP

Terbitkan semula backend dengan versi terkini `Code.gs` dan `Rujukan.gs`. Pada aplikasi, buka DSKP Pendidikan Islam dan pilih fail JSON. Fail mesti berupa tatasusunan entri yang masing-masing mengandungi `tingkatan`, `bidang`, `tajuk`, `sk`, `sp` dan `sumber` (nama dokumen serta halaman). `sp` ialah tatasusunan teks. Import menerima sehingga 100 entri setiap fail dan melangkau padanan tingkatan, bidang, tajuk dan SK. Sahkan data terhadap dokumen sumber sebelum import.




## Audit liputan kurikulum

Jalankan `node scripts/Audit-Kurikulum.mjs` untuk menyenaraikan kod KSSM yang belum mempunyai transkripsi SK dan SP. Indeks ialah panduan daripada lapisan teks PDF dan perlu dibandingkan dengan imej asal; ia tidak dimasukkan dalam pilihan RPH. Liputan KP2027 Tingkatan 1 disemak secara berasingan daripada imej PDF kerana sebahagian nombor dalam jadual tidak keluar dengan lengkap daripada lapisan teks.

## Sumber standard Tingkatan 3 dan 4

Pemilih tajuk untuk Tingkatan 3 dan 4 menggunakan SK dan SP daripada template DOCX asal. Data DSKP yang disimpan untuk kedua-dua tingkatan kekal dalam Google Sheets, tetapi pemilih borang tidak menggunakannya. Template Tingkatan 3 mencetak SK 1.18 dan SP 6.14.5 yang berlainan topik. Aplikasi mengekalkan kedua-dua kod, memaparkan catatan, dan menyatukan tiga salinan SP yang serupa menjadi satu pilihan. Template Tingkatan 4 menyediakan SP 1.26.1 hingga 1.26.3.


## Liputan KP2027 Tingkatan 1

Berdasarkan jadual sebenar dalam dokumen, terdapat 34 SP daripada 11 subbidang. Halaman PDF bagi jadual SP ialah 31–32, 35–36, 39, 43–45, 49–51, 55, 58–60, 63, 67–68, 73–74 dan 79. Nombor halaman fail dan halaman bercetak dicatat bagi setiap entri. Tingkatan 1 memaparkan label Subbidang pembelajaran dalam borang kerana dokumen KP2027 menamakan aras tersebut subbidang. `importDskpDisemak` memasukkan entri baharu apabila dijalankan semula pada Apps Script pemilik.

## Kelas, tempat PdP dan jadual waktu

Salin `backend/Operasi.gs` serta versi terkini `backend/Code.gs`, `backend/Sheets.gs` dan `backend/Rekod.gs` ke Apps Script. Jalankan `sediakanPangkalanData` untuk menyediakan tempat PdP awal, kemudian terbitkan versi baharu. Daftarkan kelas dahulu, kemudian tambah slot jadual. Slot bersambung dibenarkan dan pertindihan ditolak. Sejarah tambah, edit dan padam slot disimpan dalam `Sejarah_Perubahan_Jadual`.

Dalam borang RPH, pilih tarikh dan slot untuk mengisi kelas, tingkatan serta masa. Pilihan Isi secara manual boleh digunakan untuk pengajaran di luar jadual. Salinan RPH menyimpan kandungan asal dan boleh memilih slot semasa. Rekod terdahulu menyimpan salinan butiran waktu ketika disediakan.

## Tarikh peperiksaan UPSA dan UASA

Halaman **Jadual Mengajar** mempunyai bahagian **Tarikh peperiksaan**. Tekan **Ubah tarikh** untuk menetapkan tarikh mula dan tamat sebenar UPSA atau UASA mengikut takwim sekolah. **Guna tarikh RPT** memadam tetapan itu dan kembali kepada minggu cadangan RPT (UPSA minggu 17, UASA minggu 38).

Tarikh ini disimpan dalam helaian `Tarikh_Peperiksaan`; helaian itu dicipta sendiri pada kali pertama. Kesannya:

- **Jana RPH**: slot pada tarikh peperiksaan diberi tajuk peperiksaan dan aktiviti "PRIHAL UJIAN DAN PEPERIKSAAN" daripada template. Minggu itu dilabel *Peperiksaan*. Minggu cadangan RPT yang tidak lagi mengandungi peperiksaan menjadi minggu PdP biasa.
- **Takwim** dan **Utama**: peperiksaan dipaparkan pada tarikh yang ditetapkan.

Backend lama yang belum dikemas kini masih boleh dibaca (tarikh cadangan RPT digunakan), tetapi tarikh baharu hanya boleh disimpan selepas `backend/Operasi.gs` dan `backend/Sheets.gs` terkini disalin ke Apps Script dan versi baharu diterbitkan.

## Muat naik PDF selepas semakan

Terbitkan versi terkini `backend/Drive.gs` dan `backend/Code.gs`. Selepas menyambungkan folder, buka pratonton daripada Rekod RPH berstatus Lengkap dan pilih Simpan PDF ke Google Drive. Sistem menggunakan folder tahun, bulan dan minggu, dan mengembalikan pautan sedia ada jika versi yang sama sudah dimuat naik. Untuk memuat naik secara automatik, pilih mod automatik dalam Tetapan Pengajaran. Mod itu menjana dan menghantar PDF ketika rekod Lengkap disimpan melalui aplikasi. Sekiranya muat naik gagal, rekod yang sudah disimpan boleh dibuka dan PDF boleh dihantar semula daripada pratonton. Ujian dengan akaun Google sebenar memerlukan deployment dan kebenaran folder.
