// Backup diário do Firestore inteiro (com subcoleções) em /backups, um arquivo .ndjson.gz por dia.
// Cada linha: {"path":"academies/x/students/y","data":{...}}. Guarda os últimos KEEP_DAYS.
// Conta como leitura no Firestore (1 por documento): no plano Spark o grátis é 50 mil/dia.
import { createWriteStream, readdirSync, unlinkSync, renameSync, mkdirSync } from 'node:fs';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { Timestamp, GeoPoint, DocumentReference } from 'firebase-admin/firestore';
import { db, todayISO, log } from './core.js';

const DIR = process.env.BACKUP_DIR || '/backups';
const KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 30);

// tipos do Firestore viram JSON marcado, para dar para restaurar igual
function encode(v) {
  if (v instanceof Timestamp) return { __ts: v.toDate().toISOString() };
  if (v instanceof GeoPoint) return { __geo: [v.latitude, v.longitude] };
  if (v instanceof DocumentReference) return { __ref: v.path };
  if (Buffer.isBuffer(v)) return { __bytes: v.toString('base64') };
  if (Array.isArray(v)) return v.map(encode);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encode(x)]));
  return v;
}

async function* walk(collections) {
  for (const col of collections) {
    const snap = await col.get();
    for (const doc of snap.docs) {
      yield `${JSON.stringify({ path: doc.ref.path, data: encode(doc.data()) })}\n`;
      const subs = await doc.ref.listCollections();
      if (subs.length) yield* walk(subs);
    }
    // documentos "fantasma" (sem campos, só com subcoleções) não aparecem no get()
    const refs = await col.listDocuments();
    const seen = new Set(snap.docs.map((d) => d.id));
    for (const ref of refs) {
      if (seen.has(ref.id)) continue;
      const subs = await ref.listCollections();
      if (subs.length) yield* walk(subs);
    }
  }
}

export async function backupRun() {
  mkdirSync(DIR, { recursive: true });
  const name = `firestore-${todayISO()}.ndjson.gz`;
  const tmp = `${DIR}/.${name}.tmp`;
  let docs = 0;
  const lines = Readable.from(
    (async function* () {
      for await (const line of walk(await db.listCollections())) {
        docs++;
        yield line;
      }
    })()
  );
  await pipeline(lines, createGzip({ level: 9 }), createWriteStream(tmp, { mode: 0o600 }));
  renameSync(tmp, `${DIR}/${name}`);

  const files = readdirSync(DIR).filter((f) => /^firestore-\d{4}-\d{2}-\d{2}\.ndjson\.gz$/.test(f)).sort();
  for (const old of files.slice(0, Math.max(0, files.length - KEEP_DAYS))) unlinkSync(`${DIR}/${old}`);
  log(`backup: ${docs} documento(s) em ${name}; guardando ${Math.min(files.length, KEEP_DAYS)} dia(s)`);
}
