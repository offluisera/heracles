// Dinheiro sem erro de ponto flutuante: as contas são feitas em centavos (inteiros).
// Os valores continuam salvos em reais (ex.: 149.9) para não quebrar os dados que já existem.
export const toCents = (v) => Math.round(Number(v || 0) * 100);
export const fromCents = (c) => Math.round(c) / 100;

// arredonda para 2 casas (use ao gravar um valor digitado)
export const money = (v) => fromCents(toCents(v));

// redutor para somar um campo: lista.reduce(addMoney('amount'), 0)
export const addMoney = (field) => (acc, item) => fromCents(toCents(acc) + toCents(item?.[field]));

export const sumMoney = (list, field) => (list || []).reduce(addMoney(field), 0);

// valor × quantidade, somado em centavos
export const lineTotal = (lines) => fromCents((lines || []).reduce((c, l) => c + toCents(l.price) * Number(l.qty || 0), 0));
