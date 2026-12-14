import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { buildClientAssets } from './scripts/build.mjs';

interface AdmissionRecord {
  referenceCode: string;
  studentName: string;
  parentName: string;
  email: string;
  phone: string;
  programTrack: string;
  entryGrade: string;
  requestCampusTour: boolean;
  notes: string;
  submittedAt: string;
}

const PORT = Number(process.env.PORT || 3000);
const rootDir = process.cwd();
const publicDir = path.join(rootDir, 'dist', 'public');
const admissionsStore: AdmissionRecord[] = [];
const newsletterSubscribers = new Set<string>();

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';
  const bundleExists = fs.existsSync(path.join(publicDir, 'assets', 'app.js'));

  if (!isProd || !bundleExists) {
    await buildClientAssets(isProd);
  }

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', school: 'SMA Cendekia Nusantara' });
  });

  app.post('/api/admissions', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const studentName = typeof body.studentName === 'string' ? body.studentName.trim() : '';
    const parentName = typeof body.parentName === 'string' ? body.parentName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const programTrack = typeof body.programTrack === 'string' ? body.programTrack.trim() : '';
    const entryGrade = typeof body.entryGrade === 'string' ? body.entryGrade.trim() : '';
    const requestCampusTour = Boolean(body.requestCampusTour);
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

    if (studentName.length < 2 || parentName.length < 2) {
      res.status(400).json({ error: 'Nama lengkap calon siswa dan orang tua/wali wajib diisi.' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Format alamat surel tidak valid.' });
      return;
    }

    if (phone.replace(/\D/g, '').length < 8) {
      res.status(400).json({ error: 'Nomor telepon / WhatsApp aktif minimal 8 digit.' });
      return;
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const referenceCode = `CN-2027-${randomCode}`;
    const record: AdmissionRecord = {
      referenceCode,
      studentName,
      parentName,
      email,
      phone,
      programTrack: programTrack || 'Ilmu Alam, Matematika & Robotika',
      entryGrade: entryGrade || 'Kelas X (Siswa Baru)',
      requestCampusTour,
      notes,
      submittedAt: new Date().toISOString(),
    };

    admissionsStore.push(record);
    res.status(201).json({
      ok: true,
      referenceCode: record.referenceCode,
      submittedAt: record.submittedAt,
      message: 'Pengajuan PPDB berhasil dicatat oleh Panitia Penerimaan SMA Cendekia Nusantara.',
    });
  });

  app.post('/api/newsletter', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Masukkan alamat surel yang valid.' });
      return;
    }

    newsletterSubscribers.add(email);
    res.status(201).json({
      ok: true,
      message: 'Alamat surel Anda telah terdaftar untuk menerima buletin bulanan sekolah.',
    });
  });

  // Serve generated images directly from /src/assets/images as well as dist/public
  app.use('/src/assets', express.static(path.join(rootDir, 'src', 'assets')));
  app.use(express.static(publicDir));

  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Westhaven Academy server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
