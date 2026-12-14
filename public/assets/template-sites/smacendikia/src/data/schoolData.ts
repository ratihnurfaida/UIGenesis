export type PageRoute =
  | '/'
  | '/tentang'
  | '/berita'
  | '/pendaftaran'
  | '/agenda'
  | '/galeri'
  | '/kontak';

export interface NavItem {
  label: string;
  path: PageRoute;
}

export interface WhyChooseItem {
  number: string;
  title: string;
  description: string;
  accentBg: string;
  accentBorder: string;
  numberBg: string;
}

export interface AcademicProgram {
  id: string;
  division: 'ipa' | 'ips' | 'seni' | 'bahasa';
  divisionLabel: string;
  code: string;
  title: string;
  summary: string;
  image?: string;
  imageAlt?: string;
  chairperson: string;
  credits: string;
  facilities: string;
  courses: string[];
  outcomes: string;
}

export interface NewsArticle {
  id: string;
  category: 'Prestasi' | 'Akademik' | 'Kegiatan' | 'Pengumuman';
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  body: string[];
  author: string;
  image: string;
  imageAlt: string;
}

export interface CalendarEvent {
  id: string;
  day: string;
  month: string;
  year: string;
  title: string;
  category: string;
  time: string;
  location: string;
  description: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  category: 'Lingkungan Sekolah' | 'Kelas & Lab' | 'Studio Seni' | 'Kegiatan Siswa';
  date: string;
  caption: string;
  src: string;
  alt: string;
}

export interface AdmissionStep {
  number: string;
  title: string;
  timeframe: string;
  description: string;
}

export interface CommunityQuote {
  id: string;
  quote: string;
  name: string;
  role: string;
  cohort: string;
}

export interface TeacherProfile {
  id: string;
  initials: string;
  name: string;
  role: string;
  department: 'pimpinan' | 'ipa' | 'ips' | 'seni-bahasa';
  departmentLabel: string;
  subject: string;
  education: string;
  sinceYear: string;
  consultationHours: string;
  shortBio: string;
  fullBio: string;
  mentoringFocus: string[];
  photo: string;
  photoAlt: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Beranda', path: '/' },
  { label: 'Tentang', path: '/tentang' },
  { label: 'Berita', path: '/berita' },
  { label: 'Pendaftaran', path: '/pendaftaran' },
  { label: 'Agenda', path: '/agenda' },
  { label: 'Galeri', path: '/galeri' },
  { label: 'Kontak', path: '/kontak' },
];

export const SCHOOL_IMAGES = {
  heroCampus: '/src/assets/images/hero_campus_1797165178583.jpg',
  aboutLibrary: '/src/assets/images/about_library_1797165179029.jpg',
  programScience: '/src/assets/images/program_science_1797165178500.jpg',
  programArts: '/src/assets/images/program_arts_1797165178650.jpg',
  studentLifeStage: '/src/assets/images/student_life_stage_1797165179725.jpg',
  teacherRatna: '/src/assets/images/teacher_ratna_maheswari_1797168280474.jpg',
  teacherWahyu: '/src/assets/images/teacher_wahyu_sudrajat_1797168281091.jpg',
  teacherHendra: '/src/assets/images/teacher_hendra_wijaya_1797168283134.jpg',
  teacherBagus: '/src/assets/images/teacher_bagus_santoso_1797168281530.jpg',
  teacherNadia: '/src/assets/images/teacher_nadia_kusumawardhani_1797168282309.jpg',
  teacherClara: '/src/assets/images/teacher_clara_puspitasari_1797168286009.jpg',
};

