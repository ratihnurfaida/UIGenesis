import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve generated architectural imagery and static public assets without Vite
app.use('/src/assets', express.static(path.join(__dirname, 'src', 'assets')));
app.use(express.static(path.join(__dirname, 'public')));

interface InquiryPayload {
  firstName?: unknown;
  lastName?: unknown;
  email?: unknown;
  projectType?: unknown;
  message?: unknown;
}

const recentInquiries: Array<{
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  projectType: string;
  message: string;
  receivedAt: string;
}> = [];

app.post('/api/contact', (req, res) => {
  const body = (req.body ?? {}) as InquiryPayload;
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const projectType = typeof body.projectType === 'string' ? body.projectType.trim() : 'General Inquiry';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!firstName || !lastName || !email || !message) {
    res.status(400).json({
      ok: false,
      error: 'Mohon lengkapi nama depan, nama belakang, alamat email, dan pesan Anda.',
    });
    return;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    res.status(400).json({
      ok: false,
      error: 'Mohon masukkan alamat email yang valid.',
    });
    return;
  }

  const entry = {
    id: `INQ-${Date.now().toString(36).toUpperCase()}`,
    firstName: firstName.slice(0, 80),
    lastName: lastName.slice(0, 80),
    email: email.slice(0, 120),
    projectType: projectType.slice(0, 80),
    message: message.slice(0, 2000),
    receivedAt: new Date().toISOString(),
  };

  recentInquiries.unshift(entry);
  if (recentInquiries.length > 50) {
    recentInquiries.length = 50;
  }

  res.status(201).json({
    ok: true,
    reference: entry.id,
    message: `Terima kasih, ${entry.firstName}. Pesan Anda telah diterima studio kami di Jakarta dan akan kami balas dalam dua hari kerja.`,
  });
});

// Clean HTML page routing matching the architectural portfolio structure
const publicDir = path.join(__dirname, 'public');

app.get('/', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.get('/work', (_req, res) => {
  res.sendFile(path.join(publicDir, 'work.html'));
});

app.get('/about', (_req, res) => {
  res.sendFile(path.join(publicDir, 'about.html'));
});

app.get('/contact', (_req, res) => {
  res.sendFile(path.join(publicDir, 'contact.html'));
});

app.get('/projects/:slug', (_req, res) => {
  res.sendFile(path.join(publicDir, 'project.html'));
});

app.get('/accessibility-statement', (_req, res) => {
  res.sendFile(path.join(publicDir, 'accessibility.html'));
});

app.get('/privacy-policy', (_req, res) => {
  res.sendFile(path.join(publicDir, 'privacy.html'));
});

app.use((_req, res) => {
  res.status(404).sendFile(path.join(publicDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Kastel & Brandt Architecture server running on http://0.0.0.0:${PORT}`);
});
