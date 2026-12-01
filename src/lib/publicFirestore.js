// Leitura pública do Firestore pela API REST, sem o SDK (~700 kB a menos na landing).
// Só para documentos que as regras deixam qualquer um ler (cms/*).
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig';

// converte o formato tipado da API REST para objeto comum
export function fromFirestoreValue(v = {}) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('mapValue' in v) return fromFirestoreFields(v.mapValue.fields);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestoreValue);
  return undefined;
}

export function fromFirestoreFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, fromFirestoreValue(v)]));
}

// lê vários documentos num pedido só (batchGet): devolve { caminho: dados | null }.
// Documento que não existe vem como null, sem erro 404 no console. Lança erro se a leitura falhar.
export async function readPublicDocs(paths, { signal } = {}) {
  if (!isFirebaseConfigured) throw new Error('Firebase não configurado');
  const { projectId, apiKey } = firebaseConfig;
  const root = `projects/${projectId}/databases/(default)/documents`;
  const res = await fetch(`https://firestore.googleapis.com/v1/${root}:batchGet?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ documents: paths.map((p) => `${root}/${p}`) }),
    signal,
  });
  if (!res.ok) throw new Error(`Firestore REST ${res.status}`);
  const out = Object.fromEntries(paths.map((p) => [p, null]));
  for (const item of await res.json()) {
    if (item.found) out[item.found.name.slice(root.length + 1)] = fromFirestoreFields(item.found.fields);
  }
  return out;
}