export const WHY_CHOOSE_REASONS: WhyChooseItem[] = [
  {
    number: '01',
    title: 'Kelas Terarah & Pendampingan Wali',
    description:
      'Dengan rasio 12:1 antara siswa dan guru, setiap siswa mendapat pendampingan belajar personal, evaluasi rutin, serta bimbingan masuk PTN.',
    accentBg: 'bg-[#F3E8FF]',
    accentBorder: 'border-t-4 border-t-[#6B21A8]',
    numberBg: 'bg-[#6B21A8] text-[#FFFFFF]',
  },
  {
    number: '02',
    title: 'Seimbang Antara IPA, IPS & Seni',
    description:
      'Siswa bebas memadukan riset laboratorium, kajian ekonomi-sejarah, debat parlemen, dan studio seni rupa sesuai minat masing-masing.',
    accentBg: 'bg-[#FEF9C3]',
    accentBorder: 'border-t-4 border-t-[#EAB308]',
    numberBg: 'bg-[#FACC15] text-[#3B0764]',
  },
  {
    number: '03',
    title: 'Lingkungan Aman & Sinergi Orang Tua',
    description:
      'Komunikasi terbuka antara wali kelas dan orang tua melalui laporan perkembangan berkala menjaga kenyamanan belajar di sekolah.',
    accentBg: 'bg-[#FAF5FF]',
    accentBorder: 'border-t-4 border-t-[#7E22CE]',
    numberBg: 'bg-[#7E22CE] text-[#FFFFFF]',
  },
  {
    number: '04',
    title: '98,6% Diterima di Kampus Unggulan',
    description:
      'Lulusan kami menembus berbagai PTN favorit seperti UI, ITB, UGM, serta perguruan tinggi luar negeri melalui jalur prestasi dan SNBT.',
    accentBg: 'bg-[#FEFCE8]',
    accentBorder: 'border-t-4 border-t-[#FACC15]',
    numberBg: 'bg-[#3B0764] text-[#FDE047]',
  },
];

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: 'gal-library',
    title: 'Diskusi Kelompok di Perpustakaan Sekolah',
    category: 'Kelas & Lab',
    date: 'November 2026',
    caption: 'Siswa kelas XI berdiskusi dan membedah buku referensi sejarah di ruang baca utama lantai dua.',
    src: SCHOOL_IMAGES.aboutLibrary,
    alt: 'Siswa SMA Cendekia Nusantara berdiskusi di meja baca perpustakaan',
  },
  {
    id: 'gal-robotics',
    title: 'Praktikum Robotika & Sains Terapan',
    category: 'Kelas & Lab',
    date: 'Oktober 2026',
    caption: 'Kegiatan ekstrakurikuler KIR dan robotika menguji sensor gerak serta pengamatan mikroskop di laboratorium.',
    src: SCHOOL_IMAGES.programScience,
    alt: 'Siswa merakit perangkat robotika dan melakukan pengamatan laboratorium di SMA Cendekia Nusantara',
  },
  {
    id: 'gal-arts',
    title: 'Lokakarya Seni Rupa & Desain',
    category: 'Studio Seni',
    date: 'Oktober 2026',
    caption: 'Siswa berlatih melukis kanvas, menggambar sketsa arsitektur, dan membentuk karya keramik di studio seni.',
    src: SCHOOL_IMAGES.programArts,
    alt: 'Siswa melukis dan berkarya di studio seni rupa SMA Cendekia Nusantara',
  },
  {
    id: 'gal-debate',
    title: 'Final Lomba Debat Pelajar Nasional',
    category: 'Kegiatan Siswa',
    date: 'November 2026',
    caption: 'Tim debat SMA Cendekia Nusantara menyampaikan argumen pada babak final di aula utama sekolah.',
    src: SCHOOL_IMAGES.studentLifeStage,
    alt: 'Siswa berpidato di podium aula sekolah dalam kejuaraan debat nasional',
  },
  {
    id: 'gal-courtyard',
    title: 'Suasana Sore di Pelataran Utama Sekolah',
    category: 'Lingkungan Sekolah',
    date: 'September 2026',
    caption: 'Pelajar berjalan melintasi halaman utama kampus setelah kegiatan belajar dan ekstrakurikuler sore.',
    src: SCHOOL_IMAGES.heroCampus,
    alt: 'Pelajar berjalan di halaman utama gedung bata SMA Cendekia Nusantara',
  },
  {
    id: 'gal-research',
    title: 'Klinik Karya Ilmiah Remaja (KIR)',
    category: 'Kelas & Lab',
    date: 'September 2026',
    caption: 'Persiapan sampel riset kimia organik siswa kelas XII menjelang Lomba Peneliti Belia tingkat nasional.',
    src: SCHOOL_IMAGES.programScience,
    alt: 'Siswa menyiapkan percobaan kimia dan pengolahan data di laboratorium sekolah',
  },
];

