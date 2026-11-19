// Master: publica o aviso de status para todos os clientes (faixa no app + página /status)
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radio, ExternalLink } from 'lucide-react';
import { STATUS_LEVELS, statusLevel, DEFAULT_STATUS_MESSAGE } from '../../lib/systemStatus';

const when = (iso) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

export default function StatusAdminPage({ status = {}, onPublish }) {
  const current = statusLevel(status.level);
  const [level, setLevel] = useState(status.level || 'ok');
  const [message, setMessage] = useState(status.message || '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLevel(status.level || 'ok');
    setMessage(status.message || '');
  }, [status.level, status.message]);

  const pickLevel = (id) => {
    setLevel(id);
    if (id === 'ok') setMessage('');
    else if (!message.trim() || Object.values(DEFAULT_STATUS_MESSAGE).includes(message)) setMessage(DEFAULT_STATUS_MESSAGE[id]);
  };

  const publish = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onPublish({ level, message });
    } finally {
      setBusy(false);
    }
  };

  const changed = level !== (status.level || 'ok') || message.trim() !== (status.message || '');
  const preview = statusLevel(level);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <form onSubmit={publish} className="ms-card p-5 xl:col-span-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#CCFF00]" aria-hidden="true" /> Status do sistema
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: `${current.color}22`, color: current.color }}>
            <span className="w-2 h-2 rounded-full" style={{ background: current.color }} aria-hidden="true" /> Agora: {current.short}
          </span>
        </div>

        <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <legend className="sr-only">Situação</legend>
          {STATUS_LEVELS.map((l) => (
            <label
              key={l.id}
              className={`rounded-2xl border p-3 cursor-pointer transition-colors ${level === l.id ? 'bg-white/[0.04]' : 'border-white/[0.08] hover:border-white/20'}`}
              style={level === l.id ? { borderColor: l.color } : undefined}
            >
              <input type="radio" name="level" value={l.id} checked={level === l.id} onChange={() => pickLevel(l.id)} className="sr-only" />
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: l.color }} aria-hidden="true" /> {l.label}
              </span>
              <span className="block text-[11px] text-[#8E8E93] mt-1">{l.hint}</span>
            </label>
          ))}
        </fieldset>

        {level !== 'ok' && (
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-white">Mensagem para os clientes</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={280}
              rows={3}
              className="w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#CCFF00]"
            />
            <span className="block text-[11px] text-[#8E8E93] text-right num-tabular">{message.length}/280</span>
          </label>
        )}

        {level !== 'ok' && (
          <div>
            <span className="text-[11px] font-semibold text-[#8E8E93]">Como aparece no topo do app e do site:</span>
            <div className="mt-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white text-center" style={{ background: preview.color }}>
              <strong>{preview.label}.</strong> {message || DEFAULT_STATUS_MESSAGE[level]} <u>Ver status</u>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy || !changed} className="ms-btn-primary !h-10 !px-4 disabled:opacity-40">
            {busy ? 'Publicando…' : level === 'ok' ? 'Marcar como resolvido' : 'Publicar aviso'}
          </button>
          <Link to="/status" target="_blank" className="text-xs font-semibold text-[#8E8E93] hover:text-white inline-flex items-center gap-1">
            Abrir página pública <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </form>

      <div className="ms-card p-5 xl:col-span-5 space-y-3">
        <h2 className="text-sm font-bold text-white">Histórico</h2>
        {(status.history || []).length === 0 ? (
          <p className="text-xs text-[#8E8E93]">Nenhum aviso publicado ainda.</p>
        ) : (
          <ol className="space-y-3">
            {status.history.map((h, i) => {
              const l = statusLevel(h.level);
              return (
                <li key={`${h.updated_at}-${i}`} className="flex items-start gap-2.5 text-xs">
                  <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: l.color }} aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-white">{l.label}</span>
                    <span className="text-[#8E8E93] num-tabular"> · {when(h.updated_at)}{h.updated_by ? ` · ${h.updated_by}` : ''}</span>
                    {h.message && <p className="text-[#B8B8BE] leading-relaxed">{h.message}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
