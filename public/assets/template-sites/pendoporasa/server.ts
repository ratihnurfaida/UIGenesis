import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { buildApp } from './build.mjs';

const app = express();
const PORT = 3000;
const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');

app.use(express.json());

// Penyimpanan sementara di server (selama proses berjalan)
interface ReservationRecord {
  id: string;
  nama: string;
  telepon: string;
  email: string;
  tanggal: string;
  jam: string;
  jumlahTamu: number;
  area: string;
  catatan: string;
  dibuatPada: string;
}

interface OrderRecord {
  id: string;
  nama: string;
  telepon: string;
  alamat: string;
  kota: string;
  metodeBayar: string;
  items: Array<{ id: string; nama: string; harga: number; qty: number }>;
  subtotal: number;
  ongkir: number;
  pajak: number;
  total: number;
  status: string;
  dibuatPada: string;
}

interface StoredMember {
  id: string;
  nama: string;
  email: string;
  telepon: string;
  tingkat: string;
  poin: number;
  salt: string;
  passwordHash: string;
  dibuatPada: string;
}

const reservations: ReservationRecord[] = [];
const orders: OrderRecord[] = [];
const messages: Array<{ id: string; nama: string; email: string; subjek: string; pesan: string; dibuatPada: string }> = [];
const newsletterSubscribers = new Set<string>();
const membersByEmail = new Map<string, StoredMember>();
const activeSessions = new Map<string, string>();

function hashPassword(password: string, salt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey.toString('hex'));
    });
  });
}

function toPublicMember(member: StoredMember) {
  return {
    nama: member.nama,
    email: member.email,
    telepon: member.telepon,
    tingkat: member.tingkat,
    poin: member.poin,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Pendopo Rasa Express Server' });
});

app.post('/api/reservations', (req, res) => {
  const { nama, telepon, email, tanggal, jam, jumlahTamu, area, catatan } = req.body ?? {};
  if (!nama || !telepon || !tanggal || !jam) {
    res.status(400).json({ error: 'Nama, nomor telepon, tanggal, dan jam wajib diisi.' });
    return;
  }
  const kode = `PR-${Math.floor(100000 + Math.random() * 900000)}`;
  const record: ReservationRecord = {
    id: kode,
    nama: String(nama).trim(),
    telepon: String(telepon).trim(),
    email: String(email || '').trim(),
    tanggal: String(tanggal),
    jam: String(jam),
    jumlahTamu: Number(jumlahTamu) || 2,
    area: String(area || 'Pendopo Utama'),
    catatan: String(catatan || '').trim(),
    dibuatPada: new Date().toISOString(),
  };
  reservations.unshift(record);
  res.status(201).json({ reservation: record });
});

app.post('/api/orders', (req, res) => {
  const { nama, telepon, alamat, kota, metodeBayar, items } = req.body ?? {};
  if (!nama || !telepon || !alamat || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Lengkapi data penerima dan pilih minimal satu hidangan.' });
    return;
  }
  const subtotal = items.reduce(
    (sum: number, item: { harga: number; qty: number }) => sum + Number(item.harga) * Number(item.qty),
    0
  );
  const ongkir = subtotal >= 150000 ? 0 : 15000;
  const pajak = Math.round(subtotal * 0.1);
  const total = subtotal + ongkir + pajak;
  const kode = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
  const record: OrderRecord = {
    id: kode,
    nama: String(nama).trim(),
    telepon: String(telepon).trim(),
    alamat: String(alamat).trim(),
    kota: String(kota || 'Jakarta Selatan').trim(),
    metodeBayar: String(metodeBayar || 'QRIS'),
    items,
    subtotal,
    ongkir,
    pajak,
    total,
    status: 'Sedang Dipersiapkan di Dapur',
    dibuatPada: new Date().toISOString(),
  };
  orders.unshift(record);
  res.status(201).json({ order: record });
});