export const EDUCATIONAL_PILLARS = [
  {
    index: '01',
    title: 'Pembelajaran Berbasis Inkuiri & Riset',
    description:
      'Siswa diajak menguji konsep melalui praktikum laboratorium, studi kasus, dan penulisan karya ilmiah remaja.',
  },
  {
    index: '02',
    title: 'Karakter Beretika & Berbudaya Indonesia',
    description:
      'Kegiatan OSIS, bakti sosial, serta budaya saling menghormati membentuk kepribadian yang tangguh dan santun.',
  },
  {
    index: '03',
    title: 'Kesiapan UTBK-SNBT & Wawasan Global',
    description:
      'Pembinaan intensif literasi bahasa Indonesia, Inggris, dan penalaran matematika sejak kelas X.',
  },
];

export const ACADEMIC_PROGRAMS: AcademicProgram[] = [
  {
    id: 'ipa-riset',
    division: 'ipa',
    divisionLabel: 'IPA & Teknologi',
    code: 'PEMINATAN 01 · SAINS & REKAYASA',
    title: 'Ilmu Pengetahuan Alam, Matematika & Robotika',
    summary:
      'Peminatan berbasis eksperimen laboratorium untuk fisika, kimia, biologi molekuler, matematika tingkat lanjut, serta informatika dan robotika.',
    image: SCHOOL_IMAGES.programScience,
    imageAlt: 'Siswa mengikuti praktikum sains dan robotika di laboratorium SMA Cendekia Nusantara',
    chairperson: 'Dr. Hendra Wijaya, M.Si.',
    credits: '24 Jam Pelajaran Inti / Minggu',
    facilities: '4 Laboratorium IPA, Bengkel Robotika & Lab Komputer',
    courses: [
      'Matematika Lanjut & Pemodelan Statistika',
      'Fisika Eksperimental & Elektronika Terapan',
      'Kimia Analitik, Biokimia & Biologi Sel',
      'Informatika, Pemrograman & Robotika Sekolah',
    ],
    outcomes:
      'Siswa jalur ini aktif meraih medali OSN dan melanjutkan studi ke ITB, UI, UGM, serta berbagai fakultas teknik dan kedokteran.',
  },
  {
    id: 'seni-desain',
    division: 'seni',
    divisionLabel: 'Seni & Desain',
    code: 'PEMINATAN 02 · SENI RUPA & KRIYA',
    title: 'Seni Rupa, Desain Komunikasi & Arsitektur Dasar',
    summary:
      'Pembinaan studio kreatif yang memadukan seni lukis, kriya keramik, sketsa arsitektur, serta kurasi pameran karya tahunan siswa.',
    image: SCHOOL_IMAGES.programArts,
    imageAlt: 'Siswa berkarya di studio seni rupa SMA Cendekia Nusantara',
    chairperson: 'Nadia Kusumawardhani, M.Sn.',
    credits: '18 Jam Studio & Apresiasi Seni / Minggu',
    facilities: 'Studio Lukis, Ruang Keramik & Galeri Pameran Siswa',
    courses: [
      'Menggambar Bentuk & Perspektif Arsitektural',
      'Seni Lukis Kanvas & Eksplorasi Warna Alami',
      'Seni Patung, Kriya Keramik & Desain Produk',
      'Sejarah Seni Nusantara & Kurasi Pameran',
    ],
    outcomes:
      'Setiap siswa kelas XII menyusun portofolio karya untuk seleksi FSRD ITB, ISI Yogyakarta, maupun sekolah desain internasional.',
  },
  {
    id: 'ips-humaniora',
    division: 'ips',
    divisionLabel: 'IPS & Humaniora',
    code: 'PEMINATAN 03 · SOSIAL, EKONOMI & HUKUM',
    title: 'Ilmu Sosial, Ekonomi Pembangunan & Retorika',
    summary:
      'Diskusi seminar untuk mengkaji sejarah Indonesia dan dunia, ekonomi makro-mikro, sosiologi perkotaan, serta lomba debat hukum dan parlemen.',
    chairperson: 'Prof. Bagus Santoso, Ph.D.',
    credits: '20 Jam Seminar & Kajian Pustaka / Minggu',
    facilities: 'Perpustakaan 38.000 Koleksi & Ruang Sidang Debat',
    courses: [
      'Sejarah Indonesia Modern & Kajian Kebangsaan',
      'Ekonomi Pembangunan, Akuntansi & Kebijakan Publik',
      'Sosiologi, Antropologi & Penulisan Esai Ilmiah',
      'Retorika Debat Parlemen & Riset Kearsipan',
    ],
    outcomes:
      'Membekali siswa dengan daya analisis sosial dan penulisan argumentatif yang kuat untuk studi hukum, ekonomi, dan hubungan internasional.',
  },
  {
    id: 'bahasa-diplomasi',
    division: 'bahasa',
    divisionLabel: 'Bahasa & Sastra',
    code: 'PEMINATAN 04 · BAHASA & KOMUNIKASI',
    title: 'Bahasa Indonesia, Sastra Dunia & Diplomasi Muda',
    summary:
      'Program penguasaan bahasa Indonesia baku, bahasa Inggris akademik, Mandarin, serta klub jurnalistik majalah dinding dan Model UN.',
    chairperson: 'Clara Puspitasari, M.Hum.',
    credits: '16 Jam Praktik Bahasa & Seminar / Minggu',
    facilities: 'Lab Bahasa Multimedia, Aula Sidang & Studio Pers Siswa',
    courses: [
      'Sastra Indonesia, Jurnalistik & Penulisan Kreatif',
      'Bahasa Inggris Akademik & Persiapan IELTS/TOEFL',
      'Bahasa Mandarin & Bahasa Asing Pilihan',
      'Diplomasi Pelajar & Produksi Dokumenter Sekolah',
    ],
    outcomes:
      'Lebih dari 94% lulusan menguasai sertifikasi kemahiran bahasa tingkat lanjut sebelum kelulusan kelas XII.',
  },
];

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'juara-debat-nasional',
    category: 'Prestasi',
    date: '14 November 2026',
    readTime: '4 menit baca',
    title: 'Tim Debat SMA Cendekia Nusantara Raih Juara I Lomba Debat Nasional 2026',
    excerpt:
      'Tiga siswa kelas XI berhasil mengungguli 64 tim SMA se-Indonesia pada babak final bertema transisi energi bersih dan pemerataan pendidikan.',
    author: 'Humas SMA Cendekia Nusantara',
    image: SCHOOL_IMAGES.studentLifeStage,
    imageAlt: 'Tim debat SMA Cendekia Nusantara tampil di aula utama',
    body: [
      'Tim Debat Parlemen SMA Cendekia Nusantara kembali membawa pulang piala juara pertama pada ajang Lomba Debat Pelajar Tingkat Nasional yang digelar pekan lalu.',
      'Diwakili oleh Ananda Kirana (XI-A), Dimas Pratama (XI-C), dan Rania Putri (XI-B), tim mempertahankan mosi kebijakan desentralisasi energi terbarukan di hadapan dewan juri akademisi.',
      'Selain gelar juara umum, Ananda Kirana turut meraih predikat Pembicara Terbaik Babak Final berkat kekuatan data dan kelugasan penyampaian argumen.',
    ],
  },
  {
    id: 'gelar-karya-kir',
    category: 'Akademik',
    date: '28 Oktober 2026',
    readTime: '3 menit baca',
    title: 'Gelar Karya Riset Siswa Memamerkan 42 Inovasi Karya Ilmiah Remaja',
    excerpt:
      'Mulai dari bioplastik berbahan sekam padi hingga kajian arsip sejarah kota tua, seluruh riset dipresentasikan langsung kepada orang tua dan dosen tamu.',
    author: 'Komite Riset & Kurikulum',
    image: SCHOOL_IMAGES.programScience,
    imageAlt: 'Siswa mempresentasikan hasil praktikum robotika dan penelitian sains di laboratorium sekolah',
    body: [
      'Setiap semester ganjil, siswa kelas XI dan XII mengikuti program Gelar Karya Riset di bawah bimbingan guru pembina Karya Ilmiah Remaja (KIR).',
      'Sebanyak 42 poster penelitian dan purwarupa alat dipamerkan di Sayap Perpustakaan Utama. Tiga karya terbaik akan dikirimkan ke kompetisi peneliti belia tingkat nasional awal tahun depan.',
    ],
  },
  {
    id: 'pameran-seni-nusantara',
    category: 'Kegiatan',
    date: '10 Oktober 2026',
    readTime: '3 menit baca',
    title: 'Pameran Seni Rupa & Kriya Pelajar Dibuka untuk Orang Tua dan Masyarakat',
    excerpt:
      'Menampilkan 85 karya lukis kanvas, patung terakota, dan maket bangunan ramah lingkungan karya siswa kelas X hingga XII.',
    author: 'Departemen Seni & Budaya',
    image: SCHOOL_IMAGES.programArts,
    imageAlt: 'Karya lukis kanvas dan proses kreatif siswa di studio seni rupa SMA Cendekia Nusantara',
    body: [
      'Galeri Timur SMA Cendekia Nusantara membuka ruang pameran selama sepuluh hari penuh bagi wali murid, alumni, dan siswa sekolah mitra.',
      'Karya yang dipamerkan mengangkat perpaduan motif kriya Nusantara dengan rancangan ruang belajar masa depan.',
    ],
  },
  {
    id: 'info-ppdb-2027',
    category: 'Pengumuman',
    date: '02 Oktober 2026',
    readTime: '2 menit baca',
    title: 'Pembukaan PPDB Gelombang I & Beasiswa Prestasi Tahun Ajaran 2027/2028',
    excerpt:
      'Panitia Penerimaan Peserta Didik Baru membuka kunjungan sekolah setiap hari Rabu dan Sabtu pagi bagi calon siswa beserta keluarga.',
    author: 'Panitia PPDB Sekolah',
    image: SCHOOL_IMAGES.heroCampus,
    imageAlt: 'Pelataran utama gedung sekolah SMA Cendekia Nusantara menyambut calon siswa baru',
    body: [
      'Pendaftaran Gelombang I resmi dibuka hingga 15 Januari 2027. Orang tua dan calon siswa dapat mengisi formulir pendaftaran daring serta memilih jadwal tur sekolah pada halaman Pendaftaran.',
      'Tersedia beasiswa penuh dan parsial bagi pendaftar berprestasi di bidang sains, seni, olahraga, maupun kepemimpinan OSIS.',
    ],
  },
  {
    id: 'nominasi-sekolah-ramah-belajar',
    category: 'Prestasi',
    date: '24 September 2026',
    readTime: '3 menit baca',
    title: 'SMA Cendekia Nusantara Raih Nominasi Sekolah Inovatif & Ramah Belajar 2026',
    excerpt:
      'Penghargaan ini mengapresiasi budaya diskusi hangat di perpustakaan, pendampingan wali kelas 12:1, dan kenyamanan ruang belajar.',
    author: 'Redaksi Sekolah',
    image: SCHOOL_IMAGES.aboutLibrary,
    imageAlt: 'Siswa berdiskusi bersama dalam suasana tenang di perpustakaan SMA Cendekia Nusantara',
    body: [
      'Dewan Pendidikan Menengah memberikan apresiasi kepada SMA Cendekia Nusantara atas konsistensi menghadirkan ruang kelas kolaboratif yang nyaman sekaligus unggul secara akademik.',
      'Model pendampingan guru wali dan proyek lintas mata pelajaran dinilai mampu menumbuhkan kemandirian siswa sejak kelas X.',
    ],
  },
  {
    id: 'bantuan-lab-komputer-hijau',
    category: 'Akademik',
    date: '12 September 2026',
    readTime: '3 menit baca',
    title: 'Pembaruan Perangkat Laboratorium Sains dan Beasiswa Riset Siswa',
    excerpt:
      'Dukungan dana pengembangan mutu pendidikan tahun ini difokuskan pada pembaruan alat optik, sensor robotika, dan koleksi buku ilmiah.',
    author: 'Wakil Kepala Bidang Sarana',
    image: SCHOOL_IMAGES.programScience,
    imageAlt: 'Siswa menguji perangkat sensor dan praktikum laboratorium terbaru di kelas sains',
    body: [
      'Program pembaruan fasilitas laboratorium semester ini menghadirkan 16 unit mikroskop digital baru serta perangkat keras pembelajaran robotika untuk siswa peminatan IPA dan Teknologi.',
      'Selain pembaruan alat, tersedia hibah pendanaan khusus bagi kelompok siswa kelas XI yang mengajukan proposal penelitian terapan.',
    ],
  },
];

