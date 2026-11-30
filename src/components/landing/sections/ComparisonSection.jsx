// Seção #comparativo: catraca x HERACLES
import { Check } from 'lucide-react';
import { KineticText } from '../../ui/KineticComponents';

const comparisonRows = [
  {
    criterion: 'Custo Inicial com Equipamento',
    traditional: 'R$ 8.500 a R$ 18.000 em catracas, placas e leitores biométricos',
    heracles: 'R$ 0,00 em hardware — opera direto em nuvem e no celular do aluno',
  },
  {
    criterion: 'Recepção em Horário de Pico',
    traditional: 'Filas na entrada, leitor que falha com suor ou calo na mão',
    heracles: 'Acesso sem barreira física; validação automática na abertura da ficha',
  },
  {
    criterion: 'Quem Entra Sem Pagar',
    traditional: 'Passa por baixo da catraca ou entra no vácuo de outro aluno',
    heracles: 'Entra no salão, mas a ficha digital não abre até a baixa no PIX',
  },
  {
    criterion: 'Cobrança de Mensalidade Vencida',
    traditional: 'Constrangimento de barrar o aluno na porta na frente de todos',
    heracles: 'Semáforo preventivo avisa antes e manda chave PIX pelo WhatsApp',
  },
  {
    criterion: 'Manutenção Técnica',
    traditional: 'Braço de catraca quebrado e técnico cobrando taxa de visita',
    heracles: 'Zero manutenção física; atualizações contínuas em nuvem inclusas',
  },
];

export default function ComparisonSection() {
  return (
    <>
      {/* =====================================================================
          SEÇÃO 02 (#comparativo): COMPARATIVO EDITORIAL (CATRACAS VS. HERACLES)
         ===================================================================== */}
      <section
        id="comparativo"
        data-kinetic-section
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 border-b border-white/[0.08]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-7">
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
              Comparativo Direto
            </span>
            <KineticText
              as="h2"
              text="Catraca custa caro e não cobra ninguém."
              className="font-display-heracles text-3xl sm:text-5xl uppercase mt-2 leading-[0.98]"
            />
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm text-[#8E8E93] leading-relaxed">
              O aluno moderno não treina sem o celular. Ao trocar a catraca pela ficha digital com semáforo financeiro, você zera a manutenção de hardware e coloca a cobrança no bolso do aluno.
            </p>
          </div>
        </div>

        {/* Tabela Comparativa Editorial */}
        <div data-kinetic-item className="bg-[#161616] border border-white/[0.08] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#101010] text-xs font-bold uppercase tracking-wider">
                <th className="py-4 px-5 text-[#8E8E93] w-1/4">O Que Muda</th>
                <th className="py-4 px-5 text-[#8E8E93] w-3/8 border-l border-white/[0.08]">
                  Catracas & Fichas de Papel
                </th>
                <th className="py-4 px-5 text-[#CCFF00] w-3/8 border-l border-white/[0.08] bg-[#1F1F1F]/60">
                  Com o HERACLES
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07] text-xs sm:text-sm">
              {comparisonRows.map((row, i) => (
                <tr key={i} className="hover:bg-[#1F1F1F]/40 transition-colors">
                  <td className="py-4 px-5 font-bold text-white text-xs">
                    {row.criterion}
                  </td>
                  <td className="py-4 px-5 text-[#8E8E93] border-l border-white/[0.08]">
                    {row.traditional}
                  </td>
                  <td className="py-4 px-5 text-white font-semibold border-l border-white/[0.08] bg-[#1F1F1F]/20">
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>{row.heracles}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
