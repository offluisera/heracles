// Seção #faq: perguntas frequentes
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { KineticText } from '../../ui/KineticComponents';

const faqList = [
  {
    q: 'Se não tem catraca, quem não pagou entra e treina do mesmo jeito?',
    a: 'Não. O aluno entra na academia, mas ninguém consegue treinar com intensidade sem olhar a ficha de exercícios no celular. Quando a mensalidade está vencida, a ficha inteira fica bloqueada exibindo a chave PIX da academia. Para saber a carga e as séries do dia, o aluno precisa regularizar no balcão.',
  },
  {
    q: 'O aluno precisa baixar aplicativo pesado na Google Play ou App Store?',
    a: 'Não. O HERACLES roda como Progressive Web App (PWA) direto no navegador do celular (Chrome ou Safari). O aluno acessa em 1 segundo via link ou QR Code na recepção, sem ocupar memória do aparelho e sem senhas complicadas (basta o CPF).',
  },
  {
    q: 'E se a internet da academia ou do aluno cair no horário de pico?',
    a: 'O sistema foi construído com arquitetura Offline-First. As fichas já abertas ficam armazenadas no cache local do aparelho do aluno e o painel da recepção continua operando normalmente, sincronizando os pagamentos com o servidor assim que a rede retornar.',
  },
  {
    q: 'Quanto tempo leva para migrar minha base atual de alunos?',
    a: 'Menos de 24 horas. Nossa equipe realiza a importação da sua planilha de alunos, planos e fichas sem custo de implantação. No dia seguinte sua academia já pode operar no padrão zero catraca.',
  },
  {
    q: 'Os dados financeiros da minha academia ficam seguros?',
    a: 'Sim. Todos os registros são sincronizados com o Google Cloud Firestore em servidores de alta segurança localizados em São Paulo (sa-east1), com criptografia em trânsito e em repouso, além de cópias de segurança feitas pela equipe HERACLES.',
  },
];

export default function FaqSection() {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  return (
    <>
      {/* =====================================================================
          SEÇÃO 07 (#faq): PERGUNTAS FREQUENTES DA DIRETORIA
         ===================================================================== */}
      <section
        id="faq"
        data-kinetic-section
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 border-b border-white/[0.08]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
              Perguntas Frequentes
            </span>
            <KineticText
              as="h2"
              text="Dúvidas antes de começar"
              className="font-display-heracles text-3xl sm:text-5xl uppercase leading-tight"
            />
            <p className="text-sm text-[#8E8E93] leading-relaxed">
              Respostas claras sobre segurança, controle de acesso, funcionamento offline e migração da sua base.
            </p>
          </div>

          <div
            data-kinetic-item
            className="lg:col-span-7 divide-y divide-white/[0.08] border border-white/[0.08] bg-[#161616]"
          >
            {faqList.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx}>
                  <h3>
                    <button
                      type="button"
                      id={`faq-q-${idx}`}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-a-${idx}`}
                      className="group w-full min-h-[56px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors"
                    >
                      <span className="text-sm sm:text-base font-bold text-white">
                        {item.q}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 text-[#CCFF00] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h3>
                  {/* Altura animada com grid 0fr -> 1fr (sem medir em JS) */}
                  <div
                    id={`faq-a-${idx}`}
                    role="region"
                    aria-labelledby={`faq-q-${idx}`}
                    inert={!isOpen}
                    className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                    style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
                  >
                    <div className="overflow-hidden">
                      <p className="mx-5 sm:mx-6 mb-5 pt-3 border-t border-white/[0.06] text-xs sm:text-sm text-[#8E8E93] leading-relaxed">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