export const CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-open-house',
    day: '19',
    month: 'DES',
    year: '2026',
    title: 'Open House & Tur Sekolah Calon Siswa Baru',
    category: 'PPDB',
    time: '09.00 – 12.30 WIB',
    location: 'Aula Utama & Sayap Perpustakaan',
    description:
      'Sesi dialog bersama Kepala Sekolah, peninjauan laboratorium IPA dan studio seni, serta konsultasi program beasiswa PPDB.',
  },
  {
    id: 'evt-konser-akhir-tahun',
    day: '22',
    month: 'DES',
    year: '2026',
    title: 'Pentas Musik Ansambel & Paduan Suara Siswa',
    category: 'Seni & Budaya',
    time: '18.30 – 20.30 WIB',
    location: 'Auditorium Cendekia',
    description:
      'Pertunjukan ansambel musik kamar, piano, dan paduan suara siswa membawakan repertoar klasik serta aransemen lagu daerah Nusantara.',
  },
  {
    id: 'evt-batas-ppdb',
    day: '15',
    month: 'JAN',
    year: '2027',
    title: 'Batas Akhir Pengumpulan Berkas PPDB Gelombang I',
    category: 'Akademik',
    time: '17.00 WIB',
    location: 'Portal PPDB Daring',
    description:
      'Batas pengiriman rapor SMP empat semester terakhir, esai minat belajar calon siswa, dan surat keterangan sekolah asal.',
  },
  {
    id: 'evt-ekspo-robotika',
    day: '06',
    month: 'FEB',
    year: '2027',
    title: 'Ekspo Robotika & Seleksi Tim Olimpiade Sains',
    category: 'IPA & Riset',
    time: '08.00 – 15.00 WIB',
    location: 'Gedung Laboratorium Sains',
    description:
      'Unjuk karya robot otonom siswa dan seleksi internal tim Olimpiade Sains Nasional (OSN) tingkat kota/provinsi.',
  },
];

