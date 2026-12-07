import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createSeedDatabase } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const ENV_FILE = path.join(ROOT_DIR, '.env');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

// Load .env variables cleanly into process.env
if (fs.existsSync(ENV_FILE)) {
  const lines = fs.readFileSync(ENV_FILE, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const ROLE_ENV_PREFIX = {
  admin: 'DEMO_ADMIN',
  receptionist: 'DEMO_RECEPTION',
  doctor: 'DEMO_DOCTOR',
  pharmacist: 'DEMO_PHARMACIST',
  lab_tech: 'DEMO_LAB',
  emergency: 'DEMO_EMERGENCY',
  patient: 'DEMO_PATIENT'
};

function syncEnvCredentials(db) {
  if (!db || !Array.isArray(db.users)) return db;
  db.users = db.users.map((u) => {
    const prefix = ROLE_ENV_PREFIX[u.role];
    if (!prefix) return u;
    return {
      ...u,
      username: process.env[`${prefix}_USERNAME`] || u.username,
      email: process.env[`${prefix}_EMAIL`] || u.email,
      password: process.env[`${prefix}_PASSWORD`] || u.password
    };
  });
  return db;
}

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadDatabase() {
  if (!fs.existsSync(DB_FILE)) {
    const seed = syncEnvCredentials(createSeedDatabase());
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return syncEnvCredentials(JSON.parse(raw));
  } catch {
    const seed = syncEnvCredentials(createSeedDatabase());
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function saveDatabase(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'MediCare+ CMS API', timestamp: new Date().toISOString() });
});

app.get('/api/db', (req, res) => {
  const db = loadDatabase();
  res.json(db);
});

app.put('/api/db', (req, res) => {
  const incoming = req.body;
  if (!incoming || typeof incoming !== 'object' || !Array.isArray(incoming.users)) {
    return res.status(400).json({ error: 'Invalid database payload' });
  }
  saveDatabase(incoming);
  res.json({ ok: true, savedAt: new Date().toISOString() });
});

app.post('/api/reset', (req, res) => {
  const seed = createSeedDatabase();
  saveDatabase(seed);
  res.json(seed);
});

app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body || {};
  const db = loadDatabase();
  const q = String(identifier || '').trim().toLowerCase();
  const user = db.users.find(
    (u) =>
      (u.email.toLowerCase() === q || u.username.toLowerCase() === q) &&
      u.password === password
  );
  if (!user) {
    return res.status(401).json({ error: 'Invalid email/username or password.' });
  }
  if (user.status !== 'Active') {
    return res.status(403).json({ error: 'This account has been deactivated. Contact your administrator.' });
  }
  const { password: _pwd, ...safeUser } = user;
  res.json({ user: safeUser });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API route not found' });
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`MediCare+ CMS server running at http://localhost:${PORT}`);
});
