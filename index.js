import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { readDb, writeDb, resetDb } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '../dist');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const ALLOWED_COLLECTIONS = new Set([
  'accounts',
  'transactions',
  'categories',
  'goals',
  'investments',
  'branchReports',
  'cateringOrders',
  'stockItems',
  'shoppingCatalog',
  'dailyShopping',
  'monthlyPayments',
  'employees',
  'hppProducts',
  'procurementTimeline',
]);

app.get('/api/health', (req, res) => {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  res.json({ ok: true, app: 'KUMIZ', port: PORT, lanUrls: ips.map((ip) => `http://${ip}:${PORT}`) });
});

app.get('/api/bootstrap', (req, res) => {
  const db = readDb();
  res.json(db);
});

// Verify PIN and determine role: 'owner' or 'staff'
app.post('/api/auth/verify-pin', (req, res) => {
  const { pin } = req.body || {};
  const db = readDb();
  const candidate = String(pin || '');
  const ownerPin = String(db.settings?.pin || '123456');
  const staffPin = String(db.settings?.staffPin || '111111');

  if (candidate === ownerPin) {
    return res.json({
      valid: true,
      role: 'owner',
      userName: db.settings?.ownerName || 'Owner',
    });
  }

  const matchedStaff = (db.settings?.staffAccounts || []).find(
    (s) => s.active !== false && String(s.pin) === candidate
  );
  if (matchedStaff) {
    return res.json({
      valid: true,
      role: 'staff',
      userName: matchedStaff.name,
      branch: matchedStaff.branch || 'cabang1',
    });
  }

  if (candidate === staffPin) {
    return res.json({
      valid: true,
      role: 'staff',
      userName: 'Staff Operasional',
      branch: 'cabang1',
    });
  }

  return res.status(401).json({ valid: false, message: 'PIN salah' });
});

app.put('/api/settings', (req, res) => {
  const db = readDb();
  db.settings = {
    ...db.settings,
    ...req.body,
    letterHead: {
      ...(db.settings?.letterHead || {}),
      ...(req.body?.letterHead || {}),
    },
  };
  writeDb(db);
  res.json(db.settings);
});

app.put('/api/family-distribution', (req, res) => {
  const db = readDb();
  db.familyDistribution = {
    ...(db.familyDistribution || {}),
    ...req.body,
  };
  writeDb(db);
  res.json(db.familyDistribution);
});

app.get('/api/:collection', (req, res, next) => {
  const { collection } = req.params;
  if (!ALLOWED_COLLECTIONS.has(collection)) return next();
  const db = readDb();
  res.json(db[collection] || []);
});

app.post('/api/:collection', (req, res, next) => {
  const { collection } = req.params;
  if (!ALLOWED_COLLECTIONS.has(collection)) return next();
  const db = readDb();
  const item = {
    ...req.body,
    id: req.body?.id || `${collection}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };
  db[collection] = [item, ...(db[collection] || [])];
  writeDb(db);
  res.status(201).json(item);
});

app.put('/api/:collection/:id', (req, res, next) => {
  const { collection, id } = req.params;
  if (!ALLOWED_COLLECTIONS.has(collection)) return next();
  const db = readDb();
  const list = db[collection] || [];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Item tidak ditemukan' });
  }
  const updated = { ...list[idx], ...req.body, id };
  list[idx] = updated;
  db[collection] = list;
  writeDb(db);
  res.json(updated);
});

app.delete('/api/:collection/:id', (req, res, next) => {
  const { collection, id } = req.params;
  if (!ALLOWED_COLLECTIONS.has(collection)) return next();
  const db = readDb();
  const list = db[collection] || [];
  db[collection] = list.filter((item) => item.id !== id);
  writeDb(db);
  res.json({ deleted: true, id });
});

app.post('/api/reset', (req, res) => {
  const fresh = resetDb();
  res.json(fresh);
});

app.post('/api/import', (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Payload tidak valid' });
  }
  const current = readDb();
  const merged = { ...current, ...payload };
  writeDb(merged);
  res.json(merged);
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  const interfaces = os.networkInterfaces();
  console.log(`\n🚀 KUMIZ Server running at http://localhost:${PORT}`);
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        console.log(`📱 Mobile / LAN Access: http://${iface.address}:${PORT}`);
      }
    }
  }
});
