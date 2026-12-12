import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createInitialData } from '../shared/seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'kumiz-db.json');

function ensureDbFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialData();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
  }
}

export function readDb() {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const defaults = createInitialData();
    let changed = false;
    for (const key of Object.keys(defaults)) {
      if (parsed[key] === undefined) {
        parsed[key] = defaults[key];
        changed = true;
      }
    }
    if (changed) writeDb(parsed);
    return parsed;
  } catch (err) {
    console.error('Failed to read DB, re-initializing:', err);
    const initial = createInitialData();
    writeDb(initial);
    return initial;
  }
}

export function writeDb(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
  return data;
}

export function resetDb() {
  const fresh = createInitialData();
  return writeDb(fresh);
}
