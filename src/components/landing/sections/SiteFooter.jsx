// Rodapé institucional da landing
import { Link } from 'react-router-dom';
import { buildWhatsAppUrl } from '../../../utils/formatters';

export default function SiteFooter({ openLeadForPlan, whatsapp = '' }) {
  const hasWhatsApp = String(whatsapp).replace(/\D/g, '').length >= 10;
  return (
    <>
      {/* RODAPÉ LIMPO E INSTITUCIONAL */}
      <footer className="bg-[#101010] pt-12 pb-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
            <div className="space-y-3">
              <span className="font-display-heracles text-2xl text-white block">
                HERACLES<span className="text-[#CCFF00]">.</span>
              </span>
              <p className="text-[#8E8E93] leading-relaxed">
                Sistema operacional para academias de musculação e centros de alta performance. Zero catraca, baixa PIX instantânea e retenção real.
              </p>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold uppercase tracking-wider text-white block">
                Navegação
              </span>
              <ul className="text-[#8E8E93]">
                <li>
                  <a href="#como-funciona" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Como Funciona
                  </a>
                </li>
                <li>
                  <a href="#aluno-app" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    App do Aluno
                  </a>
                </li>
                <li>
                  <a href="#comparativo" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Catraca vs. HERACLES
                  </a>
                </li>
                <li>
                  <a href="#calculadora" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Calculadora de Retorno
                  </a>
                </li>
                <li>
                  <a href="#planos" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Planos Comerciais
                  </a>
                </li>
                <li>
                  <a href="#faq" className="inline-flex items-center min-h-[40px] transition-colors hover:text-white">
                    Perguntas Frequentes
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold uppercase tracking-wider text-white block">
                Contato & Demonstração
              </span>
              <ul className="text-[#8E8E93]">
                <li>
                  <button
                    type="button"
                    onClick={() => openLeadForPlan('Rodapé')}
                    className="inline-flex items-center min-h-[40px] text-left transition-colors hover:text-[#CCFF00]"
                  >
                    Agendar Demonstração
                  </button>
                </li>
                {hasWhatsApp && (
                  <li>
                    <a
                      href={buildWhatsAppUrl(whatsapp, 'Olá! Gostaria de conhecer o HERACLES.')}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center min-h-[40px] transition-colors hover:text-white"
                    >
                      Falar no WhatsApp
                    </a>
                  </li>
                )}
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold uppercase tracking-wider text-white block">
                Acesso de Clientes
              </span>
              <p className="text-[#8E8E93] leading-relaxed mb-2">
                Já é parceiro ou aluno de uma academia do ecossistema?
              </p>
              <Link
                to="/login"
                className="btn-tactile inline-flex items-center min-h-[44px] px-4 bg-[#161616] hover:bg-white hover:text-[#101010] text-white border border-white/[0.1] text-xs font-bold uppercase tracking-wider"
              >
                Entrar no Sistema
              </Link>
            </div>
          </div>

          <div className="pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E8E93]">
            <p>© {new Date().getFullYear()} HERACLES. Todos os direitos reservados.</p>
            <nav aria-label="Documentos legais" className="flex items-center gap-4">
              <Link to="/termos" className="hover:text-white">Termos de uso</Link>
              <Link to="/privacidade" className="hover:text-white">Privacidade</Link>
              <Link to="/status" className="hover:text-white">Status</Link>
            </nav>
            <p className="font-mono text-[11px]">SÃO PAULO / BRASIL • CLOUD FIRESTORE SA-EAST1</p>
          </div>
        </div>
      </footer>
    </>
  );
}
