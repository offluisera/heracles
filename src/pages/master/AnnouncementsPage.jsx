// Master: comunicados que aparecem no painel das academias (novidades, manutenção, avisos)
import React, { useState } from 'react';
import { Megaphone, Pencil, Trash2, Plus, X } from 'lucide-react';
import { ANN_LEVELS, annLevel } from '../../lib/announcements';
import { formatDateBR } from '../../utils/formatters';

const EMPTY = { title: '', body: '', level: 'novidade', audience: 'all', active: true, expires_at: '' };

function Editor({ value, academies, onClose, onSave }) {
  const [form, setForm] = useState({ ...EMPTY, ...value, expires_at: value?.expires_at || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const picked = Array.isArray(form.audience) ? form.audience : [];
  const input = 'w-full bg-[#101010] border border-white/[0.1] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#CCFF00]';

  const submit = async (e) => {
    e.preventDefault();
    if (form.audience !== 'all' && picked.length === 0) return setError('Escolha pelo menos uma academia ou marque "Todas".');
    setBusy(true);
    setError('');
    try {
      await onSave({ ...form, expires_at: form.expires_at || null });
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="ann-title">
      <form onSubmit={submit} className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-[#161616] border border-white/[0.12] rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="ann-title" className="text-base font-bold text-white">{value?.id ? 'Editar comunicado' : 'Novo comunicado'}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 text-[#8E8E93] hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tipo">
          {ANN_LEVELS.map((l) => (
            <button key={l.id} type="button" role="radio" aria-checked={form.level === l.id} onClick={() => set('level', l.id)} className="px-3 py-1.5 rounded-xl text-xs font-semibold border" style={form.level === l.id ? { background: `${l.color}22`, borderColor: l.color, color: l.color } : { borderColor: 'rgba(255,255,255,0.1)', color: '#8E8E93' }}>
              {l.label}
            </button>
          ))}
        </div>
        <label className="block space-y-1 text-xs font-semibold text-[#B8B8BE]">
          Título
          <input className={input} value={form.title} maxLength={80} onChange={(e) => set('title', e.target.value)} placeholder="Ex.: Nova tela de Recepção com QR code" />
        </label>
        <label className="block space-y-1 text-xs font-semibold text-[#B8B8BE]">
          Mensagem
          <textarea className={input} rows={4} value={form.body} maxLength={600} onChange={(e) => set('body', e.target.value)} placeholder="O que mudou, quando, o que a academia precisa fazer…" />
          <span className="block text-right text-[11px] text-[#8E8E93] num-tabular">{form.body.length}/600</span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1 text-xs font-semibold text-[#B8B8BE]">
            Sai do ar em (opcional)
            <input type="date" className={input} value={form.expires_at} onChange={(e) => set('expires_at', e.target.value)} />
          </label>
          <label className="flex items-end gap-2 text-sm text-white pb-2">
            <input type="checkbox" className="accent-[#CCFF00]" checked={form.active} onChange={(e) => set('active', e.target.checked)} /> Publicado
          </label>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-[#B8B8BE] mb-1">Para quem</legend>
          <label className="flex items-center gap-2 text-sm text-white">
            <input type="radio" name="aud" className="accent-[#CCFF00]" checked={form.audience === 'all'} onChange={() => set('audience', 'all')} /> Todas as academias
          </label>
          <label className="flex items-center gap-2 text-sm text-white">
            <input type="radio" name="aud" className="accent-[#CCFF00]" checked={form.audience !== 'all'} onChange={() => set('audience', picked)} /> Só algumas
          </label>
          {form.audience !== 'all' && (
            <div className="max-h-40 overflow-y-auto rounded-xl border border-white/[0.08] p-2 space-y-1">
              {academies.map((a) => (
                <label key={a.id} className="flex items-center gap-2 text-xs text-white">
                  <input
                    type="checkbox"
                    className="accent-[#CCFF00]"
                    checked={picked.includes(a.id)}
                    onChange={(e) => set('audience', e.target.checked ? [...picked, a.id] : picked.filter((x) => x !== a.id))}
                  />
                  {a.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>
        {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="ms-btn-ghost !h-10 !px-4">Cancelar</button>
          <button type="submit" disabled={busy} className="ms-btn-primary !h-10 !px-4 disabled:opacity-50">{busy ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  );
}

export default function AnnouncementsPage({ announcements = [], academies = [], onSave, onDelete }) {
  const [editing, setEditing] = useState(null);
  const list = [...announcements].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const nameOf = (id) => academies.find((a) => a.id === id)?.name || id;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="ms-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2"><Megaphone className="w-4 h-4 text-[#CCFF00]" /> Comunicados para as academias</h2>
          <p className="text-xs text-[#8E8E93] mt-0.5">Aparecem no topo do painel da academia (diretor e equipe). Cada um pode ser dispensado.</p>
        </div>
        <button type="button" onClick={() => setEditing({})} className="ms-btn-primary !h-10 !px-4"><Plus className="w-4 h-4" /> Novo comunicado</button>
      </div>

      {list.length === 0 ? (
        <div className="ms-card p-10 text-center text-sm text-[#8E8E93]">Nenhum comunicado ainda.</div>
      ) : (
        <ul className="space-y-2">
          {list.map((a) => {
            const lvl = annLevel(a.level);
            const expired = a.expires_at && a.expires_at < today;
            const state = a.active === false ? 'Desligado' : expired ? 'Expirado' : 'No ar';
            return (
              <li key={a.id} className="ms-card p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: `${lvl.color}22`, color: lvl.color }}>{lvl.label}</span>
                    <span className="font-semibold text-white text-sm">{a.title}</span>
                    <span className={`text-[11px] font-semibold ${state === 'No ar' ? 'text-[#4ADE80]' : 'text-[#8E8E93]'}`}>{state}</span>
                  </div>
                  {a.body && <p className="text-xs text-[#B8B8BE] mt-1 line-clamp-2">{a.body}</p>}
                  <p className="text-[11px] text-[#8E8E93] mt-1">
                    {formatDateBR(a.created_at)} · {a.audience === 'all' || !a.audience ? 'Todas as academias' : `${a.audience.length} academia(s): ${a.audience.slice(0, 3).map(nameOf).join(', ')}${a.audience.length > 3 ? '…' : ''}`}
                    {a.expires_at ? ` · até ${formatDateBR(a.expires_at)}` : ''}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button type="button" onClick={() => onSave({ ...a, active: a.active === false })} className="ms-btn-ghost !h-9 !px-3 text-xs">{a.active === false ? 'Publicar' : 'Desligar'}</button>
                  <button type="button" onClick={() => setEditing(a)} className="ms-icon-btn !w-9 !h-9" aria-label={`Editar ${a.title}`}><Pencil className="w-4 h-4" /></button>
                  <button type="button" onClick={() => window.confirm(`Apagar "${a.title}"?`) && onDelete(a.id)} className="ms-icon-btn !w-9 !h-9" aria-label={`Apagar ${a.title}`}><Trash2 className="w-4 h-4" /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && <Editor value={editing} academies={academies} onClose={() => setEditing(null)} onSave={onSave} />}
    </div>
  );
}
