// src/pages/master/SitePage.jsx
// Studio CMS: edita os textos e preços que o site institucional realmente usa
// (hero, faixa de promoção, preços dos planos e WhatsApp de contato).
import React, { useEffect, useMemo, useState } from 'react';
import { Save, ExternalLink, CheckCircle2, RotateCcw, Zap } from 'lucide-react';
import { formatBRL } from '../../utils/formatters';
import { DEFAULT_SITE_COPY, resolveSiteCopy } from '../../lib/siteCopy';

const PRICE_DEFAULTS = { price_spartan: 149, price_titan: 249, price_olympus: 399 };

// estado do formulário a partir do que está salvo (textos antigos do seed viram o padrão atual)
const fromCms = (cms = {}) => ({
  ...resolveSiteCopy(cms),
  price_spartan: Number(cms.price_spartan ?? PRICE_DEFAULTS.price_spartan),
  price_titan: Number(cms.price_titan ?? PRICE_DEFAULTS.price_titan),
  price_olympus: Number(cms.price_olympus ?? PRICE_DEFAULTS.price_olympus),
  cta_whatsapp: cms.cta_whatsapp || '',
  legal_company_name: cms.legal_company_name || '',
  legal_document: cms.legal_document || '',
  legal_email: cms.legal_email || '',
  legal_city: cms.legal_city || '',
});

const field =
  'ms-input w-full rounded-xl bg-[#0E0E0E] border border-white/[0.10] px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#CCFF00] focus:ring-4 focus:ring-[#CCFF00]/10 transition';
const label = 'block text-xs font-semibold text-[#B8B8BE] mb-1.5';

function Counter({ value, max }) {
  const n = String(value || '').length;
  return (
    <span className={`text-[11px] num-tabular ${n > max ? 'text-[#F59E0B]' : 'text-[#8E8E93]'}`}>
      {n}/{max}
    </span>
  );
}

