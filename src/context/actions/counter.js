// Balcão e cupons: produtos, vendas com baixa de estoque e cupons de desconto.
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import { doc, increment } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { REAL_AUTH } from '../../lib/realAuth';
import { getTodayISO, formatBRL } from '../../utils/formatters';
import { normalizeCouponCode } from '../../utils/growth';
import { newId } from '../../utils/ids';
import { lineTotal, money } from '../../utils/money';

export function createCounterActions(c) {
  const { store, setStore, session, showToast, syncFailed, commitInChunks, saveAcademyDoc, deleteAcademyDoc, staffOnly } = c;

  // ---------- Balcão ----------
  const PRODUCT_CATEGORIES = ['drink', 'food', 'supplement', 'day_pass', 'other'];
  const saveProduct = async (p) => {
    const aid = staffOnly();
    const item = {
      id: p.id || newId('prd'),
      academy_id: aid,
      name: String(p.name || '').trim().slice(0, 50) || 'Produto',
      price: Math.max(0, Number(p.price) || 0),
      category: PRODUCT_CATEGORIES.includes(p.category) ? p.category : 'other',
      stock: p.stock === '' || p.stock === null || p.stock === undefined ? null : Math.max(0, Math.floor(Number(p.stock))),
      active: p.active !== false,
    };
    await saveAcademyDoc('products', item);
    showToast(`${item.name} salvo.`);
    return item;
  };
  const deleteProduct = async (productId) => {
    staffOnly();
    const p = (store?.products || []).find((x) => x.id === productId);
    if (p) await deleteAcademyDoc('products', p);
  };
  // venda: entra no caixa como recebimento (sem aluno) e baixa o estoque
  const registerSale = async ({ items = [], payment_method = 'pix', buyer_name = '' }) => {
    const aid = staffOnly();
    const lines = items.filter((i) => Number(i.qty) > 0);
    if (lines.length === 0) throw new Error('Carrinho vazio.');
    const products = store?.products || [];
    for (const l of lines) {
      const p = products.find((x) => x.id === l.product_id);
      if (p && p.stock !== null && p.stock !== undefined && Number(l.qty) > Number(p.stock)) {
        throw new Error(`Estoque insuficiente de ${p.name} (${p.stock}).`);
      }
    }
    const total = lineTotal(lines);
    const today = getTodayISO();
    const summary = lines.map((l) => `${l.qty}x ${l.name}`).join(', ');
    const payment = {
      id: newId('pay'),
      academy_id: aid,
      kind: 'sale',
      student_id: null,
      student_name: buyer_name ? String(buyer_name).slice(0, 60) : 'Venda Balcão',
      description: `Balcão: ${summary}`.slice(0, 200),
      items: lines.map((l) => ({ product_id: l.product_id, name: l.name, price: money(l.price), qty: Number(l.qty) })),
      amount: total,
      reference_due_date: today,
      month_key: today.slice(0, 7),
      payment_method,
      paid_at: new Date().toISOString(),
      by: session.name || '',
    };
    const stockUpdates = lines
      .map((l) => ({ l, p: products.find((x) => x.id === l.product_id) }))
      .filter(({ p }) => p && p.stock !== null && p.stock !== undefined)
      .map(({ l, p }) => ({ ...p, stock: Number(p.stock) - Number(l.qty) }));
    setStore((prev) => ({
      ...prev,
      payments: [payment, ...(prev.payments || [])],
      products: (prev.products || []).map((p) => stockUpdates.find((u) => u.id === p.id) || p),
    }));
    if (REAL_AUTH && db) {
      await commitInChunks([
        (b) => b.set(doc(db, 'academies', aid, 'payments', payment.id), payment),
        ...stockUpdates.map((u) => (b) => b.update(doc(db, 'academies', aid, 'products', u.id), { stock: increment(-Number(lines.find((l) => l.product_id === u.id).qty)) })),
      ]).catch(syncFailed);
    }
    showToast(`Venda de ${formatBRL(total)} registrada no caixa.`);
    return payment;
  };

  // ---------- Cupons ----------
  const saveCoupon = async (c) => {
    const aid = staffOnly();
    const code = normalizeCouponCode(c.code);
    if (code.length < 3) throw new Error('O código precisa ter pelo menos 3 letras ou números.');
    if ((store?.coupons || []).some((x) => x.id !== c.id && normalizeCouponCode(x.code) === code)) throw new Error('Já existe um cupom com esse código.');
    const item = {
      id: c.id || newId('cpn'),
      academy_id: aid,
      code,
      kind: c.kind === 'amount' ? 'amount' : 'percent',
      value: Math.max(0, Number(c.value) || 0),
      max_uses: Math.max(0, Math.floor(Number(c.max_uses) || 0)),
      uses: Number(c.uses || 0),
      expires_at: c.expires_at || null,
      active: c.active !== false,
    };
    if (item.kind === 'percent' && item.value > 100) throw new Error('Desconto em % vai até 100.');
    await saveAcademyDoc('coupons', item);
    showToast(`Cupom ${item.code} salvo.`);
    return item;
  };
  const deleteCoupon = async (couponId) => {
    staffOnly();
    const c = (store?.coupons || []).find((x) => x.id === couponId);
    if (c) await deleteAcademyDoc('coupons', c);
  };

  return {
    PRODUCT_CATEGORIES,
    saveProduct,
    deleteProduct,
    registerSale,
    saveCoupon,
    deleteCoupon,
  };
}
