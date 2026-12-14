import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import * as esbuild from 'esbuild';
import express, { type Request, type Response } from 'express';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isCompiledDist = path.basename(__dirname) === 'dist';
const rootDir = __dirname;
const PORT = Number(process.env.PORT) || 3000;

interface AppointmentRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  department: string;
  doctor: string;
  plan?: string;
  message: string;
  createdAt: string;
}

interface ContactRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

const appointments: AppointmentRecord[] = [];
const contacts: ContactRecord[] = [];
const subscribers = new Set<string>();

async function ensureDevAssets(): Promise<void> {
  if (isCompiledDist || process.env.NODE_ENV === 'production') {
    return;
  }

  const publicAssetsDir = path.join(rootDir, 'public', 'assets');
  fs.mkdirSync(publicAssetsDir, { recursive: true });

  const tailwindBin = path.join(
    rootDir,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'tailwindcss.cmd' : 'tailwindcss',
  );

  execFileSync(
    tailwindBin,
    ['-i', path.join(rootDir, 'src', 'index.css'), '-o', path.join(publicAssetsDir, 'styles.css')],
    { cwd: rootDir, stdio: 'inherit' },
  );

  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'client.ts')],
    bundle: true,
    sourcemap: true,
    format: 'iife',
    target: ['es2022'],
    outfile: path.join(publicAssetsDir, 'client.js'),
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function startServer(): Promise<void> {
  await ensureDevAssets();

  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/assets', express.static(path.join(rootDir, 'public', 'assets')));
  app.use('/src/assets', express.static(path.join(rootDir, 'src', 'assets')));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'Klinik & Pusat Medis SehatPrima' });
  });

  app.post('/api/appointments', (req: Request, res: Response) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const date = String(req.body?.date ?? '').trim();
    const department = String(req.body?.department ?? '').trim();
    const doctor = String(req.body?.doctor ?? '').trim();
    const plan = String(req.body?.plan ?? '').trim();
    const message = String(req.body?.message ?? '').trim();

    if (name.length < 2) {
      res.status(400).json({ error: 'Silakan masukkan nama lengkap Anda (minimal 2 karakter).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Silakan masukkan alamat email yang valid.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      res.status(400).json({ error: 'Silakan masukkan nomor telepon atau WhatsApp yang valid.' });
      return;
    }
    if (!date) {
      res.status(400).json({ error: 'Silakan pilih tanggal dan jam kunjungan yang diinginkan.' });
      return;
    }
    if (!department) {
      res.status(400).json({ error: 'Silakan pilih poliklinik tujuan.' });
      return;
    }
    if (!doctor) {
      res.status(400).json({ error: 'Silakan pilih dokter spesialis.' });
      return;
    }

    const record: AppointmentRecord = {
      id: `SP-${Math.floor(100000 + Math.random() * 900000)}`,
      name,
      email,
      phone,
      date,
      department,
      doctor,
      plan: plan || undefined,
      message,
      createdAt: new Date().toISOString(),
    };

    appointments.push(record);
    res.status(201).json({
      success: true,
      bookingId: record.id,
      message: `Permintaan janji temu (${record.id}) bersama ${record.doctor} di Poli ${record.department} telah kami terima.`,
    });
  });

  app.post('/api/contact', (req: Request, res: Response) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const subject = String(req.body?.subject ?? '').trim();
    const message = String(req.body?.message ?? '').trim();

    if (name.length < 2) {
      res.status(400).json({ error: 'Silakan masukkan nama Anda.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Silakan masukkan alamat email yang valid.' });
      return;
    }
    if (subject.length < 3) {
      res.status(400).json({ error: 'Silakan isi subjek pesan Anda.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Silakan tuliskan pesan minimal 10 karakter.' });
      return;
    }

    const record: ContactRecord = {
      id: `PSN-${Math.floor(10000 + Math.random() * 90000)}`,
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
    };
    contacts.push(record);

    res.status(201).json({
      success: true,
      referenceId: record.id,
      message: 'Pesan Anda telah diteruskan ke bagian layanan pasien kami. Terima kasih!',
    });
  });

  app.post('/api/newsletter', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Silakan masukkan alamat email yang valid.' });
      return;
    }

    const alreadySubscribed = subscribers.has(email);
    subscribers.add(email);

    res.status(201).json({
      success: true,
      message: alreadySubscribed
        ? 'Email ini sudah terdaftar pada buletin kesehatan SehatPrima.'
        : 'Langganan buletin kesehatan berhasil dikonfirmasi. Terima kasih!',
    });
  });

  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(rootDir, 'index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server SehatPrima berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server SehatPrima:', err);
  process.exit(1);
});
