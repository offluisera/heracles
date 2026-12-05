// Restaura um backup feito pelo backup.js. Na VPS:
//   cd /opt/heracles-worker
//   docker compose exec worker node src/run-once.js restore firestore-2026-12-05.ndjson.gz                 # só mostra
//   docker compose exec worker node src/run-once.js restore firestore-2026-12-05.ndjson.gz academies/abc   # só esse caminho
//   ... acrescente --apply para gravar de verdade
// Grava com set(): o documento volta inteiro como estava no backup. Não apaga o que foi criado depois.
import { createReadStream, existsSync } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { Timestamp, GeoPoint } from 'firebase-admin/firestore';
import { db, log } from './core.js';

const DIR = process.env.BACKUP_DIR || '/backups';

// desfaz as marcas do encode() do backup.js
function decode(v) {
  if (Array.isArray(v)) return v.map(decode);
  if (v && typeof v === 'object') {
    const keys = Object.keys(v);
    if (keys.length === 1) {
      if (keys[0] === '__ts') return Timestamp.fromDate(new Date(v.__ts));
      if (keys[0] === '__geo') return new GeoPoint(v.__geo[0], v.__geo[1]);
      if (keys[0] === '__ref') return db.doc(v.__ref);
      if (keys[0] === '__bytes') return Buffer.from(v.__bytes, 'base64');
    }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)]));
  }
  return v;
}

export async function restoreRun(file, prefix = '', apply = false) {
  if (!file) throw new Error('Diga o arquivo: restore firestore-AAAA-MM-DD.ndjson.gz [caminho] [--apply]');
  const full = file.includes('/') ? file : `${DIR}/${file}`;
  if (!existsSync(full)) throw new Error(`Arquivo não existe: ${full}`);
  const want = prefix.replace(/^\/+|\/+$/g, '');
  const match = (path) => !want || path === want || path.startsWith(`${want}/`);

  const lines = createInterface({ input: createReadStream(full).pipe(createGunzip()), crlfDelay: Infinity });
  let batch = db.batch();
  let inBatch = 0;
  let total = 0;
  const perCol = {};
  for await (const line of lines) {
    if (!line.trim()) continue;
    const { path, data } = JSON.parse(line);
    if (!match(path)) continue;
    total++;
    const col = path.split('/').filter((_, i) => i % 2 === 0).join('/');
    perCol[col] = (perCol[col] || 0) + 1;
    if (!apply) continue;
    batch.set(db.doc(path), decode(data));
    if (++inBatch === 400) {
      await batch.commit();
      batch = db.batch();
      inBatch = 0;
    }
  }
  if (apply && inBatch) await batch.commit();

  for (const [col, n] of Object.entries(perCol).sort()) console.log(`  ${col}: ${n}`);
  log(`restore: ${total} documento(s) ${apply ? 'GRAVADOS' : 'encontrados (nada gravado; use --apply)'} de ${full}${want ? ` em ${want}` : ''}`);
}
