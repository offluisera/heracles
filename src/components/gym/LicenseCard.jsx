// Diretor: situação da licença do HERACLES (valor, vencimento, PIX copia e cola) e uso do plano
import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { BadgeCheck, Copy, QrCode, MessageCircle, Users, AlertTriangle } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { licensePixCode, planUsage } from '../../lib/license';
import { buildWhatsAppUrl, diffDaysFromToday, formatBRL, formatDateBR } from '../../utils/formatters';

export default function LicenseCard({ academy, activeCount }) {
  const { store, session, showToast } = useHeracles();
  const [showQr, setShowQr] = useState(false);
  const [qr, setQr] = useState('');
  const isDirector = session?.role === 'gym_admin' || session?.role === 'super_admin';
  const cms = store?.cms_settings || {};
  const code = licensePixCode(cms, academy);

  useEffect(() => {
    if (!showQr || !code) return undefined;
    let alive = true;
    QRCode.toDataURL(code, { margin: 1, width: 360 }).then((u) => alive && setQr(u)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [showQr, code]);

  if (!academy || !isDirector) return null;
  const usage = planUsage(academy, activeCount);
  const days = diffDaysFromToday(academy.due_date);
  const overdue = academy.status === 'overdue' || days < 0;
  const soon = !overdue && days <= 7;
  const trial = academy.status === 'trial';
  const tone = overdue ? '#EF4444' : soon || trial ? '#F59E0B' : '#22C55E';
  const statusText = trial
    ? days >= 0 ? `Teste grátis até ${formatDateBR(academy.due_date)} (${days} dias)` : 'Teste encerrado'
    : overdue
    ? `Venceu em ${formatDateBR(academy.due_date)} (há ${Math.abs(days)} dias)`
    : days === 0
    ? 'Vence hoje'
    : `Vence em ${formatDateBR(academy.due_date)} (${days} dias)`;
  const wa = cms.cta_whatsapp
    ? buildWhatsAppUrl(cms.cta_whatsapp, `Olá! Sou da ${academy.name} e já paguei a licença do HERACLES (${formatBRL(academy.monthly_fee)}). Segue o comprovante:`)
    : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('PIX copia e cola copiado. Cole no app do seu banco.');
    } catch {
      window.prompt('Copie o PIX:', code);
    }
  };

  return (
    <section aria-labelledby="lic-title" className="rounded-3xl border p-5 space-y-4" style={{ borderColor: `${tone}55`, background: `${tone}0D` }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="lic-title" className="text-sm font-extrabold text-white inline-flex items-center gap-2">
            {overdue ? <AlertTriangle className="w-4 h-4" style={{ color: tone }} /> : <BadgeCheck className="w-4 h-4" style={{ color: tone }} />}
            Sua licença HERACLES · plano {usage.label}
          </h2>
          <p className="text-xs mt-1 font-semibold" style={{ color: tone }}>{statusText}</p>
          <p className="text-xs text-[var(--g-mut)] mt-0.5">{formatBRL(academy.monthly_fee)}/mês</p>
        </div>
        {code && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copy} className="px-3.5 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold inline-flex items-center gap-1.5">
              <Copy className="w-4 h-4" /> PIX copia e cola
            </button>
            <button type="button" onClick={() => setShowQr((v) => !v)} className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <QrCode className="w-4 h-4" /> QR
            </button>
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-xl bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30 text-xs font-bold inline-flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4" /> Enviar comprovante
              </a>
            )}
          </div>
        )}
      </div>

      {showQr && code && (
        <div className="flex items-center gap-4">
          <div className="w-36 h-36 rounded-xl bg-white p-2 grid place-items-center">{qr ? <img src={qr} alt="QR do PIX da licença" className="w-full h-full" /> : '…'}</div>
          <p className="text-[11px] text-[var(--g-mut)] max-w-xs">Abra o app do banco, escolha pagar com PIX e aponte a câmera. O valor já vem preenchido.</p>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="text-[var(--g-mut)] inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Alunos ativos no plano</span>
          <span className={`num-tabular font-bold ${usage.full ? 'text-[#EF4444]' : usage.near ? 'text-[#F59E0B]' : 'text-white'}`}>
            {usage.used}{usage.limit ? ` / ${usage.limit}` : ' · sem limite'}
          </span>
        </div>
        {usage.limit && (
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Math.round(usage.pct * 100)}%`, background: usage.full ? '#EF4444' : usage.near ? '#F59E0B' : '#CCFF00' }} />
          </div>
        )}
        {(usage.full || usage.near) && usage.next && (
          <p className="text-[11px] mt-1.5" style={{ color: usage.full ? '#EF4444' : '#F59E0B' }}>
            {usage.full ? `Limite do plano atingido: novas matrículas estão bloqueadas.` : `Faltam ${usage.left} vagas no plano.`} Suba para o {usage.next} para crescer sem travar.{' '}
            {cms.cta_whatsapp && (
              <a className="underline font-bold" target="_blank" rel="noreferrer" href={buildWhatsAppUrl(cms.cta_whatsapp, `Olá! Sou da ${academy.name} e quero subir do plano ${usage.label} para o ${usage.next}.`)}>
                Pedir upgrade
              </a>
            )}
          </p>
        )}
      </div>
    </section>
  );
}
