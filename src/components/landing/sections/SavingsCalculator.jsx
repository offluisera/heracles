// Seção #calculadora: economia líquida por porte da academia
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { KineticText, KineticNumber } from '../../ui/KineticComponents';
import { formatBRL } from '../../../utils/formatters';

export default function SavingsCalculator({ cms_settings, openLeadForPlan }) {
  const [simStudentsCount, setSimStudentsCount] = useState(250);
  const [simTicket, setSimTicket] = useState(149.9);

  // Cálculos transparentes da calculadora
  const estimatedHardwareSavings =
    simStudentsCount <= 150 ? 9500 : simStudentsCount <= 500 ? 14800 : 24000;
  const retainedStudents = Math.round(simStudentsCount * 0.04);
  const preservedRevenue = retainedStudents * simTicket * 12;

  // Plano recomendado pelo porte (mesma regra do custo abaixo)
  const recommendedPlanName =
    simStudentsCount <= 150 ? 'Spartan' : simStudentsCount <= 500 ? 'Titan' : 'Olympus';

  // Custo da assinatura do plano recomendado
  const recommendedPlanFee =
    simStudentsCount <= 150
      ? Number(cms_settings?.price_spartan || 149) * 12
      : simStudentsCount <= 500
      ? Number(cms_settings?.price_titan || 249) * 12
      : Number(cms_settings?.price_olympus || 399) * 12;

  const netAnnualSavings = estimatedHardwareSavings + preservedRevenue - recommendedPlanFee;

  return (
    <>
      {/* =====================================================================
          SEÇÃO 03 (#calculadora): CALCULADORA DE ECONOMIA LÍQUIDA
         ===================================================================== */}
      <section
        id="calculadora"
        data-kinetic-section
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 border-b border-white/[0.08]"
      >
        <div className="bg-[#161616] border border-white/[0.08] p-6 sm:p-10 space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
              Simulação de Retorno Financeiro
            </span>
            <KineticText
              as="h2"
              text="Calcule a economia real no caixa da sua academia"
              className="font-display-heracles text-3xl sm:text-5xl uppercase leading-[0.98]"
            />
            <p className="text-xs sm:text-sm text-[#8E8E93]">
              Simule a economia em equipamentos físicos e a receita preservada pelo radar de ausentes, já subtraindo o custo da assinatura do software.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Controles de Entrada */}
            <div className="lg:col-span-5 space-y-5">
              <div role="group" aria-labelledby="calc-porte">
                <div className="text-xs font-bold uppercase tracking-wider text-white flex items-center justify-between mb-2">
                  <span id="calc-porte">Porte da academia</span>
                  <span className="text-[#CCFF00] num-tabular text-sm">
                    {simStudentsCount} alunos ativos
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[100, 250, 500, 800].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setSimStudentsCount(qty)}
                      aria-pressed={simStudentsCount === qty}
                      aria-label={`${qty} alunos`}
                      className={`btn-tactile min-h-[44px] num-tabular text-sm font-bold border ${
                        simStudentsCount === qty
                          ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]'
                          : 'bg-[#101010] text-white border-white/[0.1] hover:bg-[#1F1F1F]'
                      }`}
                    >
                      {qty}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="calc-ticket"
                  className="text-xs font-bold uppercase tracking-wider text-white flex items-center justify-between mb-2"
                >
                  <span>Mensalidade média</span>
                  <span className="text-[#CCFF00] num-tabular text-sm">
                    {formatBRL(simTicket)}
                  </span>
                </label>
                <input
                  id="calc-ticket"
                  type="range"
                  min="80"
                  max="260"
                  step="5"
                  value={simTicket}
                  onChange={(e) => setSimTicket(Number(e.target.value))}
                  className="hrc-range w-full cursor-pointer"
                  style={{ '--fill': `${((simTicket - 80) / 180) * 100}%` }}
                />
                <div className="flex justify-between text-[10px] text-[#8E8E93] num-tabular mt-1" aria-hidden="true">
                  <span>R$ 80</span>
                  <span>R$ 260</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => openLeadForPlan(`${simStudentsCount} alunos`)}
                  className="btn-tactile w-full min-h-[48px] px-4 bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <span>Ver demonstração para {simStudentsCount} alunos</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Resultado: número principal grande + a conta aberta (sem caixa-preta) */}
            <div
              className="lg:col-span-7 border border-white/[0.08] bg-[#101010]"
              aria-live="polite"
            >
              <div className="p-5 sm:p-8 border-b border-white/[0.08]">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#CCFF00]">
                  Economia líquida no 1º ano
                </span>
                <KineticNumber
                  value={netAnnualSavings}
                  formatter={formatBRL}
                  className="num-tabular font-display-heracles text-5xl sm:text-7xl leading-none text-[#CCFF00] mt-3 block"
                />
                <span className="text-xs sm:text-sm text-[#8E8E93] mt-3 block">
                  Cerca de{' '}
                  <span className="text-white font-bold num-tabular">
                    {formatBRL(Math.max(0, netAnnualSavings) / 12)}
                  </span>{' '}
                  por mês a mais no caixa, já pagando o plano {recommendedPlanName}.
                </span>
              </div>

              <dl className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                {[
                  {
                    sign: '+',
                    label: 'Catracas e leitores que você não compra',
                    hint: 'Equipamento e manutenção',
                    value: estimatedHardwareSavings,
                  },
                  {
                    sign: '+',
                    label: 'Mensalidades salvas pelo radar',
                    hint: `${retainedStudents} alunos que deixariam de pagar`,
                    value: preservedRevenue,
                  },
                  {
                    sign: '−',
                    label: `Plano ${recommendedPlanName} por 12 meses`,
                    hint: 'Assinatura do HERACLES',
                    value: recommendedPlanFee,
                    minus: true,
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-4 px-5 sm:px-8 py-3.5">
                    <dt className="flex items-start gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-5 shrink-0 font-bold num-tabular ${
                          row.minus ? 'text-[#EF4444]' : 'text-[#22C55E]'
                        }`}
                      >
                        {row.sign}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-white font-semibold">{row.label}</span>
                        <span className="block text-[11px] text-[#8E8E93]">{row.hint}</span>
                      </span>
                    </dt>
                    <dd
                      className={`num-tabular font-bold whitespace-nowrap ${
                        row.minus ? 'text-[#8E8E93]' : 'text-white'
                      }`}
                    >
                      {row.minus ? '− ' : ''}
                      {formatBRL(row.value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
