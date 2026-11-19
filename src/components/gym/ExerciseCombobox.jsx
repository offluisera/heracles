// Campo de exercício com sugestões do catálogo (no tema HERACLES). Teclado: ↑ ↓ Enter Esc.
import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Dumbbell } from 'lucide-react';
import { normalizeExerciseName } from '../../lib/exerciseCatalog';

const MAX = 40;

export default function ExerciseCombobox({ value, onChange, catalog = [], className = '' }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const wrapRef = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const [pos, setPos] = useState(null);

  const results = useMemo(() => {
    const q = normalizeExerciseName(value);
    const words = q.split(' ').filter(Boolean);
    const list = words.length
      ? catalog.filter((c) => {
          const n = normalizeExerciseName(`${c.name} ${c.muscle_group}`);
          return words.every((w) => n.includes(w));
        })
      : catalog;
    // começa com o texto digitado vem primeiro
    return [...list]
      .sort((a, b) => Number(normalizeExerciseName(b.name).startsWith(q)) - Number(normalizeExerciseName(a.name).startsWith(q)))
      .slice(0, MAX);
  }, [value, catalog]);

  useEffect(() => setActive(0), [value]);
  useEffect(() => {
    const close = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && !listRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (item) => {
    onChange(item.name);
    setOpen(false);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && open && results[active]) {
      e.preventDefault();
      pick(results[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showList = open && results.length > 0;

  // a lista fica fora do card (portal) para não ser cortada; acompanha o campo ao rolar
  useLayoutEffect(() => {
    if (!showList) return undefined;
    const place = () => {
      const r = inputRef.current?.getBoundingClientRect();
      if (!r) return;
      const below = window.innerHeight - r.bottom;
      const up = below < 300 && r.top > below;
      setPos({ left: r.left, width: Math.max(r.width, Math.min(360, window.innerWidth - r.left - 12)), top: up ? undefined : r.bottom + 6, bottom: up ? window.innerHeight - r.top + 6 : undefined, maxH: Math.min(288, (up ? r.top : below) - 16) });
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [showList, results.length]);

  return (
    <div ref={wrapRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
        value={value}
        placeholder="Digite para buscar no catálogo"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
        className={`${className} pr-8`}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Mostrar exercícios"
        onClick={() => setOpen((o) => !o)}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-[#8E8E93] hover:text-[#CCFF00]"
      >
        <ChevronDown className={`w-4 h-4 transition-transform ${showList ? 'rotate-180' : ''}`} />
      </button>

      {showList && pos && createPortal(
        <ul
          style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
          id={listId}
          ref={listRef}
          role="listbox"
          className="z-[90] overflow-y-auto rounded-2xl bg-[#161616] border border-[#CCFF00]/25 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] p-1.5 [scrollbar-width:thin] [scrollbar-color:#CCFF00_transparent]"
        >
          {results.map((c, i) => {
            const on = i === active;
            return (
              <li
                key={c.id}
                id={`${listId}-${i}`}
                data-i={i}
                role="option"
                aria-selected={on}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(c);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer transition-colors ${on ? 'bg-[#CCFF00] text-[#101010]' : 'text-white hover:bg-white/[0.05]'}`}
              >
                <span className={`w-7 h-7 shrink-0 rounded-lg grid place-items-center ${on ? 'bg-[#101010]/15' : 'bg-white/[0.05] text-[#CCFF00]'}`}>
                  <Dumbbell className="w-3.5 h-3.5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold truncate">{c.name}</span>
                  <span className={`block text-[10px] font-semibold uppercase tracking-wider ${on ? 'text-[#101010]/70' : 'text-[#8E8E93]'}`}>{c.muscle_group}</span>
                </span>
              </li>
            );
          })}
        </ul>,
        document.body
      )}
    </div>
  );
}
