// Prospecção ativa: academias da região organizadas por faixa de distância ou cidade,
// divididas entre os sócios com sincronização em tempo real no Firestore.
import { useMemo, useRef, useState } from 'react';
import {
  MessageCircle,
  Copy,
  Upload,
  Download,
  Trash2,
  MapPin,
  Instagram,
  Globe,
  Search,
  UserCheck,
  RotateCcw,
  Plus,
  ChevronDown,
  ChevronRight,
  StickyNote,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  PROSPECT_STATUS,
  statusInfo,
  DEFAULT_TEMPLATES,
  DEFAULT_OFFER,
  TEMPLATE_LABEL,
  renderMessage,
  waLink,
  isMobile,
  normalizeProspect,
  prospectId,
  parseProspectFile,
} from '../../lib/prospecting';
import { formatDateBR } from '../../utils/formatters';
import { useProspects } from './hooks/useProspects';

const controlCls =
  'bg-[#101010] border border-white/10 rounded-xl px-2.5 h-9 text-xs text-white focus:outline-none focus:border-[#CCFF00] transition-colors';
const inputCls = `${controlCls} placeholder:text-[#5f5f66]`;

const DISTANCE_GROUPS = [
  { id: 'near', label: 'Até 50 km', sub: 'Dá para visitar em pessoa', min: 0, max: 50, accent: '#CCFF00' },
  { id: 'mid', label: '51 a 100 km', sub: 'Região próxima · vídeo ou visita', min: 51, max: 100, accent: '#3B82F6' },
  { id: 'far', label: 'Acima de 100 km', sub: 'Demonstração online', min: 101, max: 999999, accent: '#8E8E93' },
];

