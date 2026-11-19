import { describe, it, expect } from 'vitest';
import { crc16, isValidCPF, normalizePixKey, buildPixPayload, studentPixCode } from '../utils/pix';

describe('PIX copia e cola', () => {
  it('CRC16 confere com o exemplo oficial do Banco Central', () => {
    const payload =
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304';
    expect(crc16(payload)).toBe('1D3D');
  });

  it('o código gerado termina com o CRC certo e leva o valor', () => {
    const code = buildPixPayload({ key: 'financeiro@academia.com.br', name: 'Academia Ferro', city: 'São Paulo', amount: 149.9, txid: 'ABC123' });
    const body = code.slice(0, -4);
    expect(body.endsWith('6304')).toBe(true);
    expect(code.slice(-4)).toBe(crc16(body));
    expect(code).toContain('5406149.90');
    expect(code).toContain('ACADEMIA FERRO');
    expect(code).toContain('SAO PAULO');
  });

  it('recusa chave inválida', () => {
    expect(() => buildPixPayload({ key: 'xyz', name: 'A', city: 'B', amount: 10 })).toThrow('Chave PIX inválida');
  });

  it('reconhece o tipo de chave', () => {
    expect(normalizePixKey('Financeiro@Academia.com').type).toBe('email');
    expect(normalizePixKey('529.982.247-25')).toEqual({ key: '52998224725', type: 'cpf' });
    expect(normalizePixKey('12.345.678/0001-90')).toEqual({ key: '12345678000190', type: 'cnpj' });
    expect(normalizePixKey('(11) 98765-4321')).toEqual({ key: '+5511987654321', type: 'telefone' });
    expect(normalizePixKey('123e4567-e89b-12d3-a456-426614174000').type).toBe('aleatoria');
  });

  it('valida CPF', () => {
    expect(isValidCPF('52998224725')).toBe(true);
    expect(isValidCPF('52998224724')).toBe(false);
    expect(isValidCPF('11111111111')).toBe(false);
  });

  it('PIX do aluno desconta o crédito pendente', () => {
    const academy = { pix_key: 'pix@academia.com', pix_name: 'Academia', pix_city: 'Recife' };
    const code = studentPixCode(academy, { id: 'stu_1', plan_price: 149.9, next_discount: 20, due_date: '2026-12-01', plan_name: 'Mensal' });
    expect(code).toContain('5406129.90');
    expect(studentPixCode({}, { id: 'x', plan_price: 10 })).toBeNull();
  });
});
