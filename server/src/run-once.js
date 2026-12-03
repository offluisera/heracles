// Roda uma rotina na hora, para testar. Na VPS:
//   cd /opt/heracles-worker && docker compose exec worker node src/run-once.js billing
// rotinas: billing | licenses | audit
//   charge <academyId>  -> cobra essa academia agora (fora da janela de 5 dias). Usa BILLING_ENV.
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

if (!JOBS[name]) {
  console.error(`Uso: node src/run-once.js ${Object.keys(JOBS).join('|')} | charge <academyId>`);
  process.exit(1);
}
await JOBS[name]();
process.exit(0);