export const ADMISSION_STEPS: AdmissionStep[] = [
  {
    number: '01',
    title: 'Isi Formulir PPDB & Unggah Rapor',
    timeframe: 'Oktober – Januari',
    description:
      'Lengkapi biodata calon siswa, data orang tua/wali, serta pilih peminatan dan jadwal kunjungan sekolah yang diinginkan.',
  },
  {
    number: '02',
    title: 'Kunjungan Sekolah & Observasi Siswa',
    timeframe: 'Januari – Februari',
    description:
      'Calon siswa mengikuti asesmen literasi, penalaran matematika, serta wawancara santai bersama tim guru untuk mengenal potensi terbaiknya.',
  },
  {
    number: '03',
    title: 'Pengumuman Hasil & Masa Pengenalan (MPLS)',
    timeframe: 'Maret – Juli',
    description:
      'Surat hasil seleksi dan penetapan beasiswa disampaikan secara resmi kepada orang tua, dilanjutkan pembekalan awal kelas X.',
  },
];

export const COMMUNITY_QUOTES: CommunityQuote[] = [
  {
    id: 'quote-alumni',
    quote:
      'Kebiasaan diskusi terbuka dan bimbingan KIR di SMA Cendekia Nusantara membuat saya sangat siap menyusun riset sejak semester pertama kuliah.',
    name: 'Arif Rahman Hakim',
    role: 'Alumni Angkatan 2023',
    cohort: 'Mahasiswa Teknik Mesin, ITB',
  },
  {
    id: 'quote-parent',
    quote:
      'Hal yang paling membuat kami tenang adalah komunikasi wali kelas yang hangat dan jujur. Anak kami berkembang tanpa merasa tertekan.',
    name: 'Ibu Saraswati Nugroho',
    role: 'Orang Tua Siswa Kelas XI',
    cohort: 'Komite Orang Tua & Wali Murid',
  },
  {
    id: 'quote-student',
    quote:
      'Di studio seni dan klub debat, siswa benar-benar dipercaya mengelola pameran dan turnamen sendiri dengan arahan guru pembina yang suportif.',
    name: 'Ananda Kirana',
    role: 'Siswa Kelas XI · Ketua Tim Debat',
    cohort: 'Penerima Beasiswa Prestasi Akademik',
  },
];