export default function ProspectingPage({ session }) {
  const { items, settings, loading, error, me, update, markContacted, remove, importMany, add, saveSettings } = useProspects(session);

  // Mensagem compartilhada (recolhida por padrão para dar foco à lista)
  const [tpl, setTpl] = useState('primeiro');
  const [showMsgBox, setShowMsgBox] = useState(false);
  const [editingTpl, setEditingTpl] = useState(false);
  const [draft, setDraft] = useState('');

  // Cadastro manual
  const [adding, setAdding] = useState(false);
  const [newForm, setNewForm] = useState({ nome: '', cidade: '', uf: 'MG', distancia_km: '', telefone: '', instagram: '' });

  // Filtros e organização
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('abertos');
  const [city, setCity] = useState('');
  const [band, setBand] = useState('all'); // 'all' | '50' | '100'
  const [owner, setOwner] = useState('');
  const [onlyWa, setOnlyWa] = useState(false);
  const [hideChains, setHideChains] = useState(true);
  const [groupBy, setGroupBy] = useState('distance'); // 'distance' | 'city' | 'none'
  const [collapsed, setCollapsed] = useState({});
  const [expandedId, setExpandedId] = useState(null);

  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);

  const templates = { ...DEFAULT_TEMPLATES, ...(settings.templates || {}) };
  const offer = settings.oferta || DEFAULT_OFFER;
  const textFor = (p) => renderMessage(templates[tpl], p, { sender: me, offer });

  // Base sem filtro de etapa (para os contadores do funil refletirem o recorte de redes/cidade/busca)
  const baseItems = useMemo(
    () => (hideChains ? items.filter((p) => p.tipo !== 'rede') : items),
    [items, hideChains]
  );

  const cities = useMemo(
    () => [...new Set(items.map((p) => p.cidade).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt')),
    [items]
  );
  const owners = useMemo(
    () => [...new Set(items.map((p) => p.responsavel).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt')),
    [items]
  );

  const statusCounts = useMemo(() => {
    const map = { abertos: 0, todos: baseItems.length };
    for (const s of PROSPECT_STATUS) map[s.id] = 0;
    for (const p of baseItems) {
      const s = p.status || 'novo';
      if (s in map) map[s] += 1;
      if (s !== 'cliente' && s !== 'descartado') map.abertos += 1;
    }
    return map;
  }, [baseItems]);

  const shown = useMemo(() => {
    const maxKm = band === '50' ? 50 : band === '100' ? 100 : 999999;
    const term = q.trim().toLowerCase();
    return baseItems
      .filter((p) => {
        const s = p.status || 'novo';
        if (status === 'abertos' && (s === 'cliente' || s === 'descartado')) return false;
        if (status !== 'abertos' && status !== 'todos' && s !== status) return false;
        if (city && p.cidade !== city) return false;
        if ((p.distancia_km || 0) > maxKm) return false;
        if (owner === '__me' && p.responsavel !== me) return false;
        if (owner === '__none' && p.responsavel) return false;
        if (owner && !owner.startsWith('__') && p.responsavel !== owner) return false;
        if (onlyWa && !waLink(p, 'x')) return false;
        return (
          !term ||
          [p.nome, p.cidade, p.endereco, p.razao_social, p.notas, p.obs, p.telefone]
            .join(' ')
            .toLowerCase()
            .includes(term)
        );
      })
      .sort(
        (a, b) =>
          (a.distancia_km || 0) - (b.distancia_km || 0) ||
          a.cidade.localeCompare(b.cidade, 'pt') ||
          a.nome.localeCompare(b.nome, 'pt')
      );
  }, [baseItems, q, city, status, band, owner, onlyWa, me]);

  const groups = useMemo(() => {
    if (groupBy === 'none') {
      return [{ id: 'all', label: 'Todas as academias', sub: '', accent: '#CCFF00', rows: shown }];
    }
    if (groupBy === 'city') {
      const byCity = new Map();
      for (const p of shown) {
        const key = `${p.cidade}/${p.uf || 'MG'}`;
        if (!byCity.has(key)) byCity.set(key, { id: key, label: key, km: p.distancia_km || 0, accent: (p.distancia_km || 0) <= 50 ? '#CCFF00' : '#8E8E93', rows: [] });
        byCity.get(key).rows.push(p);
      }
      return [...byCity.values()]
        .sort((a, b) => a.km - b.km || a.label.localeCompare(b.label, 'pt'))
        .map((g) => ({ ...g, sub: g.km ? `${g.km} km` : 'mesma cidade' }));
    }
    return DISTANCE_GROUPS.map((g) => ({
      ...g,
      rows: shown.filter((p) => (p.distancia_km || 0) >= g.min && (p.distancia_km || 0) <= g.max),
    })).filter((g) => g.rows.length > 0);
  }, [shown, groupBy]);

  const hasActiveFilters = Boolean(q || city || band !== 'all' || owner || onlyWa || !hideChains || status !== 'abertos');
  const clearFilters = () => {
    setQ('');
    setCity('');
    setBand('all');
    setOwner('');
    setOnlyWa(false);
    setHideChains(true);
    setStatus('abertos');
  };

  const toggleGroup = (id) => setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));

  const flash = (t) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 3500);
  };

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const rows = parseProspectFile(await file.text());
      if (!rows.length) return flash('Nenhuma academia encontrada no arquivo.');
      const r = await importMany(rows);
      flash(`${r.added} academias importadas${r.skipped ? ` · ${r.skipped} já estavam na lista` : ''}.`);
    } catch (err) {
      flash(`Arquivo não reconhecido (${err.message}). Use o .html/.json da pesquisa ou o CSV da lista.`);
    }
  };

  const onAddManual = async (e) => {
    e.preventDefault();
    const norm = normalizeProspect({
      ...newForm,
      whatsapp: newForm.telefone,
      tipo: 'independente',
      confianca: 'alta',
    });
    if (!norm) return flash('Informe nome e cidade.');
    const id = prospectId(norm);
    if (items.some((p) => p.id === id)) return flash('Essa academia já está na lista.');
    await add({ id, ...norm });
    setNewForm({ nome: '', cidade: '', uf: 'MG', distancia_km: '', telefone: '', instagram: '' });
    setAdding(false);
    flash(`${norm.nome} adicionada à lista.`);
  };

  const exportCsv = () => {
    const cols = [
      'nome', 'razao_social', 'cnpj', 'cidade', 'uf', 'distancia_km', 'endereco',
      'telefone', 'whatsapp', 'instagram', 'site', 'tipo', 'confianca',
      'status', 'responsavel', 'contatado_por', 'contatado_em', 'notas',
    ];
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [cols.join(';'), ...shown.map((p) => cols.map((c) => cell(p[c])).join(';'))];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prospeccao-heracles-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copy = async (p) => {
    try {
      await navigator.clipboard.writeText(textFor(p));
      flash(`Mensagem copiada para ${p.nome}.`);
    } catch {
      window.prompt('Copie a mensagem:', textFor(p));
    }
  };

  const startEdit = () => {
    setDraft(templates[tpl]);
    setEditingTpl(true);
    setShowMsgBox(true);
  };
  const saveTemplate = async () => {
    await saveSettings({ templates: { ...(settings.templates || {}), [tpl]: draft } });
    setEditingTpl(false);
    flash('Mensagem salva para os dois sócios.');
  };
  const resetTemplate = async () => {
    const next = { ...(settings.templates || {}) };
    delete next[tpl];
    await saveSettings({ templates: next });
    setDraft(DEFAULT_TEMPLATES[tpl]);
    flash('Mensagem padrão restaurada.');
  };

  if (loading) return <div className="ms-card p-6 text-sm text-[#8E8E93]">Carregando a lista…</div>;

  const pipelineTabs = [
    { id: 'abertos', label: 'Em aberto', count: statusCounts.abertos, tone: '#FFFFFF' },
    ...PROSPECT_STATUS.map((s) => ({ id: s.id, label: s.label, count: statusCounts[s.id] || 0, tone: s.tone })),
    { id: 'todos', label: 'Todos', count: statusCounts.todos, tone: '#B8B8BE' },
  ];

  const myFirstName = String(me).split(' ')[0];

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="ms-card p-3.5 text-xs text-[#FCA5A5] border-[#EF4444]/30">
          {error}
        </div>
      )}

      {/* 1. Pipeline clicável (substitui KPIs estáticos + select de etapa) */}
      <section aria-label="Etapas da prospecção" className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {pipelineTabs.map((tab) => {
          const active = status === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatus(tab.id)}
              aria-pressed={active}
              className={`shrink-0 flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border transition-all text-left ${
                active
                  ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00] shadow-[0_8px_22px_-12px_rgba(204,255,0,0.6)]'
                  : 'bg-[#161616] text-[#B8B8BE] border-white/[0.07] hover:border-white/20 hover:text-white'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: active ? '#101010' : tab.tone }}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold whitespace-nowrap">{tab.label}</span>
              <span
                className={`font-display-heracles text-base leading-none num-tabular ${
                  active ? 'text-[#101010]' : 'text-white'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </section>

      {/* 2. Barra compacta de Mensagem do WhatsApp (expande só quando precisar editar) */}
      <section className="ms-card p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 mr-1">
            <MessageCircle className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-white">Mensagem ativa</span>
          </div>
          <label className="sr-only" htmlFor="pr-tpl">Modelo de mensagem</label>
          <select
            id="pr-tpl"
            value={tpl}
            onChange={(e) => {
              setTpl(e.target.value);
              setEditingTpl(false);
            }}
            className={controlCls}
          >
            {Object.keys(DEFAULT_TEMPLATES).map((k) => (
              <option key={k} value={k}>{TEMPLATE_LABEL[k]}</option>
            ))}
          </select>
          <span className="text-xs text-[#8E8E93] truncate flex-1 min-w-[180px]">
            Assina como <strong className="text-white">{myFirstName}</strong> · oferta: {offer}
          </span>
          <button
            type="button"
            onClick={() => setShowMsgBox((v) => !v)}
            aria-expanded={showMsgBox}
            className="ms-btn-ghost !h-8 !px-3 text-xs"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            {showMsgBox ? 'Recolher' : 'Ver / editar texto'}
          </button>
        </div>

        {showMsgBox && (
          <div className="mt-3 pt-3 border-t border-white/[0.06] space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="pr-offer" className="text-xs text-[#8E8E93]">Oferta ({'{oferta}'}):</label>
              <input
                id="pr-offer"
                defaultValue={offer}
                key={offer}
                onBlur={(e) => e.target.value.trim() !== offer && saveSettings({ oferta: e.target.value.trim() })}
                className={`${inputCls} flex-1 min-w-[240px]`}
              />
              {!editingTpl ? (
                <button type="button" onClick={startEdit} className="ms-btn-ghost !h-9 !px-3 text-xs">
                  Editar texto
                </button>
              ) : (
                <>
                  <button type="button" onClick={saveTemplate} className="ms-btn-primary !h-9 !px-3 text-xs">
                    Salvar
                  </button>
                  <button type="button" onClick={() => setEditingTpl(false)} className="ms-btn-ghost !h-9 !px-3 text-xs">
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={resetTemplate}
                    className="ms-btn-ghost !h-9 !px-3 text-xs"
                    title="Volta ao texto padrão"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Padrão
                  </button>
                </>
              )}
            </div>

            {editingTpl ? (
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={10}
                className="w-full bg-[#101010] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
              />
            ) : (
              <pre className="whitespace-pre-wrap text-xs text-[#B8B8BE] bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 max-h-44 overflow-auto font-sans">
                {renderMessage(templates[tpl], { nome: '{academia}', cidade: '{cidade}' }, { sender: me, offer })}
              </pre>
            )}
            <p className="text-[11px] text-[#8E8E93]">
              Texto e oferta valem para os dois sócios. Envie de 20 a 30 por dia para evitar bloqueio de número novo no WhatsApp.
            </p>
          </div>
        )}
      </section>

      {/* 3. Barra de filtros e ações */}
      <section className="ms-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[210px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#8E8E93] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar academia, cidade, nota…"
              aria-label="Buscar academia"
              className={`${inputCls} pl-8 w-full`}
            />
          </div>

          <select value={city} onChange={(e) => setCity(e.target.value)} className={controlCls} aria-label="Cidade">
            <option value="">Todas as cidades ({cities.length})</option>
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>

          <select value={owner} onChange={(e) => setOwner(e.target.value)} className={controlCls} aria-label="Responsável">
            <option value="">Qualquer responsável</option>
            <option value="__me">Só os meus</option>
            <option value="__none">Sem responsável</option>
            {owners.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>

          <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} className={controlCls} aria-label="Agrupar lista">
            <option value="distance">Agrupar: distância</option>
            <option value="city">Agrupar: cidade</option>
            <option value="none">Lista contínua</option>
          </select>

          <div className="ml-auto flex items-center gap-1.5">
            <input
              ref={fileRef}
              type="file"
              accept=".html,.json,.csv,text/html,text/csv,application/json"
              className="hidden"
              onChange={onImport}
            />
            <button type="button" onClick={() => setAdding((v) => !v)} className="ms-btn-primary !h-9 !px-3.5 text-xs">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Nova
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className="ms-btn-ghost !h-9 !px-3 text-xs">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" /> Importar
            </button>
            <button type="button" onClick={exportCsv} className="ms-btn-ghost !h-9 !px-3 text-xs">
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> CSV
            </button>
          </div>
        </div>

        {/* Linha secundária: chips rápidos + contagem */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.06]">
          {[
            { label: 'Até 50 km', on: band === '50', toggle: () => setBand((b) => (b === '50' ? 'all' : '50')) },
            { label: 'Até 100 km', on: band === '100', toggle: () => setBand((b) => (b === '100' ? 'all' : '100')) },
            { label: 'Só com WhatsApp', on: onlyWa, toggle: () => setOnlyWa((v) => !v) },
            { label: 'Esconder redes', on: hideChains, toggle: () => setHideChains((v) => !v) },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.toggle}
              aria-pressed={chip.on}
              className={`h-7 px-3 rounded-full text-[11px] font-semibold border transition-colors ${
                chip.on
                  ? 'bg-[#CCFF00]/15 text-[#CCFF00] border-[#CCFF00]/40'
                  : 'bg-white/[0.03] text-[#8E8E93] border-white/[0.08] hover:text-white'
              }`}
            >
              {chip.label}
            </button>
          ))}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-7 px-2.5 rounded-full text-[11px] text-[#8E8E93] hover:text-white inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" aria-hidden="true" /> Limpar filtros
            </button>
          )}

          <span className="ml-auto text-xs text-[#8E8E93] num-tabular">
            Mostrando <strong className="text-white">{shown.length}</strong> de {items.length}
          </span>
        </div>

        {/* Formulário inline: nova academia */}
        {adding && (
          <form
            onSubmit={onAddManual}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-2xl bg-white/[0.02] border border-white/[0.08]"
          >
            <input
              required
              value={newForm.nome}
              onChange={(e) => setNewForm({ ...newForm, nome: e.target.value })}
              placeholder="Nome da academia *"
              className={`${inputCls} sm:col-span-3`}
            />
            <input
              required
              value={newForm.cidade}
              onChange={(e) => setNewForm({ ...newForm, cidade: e.target.value })}
              placeholder="Cidade *"
              className={`${inputCls} sm:col-span-2`}
            />
            <input
              value={newForm.uf}
              onChange={(e) => setNewForm({ ...newForm, uf: e.target.value.toUpperCase().slice(0, 2) })}
              placeholder="UF"
              maxLength={2}
              className={`${inputCls} sm:col-span-1`}
            />
            <input
              type="number"
              min="0"
              value={newForm.distancia_km}
              onChange={(e) => setNewForm({ ...newForm, distancia_km: e.target.value })}
              placeholder="km"
              className={`${inputCls} sm:col-span-1`}
            />
            <input
              value={newForm.telefone}
              onChange={(e) => setNewForm({ ...newForm, telefone: e.target.value })}
              placeholder="WhatsApp / Tel"
              className={`${inputCls} sm:col-span-2`}
            />
            <input
              value={newForm.instagram}
              onChange={(e) => setNewForm({ ...newForm, instagram: e.target.value })}
              placeholder="@instagram"
              className={`${inputCls} sm:col-span-2`}
            />
            <button type="submit" className="ms-btn-primary !h-9 !px-3 text-xs sm:col-span-1">
              Salvar
            </button>
          </form>
        )}

        {msg && (
          <p className="text-xs text-[#CCFF00]" role="status">
            {msg}
          </p>
        )}
      </section>

      {/* 4. Lista agrupada */}
      {items.length === 0 ? (
        <div className="ms-card p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-white">Lista de prospecção vazia</p>
          <p className="text-xs text-[#8E8E93]">
            Use <strong className="text-white">Importar</strong> com o arquivo da pesquisa (.html ou .json) ou CSV.
          </p>
        </div>
      ) : shown.length === 0 ? (
        <div className="ms-card p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-white">Nenhuma academia com esses filtros</p>
          <button type="button" onClick={clearFilters} className="ms-btn-ghost !h-8 !px-3 text-xs">
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => {
            const isClosed = Boolean(collapsed[g.id]);
            const waCount = g.rows.filter((p) => Boolean(waLink(p, 'x'))).length;
            return (
              <section key={g.id} className="ms-card overflow-hidden">
                {groupBy !== 'none' && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(g.id)}
                    aria-expanded={!isClosed}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-white/[0.02] hover:bg-white/[0.04] border-b border-white/[0.06] text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-1 h-5 rounded-full shrink-0"
                        style={{ background: g.accent }}
                        aria-hidden="true"
                      />
                      {isClosed ? (
                        <ChevronRight className="w-4 h-4 text-[#8E8E93] shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#8E8E93] shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-sm font-bold text-white truncate">{g.label}</span>
                      {g.sub && <span className="text-xs text-[#8E8E93] hidden sm:inline">· {g.sub}</span>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] text-[#8E8E93] num-tabular">
                      <span className="hidden sm:inline">{waCount} com WhatsApp</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-white font-semibold">
                        {g.rows.length}
                      </span>
                    </div>
                  </button>
                )}

                {!isClosed && (
                  <ul className="divide-y divide-white/[0.06]">
                    {g.rows.map((p) => (
                      <ProspectRow
                        key={p.id}
                        p={p}
                        me={me}
                        link={waLink(p, textFor(p))}
                        expanded={expandedId === p.id}
                        onToggleExpand={() => setExpandedId((cur) => (cur === p.id ? null : p.id))}
                        onWa={() => markContacted(p, tpl)}
                        onCopy={() => copy(p)}
                        update={update}
                        remove={remove}
                      />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ProspectRow({ p, me, link, expanded, onToggleExpand, onWa, onCopy, update, remove }) {
  const st = statusInfo(p.status);
  const maps = `https://www.google.com/maps/search/${encodeURIComponent(`${p.nome} ${p.cidade} ${p.uf}`)}`;
  const cnpjSearch = `https://www.google.com/search?q=${encodeURIComponent(`CNPJ "${p.nome}" ${p.cidade} ${p.uf}`)}`;
  const insta = p.instagram
    ? p.instagram.startsWith('http')
      ? p.instagram
      : `https://instagram.com/${p.instagram.replace('@', '')}`
    : '';
  const hasNotes = Boolean((p.notas || '').trim());
  const hasExtra = Boolean(p.endereco || p.obs || p.razao_social || (p.fontes && p.fontes.length));

  return (
    <li className={`px-4 py-3 transition-colors ${expanded ? 'bg-white/[0.025]' : 'hover:bg-white/[0.015]'}`}>
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        {/* Bloco 1: Distância + Cidade (largura fixa no desktop para alinhamento tabular) */}
        <div className="flex lg:flex-col items-baseline lg:items-start gap-2 lg:gap-0.5 lg:w-36 shrink-0">
          <span className="font-display-heracles text-lg leading-none text-white num-tabular">
            {p.distancia_km ? `${p.distancia_km} km` : 'Local'}
          </span>
          <span className="text-xs text-[#8E8E93] truncate max-w-[180px] lg:max-w-full">
            {p.cidade}/{p.uf}
          </span>
        </div>

        {/* Bloco 2: Identidade, contatos e resumo */}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onToggleExpand}
              className="font-semibold text-white text-sm text-left hover:text-[#CCFF00] transition-colors"
              title="Ver endereço, observações e notas"
            >
              {p.nome}
            </button>
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: `${st.tone}22`, color: st.tone }}
            >
              {st.label}
            </span>
            {p.tipo && p.tipo !== 'independente' && (
              <span className="text-[10px] text-[#8E8E93] border border-white/10 rounded-full px-2 py-0.5">
                {p.tipo}
              </span>
            )}
            {p.confianca === 'baixa' && (
              <span
                className="text-[10px] text-[#F87171] border border-[#F87171]/30 rounded-full px-2 py-0.5"
                title="Fonte fraca: confirme se está ativa"
              >
                conferir
              </span>
            )}
          </div>

          <div className="text-[11px] text-[#8E8E93] flex flex-wrap items-center gap-x-3 gap-y-1">
            {p.telefone && <span className="text-[#B8B8BE] num-tabular">{p.telefone}</span>}
            {insta && (
              <a href={insta} target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-1">
                <Instagram className="w-3 h-3" aria-hidden="true" /> Instagram
              </a>
            )}
            {p.site && (
              <a href={p.site} target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-1">
                <Globe className="w-3 h-3" aria-hidden="true" /> Site
              </a>
            )}
            <a href={maps} target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-1">
              <MapPin className="w-3 h-3" aria-hidden="true" /> Maps
            </a>
            {p.cnpj ? (
              <span className="num-tabular">CNPJ {p.cnpj}</span>
            ) : (
              <a href={cnpjSearch} target="_blank" rel="noreferrer" className="hover:text-white">
                buscar CNPJ
              </a>
            )}
            {p.contatado_em && (
              <span className="text-[#4ADE80]">
                · Chamado por {p.contatado_por || '—'} em {formatDateBR(p.contatado_em)}
                {Number(p.contatos) > 1 ? ` (${p.contatos}x)` : ''}
              </span>
            )}
          </div>

          {!expanded && hasNotes && (
            <p className="text-xs text-[#E5E5EA]/90 truncate max-w-2xl">
              <StickyNote className="w-3 h-3 text-[#CCFF00] inline mr-1 -mt-0.5" aria-hidden="true" />
              {p.notas}
            </p>
          )}
        </div>

        {/* Bloco 3: Ações em linha única limpa */}
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 shrink-0">
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              onClick={onWa}
              className="ms-btn-primary !h-8 !px-3 text-xs !bg-[#25D366] !text-white hover:!bg-[#1ebe57]"
              title={isMobile(p) ? 'Abre o WhatsApp com a mensagem pronta' : 'Telefone fixo: pode não ter WhatsApp'}
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              WhatsApp{isMobile(p) ? '' : ' *'}
            </a>
          ) : (
            <button
              type="button"
              onClick={onCopy}
              className="ms-btn-ghost !h-8 !px-3 text-xs"
              title="Copiar mensagem para Direct do Instagram"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Copiar
            </button>
          )}

          {link && (
            <button
              type="button"
              onClick={onCopy}
              className="ms-icon-btn !w-8 !h-8"
              aria-label={`Copiar mensagem para ${p.nome}`}
              title="Copiar mensagem"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            className={`ms-btn-ghost !h-8 !px-2.5 text-xs ${
              hasNotes || expanded ? '!border-[#CCFF00]/40 !text-[#CCFF00]' : ''
            }`}
            title="Notas e detalhes"
          >
            <StickyNote className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">{hasNotes ? 'Nota' : hasExtra ? 'Detalhes' : 'Nota'}</span>
          </button>

          <label className="sr-only" htmlFor={`st-${p.id}`}>Etapa de {p.nome}</label>
          <select
            id={`st-${p.id}`}
            value={p.status || 'novo'}
            onChange={(e) => update(p.id, { status: e.target.value })}
            className="bg-[#101010] border border-white/10 rounded-xl px-2 h-8 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
          >
            {PROSPECT_STATUS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>

          {p.responsavel ? (
            <button
              type="button"
              onClick={() =>
                p.responsavel !== me &&
                window.confirm(`Passar ${p.nome} de ${p.responsavel} para você?`) &&
                update(p.id, { responsavel: me })
              }
              className="h-8 px-2.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] text-[#E5E5EA] inline-flex items-center gap-1 hover:border-white/20 max-w-[120px] truncate"
              title={`Responsável: ${p.responsavel}`}
            >
              <UserCheck className="w-3 h-3 text-[#CCFF00] shrink-0" aria-hidden="true" />
              <span className="truncate">{String(p.responsavel).split(' ')[0]}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => update(p.id, { responsavel: me })}
              className="ms-btn-ghost !h-8 !px-2.5 text-xs"
              title="Assumir esta academia"
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" /> Pegar
            </button>
          )}

          <button
            type="button"
            onClick={() => window.confirm(`Tirar ${p.nome} da lista?`) && remove(p.id)}
            className="ms-icon-btn !w-8 !h-8 hover:!text-[#F87171]"
            aria-label={`Tirar ${p.nome} da lista`}
            title="Tirar da lista"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Gaveta inline de detalhes e notas (abre sob demanda) */}
      {expanded && (
        <div className="mt-3 pt-3 border-t border-white/[0.06] grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6 space-y-1.5 text-xs text-[#8E8E93]">
            {p.razao_social && (
              <p>
                <span className="text-[#B8B8BE] font-semibold">Razão social:</span> {p.razao_social}
              </p>
            )}
            {p.endereco && (
              <p>
                <span className="text-[#B8B8BE] font-semibold">Endereço:</span> {p.endereco}
              </p>
            )}
            {p.obs && (
              <p>
                <span className="text-[#B8B8BE] font-semibold">Pesquisa:</span> {p.obs}
              </p>
            )}
            {p.fontes && p.fontes.length > 0 && (
              <p className="flex flex-wrap items-center gap-2">
                <span className="text-[#B8B8BE] font-semibold">Fontes:</span>
                {p.fontes.map((u, idx) => (
                  <a key={u} href={u} target="_blank" rel="noreferrer" className="text-[#CCFF00]/80 hover:text-[#CCFF00] underline">
                    Fonte {idx + 1}
                  </a>
                ))}
              </p>
            )}
            {!hasExtra && <p>Sem detalhes adicionais cadastrados.</p>}
          </div>

          <div className="lg:col-span-6">
            <label className="block text-[11px] font-semibold text-[#B8B8BE] mb-1" htmlFor={`nt-${p.id}`}>
              Notas da abordagem (salva ao sair do campo)
            </label>
            <textarea
              id={`nt-${p.id}`}
              defaultValue={p.notas || ''}
              key={p.notas || ''}
              onBlur={(e) => e.target.value !== (p.notas || '') && update(p.id, { notas: e.target.value.slice(0, 1000) })}
              placeholder="Quem atendeu, melhor horário, objeções, data da demo…"
              rows={3}
              className="w-full bg-[#101010] border border-white/10 rounded-xl p-2.5 text-xs text-white placeholder:text-[#5f5f66] focus:outline-none focus:border-[#CCFF00]"
            />
          </div>
        </div>
      )}
    </li>
  );
}
