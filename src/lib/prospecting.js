// Prospecção ativa (Master → Prospecção): lista de academias da região, mensagens prontas de WhatsApp
// e etapas da conversa. Funções puras: a página e os testes usam as mesmas.

export const PROSPECT_STATUS = [
  { id: 'novo', label: 'Novo', tone: '#8E8E93' },
  { id: 'contatado', label: 'Contatado', tone: '#3B82F6' },
  { id: 'respondeu', label: 'Respondeu', tone: '#CCFF00' },
  { id: 'demo', label: 'Demo marcada', tone: '#F59E0B' },
  { id: 'piloto', label: 'Em piloto', tone: '#A855F7' },
  { id: 'cliente', label: 'Cliente', tone: '#22C55E' },
  { id: 'descartado', label: 'Descartado', tone: '#EF4444' },
];
export const statusInfo = (id) => PROSPECT_STATUS.find((s) => s.id === id) || PROSPECT_STATUS[0];

export const DEFAULT_OFFER = 'usar de graça por 60 dias, com a implantação e a migração dos alunos por nossa conta';

export const DEFAULT_TEMPLATES = {
  primeiro: `Oi, pessoal da {academia}! Tudo bem? 👋

Aqui é {nome}, do HERACLES, um sistema de gestão de academia feito aqui no Sul de Minas.

Pergunta rápida: quantos alunos estão treinando aí hoje com a mensalidade atrasada? 😅

O HERACLES resolve isso *sem catraca*:
✅ a ficha de treino fica no celular do aluno e *trava sozinha* quando a mensalidade vence
✅ ele paga no PIX, a recepção confirma com 1 clique e a ficha *libera na hora*
✅ avisa quem sumiu há mais de 10 dias, antes de ele cancelar

Estamos escolhendo poucas academias de {cidade} e região para {oferta}.

Posso te mostrar em 10 minutos, aí na academia ou por vídeo? Dá uma olhada: heraclesfit.com.br`,
  followup: `Oi, pessoal da {academia}! Passando só para minha mensagem não se perder 🙂

Dá para testar o app do aluno agora mesmo, direto no celular: heraclesfit.com.br/demo/aluno
(é a ficha que trava quando vence e libera com o PIX)

Ainda temos vaga para {cidade}: {oferta}.
Qual o melhor dia para eu te mostrar? São 10 minutos.`,
  direct: `Oi, {academia}! Sou {nome}, do HERACLES (aqui do Sul de Minas). Criamos um sistema que trava a ficha de treino de quem está com a mensalidade atrasada e libera na hora com o PIX, sem catraca. Estamos com vagas para {oferta} em {cidade}. Posso te mostrar em 10 min? heraclesfit.com.br`,
};
export const TEMPLATE_LABEL = { primeiro: '1º contato', followup: 'Retorno (3 a 5 dias)', direct: 'Direct do Instagram' };

const firstName = (s) => String(s || '').trim().split(/\s+/)[0] || '';

// troca {academia} {cidade} {nome} {oferta}; sem nome, "Aqui é X, do" vira "Aqui é do"
export function renderMessage(template, prospect, { sender = '', offer = '' } = {}) {
  const nome = firstName(sender);
  let t = String(template || '');
  if (!nome) t = t.replace(/(Aqui é|Sou) \{nome\}, do/g, 'Aqui é do');
  return t
    .replaceAll('{academia}', prospect?.nome || 'sua academia')
    .replaceAll('{cidade}', prospect?.cidade || 'sua cidade')
    .replaceAll('{nome}', nome)
    .replaceAll('{oferta}', String(offer || DEFAULT_OFFER).trim());
}

const digits = (s) => String(s || '').replace(/\D/g, '');

// número para wa.me (com 55) ou '' se não parece telefone brasileiro
export function waNumber(p) {
  let d = digits(p?.whatsapp || p?.telefone);
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  return d.length === 10 || d.length === 11 ? `55${d}` : '';
}
// celular = 11 dígitos começando com 9 depois do DDD (fixo pode não ter WhatsApp)
export const isMobile = (p) => {
  const n = waNumber(p);
  return n.length === 13 && n[4] === '9';
};

export const waLink = (p, text) => {
  const n = waNumber(p);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : '';
};

const slug = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
export const prospectId = (p) => `pr_${slug(`${p.nome}-${p.cidade}-${p.uf}`)}`;

const STR = ['nome', 'cidade', 'uf', 'endereco', 'telefone', 'whatsapp', 'instagram', 'site', 'cnpj', 'razao_social', 'tipo', 'confianca', 'obs'];

// normaliza uma linha vinda do JSON da pesquisa ou do CSV exportado da lista
export function normalizeProspect(raw) {
  const p = {};
  for (const k of STR) p[k] = String(raw?.[k] ?? '').trim().slice(0, k === 'obs' ? 600 : 200);
  p.uf = p.uf.toUpperCase().slice(0, 2);
  p.distancia_km = Math.max(0, Math.round(Number(raw?.distancia_km) || 0));
  const fontes = Array.isArray(raw?.fontes) ? raw.fontes : String(raw?.fontes || '').split(/\s+/);
  p.fontes = fontes.map((u) => String(u).trim()).filter((u) => /^https?:\/\//.test(u)).slice(0, 5);
  if (!p.nome || !p.cidade) return null;
  return p;
}

// CSV com ; ou , e aspas (o "Exportar CSV" da lista HTML)
export function parseCsv(text) {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] || '';
  const sep = (firstLine.match(/;/g) || []).length >= (firstLine.match(/,/g) || []).length ? ';' : ',';
  const rows = [];
  let row = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else cur += c;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  const [head = [], ...body] = rows.filter((r) => r.some((v) => v.trim()));
  const keys = head.map((h) => h.trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ''])));
}

// texto de arquivo (.json da pesquisa, .html da lista ou .csv) -> lista normalizada, sem repetidos
export function parseProspectFile(text) {
  const t = String(text || '').trim();
  let rows;
  if (t.startsWith('[')) {
    rows = JSON.parse(t);
  } else if (/<html|<!doctype/i.test(t.slice(0, 200))) {
    const line = t.split(/\r?\n/).find((l) => /^\s*const\s+DATA\s*=\s*\[/.test(l));
    if (!line) throw new Error('HTML sem lista DATA');
    rows = JSON.parse(line.replace(/^\s*const\s+DATA\s*=\s*/, '').replace(/;\s*$/, ''));
  } else {
    rows = parseCsv(t);
  }
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    const p = normalizeProspect(r);
    if (!p) continue;
    const id = prospectId(p);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, ...p, _contatado: /^s/i.test(String(r?.contatado || '')), _notas: String(r?.notas || '').slice(0, 1000) });
  }
  return out;
}
