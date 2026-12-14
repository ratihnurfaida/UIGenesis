export type PageRoute =
  | 'beranda'
  | 'tentang'
  | 'menu'
  | 'pesan-online'
  | 'reservasi'
  | 'masuk'
  | 'tim-koki'
  | 'ulasan'
  | 'kontak';

export type MenuCategory = 'Semua' | 'Hidangan Utama' | 'Sate & Bakaran' | 'Sup & Soto' | 'Minuman & Jajanan';

export interface MenuItem {
  id: string;
  nama: string;
  kategori: Exclude<MenuCategory, 'Semua'>;
  asalDaerah: string;
  harga: number;
  tingkatPedas: 'Tidak Pedas' | 'Sedang' | 'Pedas';
  deskripsi: string;
  gambar?: string;
  altGambar?: string;
  unggulan?: boolean;
}

export interface CartItem {
  menu: MenuItem;
  qty: number;
}

export interface ChefProfile {
  id: string;
  nama: string;
  inisial: string;
  jabatan: string;
  daerahAsal: string;
  spesialisasi: string;
  pengalaman: string;
  kutipan: string;
  foto: string;
  altFoto: string;
}

export interface TestimonialItem {
  id: string;
  nama: string;
  status: string;
  kota: string;
  hidanganFavorit: string;
  komentar: string;
  foto: string;
  altFoto: string;
}

export interface MemberAccount {
  nama: string;
  email: string;
  telepon?: string;
  tingkat: string;
  poin: number;
}
