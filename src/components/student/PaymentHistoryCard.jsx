// Histórico de pagamentos do aluno + recibo para baixar em PDF (impressão do navegador)
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Receipt, FileDown, X } from 'lucide-react';
import { formatBRL, formatCPF, formatDateBR } from '../../utils/formatters';
import { addMoney } from '../../utils/money';

const METHOD = { pix: 'PIX', cash: 'Dinheiro', dinheiro: 'Dinheiro', card: 'Cartão', cartao: 'Cartão', credit: 'Cartão de crédito', debit: 'Cartão de débito' };
const methodLabel = (m) => METHOD[String(m || '').toLowerCase()] || String(m || 'PIX').toUpperCase();
const dateOf = (iso) => formatDateBR(String(iso || '').slice(0, 10));
// CPF mascarado no recibo (LGPD): mostra só o meio
const maskedCPF = (cpf) => {
  const f = formatCPF(cpf || '');
  return f.length === 14 ? `***.${f.slice(4, 11)}-**` : '—';
};
const lowerFirst = (t) => t.charAt(0).toLowerCase() + t.slice(1);
// número curto e estável para o recibo
export const receiptNumber = (p) => String(p.id || '').replace(/\D/g, '').slice(-8).padStart(8, '0');

export function ReceiptModal({ payment, student, academy, onClose }) {
  if (!payment) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-3" role="dialog" aria-modal="true" aria-label="Recibo">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[#161616] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between rp-hide">
          <h2 className="text-sm font-extrabold text-white">Recibo</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div id="report-print">
          <div className="rp-card rounded-2xl bg-white text-[#111] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-black tracking-tight">{academy?.name || 'Academia'}</div>
                {academy?.cnpj && <div className="text-[11px] text-[#555]">CNPJ {academy.cnpj}</div>}
                {academy?.city_state && <div className="text-[11px] text-[#555]">{academy.city_state}</div>}
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#555]">Recibo nº</div>
                <div className="font-mono text-sm font-bold">{receiptNumber(payment)}</div>
              </div>
            </div>

            <p className="text-sm leading-relaxed">
              Recebemos de <strong>{student?.name || payment.student_name}</strong> (CPF {maskedCPF(student?.cpf)}) a quantia de{' '}
              <strong>{formatBRL(payment.amount)}</strong>, referente a {lowerFirst(String(payment.description || 'Mensalidade').replace(/ - .*$/, ''))}.
            </p>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div><dt className="text-[#555]">Pago em</dt><dd className="font-bold">{dateOf(payment.paid_at)}</dd></div>
              <div><dt className="text-[#555]">Forma</dt><dd className="font-bold">{methodLabel(payment.payment_method)}</dd></div>
              {payment.reference_due_date && <div><dt className="text-[#555]">Vencimento pago</dt><dd className="font-bold">{dateOf(payment.reference_due_date)}</dd></div>}
              {payment.discount ? <div><dt className="text-[#555]">Desconto</dt><dd className="font-bold">{formatBRL(payment.discount)}</dd></div> : null}
            </dl>

            <div className="border-t border-dashed border-[#ccc] pt-3 flex items-end justify-between">
              <span className="text-[10px] text-[#777]">Emitido pelo HERACLES em {formatDateBR(new Date().toISOString().slice(0, 10))}</span>
              <span className="text-xl font-black">{formatBRL(payment.amount)}</span>
            </div>
          </div>
        </div>

        <button type="button" onClick={() => window.print()} className="rp-hide w-full py-3 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold inline-flex items-center justify-center gap-2">
          <FileDown className="w-4 h-4" /> Baixar PDF
        </button>
        <p className="rp-hide text-[10px] text-center text-[var(--g-mut)]">Na janela que abrir, escolha “Salvar como PDF”.</p>
      </div>
    </div>,
    document.body
  );
}

export default function PaymentHistoryCard({ student, academy, payments = [] }) {
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  const list = useMemo(
    () => payments.filter((p) => p.student_id === student.id).sort((a, b) => String(b.paid_at).localeCompare(String(a.paid_at))),
    [payments, student.id]
  );
  const total = list.reduce(addMoney('amount'), 0);
  const shown = all ? list : list.slice(0, 5);

  return (
    <section className="gym-card">
      <div className="flex items-center justify-between gap-3 mb-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 flex items-center justify-center text-[#CCFF00]">
            <Receipt className="w-4 h-4" />
          </div>
          <h2 className="text-base font-extrabold tracking-tight text-white">Meus pagamentos</h2>
        </div>
        {list.length > 0 && <span className="text-[11px] text-[var(--g-mut)] num-tabular">{formatBRL(total)} no total</span>}
      </div>

      {list.length === 0 ? (
        <p className="text-xs text-[var(--g-mut)] py-2">Nenhum pagamento registrado ainda. Quando a academia der baixa, ele aparece aqui com recibo.</p>
      ) : (
        <ul className="divide-y divide-white/[0.06]">
          {shown.map((p) => (
            <li key={p.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white/90">{dateOf(p.paid_at)} · {methodLabel(p.payment_method)}</div>
                <div className="text-[10px] text-[var(--g-mut)] truncate">{String(p.description || 'Mensalidade').replace(/ - .*$/, '')}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="num-tabular text-sm font-extrabold text-white">{formatBRL(p.amount)}</span>
                <button type="button" onClick={() => setOpen(p)} className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-[#CCFF00]">
                  Recibo
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {list.length > 5 && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-1 text-[11px] font-bold text-[var(--g-mut)] hover:text-white">
          {all ? 'Ver menos' : `Ver todos (${list.length})`}
        </button>
      )}
      <ReceiptModal payment={open} student={student} academy={academy} onClose={() => setOpen(null)} />
    </section>
  );
}
