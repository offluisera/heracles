// Painel da academia: comunicados do HERACLES (novidades, manutenção). Cada um pode ser dispensado.
import React, { useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { announcementsFor, annLevel } from '../../lib/announcements';

const KEY = 'heracles_ann_dismissed';
const readDismissed = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    return new Set();
  }
};

export default function AnnouncementsBar({ academyId }) {
  const { store } = useHeracles();
  const [dismissed, setDismissed] = useState(readDismissed);
  const list = announcementsFor(store?.announcements || [], academyId).filter((a) => !dismissed.has(`${a.id}|${a.updated_at || ''}`));
  if (list.length === 0) return null;

  const dismiss = (a) => {
    const next = new Set(dismissed);
    next.add(`${a.id}|${a.updated_at || ''}`);
    setDismissed(next);
    try {
      localStorage.setItem(KEY, JSON.stringify([...next].slice(-100)));
    } catch {
      /* some só nesta visita */
    }
  };

  return (
    <div className="space-y-2" aria-label="Comunicados do HERACLES">
      {list.slice(0, 3).map((a) => {
        const lvl = annLevel(a.level);
        return (
          <section key={a.id} role="status" className="rounded-2xl border p-3.5 flex items-start gap-3" style={{ borderColor: `${lvl.color}55`, background: `${lvl.color}12` }}>
            <Megaphone className="w-4 h-4 mt-0.5 shrink-0" style={{ color: lvl.color }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: lvl.color }}>{lvl.label}</span>
                <h2 className="text-sm font-extrabold text-white">{a.title}</h2>
              </div>
              {a.body && <p className="text-xs text-white/75 mt-0.5 leading-relaxed whitespace-pre-line">{a.body}</p>}
            </div>
            <button type="button" onClick={() => dismiss(a)} aria-label={`Dispensar: ${a.title}`} className="p-1 rounded-lg text-[var(--g-mut)] hover:text-white hover:bg-white/10 shrink-0">
              <X className="w-4 h-4" />
            </button>
          </section>
        );
      })}
    </div>
  );
}
