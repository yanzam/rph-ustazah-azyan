/** Transkripsi takwim sekolah 2027 daripada foto buku perancangan sekolah.
 * Label yang dipendekkan dalam buku tidak dikembangkan tanpa pengesahan.
 * Aktiviti ialah makluman sahaja; hari tanpa PdP ditetapkan berasingan.
 */
export type AktivitiTakwim = { id: string; nama: string; mula: string; tamat: string; kategori: 'aktiviti' | 'pentaksiran'; utama?: boolean }
const tarikh = (s: string) => '2027-' + s
const julat = (nama: string, mula: string, tamat: string, kategori: AktivitiTakwim['kategori'] = 'aktiviti', utama = false): AktivitiTakwim => ({ id: nama + '-' + mula, nama, mula: tarikh(mula), tamat: tarikh(tamat), kategori, utama })
const hari = (nama: string, senarai: string, kategori: AktivitiTakwim['kategori'] = 'aktiviti', utama = false) => senarai.split(' ').map(t => julat(nama, t, t, kategori, utama))

/** Tarikh pentaksiran seluruh sekolah, seperti jalur pada gambar April/Mei dan Oktober. */
export const pentaksiranSekolah = [
  { kod: 'UPSA', nama: 'PENTAKSIRAN PERTENGAHAN TAHUN 2027 (UPSA)', mula: '2027-04-26', tamat: '2027-05-14', lalai: true },
  { kod: 'UASA', nama: 'PENTAKSIRAN AKHIR TAHUN / UJIAN AKHIR SESI AKADEMIK 2027 (UASA)', mula: '2027-10-18', tamat: '2027-10-29', lalai: true },
]

