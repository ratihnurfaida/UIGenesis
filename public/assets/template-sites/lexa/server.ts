import express, {type Request, type Response} from 'express';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({limit: '1mb'}));

// Serve static frontend assets (HTML, CSS, compiled browser JS) without Vite
const publicDir = path.resolve(__dirname, 'public');
const assetsDir = path.resolve(__dirname, 'src/assets');

app.use(express.static(publicDir));
app.use('/src/assets', express.static(assetsDir));

interface QuotePayload {
  serviceType?: string;
  sourceLang?: string;
  targetLang?: string;
  volume?: number;
  turnaround?: string;
  fullName?: string;
  email?: string;
  company?: string;
  notes?: string;
}

const SERVICE_RATES: Record<string, {base: number; perUnit: number; unitLabel: string}> = {
  certified: {base: 45, perUnit: 0.14, unitLabel: 'words'},
  localization: {base: 120, perUnit: 0.16, unitLabel: 'words'},
  interpreting: {base: 160, perUnit: 95, unitLabel: 'hours'},
};

const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/quote', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as QuotePayload;

  const serviceType = typeof body.serviceType === 'string' ? body.serviceType.trim() : 'certified';
  const sourceLang = typeof body.sourceLang === 'string' ? body.sourceLang.trim() : '';
  const targetLang = typeof body.targetLang === 'string' ? body.targetLang.trim() : '';
  const volume = Number(body.volume);
  const turnaround = body.turnaround === 'express' ? 'express' : 'standard';
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const company = typeof body.company === 'string' ? body.company.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

  if (!sourceLang || !targetLang) {
    res.status(400).json({error: 'Please select both source and target languages.'});
    return;
  }

  if (sourceLang === targetLang) {
    res.status(400).json({error: 'Source and target languages must be different.'});
    return;
  }

  if (!Number.isFinite(volume) || volume <= 0) {
    res.status(400).json({error: 'Please enter a valid positive volume.'});
    return;
  }

  if (fullName.length < 2) {
    res.status(400).json({error: 'Please enter your full name.'});
    return;
  }

  if (!VALID_EMAIL_RE.test(email)) {
    res.status(400).json({error: 'Please enter a valid work or personal email address.'});
    return;
  }

  const rate = SERVICE_RATES[serviceType] ?? SERVICE_RATES.certified;
  const urgencyMultiplier = turnaround === 'express' ? 1.3 : 1;
  const rawEstimate = Math.round((rate.base + volume * rate.perUnit) * urgencyMultiplier);
  const lowEstimate = Math.max(45, Math.round(rawEstimate * 0.94));
  const highEstimate = Math.max(lowEstimate + 15, Math.round(rawEstimate * 1.06));
  const referenceId = `LEX-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  res.status(200).json({
    referenceId,
    serviceType,
    sourceLang,
    targetLang,
    volume,
    unitLabel: rate.unitLabel,
    turnaround,
    estimateRange: `€${lowEstimate} – €${highEstimate}`,
    company: company || null,
    notesLength: notes.length,
    estimatedDelivery:
      turnaround === 'express' ? 'Within 48 hours (Brussels CET)' : '3–4 business days (Brussels CET)',
  });
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({status: 'ok'});
});

app.get('*', (_req: Request, res: Response) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Lexa Translations server running at http://0.0.0.0:${PORT}`);
});
