import { describe, expect, it } from 'vitest';
import { pageMetaFor } from './pageMeta';

describe('pageMetaFor', () => {
  it('indexa só as páginas públicas, com canonical próprio', () => {
    expect(pageMetaFor('/')).toMatchObject({ index: true, canonical: 'https://heraclesfit.com.br/' });
    expect(pageMetaFor('/termos/')).toMatchObject({ index: true, canonical: 'https://heraclesfit.com.br/termos' });
    expect(pageMetaFor('/privacidade').title).toMatch(/privacidade/i);
  });

  it('tira do índice áreas logadas e links de conta', () => {
    for (const p of ['/gym/painel', '/master', '/app', '/login', '/auth/acao', '/demo/aluno']) {
      expect(pageMetaFor(p)).toMatchObject({ index: false, canonical: null });
    }
    expect(pageMetaFor('/apple-x').index).toBe(false);
  });
});