app.post('/api/contact', (req, res) => {
  const { nama, email, subjek, pesan } = req.body ?? {};
  if (!nama || !email || !pesan) {
    res.status(400).json({ error: 'Nama, email, dan pesan wajib diisi.' });
    return;
  }
  const entry = {
    id: `MSG-${Date.now()}`,
    nama: String(nama).trim(),
    email: String(email).trim(),
    subjek: String(subjek || 'Pertanyaan Umum').trim(),
    pesan: String(pesan).trim(),
    dibuatPada: new Date().toISOString(),
  };
  messages.unshift(entry);
  res.status(201).json({ message: entry });
});

app.post('/api/newsletter', (req, res) => {
  const { email } = req.body ?? {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    res.status(400).json({ error: 'Masukkan alamat email yang valid.' });
    return;
  }
  newsletterSubscribers.add(email.trim().toLowerCase());
  res.status(201).json({ subscribed: true, email: email.trim().toLowerCase() });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { nama, email, telepon, sandi } = req.body ?? {};
    const cleanName = typeof nama === 'string' ? nama.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof telepon === 'string' ? telepon.trim() : '';
    const rawPassword = typeof sandi === 'string' ? sandi : '';

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Masukkan nama lengkap minimal 2 karakter.' });
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Masukkan alamat email yang valid.' });
      return;
    }
    if (rawPassword.length < 6) {
      res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
      return;
    }
    if (membersByEmail.has(cleanEmail)) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk menggunakan akun Anda.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = await hashPassword(rawPassword, salt);
    const member: StoredMember = {
      id: `MBR-${Date.now()}`,
      nama: cleanName,
      email: cleanEmail,
      telepon: cleanPhone,
      tingkat: 'Anggota Baru Pendopo',
      poin: 100,
      salt,
      passwordHash,
      dibuatPada: new Date().toISOString(),
    };
    membersByEmail.set(cleanEmail, member);

    const token = crypto.randomBytes(32).toString('hex');
    activeSessions.set(token, cleanEmail);

    res.status(201).json({ user: toPublicMember(member), token });
  } catch {
    res.status(500).json({ error: 'Gagal mendaftarkan akun. Silakan coba lagi.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, sandi } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof sandi === 'string' ? sandi : '';

    if (!cleanEmail || !rawPassword) {
      res.status(400).json({ error: 'Masukkan alamat email dan kata sandi.' });
      return;
    }

    const member = membersByEmail.get(cleanEmail);
    if (!member) {
      res.status(401).json({ error: 'Email belum terdaftar. Silakan buat akun baru terlebih dahulu.' });
      return;
    }

    const candidateHash = await hashPassword(rawPassword, member.salt);
    const storedBuf = Buffer.from(member.passwordHash, 'hex');
    const candidateBuf = Buffer.from(candidateHash, 'hex');

    if (storedBuf.length !== candidateBuf.length || !crypto.timingSafeEqual(storedBuf, candidateBuf)) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    activeSessions.set(token, cleanEmail);

    res.json({ user: toPublicMember(member), token });
  } catch {
    res.status(500).json({ error: 'Gagal memproses masuk akun.' });
  }
});

app.get('/api/auth/me', (req, res) => {
  const header = req.headers.authorization;
  const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const email = token ? activeSessions.get(token) : undefined;
  const member = email ? membersByEmail.get(email) : undefined;
  if (!member) {
    res.status(401).json({ error: 'Sesi tidak valid.' });
    return;
  }
  res.json({ user: toPublicMember(member) });
});

app.post('/api/auth/logout', (req, res) => {
  const header = req.headers.authorization;
  const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (token) {
    activeSessions.delete(token);
  }
  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  // Selalu kompilasi aset saat startup jika dev atau belum ada dist
  if (!isProd || !fs.existsSync(path.join(distDir, 'assets', 'app.js'))) {
    await buildApp({ minify: isProd });
  }

  // Sajikan aset terkompilasi dan gambar nyata lokal
  app.use('/assets', express.static(path.join(distDir, 'assets')));
  app.use('/src/assets', express.static(path.join(rootDir, 'src', 'assets')));
  app.use(express.static(distDir));

  // Fallback semua rute halaman langsung ke index.html
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pendopo Rasa berjalan tanpa Vite di http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal memulai server Express:', err);
  process.exit(1);
});