export const TEACHER_PROFILES: TeacherProfile[] = [
  {
    id: 'ratna-maheswari',
    initials: 'RM',
    name: 'Dra. Ratna Maheswari, M.Pd.',
    role: 'Kepala Sekolah · Manajemen Pendidikan',
    department: 'pimpinan',
    departmentLabel: 'Pimpinan & BK',
    subject: 'Pendidikan Kewarganegaraan & Kepemimpinan',
    education: 'S2 Manajemen Pendidikan, Universitas Negeri Jakarta',
    sinceYear: '2003',
    consultationHours: 'Selasa & Kamis, 09.00 – 11.30 WIB',
    shortBio:
      'Memimpin pengembangan kurikulum berbasis inkuiri serta program kemitraan riset perguruan tinggi sejak 2018.',
    fullBio:
      'Dra. Ratna Maheswari telah berkarya lebih dari dua dekade dalam pembinaan karakter pelajar SMA dan tata kelola sekolah menengah unggulan. Di bawah kepemimpinan beliau, rasio pendampingan wali kelas 12:1 serta program beasiswa prestasi akademik diperluas secara berkesinambungan.',
    mentoringFocus: [
      'Pembinaan Kepemimpinan OSIS & MPK',
      'Evaluasi Mutu Pembelajaran & Wali Kelas',
      'Kemitraan Orang Tua & Alumni Sekolah',
    ],
    photo: '/src/assets/images/teacher_ratna_maheswari_1797168280474.jpg',
    photoAlt: 'Potret Dra. Ratna Maheswari, M.Pd., Kepala SMA Cendekia Nusantara',
  },
  {
    id: 'wahyu-sudrajat',
    initials: 'WS',
    name: 'Drs. Wahyu Sudrajat, M.Pd.',
    role: 'Wakil Kepala Sekolah Bidang Kurikulum',
    department: 'pimpinan',
    departmentLabel: 'Pimpinan & BK',
    subject: 'Matematika Lanjut & Penalaran Kuantitatif',
    education: 'S2 Pendidikan Matematika, Universitas Pendidikan Indonesia',
    sinceYear: '2007',
    consultationHours: 'Senin & Rabu, 13.00 – 15.00 WIB',
    shortBio:
      'Mengawal penyusunan struktur kurikulum Merdeka, evaluasi akademik semester, dan klinik persiapan UTBK-SNBT.',
    fullBio:
      'Selain bertugas menyelaraskan kalender akademik sekolah, Drs. Wahyu Sudrajat membimbing langsung kelas persiapan penalaran matematika untuk seleksi masuk perguruan tinggi negeri dan kompetisi sains tingkat provinsi.',
    mentoringFocus: [
      'Pemetaan Minat & Pemilihan Mata Pelajaran Pilihan',
      'Klinik Persiapan UTBK-SNBT & Jalur SNBP',
      'Pembinaan Tim Kompetisi Matematika SMA',
    ],
    photo: '/src/assets/images/teacher_wahyu_sudrajat_1797168281091.jpg',
    photoAlt: 'Potret Drs. Wahyu Sudrajat, M.Pd., Wakil Kepala Bidang Kurikulum dan Guru Matematika',
  },
  {
    id: 'hendra-wijaya',
    initials: 'HW',
    name: 'Dr. Hendra Wijaya, M.Si.',
    role: 'Ketua Peminatan IPA & Robotika',
    department: 'ipa',
    departmentLabel: 'IPA & Matematika',
    subject: 'Fisika Eksperimental & Robotika Terapan',
    education: 'S3 Ilmu Fisika, Institut Teknologi Bandung',
    sinceYear: '2012',
    consultationHours: 'Selasa & Jumat, 13.30 – 15.30 WIB',
    shortBio:
      'Membina kelompok Karya Ilmiah Remaja (KIR), laboratorium fisika-elektronika, dan tim Olimpiade Sains Nasional.',
    fullBio:
      'Dr. Hendra Wijaya memadukan pendekatan eksperimen laboratorium dengan pemodelan komputasi agar siswa kelas X hingga XII terbiasa merancang riset terapan secara mandiri sejak bangku sekolah menengah.',
    mentoringFocus: [
      'Pembinaan Tim Olimpiade Fisika & Astronomi (OSN)',
      'Klub Robotika, Mikrokontroler & Sensor Otomatis',
      'Pendampingan Proposal Lomba Peneliti Belia',
    ],
    photo: '/src/assets/images/teacher_hendra_wijaya_1797168283134.jpg',
    photoAlt: 'Potret Dr. Hendra Wijaya, M.Si., Ketua Peminatan IPA dan Robotika di laboratorium',
  },
  {
    id: 'bagus-santoso',
    initials: 'BS',
    name: 'Prof. Bagus Santoso, Ph.D.',
    role: 'Ketua Peminatan IPS & Humaniora',
    department: 'ips',
    departmentLabel: 'IPS & Humaniora',
    subject: 'Ekonomi Pembangunan & Sejarah Modern',
    education: 'Ph.D. Ilmu Ekonomi, Universitas Gadjah Mada',
    sinceYear: '2014',
    consultationHours: 'Rabu & Jumat, 10.00 – 12.00 WIB',
    shortBio:
      'Koordinator seminar kajian kebijakan publik, riset kearsipan sejarah lokal, serta pelatih utama Tim Debat Nasional.',
    fullBio:
      'Dengan latar belakang penelitian ekonomi dan kebijakan publik, Prof. Bagus Santoso melatih siswa berpikir kritis atas persoalan sosial-ekonomi kontemporer serta menyusun argumen berbasis data untuk forum debat tingkat nasional.',
    mentoringFocus: [
      'Pembinaan Tim Debat Parlemen & Retorika',
      'Kajian Ekonomi Makro & Literasi Keuangan Siswa',
      'Penulisan Esai Ilmiah Ilmu Sosial & Sejarah',
    ],
    photo: '/src/assets/images/teacher_bagus_santoso_1797168281530.jpg',
    photoAlt: 'Potret Prof. Bagus Santoso, Ph.D., Ketua Peminatan IPS dan Humaniora',
  },
  {
    id: 'nadia-kusumawardhani',
    initials: 'NK',
    name: 'Nadia Kusumawardhani, M.Sn.',
    role: 'Ketua Peminatan Seni & Desain',
    department: 'seni-bahasa',
    departmentLabel: 'Bahasa & Seni',
    subject: 'Seni Rupa Murni, Kriya & Sketsa Arsitektur',
    education: 'S2 Seni Rupa, Institut Seni Indonesia Yogyakarta',
    sinceYear: '2015',
    consultationHours: 'Senin & Kamis, 13.00 – 15.00 WIB',
    shortBio:
      'Kurator pameran seni tahunan sekolah sekaligus pembimbing penyusunan portofolio karya siswa menuju FSRD & desain.',
    fullBio:
      'Nadia Kusumawardhani membimbing siswa mengeksplorasi teknik lukis kanvas, keramik Nusantara, serta dasar perancangan arsitektur ramah lingkungan untuk kebutuhan portofolio seleksi perguruan tinggi seni dan desain.',
    mentoringFocus: [
      'Kurasi Pameran Karya Rupa Pelajar Tahunan',
      'Bimbingan Portofolio Masuk FSRD & Arsitektur',
      'Eksplorasi Kriya Keramik & Desain Produk Ramah Lingkungan',
    ],
    photo: '/src/assets/images/teacher_nadia_kusumawardhani_1797168282309.jpg',
    photoAlt: 'Potret Nadia Kusumawardhani, M.Sn., Ketua Peminatan Seni dan Desain di studio seni',
  },
  {
    id: 'clara-puspitasari',
    initials: 'CP',
    name: 'Clara Puspitasari, M.Hum.',
    role: 'Ketua Peminatan Bahasa & Diplomasi',
    department: 'seni-bahasa',
    departmentLabel: 'Bahasa & Seni',
    subject: 'Sastra Indonesia, Bahasa Inggris & Jurnalistik',
    education: 'S2 Ilmu Susastra, Universitas Indonesia',
    sinceYear: '2016',
    consultationHours: 'Selasa & Rabu, 13.30 – 15.30 WIB',
    shortBio:
      'Pembina majalah sekolah Cendekia, klub penulisan kreatif, serta pembekalan sertifikasi bahasa akademik IELTS/TOEFL.',
    fullBio:
      'Clara Puspitasari memimpin program literasi dwibahasa dan jurnalisme pelajar agar setiap siswa mampu menyuarakan gagasan secara jernih, etis, dan persuasif baik dalam bahasa Indonesia baku maupun bahasa asing.',
    mentoringFocus: [
      'Pembinaan Pers Sekolah & Majalah Dinding Cendekia',
      'Klub Diplomasi Pelajar & Model United Nations',
      'Persiapan Sertifikasi IELTS/TOEFL & Beasiswa Luar Negeri',
    ],
    photo: '/src/assets/images/teacher_clara_puspitasari_1797168286009.jpg',
    photoAlt: 'Potret Clara Puspitasari, M.Hum., Ketua Peminatan Bahasa dan Diplomasi',
  },
];
