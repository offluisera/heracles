import { describe, it, expect } from 'vitest';
import { fromFirestoreFields } from './publicFirestore';

describe('fromFirestoreFields', () => {
  it('converte os tipos da API REST', () => {
    const out = fromFirestoreFields({
      title: { stringValue: 'Olá' },
      price: { integerValue: '149' },
      rate: { doubleValue: 2.5 },
      on: { booleanValue: true },
      at: { timestampValue: '2026-11-30T00:00:00Z' },
      none: { nullValue: null },
      map: { mapValue: { fields: { a: { integerValue: '1' } } } },
      list: { arrayValue: { values: [{ stringValue: 'x' }, { integerValue: '2' }] } },
      empty: { arrayValue: {} },
    });
    expect(out).toEqual({
      title: 'Olá',
      price: 149,
      rate: 2.5,
      on: true,
      at: '2026-11-30T00:00:00Z',
      none: null,
      map: { a: 1 },
      list: ['x', 2],
      empty: [],
    });
  });

  it('mapa sem campos vira objeto vazio', () => {
    expect(fromFirestoreFields(undefined)).toEqual({});
    expect(fromFirestoreFields({ m: { mapValue: {} } })).toEqual({ m: {} });
  });
});
