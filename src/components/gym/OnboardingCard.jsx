// Primeiros passos da academia: some sozinho quando tudo estiver feito (ou se o diretor dispensar)
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Rocket, X } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import PixSettingsModal from './modals/PixSettingsModal';

export default function OnboardingCard({ academy, onNewStudent }) {
  const { store, session, realAuth, updateAcademySettings } = useHeracles();
  const [showPix, setShowPix] = useState(false);
  const isDirector = session?.role === 'gym_admin' || session?.role === 'super_admin';
  if (!academy || academy.onboarding_dismissed || !isDirector) return null;

  const students = (store?.students || []).filter((s) => s.academy_id === academy.id);
  const plans = store?.plans || [];
  const sheets = (store?.workout_sheets || []).filter((w) => w.academy_id === academy.id && !w.is_template && w.student_id);

  const steps = [
    {
      key: 'pix',
      title: 'Cadastre a chave PIX',
      text: 'Os avisos de vencimento já vão com o PIX copia e cola.',
      done: Boolean(academy.pix_key && academy.pix_name),
      action: { label: 'Cadastrar', onClick: () => setShowPix(true) },
    },
    {
      key: 'plans',
      title: 'Revise seus planos',
      text: 'Nome, valor e duração do que você vende.',
      done: plans.length > 0 && !plans.some((p) => p.is_default),
      action: { label: 'Abrir planos', to: '/gym/planos' },
    },
    {
      key: 'student',
      title: 'Matricule o primeiro aluno',
      text: realAuth ? 'Ele já sai com o PIN de 6 dígitos para entrar no app.' : 'CPF, telefone e plano.',
      done: students.length > 0,
      action: { label: 'Novo aluno', onClick: onNewStudent },
    },
    {
      key: 'sheet',
      title: 'Monte a primeira ficha',
      text: 'Treinos A–E com séries, carga e descanso.',
      done: sheets.length > 0,
      action: { label: 'Abrir treinos', to: '/gym/treinos' },
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  const pct = Math.round((doneCount / steps.length) * 100);

  return (
    <section aria-labelledby="onb-title" className="rounded-3xl border border-[#CCFF00]/25 bg-[#CCFF00]/[0.04] p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="onb-title" className="text-sm font-extrabold text-white inline-flex items-center gap-2">
            <Rocket className="w-4 h-4 text-[#CCFF00]" /> Primeiros passos
          </h2>
          <p className="text-xs text-[var(--g-mut)] mt-1">
            {doneCount} de {steps.length} feitos. Leva uns 10 minutos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateAcademySettings({ onboarding_dismissed: true }).catch(() => {})}
          aria-label="Dispensar primeiros passos"
          title="Dispensar"
          className="p-1.5 rounded-xl text-[var(--g-mut)] hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso">
        <div className="h-full bg-[#CCFF00] rounded-full transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
        {steps.map((s, i) => (
          <li key={s.key} className={`rounded-2xl p-3.5 border text-xs flex flex-col gap-2 ${s.done ? 'border-white/[0.05] bg-white/[0.02]' : 'border-white/10 bg-[#161616]'}`}>
            <div className="flex items-center gap-2">
              <span className={`w-5 h-5 rounded-full grid place-items-center text-[10px] font-extrabold shrink-0 ${s.done ? 'bg-[#22C55E] text-[#101010]' : 'bg-white/10 text-white'}`}>
                {s.done ? <Check className="w-3 h-3 stroke-[3]" /> : i + 1}
              </span>
              <span className={`font-bold ${s.done ? 'text-[var(--g-mut)] line-through' : 'text-white'}`}>{s.title}</span>
            </div>
            <p className="text-[var(--g-mut)] leading-relaxed">{s.text}</p>
            {!s.done &&
              (s.action.to ? (
                <Link to={s.action.to} className="mt-auto inline-flex items-center gap-1 font-bold text-[#CCFF00] hover:underline">
                  {s.action.label} <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <button type="button" onClick={s.action.onClick} className="mt-auto self-start inline-flex items-center gap-1 font-bold text-[#CCFF00] hover:underline">
                  {s.action.label} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ))}
          </li>
        ))}
      </ol>

      <PixSettingsModal isOpen={showPix} onClose={() => setShowPix(false)} academy={academy} />
    </section>
  );
}