export default function SitePage({ cmsSettings = {}, onSaveCms }) {
  const saved = useMemo(() => fromCms(cmsSettings), [cmsSettings]);
  const [form, setForm] = useState(saved);
  const [syncContracts, setSyncContracts] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => setForm(saved), [saved]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const hasChanges = JSON.stringify(form) !== JSON.stringify(saved);
  const pricesChanged =
    form.price_spartan !== saved.price_spartan ||
    form.price_titan !== saved.price_titan ||
    form.price_olympus !== saved.price_olympus;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!hasChanges) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await onSaveCms(
        { ...form, cta_whatsapp: form.cta_whatsapp.replace(/\D/g, '') },
        pricesChanged && syncContracts
      );
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* ===== Edição ===== */}
      <div className="xl:col-span-7 space-y-6">
        <section className="ms-card p-6 space-y-5" aria-labelledby="cms-hero">
          <header className="flex items-start justify-between gap-4">
            <div>
              <h2 id="cms-hero" className="text-base font-bold text-white">
                Topo do site
              </h2>
              <p className="text-xs text-[#8E8E93] mt-0.5">Selo, título e texto da primeira tela.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((f) => ({ ...f, ...DEFAULT_SITE_COPY }))
              }
              className="ms-btn-ghost text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Voltar ao texto padrão
            </button>
          </header>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="cms-badge" className={label}>Selo acima do título</label>
              <Counter value={form.hero_badge} max={40} />
            </div>
            <input id="cms-badge" className={field} value={form.hero_badge} onChange={(e) => set('hero_badge', e.target.value)} />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="cms-title" className={label}>Título</label>
              <Counter value={form.hero_title} max={60} />
            </div>
            <textarea id="cms-title" rows={2} className={field} value={form.hero_title} onChange={(e) => set('hero_title', e.target.value)} />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="cms-sub" className={label}>Texto abaixo do título</label>
              <Counter value={form.hero_subtitle} max={180} />
            </div>
            <textarea id="cms-sub" rows={3} className={field} value={form.hero_subtitle} onChange={(e) => set('hero_subtitle', e.target.value)} />
          </div>
        </section>

        <section className="ms-card p-6 space-y-4" aria-labelledby="cms-banner">
          <header className="flex items-center justify-between gap-4">
            <div>
              <h2 id="cms-banner" className="text-base font-bold text-white">
                Faixa de promoção
              </h2>
              <p className="text-xs text-[#8E8E93] mt-0.5">Faixa verde no topo da página.</p>
            </div>
            <label className="ms-switch">
              <input
                type="checkbox"
                checked={form.promo_banner_active}
                onChange={(e) => set('promo_banner_active', e.target.checked)}
              />
              <span aria-hidden="true" />
              <span className="text-xs text-white">{form.promo_banner_active ? 'Ligada' : 'Desligada'}</span>
            </label>
          </header>
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="cms-promo" className={label}>Texto da faixa</label>
              <Counter value={form.promo_banner_text} max={110} />
            </div>
            <input
              id="cms-promo"
              className={field}
              value={form.promo_banner_text}
              disabled={!form.promo_banner_active}
              onChange={(e) => set('promo_banner_text', e.target.value)}
            />
          </div>
        </section>

        <section className="ms-card p-6 space-y-4" aria-labelledby="cms-prices">
          <header>
            <h2 id="cms-prices" className="text-base font-bold text-white">
              Preços dos planos
            </h2>
            <p className="text-xs text-[#8E8E93] mt-0.5">Valor mensal por unidade mostrado em Planos e na calculadora.</p>
          </header>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              ['price_spartan', 'Spartan'],
              ['price_titan', 'Titan'],
              ['price_olympus', 'Olympus'],
            ].map(([key, name]) => (
              <div key={key}>
                <label htmlFor={`cms-${key}`} className={label}>{name}</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8E8E93]">R$</span>
                  <input
                    id={`cms-${key}`}
                    type="number"
                    min="0"
                    step="1"
                    inputMode="decimal"
                    className={`${field} pl-10 num-tabular`}
                    value={form[key]}
                    onChange={(e) => set(key, Number(e.target.value))}
                  />
                </div>
              </div>
            ))}
          </div>
          {pricesChanged && (
            <label className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/[0.06] p-3 text-xs text-[#FCD34D] cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 accent-[#CCFF00]"
                checked={syncContracts}
                onChange={(e) => setSyncContracts(e.target.checked)}
              />
              <span>
                Aplicar o novo preço também nas academias que já estão nesses planos.
                <span className="block text-[#8E8E93] mt-0.5">Desmarcado, só novos contratos usam o novo valor.</span>
              </span>
            </label>
          )}
        </section>

        <section className="ms-card p-6 space-y-3" aria-labelledby="cms-contact">
          <h2 id="cms-contact" className="text-base font-bold text-white">
            WhatsApp de vendas
          </h2>
          <div>
            <label htmlFor="cms-wa" className={label}>Número com DDD (recebe os pedidos de demonstração)</label>
            <input
              id="cms-wa"
              className={`${field} num-tabular`}
              inputMode="tel"
              placeholder="5511999999999"
              value={form.cta_whatsapp}
              onChange={(e) => set('cta_whatsapp', e.target.value)}
            />
          </div>
        </section>

        <section className="ms-card p-6 space-y-4" aria-labelledby="cms-legal">
          <header>
            <h2 id="cms-legal" className="text-base font-bold text-white">
              Dados legais (LGPD)
            </h2>
            <p className="text-xs text-[#8E8E93] mt-0.5">
              Aparecem nos{' '}
              <a href="/termos" target="_blank" rel="noreferrer" className="underline hover:text-white">Termos de uso</a> e na{' '}
              <a href="/privacidade" target="_blank" rel="noreferrer" className="underline hover:text-white">Política de privacidade</a>.
            </p>
          </header>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['legal_company_name', 'Razão social', 'Ex.: Heracles Tecnologia Ltda'],
              ['legal_document', 'CNPJ', '00.000.000/0001-00'],
              ['legal_email', 'E-mail de privacidade (encarregado)', 'privacidade@suaempresa.com.br'],
              ['legal_city', 'Cidade/UF da sede (foro)', 'São Paulo/SP'],
            ].map(([key, text, ph]) => (
              <div key={key}>
                <label htmlFor={`cms-${key}`} className={label}>{text}</label>
                <input id={`cms-${key}`} className={field} placeholder={ph} value={form[key]} onChange={(e) => set(key, e.target.value)} />
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ===== Prévia + publicar ===== */}
      <aside className="xl:col-span-5 xl:sticky xl:top-24 space-y-4">
        <div className="ms-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#B8B8BE]">Prévia</span>
            <a href="/" target="_blank" rel="noreferrer" className="ms-btn-ghost text-xs">
              Abrir site <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="rounded-2xl overflow-hidden border border-white/[0.06] bg-[#101010]">
            {form.promo_banner_active && (
              <div className="bg-[#CCFF00] px-3 py-2 text-[10px] font-extrabold uppercase text-[#101010] flex items-center justify-center gap-1.5 text-center">
                <Zap className="w-3 h-3 shrink-0 text-[#F97316] fill-[#F97316]" aria-hidden="true" />
                <span className="line-clamp-2">{form.promo_banner_text}</span>
              </div>
            )}
            <div className="p-5 space-y-3">
              <span className="inline-flex rounded-full border border-white/10 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#CCFF00]">
                {form.hero_badge || '—'}
              </span>
              <p className="font-display-heracles uppercase text-white text-3xl leading-[0.92]">
                {form.hero_title || '—'}
              </p>
              <p className="text-xs text-[#B8B8BE] leading-relaxed">{form.hero_subtitle}</p>
              <div className="grid grid-cols-3 gap-2 pt-2">
                {[
                  ['Spartan', form.price_spartan],
                  ['Titan', form.price_titan],
                  ['Olympus', form.price_olympus],
                ].map(([n, v]) => (
                  <div key={n} className="rounded-xl border border-white/[0.06] bg-[#161616] p-2.5">
                    <span className="block text-[10px] text-[#8E8E93]">{n}</span>
                    <span className="block text-sm font-bold text-white num-tabular">{formatBRL(v || 0)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="ms-card p-4 flex items-center justify-between gap-3">
          <span className="text-xs text-[#8E8E93]" role="status">
            {saveSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-[#22C55E]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Publicado no site.
              </span>
            ) : hasChanges ? (
              'Alterações não publicadas.'
            ) : (
              'Tudo publicado.'
            )}
          </span>
          <div className="flex items-center gap-2">
            {hasChanges && (
              <button type="button" onClick={() => setForm(saved)} className="ms-btn-ghost text-xs">
                Descartar
              </button>
            )}
            <button type="submit" disabled={!hasChanges || isSaving} className="ms-btn-primary">
              <Save className="w-4 h-4" aria-hidden="true" />
              {isSaving ? 'Publicando…' : 'Publicar'}
            </button>
          </div>
        </div>
      </aside>
    </form>
  );
}
