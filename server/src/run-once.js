// Roda uma rotina na hora, para testar. Na VPS:
//   cd /opt/heracles-worker && docker compose exec worker node src/run-once.js billing
// rotinas: billing | licenses | audit
//   charge <academyId>  -> cobra essa academia agora (fora da janela de 5 dias). Usa BILLING_ENV.
//   wipe-pins           -> apaga o PIN guardado nas fichas (uma vez, depois do app novo no ar)
//   restore <arquivo> [caminho] [--apply] -> restaura backup (sem --apply só mostra). Ver restore.js
import { JOBS, billing, chargeAcademy } from './jobs.js';
import { db } from './core.js';

const [name, arg] = process.argv.slice(2);

if (name === 'charge') {
  if (!billing.hasKey()) throw new Error(`Sem chave do Asaas para ${billing.env()}.`);
  const snap = await db.collection('academies').doc(String(arg || '')).get();
  if (!snap.exists) throw new Error('Academia não encontrada.');
  const id = await chargeAcademy(snap);
  if (!id) {
    console.log('Fatura deste ciclo já existe: nada feito.');
  } else {
    const inv = (await db.collection('saas_invoices').doc(id).get()).data();
    console.log(`[${billing.env()}] fatura ${id}: R$ ${inv.amount} vence ${inv.due_date}`);
    console.log(`cobrança ${inv.charge_id} · link ${inv.payment_url} · pix ${inv.pix_copy_paste ? 'sim' : 'não'}`);
  }
  process.exit(0);
}

// apaga pin_password de todas as fichas (os alunos continuam entrando: o PIN vale no Firebase Auth)
if (name === 'wipe-pins') {
  const { FieldValue } = await import('firebase-admin/firestore');
  const snap = await db.collectionGroup('students').get();
  const withPin = snap.docs.filter((d) => d.data().pin_password != null);
  for (const d of withPin) await d.ref.update({ pin_password: FieldValue.delete() });
  console.log(`PINs apagados: ${withPin.length} de ${snap.size} fichas.`);
  process.exit(0);
}

if (name === 'restore') {
  const { restoreRun } = await import('./restore.js');
  const rest = process.argv.slice(3);
  const [file, prefix = ''] = rest.filter((a) => a !== '--apply');
  await restoreRun(file, prefix, rest.includes('--apply'));
  process.exit(0);
}

if (!JOBS[name]) {
  console.error(
    `Uso: node src/run-once.js ${Object.keys(JOBS).join('|')} | charge <academyId> | wipe-pins | restore <arquivo> [caminho] [--apply]`
  );
  process.exit(1);
}
await JOBS[name]();
process.exit(0);