export const aktivitiSekolah2027: AktivitiTakwim[] = [
  julat('ELH SPM 2027', '01-10', '05-15', 'aktiviti', true),
  julat('Kelas Academic Excellent 5 2027 (ADEX)', '06-06', '11-26', 'aktiviti', true),
  julat('Pra-sidang RPI', '02-02', '02-03'),
  julat('Projek Kuih Raya', '02-25', '03-05', 'aktiviti', true),
  julat('Minggu Bahasa 2027', '04-05', '04-16', 'aktiviti', true),
  julat('Minggu STEM 2027', '07-12', '07-23', 'aktiviti', true),
  julat('Program Perkampungan Ilmu RICH SPM 2027', '07-21', '07-24', 'aktiviti', true),
  julat('Peperiksaan Percubaan SPM 2027', '08-02', '08-20', 'pentaksiran', true),
  julat('Bulan Kemerdekaan 2027', '08-16', '09-17', 'aktiviti', true),
  julat('PASM-EBAI 7: Hari Patriotik', '08-17', '08-20', 'aktiviti', true),
  julat('Persediaan Penilaian Akhir SKM Micro-Credential', '10-11', '10-22', 'pentaksiran', true),
  julat('Persediaan Penilaian Akhir SKM', '10-25', '10-26', 'pentaksiran', true),
  julat('Persediaan Penilaian Akhir SKM Micro-Credential', '11-01', '11-05', 'pentaksiran', true),
  ...hari('Gotong-royong', '01-01 12-03', 'aktiviti', true),
  ...hari('Pendaftaran', '01-01 01-04', 'aktiviti', true),
  ...hari('Orientasi', '01-05 06-08 06-09 06-10', 'aktiviti', true),
  ...hari('UBK', '01-04 01-11'),
  ...hari('Pengemaskinian', '01-11'),
  ...hari('Agihan Buku', '01-12', 'aktiviti', true),
  ...hari('Watikah', '01-18', 'aktiviti', true),
  ...hari('Pelancaran', '01-25 02-05'),
  ...hari('Simulasi', '02-03'),
  ...hari('Ujian (jenis tidak dinyatakan)', '02-02 02-03 02-04 07-06 07-07 07-08', 'pentaksiran'),
  ...hari('Iftar', '02-24', 'aktiviti', true),
  ...hari('Kursus', '03-01'),
  ...hari('PASM-EBAI 23', '01-21'),
  ...hari('PASM-EBAI 2: Jamuan (Aidilfitri)', '03-24 03-25', 'aktiviti', true),
  ...hari('PASM-EBAI 21', '04-06'),
  ...hari('PASM-EBAI 22', '04-22'),
  ...hari('PASM-EBAI 49', '05-04'),
  ...hari('PASM-EBAI 13: Majlis Hari…', '06-23 06-24'),
  ...hari('PASM-EBAI 1', '07-07'),
  ...hari('PASM-EBAI 11', '10-01'),
  ...hari('Dialog', '03-24 06-24 09-14'),
  ...hari('Kem', '06-10 06-11 06-12', 'aktiviti', true),
  ...hari('Sambutan', '03-31 06-18 08-27'),
  ...hari('Kejohanan', '04-29', 'aktiviti', true),
  ...hari('Acara', '04-20 04-21 04-22 04-23'),
  ...hari('Latihan', '02-02 03-23 03-24 03-30 04-07 04-13 04-14'),
  ...hari('Raptai', '04-27 04-28'),
  ...hari('Sukantara', '03-30 03-31 04-06'),
  ...hari('Rumah', '02-02 03-23 03-30 04-13 04-22 04-27'),
  ...hari('Sukan', '02-23 03-02 03-30 04-06 04-20 04-23 06-08 06-15 06-22 06-29 07-06 07-13 07-20 07-27 08-03 08-10 08-17 08-24 09-07 09-14 09-21'),
  ...hari('Kelab', '02-24 03-03 03-31 04-14 04-28 06-09 06-23 07-07 07-21 08-04 08-18 09-08'),
  ...hari('UBB 2', '02-03'), ...hari('UBB 4', '03-24'), ...hari('UBB 5', '04-07'), ...hari('UBB 6', '04-21'), ...hari('UBB 7', '04-29'), ...hari('UBB 9', '06-16'), ...hari('UBB 10', '06-30'), ...hari('UBB 11', '07-14'), ...hari('UBB 12', '07-28'), ...hari('UBB 13', '08-11'), ...hari('UBB 14', '08-25'), ...hari('UBB 15', '09-15'),
  ...hari('MUET', '03-31 04-01 04-05 04-06 04-07 04-08 04-10 07-13 07-14 07-15 07-19 07-20 07-21 07-24 10-12 10-13 10-14 10-18 10-19 10-20 10-23', 'pentaksiran'),
  ...hari('PEP. (jenis peperiksaan tidak dinyatakan)', '03-02 03-03 03-04 04-13 04-14 04-15 05-03 05-04 05-05 05-06 05-10 05-11 05-12 05-13 08-25 08-26 10-05 10-06 10-07 11-15 11-16 11-17 11-18 11-22 11-23 11-24 11-25 11-29 11-30 12-01 12-02 12-06 12-07 12-08 12-09 12-13 12-14 12-15', 'pentaksiran'),
  ...hari('Penilaian', '09-22 09-28 09-29', 'pentaksiran'),
  ...hari('LADAP Siri', '04-07 10-21'),
  ...hari('Pengisian', '11-12'),
  ...hari('Jamuan', '11-10'), ...hari('Jamuan Akhir', '11-25', 'aktiviti', true),
  ...hari('Mesyuarat', '01-07 01-12 01-13 01-28 02-02 02-24 03-02 03-23 03-24 04-06 04-14 04-15 05-04 05-12 06-01 06-09 06-10 07-06 07-14 08-03 08-11 09-07 09-15 10-05 10-13 11-02 11-10 11-22'),
  ...hari('Koko F6', '01-05 01-12 01-13 01-19 01-20 01-26 01-27 02-23 02-24 03-02 03-23 03-24 03-31 04-20 04-21 04-27 04-28 06-15 06-16 06-22 06-23 06-29 06-30 07-27 07-28 08-03 08-04 08-10 08-11 08-17 09-07 09-08 09-14 09-15 09-21 09-22 09-28 09-29 10-26 11-02 11-03 11-09 11-10'),
  ...hari('Unit', '09-30 10-14 11-04'),
  ...hari('5 minit', '02-25 03-25 04-08 04-15 05-06 05-13 06-10 07-01 07-15 07-22 07-29 08-05 08-12 09-09 10-07'),
  ...hari('Solat', '01-08 01-15 01-22 01-29 02-26 03-05 03-26 04-02 04-09 04-16 04-23 04-30 05-07 05-14 06-11 06-25 07-02 07-09 07-16 07-23 07-30 08-06 08-13 08-20 09-10 09-17 09-24 10-01 10-08 10-15 10-22 11-05 11-12 11-19 11-26 12-03'),
  ...hari('Program (nama ringkas dalam takwim)', '01-14 01-28 02-01 02-22 02-24 02-25 02-27 03-22 03-25 03-29 04-01 04-12 04-19 04-26 04-28 06-14 06-17 06-21 06-23 06-28 07-05 07-08 07-19 07-21 07-26 08-02 08-09 08-19 08-23 08-25 09-06 09-13 09-20 09-23 09-27 10-04 10-11 10-18 10-20 10-25 11-08 11-15 11-22'),
].sort((a, b) => a.mula.localeCompare(b.mula) || a.nama.localeCompare(b.nama))

export const aktivitiDalamJulat = (mula: string, tamat = mula) => aktivitiSekolah2027.filter(a => a.mula <= tamat && mula <= a.tamat)
