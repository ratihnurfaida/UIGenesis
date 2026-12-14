import { ChefProfile, MenuItem, PageRoute, TestimonialItem } from '../types';

export const BRAND_INFO = {
  nama: 'Pendopo Rasa',
  subjudul: 'Dapur Warisan Kuliner Nusantara',
  alamat: 'Jl. Kemang Raya No. 48, Kemang, Jakarta Selatan, DKI Jakarta 12730',
  telepon: '+62 21 718 4920',
  whatsapp: '+62 812-8840-2190',
  email: 'halo@pendoporasa.id',
  jamBuka: [
    { hari: 'Senin – Jumat', jam: '10.00 – 22.00 WIB' },
    { hari: 'Sabtu', jam: '10.00 – 23.00 WIB' },
    { hari: 'Minggu & Hari Libur', jam: '09.00 – 22.00 WIB' },
  ],
};

export const HERO_IMAGE = {
  src: '/src/assets/images/hero_pendopo_nusantara_feast_1797255015446.jpg',
  alt: 'Sajian lengkap kuliner Nusantara di meja kayu jati Pendopo Rasa berisi rendang daging, sate ayam madura, nasi bungkus daun pisang, dan sambal ulek cobek',
};

export const ABOUT_IMAGE = {
  src: '/src/assets/images/about_rempah_dapur_indonesia_1797255015165.jpg',
  alt: 'Rempah segar asli Indonesia di atas cobek batu vulkanik: serai, lengkuas, kunyit, kemiri, daun jeruk, dan cabai rawit merah di dapur tradisional',
};

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'rendang-minang',
    nama: 'Rendang Daging Minang',
    kategori: 'Hidangan Utama',
    asalDaerah: 'Sumatera Barat',
    harga: 78000,
    tingkatPedas: 'Sedang',
    deskripsi:
      'Sengkel sapi pilihan dimasak perlahan selama tujuh jam bersama santan kental, serai, lengkuas, dan kelapa sangrai hingga bumbu meresap pekat.',
    gambar: '/src/assets/images/menu_rendang_minang_1797255015103.jpg',
    altGambar:
      'Rendang daging sapi Minangkabau dengan taburan serundeng kelapa dan irisan cabai merah di atas daun pisang beserta nasi putih hangat',
    unggulan: true,
  },
  {
    id: 'sate-ayam-madura',
    nama: 'Sate Ayam Madura',
    kategori: 'Sate & Bakaran',
    asalDaerah: 'Jawa Timur',
    harga: 52000,
    tingkatPedas: 'Sedang',
    deskripsi:
      'Sepuluh tusuk daging paha ayam bakar arang tempurung kelapa, disiram bumbu kacang sangrai halus, kecap manis, irisan bawang merah, dan lontong.',
    gambar: '/src/assets/images/menu_sate_ayam_madura_1797255015193.jpg',
    altGambar:
      'Tusuk sate ayam Madura panggang arang dengan siraman bumbu kacang kental, kecap manis, lontong, irisan bawang merah, dan jeruk nipis',
    unggulan: true,
  },
  {
    id: 'soto-betawi',
    nama: 'Soto Betawi Kuah Susu',
    kategori: 'Sup & Soto',
    asalDaerah: 'DKI Jakarta',
    harga: 58000,
    tingkatPedas: 'Tidak Pedas',
    deskripsi:
      'Kuah kaldu sapi gurih berpadu susu segar, santan, kapulaga, dan kayu manis. Disajikan bersama daging sandung lamur, kentang goreng, tomat, serta emping melinjo.',
    gambar: '/src/assets/images/menu_soto_betawi_1797255015524.jpg',
    altGambar:
      'Semangkuk Soto Betawi kuah kuning gurih dengan potongan daging sapi, kentang, tomat segar, bawang goreng, serta emping melinjo di sampingnya',
    unggulan: true,
  },
  {
    id: 'nasi-goreng-kampung',
    nama: 'Nasi Goreng Kampung',
    kategori: 'Hidangan Utama',
    asalDaerah: 'Jawa Tengah',
    harga: 48000,
    tingkatPedas: 'Sedang',
    deskripsi:
      'Nasi pera wangi ditumis dengan terasi panggang, bawang merah ulek, ayam suwir, dan sawi hijau. Lengkap dengan telur mata sapi setengah matang, dua tusuk sate, acar, dan kerupuk udang.',
    gambar: '/src/assets/images/menu_nasi_goreng_kampung_1797255016171.jpg',
    altGambar:
      'Sepiring Nasi Goreng Kampung dengan telur ceplok, dua tusuk sate ayam, kerupuk udang renyah, mentimun, tomat, dan acar bawang',
    unggulan: true,
  },
  {
    id: 'ayam-bakar-taliwang',
    nama: 'Ayam Bakar Taliwang',
    kategori: 'Sate & Bakaran',
    asalDaerah: 'Lombok, NTB',
    harga: 64000,
    tingkatPedas: 'Pedas',
    deskripsi:
      'Ayam kampung muda dibelah bakakak, dimarinasi cabai merah keriting, terasi Lombok, dan kencur sebelum dibakar di atas bara hingga beraroma asap sedap.',
    gambar: '/src/assets/images/menu_ayam_bakar_taliwang_1797261171436.jpg',
    altGambar:
      'Ayam Bakar Taliwang khas Lombok berbumbu cabai merah panggang arang di atas piring anyaman dengan sambal plecing dan plecing kangkung',
  },
  {
    id: 'rawon-surabaya',
    nama: 'Rawon Daging Surabaya',
    kategori: 'Sup & Soto',
    asalDaerah: 'Jawa Timur',
    harga: 62000,
    tingkatPedas: 'Tidak Pedas',
    deskripsi:
      'Sup daging sapi berkuah hitam pekat dari keluak tua pilihan, disajikan hangat bersama telur asin, taoge pendek segar, sambal terasi, dan kerupuk udang.',
    gambar: '/src/assets/images/menu_rawon_surabaya_1797261170255.jpg',
    altGambar:
      'Semangkuk Rawon Daging Surabaya berkuah hitam keluak lengkap dengan potongan daging empuk, telur asin, taoge pendek, daun bawang, dan kerupuk udang',
  },
  {
    id: 'gurame-bakar-kecap',
    nama: 'Gurame Bakar Kecap Sambal Mangga',
    kategori: 'Sate & Bakaran',
    asalDaerah: 'Sunda, Jawa Barat',
    harga: 85000,
    tingkatPedas: 'Sedang',
    deskripsi:
      'Ikan gurame segar ukuran 600 gram dibakar dengan olesan bumbu ketumbar dan kecap manis, didampingi sambal mangga muda serut yang segar.',
    gambar: '/src/assets/images/menu_gurame_bakar_1797261172171.jpg',
    altGambar:
      'Ikan gurame bakar kecap manis di atas daun pisang dengan irisan jeruk nipis, lalapan timun kemangi, serta mangkuk kecil sambal mangga muda serut',
  },
  {
    id: 'gado-gado-jakarta',
    nama: 'Gado-Gado Siram Pendopo',
    kategori: 'Hidangan Utama',
    asalDaerah: 'DKI Jakarta',
    harga: 42000,
    tingkatPedas: 'Tidak Pedas',
    deskripsi:
      'Sayuran rebus segar, tahu sumedang, tempe bacem, dan telur rebus yang disiram saus kacang mete dan kacang tanah ulek halus.',
    gambar: '/src/assets/images/menu_gado_gado_1797261170903.jpg',
    altGambar:
      'Gado-Gado Siram lengkap dengan sayuran rebus segar, tahu, tempe, telur rebus, siraman saus kacang kental, bawang goreng, dan kerupuk emping',
  },
  {
    id: 'es-cendol-dawet',
    nama: 'Es Cendol Dawet Gula Aren',
    kategori: 'Minuman & Jajanan',
    asalDaerah: 'Jawa Barat & Tengah',
    harga: 26000,
    tingkatPedas: 'Tidak Pedas',
    deskripsi:
      'Bulir cendol pandan harum berpadu santan segar peras langsung dan sirup gula aren organik wangi nangka.',
    gambar: '/src/assets/images/menu_es_cendol_dawet_1797261170911.jpg',
    altGambar:
      'Gelas tinggi Es Cendol Dawet berisi butiran cendol hijau pandan, santan putih segar, es serut, dan sirup gula aren cair berwarna cokelat keemasan',
  },
  {
    id: 'wedang-jahe-klepon',
    nama: 'Wedang Jahe & Klepon Pandan',
    kategori: 'Minuman & Jajanan',
    asalDaerah: 'Yogyakarta & Jawa',
    harga: 35000,
    tingkatPedas: 'Tidak Pedas',
    deskripsi:
      'Paket hangat seduhan jahe emprit bakar dan serai memar bersama sajian empat butir klepon pandan isi gula merah cair berlapis kelapa parut.',
    gambar: '/src/assets/images/menu_klepon_wedang_jahe_1797261172462.jpg',
    altGambar:
      'Piring saji berisi kue klepon hijau pandan berlapis kelapa parut di samping cangkir keramik hangat Wedang Jahe dengan batang serai',
  },
];

