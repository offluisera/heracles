// Faixa de aviso quando o master marca o sistema como instável, fora do ar ou em manutenção
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, X } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { statusLevel, DEFAULT_STATUS_MESSAGE } from '../../lib/systemStatus';

const KEY = 'heracles_status_dismissed';

export default function SystemStatusBanner() {
  const { store } = useHeracles();
  const s = store?.system_status;
  const stamp = `${s?.level}|${s?.updated_at}`;
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(KEY);
    } catch {
      return null;
    }
  });
  if (!s || !s.level || s.level === 'ok' || dismissed === stamp) return null;
  const lvl = statusLevel(s.level);

  const close = () => {
    setDismissed(stamp);
    try {
      sessionStorage.setItem(KEY, stamp);
    } catch {
      /* fecha só nesta tela */
    }
  };

  return (
    <div role="status" aria-live="polite" className="relative z-[60] px-4 py-2.5 text-xs font-semibold text-white flex items-center justify-center gap-2 text-center" style={{ background: lvl.color }}>
      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="leading-snug">
        <strong className="font-extrabold">{lvl.label}.</strong> {s.message || DEFAULT_STATUS_MESSAGE[s.level]}{' '}
        <Link to="/status" className="underline underline-offset-2 whitespace-nowrap">Ver status</Link>
      </span>
      {s.level !== 'down' && (
        <button type="button" onClick={close} aria-label="Fechar aviso" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-black/15">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
