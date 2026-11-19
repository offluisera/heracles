import React, { useState } from 'react';
import {
  Download,
  RotateCcw,
  AlertTriangle,
  Database,
  Cloud,
  Shield,
  CheckCircle2,
} from 'lucide-react';
import ConfirmDialog from './components/ConfirmDialog';
import { IS_DEMO } from '../../lib/env';

export default function SettingsPage({
  onExportBackup,
  onResetSeed,
  onLoadSample,
  onClearSample,
  hasSample = false,
  firebaseConnected,
  totalAcademies,
  totalStudents,
  totalExercises,
}) {
  const [showSeedConfirm, setShowSeedConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [sampleMsg, setSampleMsg] = useState('');
  const runSample = async (fn) => {
    setSampleBusy(true);
    setSampleMsg('');
    try {
      await fn();
    } catch (err) {
      setSampleMsg(err?.message || 'Não foi possível concluir.');
    } finally {
      setSampleBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Bloco de Backup Seguro */}
      <section className="bg-[#161616] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00]">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Exportação & Backup do Sistema
            </h2>
            <p className="text-xs text-[#8E8E93]">
              Exporte todos os tenants, faturas, alunos, fichas e biblioteca em formato JSON.
            </p>
          </div>
        </div>

        <div className="p-4 bg-[#101010] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div>
            <div className="font-semibold text-white">
              Instantâneo Completo do Ecossistema
            </div>
            <div className="text-[#8E8E93] mt-0.5">
              Inclui {totalAcademies} academias, {totalStudents} alunos e {totalExercises} exercícios.
            </div>
          </div>

          <button
            type="button"
            onClick={onExportBackup}
            className="btn-tactile px-4 py-2 bg-[#1F1F1F] hover:bg-white/10 text-white border border-white/[0.08] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#CCFF00]" />
            <span>Baixar Arquivo JSON</span>
          </button>
        </div>
      </section>

      {/* Informações da Infraestrutura */}
      <section className="bg-[#161616] border border-white/[0.08] p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <Database className="w-4 h-4 text-[#CCFF00]" />
          <span>Infraestrutura & Persistência</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-[#101010] border border-white/[0.06]">
            <span className="text-[#8E8E93] block">Banco de Dados Cloud:</span>
            <span className="font-semibold text-white mt-1 block">
              Google Cloud Firestore (São Paulo, sa-east1)
            </span>
            <span className="text-[11px] text-[#22C55E] flex items-center gap-1 mt-1">
              <span className={`w-1.5 h-1.5 rounded-full ${firebaseConnected ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'}`} />
              {firebaseConnected ? 'Conectado em tempo real' : 'Armazenado em cache local'}
            </span>
          </div>

          <div className="p-3 bg-[#101010] border border-white/[0.06]">
            <span className="text-[#8E8E93] block">Modo de Demonstração (IS_DEMO):</span>
            <span className="font-semibold text-white mt-1 block font-mono">
              {IS_DEMO ? 'ATIVADO (DEMO BUILD)' : 'PRODUÇÃO ESTRITA'}
            </span>
            <span className="text-[11px] text-[#8E8E93] mt-1 block">
              {IS_DEMO
                ? 'Permite reinicialização de seed e dados ilustrativos.'
                : 'Ações de seed desativadas por segurança.'}
            </span>
          </div>
        </div>
      </section>

      {/* Dados de exemplo (login real) */}
      {onClearSample && (
        <section className="bg-[#161616] border border-white/[0.08] p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">Dados de exemplo</h2>
            <p className="text-xs text-[#8E8E93] mt-1">
              {hasSample
                ? 'O banco tem as academias de exemplo (Olympus, Titan e outras), com alunos, pagamentos e faturas de mentira. Apague antes de cadastrar clientes reais.'
                : 'Nenhuma academia de exemplo no banco. Você pode carregar o conjunto de exemplo para testar.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {hasSample ? (
              <button
                type="button"
                disabled={sampleBusy}
                onClick={() => setShowClearConfirm(true)}
                className="btn-tactile px-4 py-2 bg-[#EF4444]/10 hover:bg-[#EF4444] text-[#EF4444] hover:text-white border border-[#EF4444] text-xs font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{sampleBusy ? 'Apagando…' : 'Apagar dados de exemplo'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={sampleBusy}
                onClick={() => runSample(onLoadSample)}
                className="btn-tactile px-4 py-2 bg-[#1F1F1F] hover:bg-white/10 text-white border border-white/[0.08] text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Database className="w-4 h-4 text-[#CCFF00]" />
                <span>{sampleBusy ? 'Carregando…' : 'Carregar dados de exemplo'}</span>
              </button>
            )}
          </div>
          {sampleMsg && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{sampleMsg}</p>}
        </section>
      )}

      <ConfirmDialog
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={() => runSample(onClearSample)}
        title="Apagar os dados de exemplo?"
        description="Apaga as academias de exemplo e tudo dentro delas (alunos, pagamentos, despesas, fichas e faturas). Acessos ligados a essas academias ficam desativados. Academias criadas por você não são tocadas. Não dá para desfazer."
        confirmWord="APAGAR"
        confirmButtonText="Apagar dados de exemplo"
        isDanger={true}
      />

      {/* Zona de Perigo Isolada */}
      {IS_DEMO && onResetSeed && (
        <section className="bg-[#161616] border border-[#EF4444]/30 p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#EF4444]">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Zona de Perigo — Restauração de Dados
            </h2>
          </div>

          <p className="text-xs text-[#8E8E93] leading-relaxed">
            A restauração de seed apaga todas as alterações realizadas no navegador ou no banco e recria
            as 4 academias originais, dados de exemplo e usuários pré-configurados.
          </p>

          <div className="p-4 bg-[#EF4444]/5 border border-[#EF4444]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-white text-xs">
                Restaurar Seed Inicial do Héracles
              </div>
              <div className="text-[11px] text-[#8E8E93]">
                Requer confirmação com palavra-chave digitada
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSeedConfirm(true)}
              className="btn-tactile px-4 py-2 bg-[#EF4444]/10 hover:bg-[#EF4444] text-[#EF4444] hover:text-white border border-[#EF4444] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restaurar Seed</span>
            </button>
          </div>
        </section>
      )}

      {/* Confirmação Segura com Digitação da Palavra RESTAURAR */}
      <ConfirmDialog
        isOpen={showSeedConfirm}
        onClose={() => setShowSeedConfirm(false)}
        onConfirm={onResetSeed}
        title="Restaurar toda a base de demonstração?"
        description="Esta ação substituirá todos os dados atuais do sistema pela semente original inicial. Todas as academias adicionadas manualmente serão perdidas."
        confirmWord="RESTAURAR"
        confirmButtonText="Restaurar Base Completa"
        isDanger={true}
      />
    </div>
  );
}

