// Balcão: água, suplemento, diária… vende em 2 cliques e entra direto no caixa (Caixa & DRE e Relatórios)
import { useMemo, useState } from 'react';
import { Plus, Minus, Trash2, Pencil, ShoppingCart, X, Package } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { formatBRL, getTodayISO } from '../../utils/formatters';
import { addMoney, lineTotal } from '../../utils/money';

export const PRODUCT_CATEGORY_LABEL = { drink: 'Bebidas', food: 'Lanches', supplement: 'Suplementos', day_pass: 'Diárias e avulsos', other: 'Outros' };
const METHODS = [
  ['pix', 'PIX'],
  ['dinheiro', 'Dinheiro'],
  ['cartao', 'Cartão'],
];

function ProductModal({ value, onClose, onSave, onDelete }) {
  const [form, setForm] = useState({ name: '', price: '', category: 'drink', active: true, ...value, stock: value?.stock ?? '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const input = 'w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]';
  const submit = async (e) => {
    e.preventDefault();
    if (!String(form.name).trim()) return setError('Dê um nome ao produto.');
    if (!(Number(form.price) > 0)) return setError('Informe o preço.');
    setBusy(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="prd-title">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-[#161616] border border-white/10 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="prd-title" className="text-base font-extrabold text-white">{value?.id ? 'Editar produto' : 'Novo produto'}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded-lg text-[var(--g-mut)] hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <label className="block space-y-1 text-[11px] font-bold text-white">Nome<input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={50} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1 text-[11px] font-bold text-white">Preço (R$)<input type="number" step="0.01" min="0" className={input} value={form.price} onChange={(e) => set('price', e.target.value)} /></label>
          <label className="block space-y-1 text-[11px] font-bold text-white">Estoque<input type="number" min="0" className={input} value={form.stock} placeholder="sem controle" onChange={(e) => set('stock', e.target.value)} /></label>
        </div>
        <label className="block space-y-1 text-[11px] font-bold text-white">
          Tipo
          <select className={input} value={form.category} onChange={(e) => set('category', e.target.value)}>
            {Object.entries(PRODUCT_CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-xs text-white">
          <input type="checkbox" className="accent-[#CCFF00]" checked={form.active !== false} onChange={(e) => set('active', e.target.checked)} /> À venda
        </label>
        {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}
        <div className="flex gap-2">
          {value?.id && (
            <button type="button" onClick={() => window.confirm(`Apagar ${value.name}? As vendas antigas continuam no caixa.`) && onDelete(value.id).then(onClose)} className="px-3 py-2.5 rounded-xl text-[#EF4444] hover:bg-[#EF4444]/10" aria-label="Apagar produto">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold">Cancelar</button>
          <button type="submit" disabled={busy} className="flex-1 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold disabled:opacity-50">{busy ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  );
}

export default function CounterPage() {
  const { store, saveProduct, deleteProduct, registerSale, showToast } = useHeracles();
  const metrics = useGymMetrics();
  const aid = metrics.academy?.id;
  const products = (store?.products || []).filter((p) => p.academy_id === aid);
  const [cart, setCart] = useState({}); // id -> qty
  const [method, setMethod] = useState('pix');
  const [buyer, setBuyer] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);

  const byId = Object.fromEntries(products.map((p) => [p.id, p]));
  const lines = Object.entries(cart)
    .filter(([id, q]) => q > 0 && byId[id])
    .map(([id, q]) => ({ product_id: id, name: byId[id].name, price: Number(byId[id].price), qty: q }));
  const total = lineTotal(lines);

  const add = (p, d) => {
    setCart((c) => {
      const next = Math.max(0, (c[p.id] || 0) + d);
      if (p.stock !== null && p.stock !== undefined && next > Number(p.stock)) {
        showToast(`Só tem ${p.stock} de ${p.name} no estoque.`, 'error');
        return c;
      }
      return { ...c, [p.id]: next };
    });
  };

  const finish = async () => {
    setBusy(true);
    try {
      await registerSale({ items: lines, payment_method: method, buyer_name: buyer.trim() });
      setCart({});
      setBuyer('');
    } catch (err) {
      showToast(err?.message || 'Não foi possível registrar.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const today = getTodayISO();
  const salesToday = useMemo(
    () => (store?.payments || []).filter((p) => p.academy_id === aid && p.kind === 'sale' && String(p.paid_at).slice(0, 10) === today),
    [store?.payments, aid, today]
  );
  const groups = Object.keys(PRODUCT_CATEGORY_LABEL).filter((k) => products.some((p) => p.category === k));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Balcão</h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            Hoje: {salesToday.length} {salesToday.length === 1 ? 'venda' : 'vendas'} · <strong className="text-white">{formatBRL(salesToday.reduce(addMoney('amount'), 0))}</strong>. Entra no Caixa e nos Relatórios.
          </p>
        </div>
        <button type="button" onClick={() => setEditing({})} className="self-start px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Produto
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 items-start">
        <div className="space-y-5">
          {products.length === 0 && (
            <div className="rounded-3xl bg-[#161616] border border-white/[0.08] p-10 text-center space-y-2">
              <Package className="w-8 h-8 text-[var(--g-mut)] mx-auto" />
              <p className="text-sm font-bold text-white">Nenhum produto ainda</p>
              <p className="text-xs text-[var(--g-mut)]">Cadastre água, isotônico, suplemento ou a diária para vender aqui.</p>
            </div>
          )}
          {groups.map((g) => (
            <section key={g} className="space-y-2">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">{PRODUCT_CATEGORY_LABEL[g]}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {products
                  .filter((p) => p.category === g)
                  .map((p) => {
                    const q = cart[p.id] || 0;
                    const out = p.stock !== null && p.stock !== undefined && Number(p.stock) <= 0;
                    const off = p.active === false;
                    return (
                      <div key={p.id} className={`rounded-2xl border p-3 space-y-2 ${q ? 'border-[#CCFF00]/60 bg-[#CCFF00]/[0.05]' : 'border-white/[0.08] bg-[#161616]'} ${out || off ? 'opacity-50' : ''}`}>
                        <div className="flex items-start justify-between gap-1">
                          <button type="button" disabled={out || off} onClick={() => add(p, 1)} className="text-left min-w-0">
                            <div className="text-xs font-bold text-white leading-tight">{p.name}</div>
                            <div className="text-sm font-extrabold text-[#CCFF00] num-tabular">{formatBRL(p.price)}</div>
                          </button>
                          <button type="button" onClick={() => setEditing(p)} aria-label={`Editar ${p.name}`} className="p-1 text-[var(--g-mut)] hover:text-white shrink-0"><Pencil className="w-3.5 h-3.5" /></button>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[var(--g-mut)]">
                          <span>{off ? 'Fora de venda' : out ? 'Sem estoque' : p.stock === null || p.stock === undefined ? '' : `${p.stock} em estoque`}</span>
                          {q > 0 && (
                            <span className="flex items-center gap-1">
                              <button type="button" onClick={() => add(p, -1)} aria-label="Menos" className="w-6 h-6 rounded-lg bg-white/10 grid place-items-center text-white"><Minus className="w-3 h-3" /></button>
                              <span className="w-5 text-center font-bold text-white num-tabular">{q}</span>
                              <button type="button" onClick={() => add(p, 1)} aria-label="Mais" className="w-6 h-6 rounded-lg bg-white/10 grid place-items-center text-white"><Plus className="w-3 h-3" /></button>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          ))}
        </div>

        <aside className="rounded-3xl bg-[#161616] border border-white/[0.08] p-4 space-y-3 lg:sticky lg:top-4">
          <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2"><ShoppingCart className="w-4 h-4 text-[#CCFF00]" /> Venda</h2>
          {lines.length === 0 ? (
            <p className="text-xs text-[var(--g-mut)]">Toque nos produtos para adicionar.</p>
          ) : (
            <ul className="divide-y divide-white/[0.06] text-xs">
              {lines.map((l) => (
                <li key={l.product_id} className="py-1.5 flex justify-between gap-2">
                  <span className="text-white">{l.qty}x {l.name}</span>
                  <span className="num-tabular text-white">{formatBRL(l.price * l.qty)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-baseline justify-between border-t border-white/[0.08] pt-2">
            <span className="text-xs text-[var(--g-mut)]">Total</span>
            <span className="text-2xl font-extrabold text-white num-tabular">{formatBRL(total)}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Forma de pagamento">
            {METHODS.map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={method === id} onClick={() => setMethod(id)} className={`py-2 rounded-xl text-xs font-bold border ${method === id ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]' : 'border-white/10 text-[var(--g-mut)] hover:text-white'}`}>
                {label}
              </button>
            ))}
          </div>
          <input value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder="Nome do cliente (opcional)" maxLength={60} className="w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]" />
          <button type="button" disabled={busy || lines.length === 0} onClick={finish} className="w-full py-3 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider disabled:opacity-40">
            {busy ? 'Registrando…' : `Receber ${formatBRL(total)}`}
          </button>
          {lines.length > 0 && <button type="button" onClick={() => setCart({})} className="w-full text-[11px] text-[var(--g-mut)] hover:text-white">Limpar</button>}
        </aside>
      </div>

      {editing && <ProductModal value={editing} onClose={() => setEditing(null)} onSave={saveProduct} onDelete={deleteProduct} />}
    </div>
  );
}
