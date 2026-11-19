// Avaliação física do aluno: evolução em gráficos, tabela de todas as avaliações e PDF para entregar
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileDown, Plus } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import MetricLineChart from '../../components/charts/MetricLineChart';
import AssessmentModal from '../../components/gym/modals/AssessmentModal';
import { formatDateBR, getTodayISO } from '../../utils/formatters';
import { getAge } from '../../utils/workoutInsights';

export const METRICS = [
  { key: 'weight_kg', label: 'Peso', unit: 'kg', good: 'neutral' },
  { key: 'bmi', label: 'IMC', unit: '', good: 'down' },
  { key: 'body_fat_pct', label: 'Gordura corporal', unit: '%', good: 'down' },
  { key: 'waist_cm', label: 'Cintura', unit: 'cm', good: 'down' },
  { key: 'hip_cm', label: 'Quadril', unit: 'cm', good: 'neutral' },
  { key: 'chest_cm', label: 'Peitoral', unit: 'cm', good: 'up' },
  { key: 'arm_cm', label: 'Braço', unit: 'cm', good: 'up' },
  { key: 'thigh_cm', label: 'Coxa', unit: 'cm', good: 'up' },
];

export const bmiOf = (a) => {
  const w = Number(a.weight_kg);
  const h = Number(a.height_cm) / 100;
  return w > 0 && h > 0 ? Math.round((w / (h * h)) * 10) / 10 : null;
};
const bmiLabel = (v) => (v === null ? '' : v < 18.5 ? 'abaixo do peso' : v < 25 ? 'peso adequado' : v < 30 ? 'sobrepeso' : 'obesidade');

export default function AssessmentReportPage() {
  const { studentId } = useParams();
  const { store, addStudentAssessment } = useHeracles();
  const metrics = useGymMetrics();
  const [adding, setAdding] = useState(false);
  const student = (store?.students || []).find((s) => s.id === studentId);
  const academy = metrics.academy;

  if (!student) {
    return (
      <div className="space-y-3">
        <Link to="/gym/alunos" className="text-xs text-[var(--g-mut)] hover:text-white inline-flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> Alunos</Link>
        <p className="text-sm text-white">Aluno não encontrado.</p>
      </div>
    );
  }

  const list = (store?.assessments || [])
    .filter((a) => a.student_id === studentId)
    .map((a) => ({ ...a, bmi: bmiOf(a) }))
    .sort((a, b) => String(a.assessed_at).localeCompare(String(b.assessed_at)));
  const latest = list[list.length - 1];
  const shown = METRICS.filter((m) => list.some((a) => a[m.key] !== null && a[m.key] !== undefined && a[m.key] !== ''));
  const age = getAge(student.birth_date);

  return (
    <div id="report-print" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link to="/gym/alunos" className="rp-hide text-xs text-[var(--g-mut)] hover:text-white inline-flex items-center gap-1 mb-1"><ArrowLeft className="w-3.5 h-3.5" /> Alunos</Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Avaliação física</h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            {student.name}
            {age !== null ? ` · ${age} anos` : ''} · {academy?.name}
            <span className="rp-only"> · emitido em {formatDateBR(getTodayISO())}</span>
          </p>
        </div>
        <div className="rp-hide flex gap-2">
          <button type="button" onClick={() => setAdding(true)} className="px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-extrabold inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Nova avaliação
          </button>
          <button type="button" disabled={!list.length} onClick={() => window.print()} className="px-4 py-2 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40">
            <FileDown className="w-4 h-4" /> Baixar PDF
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="rp-card rounded-3xl bg-[#161616] border border-white/[0.08] p-10 text-center text-sm text-[var(--g-mut)]">Nenhuma avaliação ainda. Clique em "Nova avaliação".</div>
      ) : (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Última avaliação">
            {[
              ['Última avaliação', formatDateBR(latest.assessed_at)],
              ['Peso', `${Number(latest.weight_kg).toLocaleString('pt-BR')} kg`],
              ['IMC', latest.bmi !== null ? `${latest.bmi.toLocaleString('pt-BR')} (${bmiLabel(latest.bmi)})` : '—'],
              ['Avaliações', String(list.length)],
            ].map(([k, v]) => (
              <div key={k} className="rp-card rounded-3xl bg-[#161616] border border-white/[0.08] p-4">
                <div className="text-[11px] text-[var(--g-mut)] font-semibold">{k}</div>
                <div className="text-lg font-extrabold text-white num-tabular mt-1">{v}</div>
              </div>
            ))}
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3" aria-label="Evolução">
            {shown.map((m) => (
              <MetricLineChart
                key={m.key}
                title={m.label}
                unit={m.unit}
                goodWhen={m.good}
                points={list.filter((a) => a[m.key] !== null && a[m.key] !== undefined && a[m.key] !== '').map((a) => ({ at: a.assessed_at, value: Number(a[m.key]) }))}
              />
            ))}
          </section>

          <section className="rp-card rounded-3xl bg-[#161616] border border-white/[0.08] p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-white">Todas as avaliações</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[640px]">
                <thead>
                  <tr className="text-left text-[var(--g-mut)]">
                    <th className="py-1.5 pr-3 font-semibold">Data</th>
                    {shown.map((m) => <th key={m.key} className="py-1.5 pr-3 font-semibold">{m.label}{m.unit ? ` (${m.unit})` : ''}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {[...list].reverse().map((a) => (
                    <tr key={a.id}>
                      <td className="py-1.5 pr-3 text-white num-tabular">{formatDateBR(a.assessed_at)}</td>
                      {shown.map((m) => (
                        <td key={m.key} className="py-1.5 pr-3 text-white num-tabular">
                          {a[m.key] === null || a[m.key] === undefined || a[m.key] === '' ? '—' : Number(a[m.key]).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {latest.notes && <p className="text-xs text-[var(--g-mut)]"><strong className="text-white">Observações da última avaliação:</strong> {latest.notes}</p>}
          </section>
          <p className="text-[11px] text-[var(--g-mut)]">IMC = peso ÷ altura². É uma referência geral e não substitui a avaliação de um profissional.</p>
        </>
      )}

      <AssessmentModal isOpen={adding} onClose={() => setAdding(false)} student={student} onSaveAssessment={addStudentAssessment} />
    </div>
  );
}
