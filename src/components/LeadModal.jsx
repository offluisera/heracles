import { useState, useEffect, useRef } from 'react';
import { X, MessageCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/formatters';
import { useHeracles } from '../context/heraclesStore';
import { trackEvent } from '../lib/analytics';

export default function LeadModal({
  isOpen,
  onClose,
  defaultPlan = '',
  targetWhatsApp = '',
}) {
  // sem número comercial no CMS: só grava o pedido (nunca abre um WhatsApp genérico)
  const hasWhatsApp = String(targetWhatsApp || '').replace(/\D/g, '').length >= 10;
  const [form, setForm] = useState({
    name: '',
    gym_name: '',
    city_state: '',
    students_count: '200',
    phone: '',
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const { submitLead } = useHeracles();
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setIsSubmitted(false);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) trackEvent('cta-demonstracao');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;

    // Grava o pedido no funil do master. Com WhatsApp, não trava a conversa se falhar;
    // sem WhatsApp, o pedido gravado é o único contato: só confirma depois de salvar.
    const saving = submitLead({ ...form, plan_interest: defaultPlan || 'Geral' }).then(() => trackEvent('lead-enviado'));
    if (!hasWhatsApp) {
      setIsSending(true);
      setSendError('');
      saving
        .then(() => setIsSubmitted(true))
        .catch(() => setSendError('Não conseguimos enviar agora. Tente de novo ou escreva para contato@heraclesfit.com.br.'))
        .finally(() => setIsSending(false));
      return;
    }
    saving.catch(() => {});

    const message = `Olá! Me chamo *${form.name}* da academia *${
      form.gym_name || 'minha unidade'
    }* (${form.city_state || 'Brasil'}, ~${
      form.students_count
    } alunos). Gostaria de agendar uma demonstração do *HERACLES*${
      defaultPlan ? ` com foco no plano ${defaultPlan}` : ''
    }.`;

    setIsSubmitted(true);

    if (!hasWhatsApp) return;
    trackEvent('cta-whatsapp');
    const waUrl = buildWhatsAppUrl(targetWhatsApp, message);
    setTimeout(() => {
      window.open(waUrl, '_blank');
      onClose();
    }, 900);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#161616] border border-white/[0.12] p-6 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 mb-4 border-b border-white/[0.08]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#CCFF00]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#CCFF00]">
                Demonstração Ao Vivo
              </span>
            </div>
            <h2
              id="lead-modal-title"
              className="text-lg font-bold text-white tracking-tight"
            >
              Agendar Demonstração
            </h2>
            <p className="text-xs text-[#8E8E93] mt-0.5">
              Conheça o sistema funcionando na prática em menos de 10 minutos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8E8E93] hover:text-white"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#22C55E] mx-auto animate-bounce" />
            <h3 className="text-base font-bold text-white">
              Demonstração Solicitada!
            </h3>
            <p className="text-xs text-[#8E8E93]">
              {hasWhatsApp
                ? 'Redirecionando para o WhatsApp com a nossa equipe...'
                : 'Recebemos seu pedido. Nossa equipe chama você no WhatsApp informado em até 1 dia útil.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-white/85">
                Seu Nome Completo *
              </label>
              <input
                ref={inputRef}
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex: Rodrigo Mendes"
                className="w-full bg-[#101010] border border-white/[0.12] px-3 py-2 text-white focus:outline-none focus:border-[#CCFF00]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-white/85">
                  Nome da Academia *
                </label>
                <input
                  type="text"
                  required
                  value={form.gym_name}
                  onChange={(e) =>
                    setForm({ ...form, gym_name: e.target.value })
                  }
                  placeholder="Ex: Iron Club"
                  className="w-full bg-[#101010] border border-white/[0.12] px-3 py-2 text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-white/85">
                  Cidade / UF
                </label>
                <input
                  type="text"
                  value={form.city_state}
                  onChange={(e) =>
                    setForm({ ...form, city_state: e.target.value })
                  }
                  placeholder="Ex: Belo Horizonte/MG"
                  className="w-full bg-[#101010] border border-white/[0.12] px-3 py-2 text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-white/85">
                  Qtd de Alunos Ativos
                </label>
                <select
                  value={form.students_count}
                  onChange={(e) =>
                    setForm({ ...form, students_count: e.target.value })
                  }
                  className="w-full bg-[#101010] border border-white/[0.12] px-2.5 py-2 text-white focus:outline-none focus:border-[#CCFF00]"
                >
                  <option value="50 a 150">Até 150 alunos</option>
                  <option value="150 a 300">150 a 300 alunos</option>
                  <option value="300 a 600">300 a 600 alunos</option>
                  <option value="600+">Mais de 600 alunos</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-white/85">
                  WhatsApp com DDD *
                </label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="(11) 98765-4321"
                  className="w-full bg-[#101010] border border-white/[0.12] px-3 py-2 text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                />
              </div>
            </div>

            <div className="pt-2">
              {sendError && (
                <p role="alert" className="text-[11px] text-[#FF6B6B]">{sendError}</p>
              )}
              <button
                type="submit"
                disabled={isSending}
                className="disabled:opacity-60 w-full py-3 px-4 bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] font-extrabold uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{hasWhatsApp ? 'Conversar no WhatsApp e Agendar' : isSending ? 'Enviando…' : 'Pedir demonstração'}</span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#8E8E93] pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Sem fidelidade forçada. Migração de alunos inclusa.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

