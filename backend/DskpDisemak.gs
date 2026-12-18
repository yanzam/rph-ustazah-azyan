function kumpulkanKp2027_(bidang, subbidang, pdfSubbidang, entri) {
  const penanda = ['i.', 'ii.', 'iii.', 'iv.', 'v.'];
  return entri.map(([kod, tajuk, pdf, butir]) => ['KP27-1-' + kod, {
    tingkatan: '1', bidang, tajuk,
    sk: subbidang + ' (subbidang pembelajaran KP2027)',
    sp: [kod + ' ' + tajuk + ': ' + butir.map((teks, index) => penanda[index] + ' ' + teks).join(' ')],
    sumber: 'KP2027 Dokumen Kurikulum Pendidikan Islam Tingkatan 1, hlm. ' + (pdfSubbidang - 12) +
      ' dan ' + (pdf - 12) + ' (PDF ' + pdfSubbidang + ' dan ' + pdf + '), alih aksara Jawi ke Rumi.',
  }]);
}
const DSKP_DISEMAK = [
  ...kumpulkanKp2027_('Al-Quran', '1.1 Ayat Bacaan dan Hafazan', 30, [
    ...[
      ['1.1.1', '1 hingga 5', 31],
      ['1.1.2', '201', 31],
      ['1.1.3', '255', 32],
      ['1.1.4', '284 hingga 286', 32],
    ].map(([kod, ayat, pdf]) => [kod, 'Surah al-Baqarah ayat ' + ayat, pdf, [
      'Membaca dan menghafaz ayat ' + ayat + ' surah al-Baqarah dengan betul, bertajwid dan lancar serta menyatakan maksud ayat.',
      'Menjelaskan intisari ayat ' + ayat + ' surah al-Baqarah.',
      'Mengamalkan bacaan dan hafazan ayat ' + ayat + ' surah al-Baqarah dalam kehidupan.',
    ]]),
  ]),
  ...kumpulkanKp2027_('Al-Quran', '1.2 Ayat Bacaan dan Kefahaman', 34, [
    ...[
      ['1.2.1', 'al-Fatihah', '1 hingga 7', 35],
      ['1.2.2', 'Ghafir', '67', 36],
    ].map(([kod, surah, ayat, pdf]) => [kod, 'Surah ' + surah + ' ayat ' + ayat, pdf, [
      'Membaca ayat ' + ayat + ' surah ' + surah + ' dengan betul, bertajwid dan lancar serta menyatakan maksud ayat.',
      'Menerangkan isi kandungan ayat ' + ayat + ' surah ' + surah + '.',
      'Menjelaskan ibrah ayat ' + ayat + ' surah ' + surah + '.',
      'Mengamalkan ibrah ayat ' + ayat + ' surah ' + surah + ' dalam kehidupan.',
    ]]),
  ]),
  ...kumpulkanKp2027_('Al-Quran', '1.3 Hukum Tajwid', 38, [
    ['1.3.1', 'Isti‘azah dan Basmalah', 39, [
      'Menyatakan pengertian isti‘azah dan basmalah.',
      'Menjelaskan cara bacaan dan hukum membaca isti‘azah dan basmalah.',
      'Mengamalkan bacaan isti‘azah dan basmalah dalam bacaan al-Quran.',
    ]],
    ['1.3.2', 'Asas menyempurnakan gerakan fathah, kasrah dan dammah dalam bacaan al-Quran (Itmam al-Harakah)', 39, [
      'Menyatakan pengertian Itmam al-Harakah dalam bacaan.',
      'Menjelaskan cara Itmam al-Harakah dalam bacaan al-Quran.',
      'Mengamalkan Itmam al-Harakah dalam bacaan al-Quran.',
    ]],
    ['1.3.3', 'Makhraj dan Sifat Huruf', 39, [
      'Menyatakan pengertian makhraj dan sifat huruf.',
      'Menjelaskan cara sebutan huruf berdasarkan makhraj dan sifat huruf.',
      'Mengamalkan sebutan makhraj dan sifat huruf dalam bacaan al-Quran.',
    ]],
  ]),
  ...kumpulkanKp2027_('Akidah', '3.1 Rukun Iman, Sifat Allah SWT dan al-Asma’ al-Husna', 48, [
    ['3.1.3', 'Pengenalan Sifat Allah SWT al-Qudrah dan al-Iradah', 50, [
      'Menyatakan pengertian hukum wajib, mustahil dan harus bagi akal.',
      'Menyatakan sifat wajib, mustahil dan harus bagi Allah SWT.',
      'Menjelaskan pengertian sifat al-Qudrah dan al-Iradah serta dalil naqli dan aqli.',
      'Merumuskan kepentingan beriman dengan sifat Allah SWT al-Qudrah dan al-Iradah.',
    ]],
    ['3.1.4', 'Al-Asma’ al-Husna: al-Musawwir dan al-Badi‘', 50, [
      'Menyatakan 99 nama Allah SWT.',
      'Menjelaskan pengertian nama Allah SWT al-Musawwir dan al-Badi‘ serta dalil naqli.',
      'Menghubung kaitkan nama Allah SWT al-Musawwir dan al-Badi‘ dalam kehidupan.',
    ]],
    ['3.1.5', 'Beriman kepada Malaikat', 51, [
      'Menyatakan pengertian beriman kepada malaikat dan hukum beriman serta dalil naqli.',
      'Menerangkan nama malaikat serta tugasnya.',
      'Menjelaskan kepentingan beriman kepada malaikat.',
      'Mengamalkan konsep keimanan kepada malaikat dari aspek ketaatan dalam kehidupan.',
    ]],
  ]),
  ...kumpulkanKp2027_('Fikah', '4.1 Konsep Ibadah dan Jenis Hukum', 54, [
    ['4.1.1', 'Konsep Ibadah dan Jenis Hukum', 55, [
      'Menyatakan pengertian ibadah dari sudut bahasa dan istilah.',
      'Menjelaskan ibadah fardu ain dan fardu kifayah.',
      'Menjelaskan maksud lima hukum taklifi.',
      'Mengamalkan konsep ibadah fardu ain, fardu kifayah dan hukum taklifi dalam kehidupan.',
    ]],
  ]),
  ...kumpulkanKp2027_('Fikah', '4.2 Konsep Bersuci dan Jenisnya', 57, [
    ['4.2.1', 'Konsep Bersuci', 58, [
      'Menyatakan pengertian bersuci dan hukumnya.',
      'Menyatakan jenis air dan hukumnya.',
      'Menerangkan hadas kecil dan hadas besar serta sebab hadas.',
      'Menjelaskan kaifiat bersuci daripada hadas kecil dan hadas besar.',
      'Mengamalkan amalan bersuci dengan sempurna dalam kehidupan.',
    ]],
    ['4.2.2', 'Suci daripada Najis', 58, [
      'Menyatakan pengertian najis dan jenisnya.',
      'Menjelaskan kaifiat bersuci daripada najis.',
      'Mengamalkan amalan bersuci daripada najis dengan sempurna dalam kehidupan.',
    ]],
    ['4.2.3', 'Istinjak', 59, [
      'Menyatakan pengertian istinjak dan hukumnya.',
      'Menyatakan alat-alat istinjak dan kepentingan istinjak.',
      'Menerangkan syarat istinjak serta kaifiatnya.',
      'Menjelaskan adab qada hajat dan hikmah beristinjak.',
      'Mengamalkan amalan istinjak dengan sempurna dalam kehidupan.',
    ]],
    ['4.2.4', 'Wuduk', 59, [
      'Menyatakan pengertian wuduk dan hukumnya.',
      'Menyatakan rukun wuduk, sunat, makruh dan perkara yang membatalkannya.',
      'Menjelaskan kaifiat wuduk dan hikmahnya.',
      'Mengamalkan amalan berwuduk dengan sempurna dalam kehidupan.',
    ]],
    ['4.2.5', 'Mandi Wajib', 60, [
      'Menyatakan pengertian mandi wajib, hukum dan sebabnya.',
      'Menerangkan rukun mandi wajib, sunat dan larangan semasa berhadas besar.',
      'Menjelaskan kaifiat mandi wajib dan hikmahnya.',
      'Mengamalkan amalan mandi wajib dengan sempurna dalam kehidupan.',
    ]],
  ]),
  ...kumpulkanKp2027_('Fikah', '4.3 Solat', 62, [
    ['4.3.1', 'Solat', 63, [
      'Menyatakan pengertian solat dan hukumnya.',
      'Menerangkan syarat wajib, syarat sah, rukun dan perkara yang membatalkan solat.',
      'Menerangkan sunat ab‘ad, sunat hai’at dan perkara makruh dalam solat.',
      'Menjelaskan kaifiat solat, hikmah dan akibat meninggalkannya.',
      'Mengamalkan amalan solat dengan sempurna dalam kehidupan.',
    ]],
  ]),
  ...kumpulkanKp2027_('Akhlak', '5.1 Pengenalan Asas Akhlak dan Tasawuf', 66, [
    ['5.1.1', 'Konsep Akhlak dan Tasawuf dalam Islam', 67, [
      'Menyatakan pengertian akhlak dan tasawuf serta tuntutan berakhlak mulia.',
      'Menerangkan tujuan berakhlak mulia.',
      'Menjelaskan akibat tidak berakhlak mulia.',
      'Mengamalkan akhlak mulia pada setiap masa dalam kehidupan.',
    ]],
    ['5.1.2', 'Sifat Mahmudah dan Sifat Mazmumah', 67, [
      'Menyatakan pengertian dan contoh sifat mahmudah dan sifat mazmumah.',
      'Menerangkan cara mengukuhkan sifat mahmudah dan menjauhi sifat mazmumah.',
      'Menjelaskan hikmah bersifat mahmudah dan menjauhi sifat mazmumah.',
      'Mengamalkan sifat mahmudah dan menjauhi sifat mazmumah dalam kehidupan.',
    ]],
    ['5.1.3', 'Akhlak terhadap Ibu Bapa dan Keluarga', 68, [
      'Menyatakan pengertian dan contoh akhlak terhadap ibu bapa dan keluarga.',
      'Menerangkan cara dan kepentingan berakhlak terhadap ibu bapa dan keluarga.',
      'Menjelaskan hikmah berakhlak terhadap ibu bapa dan keluarga.',
      'Mengamalkan akhlak terhadap ibu bapa dan keluarga dalam kehidupan.',
    ]],
  ]),
  ...kumpulkanKp2027_('Sirah', '6.1 Masyarakat Arab, Sirah Rasulullah SAW dan Tokoh', 72, [
    ['6.1.1', 'Masyarakat Arab Era Jahiliah', 73, [
      'Menyatakan pengertian masyarakat Arab era jahiliah.',
      'Menjelaskan keadaan masyarakat Arab era jahiliah sebelum dan selepas kerasulan Nabi Muhammad SAW.',
      'Merumuskan ibrah amalan kehidupan masyarakat Arab era jahiliah yang boleh diterima dan ditolak dalam kehidupan.',
    ]],
    ['6.1.2', 'Pengenalan Sirah Rasulullah SAW', 73, [
      'Menyatakan biodata ringkas Rasulullah SAW.',
      'Menyatakan riwayat hidup Rasulullah SAW pada masa kanak-kanak dan remaja.',
      'Menjelaskan kehidupan Rasulullah SAW sebelum kerasulan.',
      'Menjelaskan kehidupan Rasulullah SAW selepas kerasulan.',
      'Mengamalkan ibrah riwayat hidup Rasulullah SAW dalam kehidupan.',
    ]],
    ['6.1.3', 'Dakwah Rasulullah SAW di Makkah', 74, [
      'Menyatakan dakwah Rasulullah SAW secara sulit di Makkah.',
      'Menyatakan dakwah Rasulullah SAW secara terang-terangan di Makkah.',
      'Menjelaskan hikmah dakwah Rasulullah SAW secara sulit dan terang-terangan di Makkah.',
      'Mengamalkan ibrah dakwah Rasulullah SAW dalam kehidupan.',
    ]],
    ['6.1.4', 'Tokoh: Saidatina Khadijah binti Khuwailid', 74, [
      'Menyatakan biodata ringkas Saidatina Khadijah binti Khuwailid.',
      'Menjelaskan keperibadian dan sumbangan Saidatina Khadijah binti Khuwailid.',
      'Mengamalkan keperibadian Saidatina Khadijah binti Khuwailid dalam kehidupan.',
    ]],
  ]),
  ...kumpulkanKp2027_('Jawi', '7.1 Pengenalan Sejarah Tulisan Jawi dan Kata Tunggal', 78, [
    ['7.1.1', 'Pengenalan Sejarah Tulisan Jawi', 79, [
      'Menyatakan sejarah tulisan Jawi klasik.',
      'Menjelaskan perkembangan tulisan Jawi moden.',
      'Melestarikan tulisan Jawi sebagai khazanah ilmu dan warisan budaya.',
    ]],
    ['7.1.2', 'Membaca Jawi: Kata Tunggal', 79, [
      'Membaca ayat tunggal tulisan Jawi yang terdapat kata tunggal.',
      'Membaca ayat majmuk tulisan Jawi yang terdapat kata tunggal.',
      'Membaca ayat kompleks tulisan Jawi yang terdapat kata tunggal.',
    ]],
    ['7.1.3', 'Menulis Jawi: Kata Tunggal', 79, [
      'Menulis ayat tunggal menggunakan kata tunggal dalam tulisan Jawi.',
      'Menulis ayat majmuk menggunakan kata tunggal dalam tulisan Jawi.',
      'Menulis ayat kompleks menggunakan kata tunggal dalam tulisan Jawi.',
    ]],
  ]),
  ...[
    ['3.1.1', 'Akidah Islam', 'i. Menyatakan pengertian akidah Islam. ii. Menerangkan kepentingan akidah dalam kehidupan Muslim. iii. Menjelaskan akidah yang benar dan akidah yang salah. iv. Merumuskan kewajipan berpegang dengan akidah Islam dalam kehidupan.'],
    ['3.1.2', 'Beriman kepada Allah SWT', 'i. Menyatakan pengertian iman dan rukunnya. ii. Menyatakan dalil naqli dan aqli beriman kepada Allah SWT. iii. Menjelaskan kesan beriman kepada Allah SWT. iv. Merumuskan kepentingan beriman kepada Allah SWT.'],
  ].map(([kod, tajuk, teks]) => ['KP27-1-' + kod, {
    tingkatan: '1', bidang: 'Akidah', tajuk,
    sk: '3.1 Rukun Iman, Sifat Allah SWT dan al-Asma’ al-Husna (subbidang pembelajaran KP2027)',
    sp: [kod + ' ' + tajuk + ': ' + teks],
    sumber: 'KP2027 Dokumen Kurikulum Pendidikan Islam Tingkatan 1, hlm. 36–37 (PDF 48–49), alih aksara Jawi ke Rumi.',
  }]),
  ...[
    ['3', '1.18', '23', 'al-A‘raf', 18, 30],
    ['3', '1.19', '1–10', 'al-Kahfi', 19, 31],
    ['4', '1.26', '162–163', 'al-An‘am', 19, 31],
    ['4', '1.27', '101–110', 'al-Kahfi', 20, 32],
  ].map(([tingkatan, kod, ayat, surah, halaman, pdf]) => ['KSSM-' + tingkatan + '-' + kod, {
    tingkatan, bidang: 'Al-Quran', tajuk: 'Surah ' + surah + ' ayat ' + ayat,
    sk: kod + ' Membaca dan menghafaz ayat ' + ayat + ' surah ' + surah + ' serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      kod + '.1 Membaca ayat ' + ayat + ' surah ' + surah + ' dengan betul, lancar serta bertajwid.',
      kod + '.2 Menyatakan intisari ayat.',
      kod + '.3 Menghafaz ayat ' + ayat + ' surah ' + surah + ' dengan betul, lancar serta bertajwid.',
      kod + '.4 Mengamalkan bacaan ayat ' + ayat + ' surah ' + surah + ' dalam solat dan zikir secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan ' + (tingkatan === '3' ? '3' : '4 dan 5') + ', hlm. ' + halaman + ' (PDF ' + pdf + '), alih aksara Jawi ke Rumi.',
  }]),
  ['KSSM-3-1.20', {
    tingkatan: '3', bidang: 'Al-Quran', tajuk: 'Hukum Mad',
    sk: '1.20 Menilai hukum mad yang dipelajari dan mengamalkan dalam bacaan al-Quran secara beradab dan istiqamah.',
    sp: [
      '1.20.1 Menjelaskan maksud dan cara bacaan hukum tajwid berikut beserta contoh: i. Mad asli. ii. Mad ‘arid lissukun. iii. Mad wajib muttasil. iv. Mad jaiz munfasil. v. Mad lin. vi. Mad ‘iwad. vii. Mad badal.',
      '1.20.2 Menentukan dan membaca ayat al-Quran yang mengandungi hukum tajwid di atas.',
      '1.20.3 Mengamalkan hukum tajwid di atas dalam bacaan al-Quran secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 3, hlm. 20–21 (PDF 32–33), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-3-1.25', {
    tingkatan: '3', bidang: 'Al-Quran', tajuk: 'Surah Ghafir ayat 67',
    sk: '1.25 Membaca ayat 67 surah Ghafir dengan betul, lancar serta bertajwid dan merumus kefahaman ayat serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '1.25.1 Membaca ayat 67 surah Ghafir dengan betul, lancar serta bertajwid.',
      '1.25.2 Menyatakan terjemahan ayat.',
      '1.25.3 Menerangkan perkara berikut dan menghubung kaitkan dengan kekuasaan Allah: i. Proses kejadian manusia. ii. Fasa kehidupan manusia.',
      '1.25.4 Merumuskan pengajaran ayat 67 surah Ghafir dan menghubung kaitkan dengan sains dan kehidupan.',
      '1.25.5 Memperbanyakkan amalan soleh secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 3, hlm. 27–28 (PDF 39–40), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-4-4.24', {
    tingkatan: '4', bidang: 'Fikah', tajuk: 'Solat Sunat Dhuha dan Gerhana',
    sk: '4.24 Merumus kefahaman mengenai ibadah solat sunat yang dipelajari dan mengamalkan secara beradab dan istiqamah.',
    sp: [
      '4.24.1 Menyatakan maksud, hukum dan dalil solat sunat Dhuha.',
      '4.24.2 Menyatakan maksud, hukum dan dalil solat sunat gerhana.',
      '4.24.3 Melaksanakan amali solat sunat Dhuha dan solat sunat gerhana.',
      '4.24.4 Merumuskan hikmah menunaikan solat sunat Dhuha dan solat sunat gerhana.',
      '4.24.5 Menunaikan solat sunat Dhuha dan solat sunat gerhana secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 4 dan 5, hlm. 38–39 (PDF 50–51), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-4-5.10', {
    tingkatan: '4', bidang: 'Sirah', tajuk: 'Pemerintahan Khulafa al-Rasyidin',
    sk: '5.10 Merumus kefahaman terhadap pemerintahan Khulafa al-Rasyidin dan mengamalkan iktibar daripadanya secara beradab dan istiqamah.',
    sp: [
      '5.10.1 Menyatakan era pemerintahan kerajaan Islam secara ringkas.',
      '5.10.2 Menerangkan ciri kepimpinan Khulafa al-Rasyidin.',
      '5.10.3 Menerangkan pencapaian pemerintahan Khulafa al-Rasyidin.',
      '5.10.4 Merumuskan iktibar daripada pemerintahan Khulafa al-Rasyidin dan menghubung kaitkan dengan kehidupan.',
      '5.10.5 Berintegriti dalam kepimpinan secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 4 dan 5, hlm. 40 (PDF 52), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-5-1.37', {
    tingkatan: '5', bidang: 'Al-Quran', tajuk: 'Surah at-Taubah ayat 19–20',
    sk: '1.37 Membaca ayat 19–20 surah at-Taubah dengan betul, lancar serta bertajwid dan merumus kefahaman ayat serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '1.37.1 Membaca ayat 19–20 surah at-Taubah dengan betul, lancar, bertajwid dan fasih.',
      '1.37.2 Menyatakan terjemahan ayat.',
      '1.37.3 Menjelaskan sebab turun ayat 19 surah at-Taubah.',
      '1.37.4 Menyatakan maksud fiqh al-awlawiyyat.',
      '1.37.5 Menjelaskan kefahaman dan pelaksanaan fiqh al-awlawiyyat dalam bidang berikut: i. Ilmu dan pemikiran. ii. Amalan. iii. Perkara yang diperintahkan.',
      '1.37.6 Menerangkan kepentingan fiqh al-awlawiyyat terhadap individu dan masyarakat.',
      '1.37.7 Merumuskan pengajaran ayat 19–20 surah at-Taubah dan menghubung kaitkan dengan kehidupan.',
      '1.37.8 Bijak menilai dan bertindak secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 4 dan 5, hlm. 56–57 (PDF 68–69), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-5-1.38', {
    tingkatan: '5', bidang: 'Al-Quran', tajuk: 'Surah al-Hujurat ayat 13',
    sk: '1.38 Membaca ayat 13 surah al-Hujurat dengan betul, lancar serta bertajwid dan merumus kefahaman ayat serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '1.38.1 Membaca ayat 13 surah al-Hujurat dengan betul, lancar, bertajwid dan fasih.',
      '1.38.2 Menyatakan terjemahan ayat.',
      '1.38.3 Menjelaskan sebab turun ayat 13 surah al-Hujurat.',
      '1.38.4 Menerangkan kandungan ayat: i. Tuntutan saling mengenali dalam kalangan pelbagai bangsa dan kaum. ii. Keutamaan takwa.',
      '1.38.5 Merumuskan pengajaran ayat 13 surah al-Hujurat dan menghubung kaitkan dengan kehidupan.',
      '1.38.6 Berusaha menjadi insan bertakwa secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 4 dan 5, hlm. 57–58 (PDF 69–70), alih aksara Jawi ke Rumi.',
  }],
  ['KP27-1-2.1.1', {
    tingkatan: '1', bidang: 'Hadis', tajuk: 'Keutamaan Niat',
    sk: '2.1 Hadis Bacaan dan Kefahaman (subbidang pembelajaran KP2027)',
    sp: ['2.1.1 Keutamaan Niat: i. Membaca hadis dan menyatakan maksud hadis serta pengenalan ringkas perawi hadis. ii. Menjelaskan isi kandungan hadis. iii. Mengamalkan ibrah hadis dalam kehidupan.'],
    sumber: 'KP2027 Dokumen Kurikulum Pendidikan Islam Tingkatan 1, hlm. 30–31 (PDF 42–43), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-3-1.21', {
    tingkatan: '3', bidang: 'Al-Quran', tajuk: 'Surah al-A‘raf ayat 179',
    sk: '1.21 Membaca ayat 179 surah al-A‘raf dengan betul, lancar serta bertajwid dan merumus kefahaman ayat serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '1.21.1 Membaca ayat 179 surah al-A‘raf dengan betul, lancar serta bertajwid.',
      '1.21.2 Menyatakan terjemahan ayat.',
      '1.21.3 Menerangkan: i. Penghuni neraka. ii. Cara memanfaatkan hati, mata dan telinga untuk mencari kebenaran.',
      '1.21.4 Merumuskan pengajaran ayat 179 surah al-A‘raf dan menghubung kaitkan dengan kehidupan.',
      '1.21.5 Memanfaatkan nikmat pancaindera dengan baik secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 3, hlm. 21–22 (PDF 33–34), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-3-1.22', {
    tingkatan: '3', bidang: 'Al-Quran', tajuk: 'Surah al-A‘raf ayat 205–206',
    sk: '1.22 Membaca ayat 205–206 surah al-A‘raf dengan betul, lancar serta bertajwid dan merumus kefahaman ayat serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '1.22.1 Membaca ayat 205–206 surah al-A‘raf dengan betul, lancar serta bertajwid.',
      '1.22.2 Menyatakan terjemahan ayat.',
      '1.22.3 Menjelaskan perintah Allah SWT dalam ayat.',
      '1.22.4 Menjelaskan maksud zikir.',
      '1.22.5 Menjelaskan adab berzikir dan peranan zikir.',
      '1.22.6 Menerangkan kepatuhan malaikat dalam berzikir kepada Allah SWT.',
      '1.22.7 Merumuskan pengajaran ayat 205–206 surah al-A‘raf dan menghubung kaitkan dengan kehidupan.',
      '1.22.8 Melazimi zikir dalam kehidupan secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 3, hlm. 22–23 (PDF 34–35), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-4-4.23', {
    tingkatan: '4', bidang: 'Fikah', tajuk: 'Muamalah Islam',
    sk: '4.23 Merumus kefahaman mengenai muamalah Islam serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '4.23.1 Menyatakan maksud dan dalil mengenai muamalah dalam Islam.',
      '4.23.2 Menjelaskan matlamat pensyariatan muamalah dalam Islam.',
      '4.23.3 Menerangkan kepentingan memahami dan mengamalkan muamalah Islam: i. Dalil naqli tuntutan beramal dengan muamalah Islam. ii. Dalil naqli ancaman tidak beramal dengan muamalah Islam. iii. Contoh keprihatinan Nabi dan sahabat dalam menjaga muamalah Islam. iv. Perbandingan antara muamalah Islam dan konvensional.',
      '4.23.4 Menerangkan unsur yang diharamkan dalam muamalah Islam: i. Riba. ii. Gharar. iii. Judi. iv. Darar.',
      '4.23.5 Menjelaskan pengertian, rukun dan syarat akad dalam muamalah Islam.',

      '4.23.6 Menerangkan pengertian dan contoh jenis akad berikut: i. Pertukaran: jual beli dan sewaan. ii. Kebajikan: hibah, qard, wakaf dan wadiah. iii. Perkongsian: musyarakah dan mudarabah. iv. Agen: wakalah. v. Jaminan: kafalah dan rahn.',
      '4.23.7 Melaksanakan muamalah Islam secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 4 dan 5, hlm. 35–38 (PDF 47–50), alih aksara Jawi ke Rumi.',
  }],
  ...[
    ['2.1.2', 'Meninggalkan Perkara yang Tidak Berfaedah', 32, 44],
    ['2.1.3', 'Pelbagai Saranan Sedekah', 33, 45],
  ].map(([kod, tajuk, halaman, pdf]) => ['KP27-1-' + kod, {
    tingkatan: '1', bidang: 'Hadis', tajuk,
    sk: '2.1 Hadis Bacaan dan Kefahaman (subbidang pembelajaran KP2027)',
    sp: [kod + ' ' + tajuk + ': i. Membaca hadis dan menyatakan maksud hadis serta pengenalan ringkas perawi hadis. ii. Menjelaskan isi kandungan hadis. iii. Mengamalkan ibrah hadis dalam kehidupan.'],
    sumber: 'KP2027 Dokumen Kurikulum Pendidikan Islam Tingkatan 1, hlm. 30 dan ' + halaman + ' (PDF 42 dan ' + pdf + '), alih aksara Jawi ke Rumi.',
  }]),
  ['KSSM-3-1.23', {
    tingkatan: '3', bidang: 'Al-Quran', tajuk: 'Surah at-Taubah ayat 100',
    sk: '1.23 Membaca ayat 100 surah at-Taubah dengan betul, lancar serta bertajwid dan merumus kefahaman ayat serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '1.23.1 Membaca ayat 100 surah at-Taubah dengan betul, lancar serta bertajwid.',
      '1.23.2 Menyatakan terjemahan ayat.',
      '1.23.3 Menerangkan takrif sahabat dan pengiktirafan Allah SWT terhadap para sahabat Nabi.',
      '1.23.4 Merumuskan pengajaran ayat 100 surah at-Taubah dan menghubung kaitkan dengan kehidupan.',
      '1.23.5 Mencontohi sifat dan amalan para sahabat serta mengamalkan secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 3, hlm. 24–25 (PDF 36–37), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-3-1.24', {
    tingkatan: '3', bidang: 'Al-Quran', tajuk: 'Surah an-Nur ayat 30–31',
    sk: '1.24 Membaca ayat 30–31 surah an-Nur dengan betul, lancar serta bertajwid dan merumus kefahaman ayat serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '1.24.1 Membaca ayat 30–31 surah an-Nur dengan betul, lancar serta bertajwid.',
      '1.24.2 Menyatakan terjemahan ayat.',
      '1.24.3 Menghuraikan perintah Allah SWT dalam ayat: i. Menundukkan pandangan daripada melihat perkara yang haram. ii. Memelihara kehormatan daripada hubungan yang menyalahi syarak. iii. Menutup aurat dan had batasan aurat. iv. Bertaubat.',
      '1.24.4 Merumuskan pengajaran ayat 30–31 surah an-Nur dan menghubung kaitkan dengan kehidupan.',
      '1.24.5 Menjaga batas pergaulan dan memelihara kehormatan diri secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 3, hlm. 25–26 (PDF 37–38), alih aksara Jawi ke Rumi.',
  }],
  ...[
    ['1.33', '128–129', 'at-Taubah', 51, 63],
    ['1.34', '21–24', 'al-Hasyr', 52, 64],
  ].map(([kod, ayat, surah, halaman, pdf]) => ['KSSM-5-' + kod, {
    tingkatan: '5', bidang: 'Al-Quran', tajuk: 'Surah ' + surah + ' ayat ' + ayat,
    sk: kod + ' Membaca dan menghafaz ayat ' + ayat + ' surah ' + surah + ' serta mengamalkan bacaannya secara beradab dan istiqamah.',
    sp: [
      kod + '.1 Membaca ayat ' + ayat + ' surah ' + surah + ' dengan betul, lancar, bertajwid dan fasih.',
      kod + '.2 Menyatakan intisari ayat.',
      kod + '.3 Menghafaz ayat ' + ayat + ' surah ' + surah + ' dengan betul, lancar, bertajwid dan fasih.',
      kod + '.4 Mengamalkan bacaan ayat ' + ayat + ' surah ' + surah + ' secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 4 dan 5, hlm. ' + halaman + ' (PDF ' + pdf + '), alih aksara Jawi ke Rumi.',
  }]),
  ['KSSM-5-1.35', {
    tingkatan: '5', bidang: 'Al-Quran', tajuk: 'Hukum Tajwid',
    sk: '1.35 Menilai hukum tajwid yang dipelajari dan mengamalkan dalam bacaan al-Quran secara beradab dan istiqamah.',
    sp: [
      '1.35.1 Menjelaskan maksud dan cara bacaan hukum tajwid berikut beserta contoh: hukum bacaan ra, jenis dan tanda waqaf, dan jenis ibtida’.',
      '1.35.2 Menentukan dan membaca ayat al-Quran yang mengandungi hukum tajwid di atas.',
      '1.35.3 Mengamalkan hukum tajwid di atas dalam bacaan al-Quran secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 4 dan 5, hlm. 53–54 (PDF 65–66), alih aksara Jawi ke Rumi.',
  }],
  ['KSSM-5-1.36', {
    tingkatan: '5', bidang: 'Al-Quran', tajuk: 'Surah al-Mu’minun ayat 1–11',
    sk: '1.36 Membaca dan menghafaz ayat 1–11 surah al-Mu’minun dengan betul, lancar serta bertajwid dan merumus kefahaman ayat serta mengamalkan secara beradab dan istiqamah.',
    sp: [
      '1.36.1 Membaca ayat 1–11 surah al-Mu’minun dengan betul, lancar, bertajwid dan fasih.',
      '1.36.2 Menghafaz ayat 1–11 surah al-Mu’minun dengan betul, lancar, bertajwid dan fasih.',
      '1.36.3 Menyatakan terjemahan ayat.',
      '1.36.4 Menghuraikan ciri-ciri mukmin berjaya yang terdapat dalam ayat.',
      '1.36.5 Menerangkan salah laku seksual dan akibat: i. Zina. ii. Hubungan seks luar tabii. iii. Sumbang mahram.',
      '1.36.6 Merumuskan pengajaran ayat 1–11 surah al-Mu’minun dan menghubung kaitkan dengan kehidupan.',
      '1.36.7 Beramal dengan ciri mukmin yang berjaya secara beradab dan istiqamah.',
    ],
    sumber: 'DSKP KSSM Pendidikan Islam Tingkatan 4 dan 5, hlm. 54–55 (PDF 66–67), alih aksara Jawi ke Rumi.',
  }],
];

function importDskpDisemak() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (!id) throw new Error('Tetapkan SPREADSHEET_ID dalam Script Properties.');
    const sheet = SpreadsheetApp.openById(id).getSheetByName('Data_DSKP');
    if (!sheet) throw new Error('Jalankan sediakanPangkalanData dahulu.');
    const count = sheet.getLastRow() - 1;
    const stored = count > 0 ? sheet.getRange(2, 1, count, 2).getValues() : [];
    const existing = new Set(stored.map(row => row[0]));
    const now = new Date().toISOString();
    const rows = DSKP_DISEMAK.filter(([key]) => !existing.has(key))
      .map(([key, data]) => [key, JSON.stringify(data), now]);
    const index = stored.findIndex(row => row[0] === 'KSSM-4-4.23');
    if (index >= 0 && stored[index][1]) {
      const lama = JSON.parse(stored[index][1]);
      if (typeof lama.sumber === 'string' && lama.sumber.includes('Entri ini mengandungi SP 4.23.1–4.23.')) {
        const baru = DSKP_DISEMAK.find(([key]) => key === 'KSSM-4-4.23')[1];
        const sp = lama.sp.filter(value => !(value.startsWith('4.23.6 ') && value.endsWith('musyarakah dan mudarabah.')));
        for (const standard of baru.sp) {
          const kod = standard.split(' ')[0];
          if (!sp.some(value => value.startsWith(kod + ' '))) sp.push(standard);
        }
        sheet.getRange(index + 2, 2, 1, 2).setValues([[JSON.stringify({ ...lama, sp: sp.sort((a, b) => a.localeCompare(b, 'ms', {numeric:true})), sumber: baru.sumber }), now]]);
      }
    }
    if (rows.length) sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
    SpreadsheetApp.flush();
    return rows.length;
  } finally {
    lock.releaseLock();
  }
}
