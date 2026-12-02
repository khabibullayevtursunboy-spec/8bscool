import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '15mb' }));

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');
const TMP_FILE = path.resolve(DATA_DIR, 'db.json.tmp');

if (!fs.existsSync(DATA_DIR)) {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { console.error('Failed to create data dir:', e); }
}

interface ServerDb {
  version: number;
  lastUpdated: number;
  [key: string]: unknown;
}

const DEFAULT_DB: ServerDb = { version: 1, lastUpdated: Date.now() };

// XAVFSIZLIK: serverga/uddaga hech qachon maxfiy maydonlarni chiqarmaymiz
const SECRET_FIELDS = new Set(['password', 'password2', 'newPassword', 'oldPassword', '__proto__', 'constructor', 'prototype']);
function scrubSecrets<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => scrubSecrets(v)) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SECRET_FIELDS.has(k)) continue;
      out[k] = scrubSecrets(v);
    }
    return out as T;
  }
  return value;
}

// XAVFSIZLIK: himoyalangan bo'limlar. `users` sync scrubbed (parolsiz) + coin transfer uchun ochildi;
// haqiqiy atomiclik uchun server-authoritative /api/transfer tavsiya.
const PROTECTED_SECTIONS = new Set(['teacher_accounts']);
// XAVFSIZLIK: faqat shu bo'limlarga ruxsat
const SYNC_SECTIONS = new Set([
  'settings', 'questions', 'schedule', 'teachers', 'library', 'promos',
  'announcements', 'homework', 'quests', 'rooms', 'board_rooms',
  'reviews', 'classes', 'notifications', 'quest_progress', 'users', 'teacher_accounts', 'classifieds', 'vijdon', 'teams', 'credits', 'spins', 'weekly_battles',
]);
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

let writeQueue: Promise<unknown> = Promise.resolve();

async function readDb(): Promise<ServerDb> {
  try {
    const raw = await fsp.readFile(DB_FILE, 'utf-8');
    if (raw.trim()) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_DB, ...parsed };
    }
  } catch (e) {
    console.error('Error reading db.json:', e);
  }
  return { ...DEFAULT_DB };
}

async function writeDb(db: ServerDb): Promise<boolean> {
  // serializatsiya: bir vaqtda faqat bitta yozuv; atomik rename
  const run = writeQueue.then(async () => {
    db.lastUpdated = Date.now();
    db.version = (typeof db.version === 'number' ? db.version : 1) + 1;
    const json = JSON.stringify(scrubSecrets(db), null, 2);
    await fsp.writeFile(TMP_FILE, json, 'utf-8');
    await fsp.rename(TMP_FILE, DB_FILE); // atomik
    return true;
  }).catch((e) => { console.error('Error writing db.json:', e); return false; });
  writeQueue = run.catch(() => false);
  return run;
}

// REST API Endpoints for Cross-Device Synchronization

app.get('/api/version', async (_req, res) => {
  const db = await readDb();
  res.json({ version: db.version || 1, lastUpdated: db.lastUpdated || Date.now() });
});

app.get('/api/data', async (_req, res) => {
  const db = await readDb();
  res.json(scrubSecrets(db));
});

app.post('/api/data/update', async (req, res) => {
  const { section, data } = req.body ?? {};
  if (!section || typeof section !== 'string') return res.status(400).json({ error: 'Section required' });
  if (BLOCKED_KEYS.has(section)) return res.status(400).json({ error: 'Invalid section' });
  if (!SYNC_SECTIONS.has(section)) return res.status(400).json({ error: 'Invalid section' });
  // XAVFSIZLIK: himoyalangan bo'limlar uchun token talab qilinadi (Django backend tavsiya etiladi)
  if (PROTECTED_SECTIONS.has(section) && !isAuthorized(req)) {
    return res.status(403).json({ error: 'Forbidden section' });
  }

  const db = await readDb();
  db[section] = scrubSecrets(data);
  const ok = await writeDb(db);
  res.json({ success: ok, version: db.version, lastUpdated: db.lastUpdated, section });
});

app.post('/api/data/sync', async (req, res) => {
  const clientPayload = req.body || {};
  const db = await readDb();
  let modified = false;
  const sections = [
    'settings', 'questions', 'schedule', 'teachers',
    'library', 'promos', 'announcements', 'homework',
    'quests', 'rooms', 'board_rooms', 'reviews', 'classes', 'notifications', 'classifieds', 'vijdon', 'teams', 'credits', 'spins', 'weekly_battles',
  ];
  for (const s of sections) {
    if ((db[s] === undefined || (Array.isArray(db[s]) && (db[s] as unknown[]).length === 0)) && clientPayload[s]) {
      db[s] = scrubSecrets(clientPayload[s]);
      modified = true;
    }
  }
  if (modified) await writeDb(db);
  const fresh = await readDb();
  res.json({ success: true, version: fresh.version, data: scrubSecrets(fresh) });
});

app.get('/api/rooms', async (_req, res) => {
  const db = await readDb();
  res.json({ rooms: db.rooms || [] });
});

app.post('/api/rooms/sync', async (req, res) => {
  const { rooms } = req.body ?? {};
  if (!Array.isArray(rooms)) return res.status(400).json({ error: 'Rooms must be array' });
  const db = await readDb();
  db.rooms = scrubSecrets(rooms);
  await writeDb(db);
  res.json({ success: true, count: rooms.length });
});

function isAuthorized(req: express.Request): boolean {
  // agar server token sozlangan bo'lsa tekshiramiz; aks holda lokal rejim uchun ochiq
  const expected = process.env.API_ADMIN_TOKEN;
  if (!expected) return true;
  const auth = req.header('authorization') || '';
  return auth === `Bearer ${expected}`;
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, {
      // index.html no-cache; hashed /assets immutable
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache, must-revalidate');
        else if (filePath.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      },
    }));
    app.get('*', (req, res) => {
      // XAVFSIZLIK/MIME: mavjud bo'lmagan /assets yoki fayl uchun index.html QAYTARILMAYDI (404) -> MIME xatosi oldini oladi
      if (req.path.startsWith('/assets/') || path.extname(req.path)) { res.status(404).end(); return; }
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[8class] Server running on http://0.0.0.0:${PORT} (env: ${process.env.NODE_ENV || 'development'})`);
  });
}

startServer();