export const CHEFS: ChefProfile[] = [
  {
    id: 'chef-bagus',
    nama: 'Bagus Prakoso',
    inisial: 'BP',
    jabatan: 'Kepala Koki Eksekutif',
    daerahAsal: 'Surakarta, Jawa Tengah',
    spesialisasi: 'Hidangan Keraton & Masakan Berkuah',
    pengalaman: '16 Tahun Pengalaman',
    kutipan:
      'Setiap bumbu yang diulek di atas batu cobek memiliki jiwa yang tidak bisa digantikan oleh mesin.',
    foto: '/src/assets/images/chef_bagus_prakoso_1797260118091.jpg',
    altFoto: 'Potret nyata Chef Bagus Prakoso mengenakan seragam koki putih di dapur Pendopo Rasa',
  },
  {
    id: 'chef-ratna',
    nama: 'Ratna Sari Dewi',
    inisial: 'RS',
    jabatan: 'Juru Masak Utama Rempah Sumatera',
    daerahAsal: 'Bukittinggi, Sumatera Barat',
    spesialisasi: 'Rendang, Gulai & Olahan Santan Pekat',
    pengalaman: '12 Tahun Pengalaman',
    kutipan:
      'Kesabaran mengatur api kecil adalah rahasia mengapa rendang kami empuk tanpa hancur.',
    foto: '/src/assets/images/chef_ratna_sari_1797260119906.jpg',
    altFoto: 'Potret nyata Chef Ratna Sari Dewi sedang mengulek bumbu rempah segar di dapur',
  },
  {
    id: 'chef-hendra',
    nama: 'Hendra Wijaya',
    inisial: 'HW',
    jabatan: 'Ahli Bakaran & Sambal Nusantara',
    daerahAsal: 'Sumenep, Jawa Timur',
    spesialisasi: 'Sate Arang, Ikan Bakar & 8 Jenis Sambal',
    pengalaman: '10 Tahun Pengalaman',
    kutipan:
      'Aroma asap tempurung kelapa dan kesegaran bahan laut lokal selalu menjadi pembuka selera terbaik.',
    foto: '/src/assets/images/chef_hendra_wijaya_1797260119503.jpg',
    altFoto: 'Potret nyata Chef Hendra Wijaya di samping panggangan sate arang tradisional',
  },
  {
    id: 'chef-maya',
    nama: 'Maya Kartika',
    inisial: 'MK',
    jabatan: 'Kepala Dapur Jajanan & Minuman',
    daerahAsal: 'Bandung, Jawa Barat',
    spesialisasi: 'Kue Basah Nusantara & Seduhan Jamu Rempah',
    pengalaman: '9 Tahun Pengalaman',
    kutipan:
      'Penutup santap malam seharusnya ringan, wangi daun pandan, dan mengingatkan kita pada rumah.',
    foto: '/src/assets/images/chef_maya_kartika_1797260119567.jpg',
    altFoto: 'Potret nyata Chef Maya Kartika tersenyum di dapur persiapan kue dan minuman',
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'tamu-1',
    nama: 'Rina Kusuma',
    status: 'Pelanggan Tetap',
    kota: 'Yogyakarta',
    hidanganFavorit: 'Nasi Goreng Kampung & Es Cendol Dawet',
    komentar:
      'Tempat yang sangat nyaman untuk makan malam santai. Porsi hidangannya pas, aroma rempahnya harum, dan sajian di meja selalu terasa hangat seperti masakan rumah.',
    foto: '/src/assets/images/tamu_rina_kusuma_1797260119805.jpg',
    altFoto: 'Foto nyata Rina Kusuma menikmati hidangan Nusantara di meja kayu Pendopo Rasa',
  },
  {
    id: 'tamu-2',
    nama: 'Budi Santoso',
    status: 'Anggota Prioritas',
    kota: 'Jakarta Selatan',
    hidanganFavorit: 'Rendang Daging Minang & Sate Ayam Madura',
    komentar:
      'Rendangnya mengingatkan saya pada masakan keluarga di Padang. Bumbu kelapanya kering sempurna, dagingnya sangat empuk, dan suasananya pas untuk jamuan tamu.',
    foto: '/src/assets/images/tamu_budi_santoso_1797260118640.jpg',
    altFoto: 'Foto nyata Budi Santoso mengenakan kemeja batik di depan sajian lengkap Pendopo Rasa',
  },
  {
    id: 'tamu-3',
    nama: 'Siti Nurhaliza Rahma',
    status: 'Anggota Prioritas',
    kota: 'Bandung',
    hidanganFavorit: 'Soto Betawi Kuah Susu & Sate Ayam Madura',
    komentar:
      'Setiap kali menjamu rekan kerja di Jakarta Selatan, kami selalu memilih Pendopo Rasa. Sajian lengkap di meja selalu datang hangat dan pelayanannya ramah.',
    foto: '/src/assets/images/hero_pendopo_nusantara_feast_1797255015446.jpg',
    altFoto: 'Suasana jamuan makan malam bersama para tamu di ruang pendopo kayu jati',
  },
];

export function formatRupiah(nilai: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nilai);
}

export const ROUTE_TO_PATH: Record<PageRoute, string> = {
  beranda: '/',
  tentang: '/tentang',
  menu: '/menu',
  'pesan-online': '/pesan-online',
  reservasi: '/reservasi',
  masuk: '/masuk',
  'tim-koki': '/tim-koki',
  ulasan: '/ulasan',
  kontak: '/kontak',
};

export function pathToRoute(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const found = (Object.entries(ROUTE_TO_PATH) as Array<[PageRoute, string]>).find(
    ([, p]) => p === clean
  );
  return found ? found[0] : 'beranda';
}
