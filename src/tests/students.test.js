import { describe, it, expect } from 'vitest';
import { parseTable, validateRows, parseDateBR, missingRequiredColumns } from '../utils/studentImport';
import { upcomingSessions } from '../utils/classSchedule';
import { rankingFor, shortName } from '../lib/ranking';

const plans = [
  { id: 'p1', name: 'Mensal Iron', price: 149.9, duration_days: 30 },
  { id: 'p2', name: 'Trimestral Titan', price: 389.7, duration_days: 90 },
];

describe('importar planilha', () => {
  it('descobre o separador (; , tab)', () => {
    expect(parseTable('nome;cpf\nAna;1').headers).toEqual(['nome', 'cpf']);
    expect(parseTable('nome,cpf\nAna,1').sep).toBe(',');
    expect(parseTable('nome\tcpf\nAna\t1').sep).toBe('\t');
  });
  it('entende datas brasileiras e recusa data impossível', () => {
    expect(parseDateBR('10/12/2026')).toBe('2026-12-10');
    expect(parseDateBR('10/12/26')).toBe('2026-12-10');
    expect(parseDateBR('2026-12-10')).toBe('2026-12-10');
    expect(parseDateBR('31/02/2026')).toBeNull();
  });
  it('exige nome e cpf', () => {
    expect(missingRequiredColumns(['nome', 'telefone'])).toEqual(['cpf']);
  });
  it('classifica cada linha', () => {
    const table = parseTable(
      [
        'nome;cpf;telefone;plano;vencimento',
        'Ana Clara;529.982.247-25;11987654321;Mensal Iron;10/12/2026',
        'Bruno;111.444.777-35;11912345678;Plano X;10/12/2026',
        'Curto;123;11900000000;Mensal;10/12/2026',
        'Repetida;529.982.247-25;11911111111;Mensal;10/12/2026',
        'Ja Existe;390.533.447-05;11911111111;Mensal;10/12/2026',
      ].join('\n')
    );
    const rows = validateRows(table, { plans, existing: [{ cpf: '39053344705', name: 'Carla', active: true }] });
    expect(rows.map((r) => r.status)).toEqual(['ok', 'warn', 'error', 'skip', 'skip']);
    expect(rows[1].data.plan_id).toBe('p1'); // plano desconhecido cai no padrão
  });
});

describe('aulas', () => {
  it('gera as aulas da semana e conta vagas', () => {
    const classes = [{ id: 'c1', name: 'Spinning', weekday: 1, start: '19:00', capacity: 2, active: true }];
    const bookings = [{ class_id: 'c1', date: '2026-11-23', student_id: 's1' }];
    const list = upcomingSessions(classes, bookings, 7, '2026-11-19'); // quinta → segunda 23/11
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ date: '2026-11-23', left: 1 });
  });
});

describe('ranking do mês', () => {
  it('mostra só nome e inicial', () => {
    expect(shortName('Gabriel Costa Almeida')).toBe('Gabriel A.');
    expect(shortName('Ana')).toBe('Ana');
  });
  it('empate divide a posição', () => {
    const e = (id, workouts) => ({ id, student_id: id, academy_id: 'a', month_key: '2026-11', workouts, name: id });
    const r = rankingFor([e('x', 10), e('y', 12), e('z', 10), e('w', 3)], { id: 'z', academy_id: 'a' }, '2026-11');
    expect(r.list.map((i) => `${i.id}:${i.position}`)).toEqual(['y:1', 'x:2', 'z:2', 'w:4']);
    expect(r.me.position).toBe(2);
  });
});
