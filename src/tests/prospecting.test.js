import { describe, it, expect } from 'vitest';
import {
  DEFAULT_TEMPLATES,
  renderMessage,
  waNumber,
  isMobile,
  waLink,
  prospectId,
  normalizeProspect,
  parseCsv,
  parseProspectFile,
} from '../lib/prospecting';

describe('Prospecção ativa', () => {
  it('renderiza mensagem com primeiro nome, academia, cidade e oferta', () => {
    const out = renderMessage(DEFAULT_TEMPLATES.primeiro, { nome: 'Iron Fit', cidade: 'Poços de Caldas' }, { sender: 'Luis Silva', offer: '90 dias grátis' });
    expect(out).toContain('Iron Fit');
    expect(out).toContain('Poços de Caldas');
    expect(out).toContain('Aqui é Luis, do HERACLES');
    expect(out).toContain('90 dias grátis');
  });

  it('remove {nome} sem deixar vírgula solta quando remetente está vazio', () => {
    const out = renderMessage('Aqui é {nome}, do HERACLES para {academia}.', { nome: 'Força' }, { sender: '' });
    expect(out).toBe('Aqui é do HERACLES para Força.');
  });

  it('normaliza telefone brasileiro para wa.me e diferencia celular de fixo', () => {
    expect(waNumber({ whatsapp: '(35) 99820-0018' })).toBe('5535998200018');
    expect(waNumber({ telefone: '+55 (35) 3712-0280' })).toBe('553537120280');
    expect(waNumber({ telefone: '123' })).toBe('');
    expect(isMobile({ whatsapp: '(35) 99820-0018' })).toBe(true);
    expect(isMobile({ telefone: '(35) 3712-0280' })).toBe(false);
    expect(waLink({ whatsapp: '(35) 99820-0018' }, 'Oi!')).toBe('https://wa.me/5535998200018?text=Oi!');
    expect(waLink({ telefone: '' }, 'Oi!')).toBe('');
  });

  it('gera id determinístico sem acentos e normaliza campos', () => {
    const p = normalizeProspect({ nome: ' Academia Fênix ', cidade: 'Poços de Caldas', uf: 'mg', distancia_km: '20.4', fontes: ['https://a.com', 'javascript:alert(1)'] });
    expect(p).toMatchObject({ nome: 'Academia Fênix', cidade: 'Poços de Caldas', uf: 'MG', distancia_km: 20, fontes: ['https://a.com'] });
    expect(prospectId(p)).toBe('pr_academia-fenix-pocos-de-caldas-mg');
    expect(normalizeProspect({ nome: 'Sem cidade' })).toBeNull();
  });

  it('lê CSV com ponto e vírgula, aspas escapadas e BOM', () => {
    const csv = '\uFEFFnome;cidade;uf;notas;contatado\n"Força ""Pro""";Machado;MG;"Linha 1\nLinha 2";sim\n';
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].nome).toBe('Força "Pro"');
    expect(rows[0].notas).toBe('Linha 1\nLinha 2');
  });

  it('importa JSON, CSV e HTML com const DATA removendo duplicados', () => {
    const json = JSON.stringify([
      { nome: 'Alfa', cidade: 'Caldas', uf: 'MG', distancia_km: 21 },
      { nome: 'Alfa', cidade: 'Caldas', uf: 'MG', distancia_km: 21 },
    ]);
    expect(parseProspectFile(json)).toHaveLength(1);

    const html = '<!DOCTYPE html><html><body><script>\nconst DATA = [{"nome":"Beta","cidade":"Botelhos","uf":"MG","distancia_km":10}];\n</script></body></html>';
    const fromHtml = parseProspectFile(html);
    expect(fromHtml).toHaveLength(1);
    expect(fromHtml[0]).toMatchObject({ id: 'pr_beta-botelhos-mg', nome: 'Beta', cidade: 'Botelhos', uf: 'MG', distancia_km: 10 });

    const csv = 'nome;cidade;uf;contatado;notas\nGama;Campestre;MG;sim;Falar com dono\n';
    const fromCsv = parseProspectFile(csv);
    expect(fromCsv).toHaveLength(1);
    expect(fromCsv[0]).toMatchObject({ id: 'pr_gama-campestre-mg', _contatado: true, _notas: 'Falar com dono' });
  });
});
