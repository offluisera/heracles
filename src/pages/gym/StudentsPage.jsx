// src/pages/gym/StudentsPage.jsx
import React, { useState, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Building2,
  Clock,
  Flame,
  CheckCircle2,
  UserX,
  RotateCcw,
  FileSpreadsheet,
} from 'lucide-react';
import { formatDateBR } from '../../utils/formatters';
import { exitReasonLabel } from '../../utils/enrollment';
import { DELETE_CONFIRM_TEXT } from '../../components/gym/DataRequestsCard';
import ImportStudentsModal from '../../components/gym/modals/ImportStudentsModal';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { useGymMotion } from '../../hooks/useGymMotion';
import StudentFolderCard from '../../components/gym/StudentFolderCard';
import StudentDrawer from '../../components/gym/StudentDrawer';
import DonutChart from '../../components/gym/DonutChart';
import NewStudentModal from '../../components/gym/modals/NewStudentModal';
import AssessmentModal from '../../components/gym/modals/AssessmentModal';

export default function StudentsPage() {
  const { store, createStudent, confirmStudentPayment, addStudentAssessment, reactivateEnrollment } =
    useHeracles();
  const metrics = useGymMetrics();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Parâmetros sincronizados com a URL
  const filterParam = searchParams.get('f') || 'all';
  const queryParam = searchParams.get('q') || '';
  const sortParam = searchParams.get('s') || 'due';

  const [search, setSearch] = useState(queryParam);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [assessmentStudent, setAssessmentStudent] = useState(null);
  const [showNewStudentModal, setShowNewStudentModal] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const pageRef = useRef(null);
  useGymMotion(pageRef, [filterParam, sortParam, metrics.counts.all]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'due') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const handleSearchChange = (val) => {
    setSearch(val);
    updateParam('q', val.trim());
  };

  // Filtragem e ordenação da lista
  const filteredStudents = useMemo(() => {
    let list = [...metrics.students];

    // Filtros por aba
    if (filterParam === 'ok') {
      list = list.filter((s) => s.sem.paymentStatus === 'ok');
    } else if (filterParam === 'expiring') {
      list = list.filter((s) => s.sem.paymentStatus === 'expiring');
    } else if (filterParam === 'overdue') {
      list = list.filter((s) => s.sem.paymentStatus === 'overdue');
    } else if (filterParam === 'missing') {
      list = list.filter((s) => s.sem.isMissing10d);
    } else if (filterParam === 'request') {
      list = list.filter((s) => s.workout_request);
    }

    // Busca textual
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.cpf && s.cpf.includes(q)) ||
          (s.phone && s.phone.includes(q)) ||
          (s.plan_name && s.plan_name.toLowerCase().includes(q))
      );
    }

    // Ordenação
    list.sort((a, b) => {
      if (sortParam === 'name') {
        return a.name.localeCompare(b.name);
      }
      // Padrão: mais urgente primeiro (vencidos e próximos de vencer)
      return (a.sem.daysUntilDue ?? 0) - (b.sem.daysUntilDue ?? 0);
    });

    return list;
  }, [metrics.students, filterParam, search, sortParam]);

  // ex-alunos (matrícula encerrada): ficam fora das métricas, mas dá para reativar
  const exStudents = useMemo(() => {
    const aid = metrics.academy?.id;
    const q = search.toLowerCase().trim();
    return (store?.students || [])
      .filter((s) => s.academy_id === aid && s.active === false)
      .filter((s) => !q || s.name.toLowerCase().includes(q) || (s.cpf && s.cpf.includes(q)))
      .sort((a, b) => String(b.inactive_at || '').localeCompare(String(a.inactive_at || '')));
  }, [store?.students, metrics.academy?.id, search]);
  const isEx = filterParam === 'ex';

  const tabs = [
    { id: 'all', label: 'Todos', count: metrics.counts.all },
    { id: 'ok', label: 'Em dia', count: metrics.counts.ok },
    { id: 'expiring', label: 'Vencendo', count: metrics.counts.expiring },
    { id: 'overdue', label: 'Atrasados', count: metrics.counts.overdue },
    { id: 'missing', label: 'Sumidos', count: metrics.counts.missing },
    { id: 'request', label: 'Pediram ficha', count: metrics.counts.requests },
    { id: 'ex', label: 'Ex-alunos', count: exStudents.length },
  ];

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Cabeçalho da Gestão de Alunos */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Alunos
          </h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            {metrics.counts.all} alunos cadastrados ·{' '}
            <strong className="text-[#EF4444]">
              {metrics.counts.overdue} em atraso
            </strong>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowImport(true)}
            className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Importar planilha</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNewStudentModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 transition-transform active:scale-95 shadow-lg shadow-[#CCFF00]/15"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Novo Aluno</span>
          </button>
        </div>
      </div>

      {/* Barra de Filtros: Abas Segmentadas + Busca + Ordenação */}
      <div className="bg-[#1F1F1F] rounded-2xl p-2.5 sm:p-3 border border-white/[0.06] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Abas com Contadores */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          {tabs.map((tab) => {
            const isActive = filterParam === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => updateParam('f', tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#CCFF00] text-[#101010]'
                    : 'bg-transparent text-[var(--g-mut)] hover:text-white hover:bg-white/5'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                    isActive
                      ? 'bg-[#101010]/20 text-[#101010]'
                      : 'bg-white/10 text-white/70'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Busca e Ordenação */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-52">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--g-mut)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Filtrar por nome, CPF..."
              className="w-full bg-[#161616] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-[var(--g-mut)] focus:outline-none focus:border-[#CCFF00]"
            />
          </div>

          <select
            value={sortParam}
            onChange={(e) => updateParam('s', e.target.value)}
            className="bg-[#161616] border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
          >
            <option value="due">Ordenar: Vencimento</option>
            <option value="name">Ordenar: Nome (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Conteúdo Principal: [Grade de Cartões em Pasta 2fr | Coluna Lateral 1fr (~290px)] */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5">
        {/* Grade de Cartões em Pasta */}
        <div>
          {isEx ? (
            <ExStudentsList students={exStudents} onReactivate={reactivateEnrollment} />
          ) : filteredStudents.length === 0 ? (
            <div className="gym-card p-12 text-center space-y-3">
              <Users className="w-10 h-10 text-[var(--g-mut)] mx-auto" />
              <h3 className="text-base font-bold text-white">
                Nenhum aluno encontrado
              </h3>
              <p className="text-xs text-[var(--g-mut)] max-w-sm mx-auto">
                Nenhum cadastro corresponde ao filtro selecionado ou termo de busca.
              </p>
              {(filterParam !== 'all' || search.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSearchParams({}, { replace: true });
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/10 text-white hover:bg-white/20"
                >
                  Limpar Filtros
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredStudents.map((stu) => (
                <StudentFolderCard
                  key={stu.id}
                  student={stu}
                  onSelect={(s) => setSelectedStudent(s)}
                  onConfirmPix={(id) => confirmStudentPayment(id, 'pix')}
                />
              ))}
            </div>
          )}
        </div>

        {/* Coluna Lateral (~300px): Rosca + Distribuição por Plano */}
        <div className="space-y-4">
          <div data-in className="gym-card space-y-4">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              Situação da Base
            </h3>
            <DonutChart counts={metrics.counts} size={120} strokeWidth={12} />
          </div>

          <div data-in className="gym-card space-y-3">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              Distribuição por Plano
            </h3>
            <div className="space-y-2.5 text-xs">
              {Object.entries(metrics.planCounts || {}).map(([pName, count]) => {
                const pct = Math.round(
                  (count / (metrics.counts.all || 1)) * 100
                );
                return (
                  <div key={pName} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{pName}</span>
                      <span className="text-[var(--g-mut)] font-mono">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#CCFF00] rounded-full"
                        style={{ width: `${pct}%` }}
                        data-progress
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Gaveta Lateral de Detalhes do Aluno */}
      <StudentDrawer
        student={selectedStudent}
        isOpen={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        onConfirmPix={(id) => confirmStudentPayment(id, 'pix')}
        onOpenAssessment={(s) => setAssessmentStudent(s)}
        onEditWorkout={(studentId) =>
          navigate(`/gym/treinos?studentId=${studentId}`)
        }
        assessments={store?.assessments || []}
      />

      {/* Modal de Avaliação Física */}
      <AssessmentModal
        isOpen={Boolean(assessmentStudent)}
        onClose={() => setAssessmentStudent(null)}
        student={assessmentStudent}
        onSaveAssessment={addStudentAssessment}
      />

      <ImportStudentsModal isOpen={showImport} onClose={() => setShowImport(false)} academyId={metrics.academy?.id} />

      {/* Modal de Nova Matrícula */}
      <NewStudentModal
        isOpen={showNewStudentModal}
        onClose={() => setShowNewStudentModal(false)}
        plans={store?.plans || []}
        onCreateStudent={createStudent}
      />
    </div>
  );
}

function ExStudentsList({ students, onReactivate }) {
  const { anonymizeStudent } = useHeracles();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const erase = async (id) => {
    if (!window.confirm(DELETE_CONFIRM_TEXT)) return;
    setBusyId(id);
    setError('');
    try {
      await anonymizeStudent(id);
    } catch (err) {
      setError(err?.message || 'Não foi possível excluir.');
    } finally {
      setBusyId(null);
    }
  };
  const reactivate = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await onReactivate(id);
    } catch (err) {
      setError(err?.message || 'Não foi possível reativar.');
    } finally {
      setBusyId(null);
    }
  };

  if (students.length === 0) {
    return (
      <div className="gym-card p-12 text-center space-y-3">
        <UserX className="w-10 h-10 text-[var(--g-mut)] mx-auto" />
        <h3 className="text-base font-bold text-white">Nenhum ex-aluno</h3>
        <p className="text-xs text-[var(--g-mut)] max-w-sm mx-auto">
          Quando alguém sair, abra a ficha do aluno e use "Encerrar matrícula". Ele aparece aqui e pode ser reativado.
        </p>
      </div>
    );
  }

  return (
    <div className="gym-card p-0 overflow-hidden">
      {error && <p role="alert" className="px-4 pt-3 text-xs font-semibold text-[#EF4444]">{error}</p>}
      <ul className="divide-y divide-white/[0.06]">
        {students.map((s) => (
          <li key={s.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <div className="font-bold text-white truncate">{s.name}</div>
              <div className="text-[var(--g-mut)]">
                Saiu em {formatDateBR(s.inactive_at)} · {exitReasonLabel(s.inactive_reason)}
                {s.inactive_note ? ` · ${s.inactive_note}` : ''}
              </div>
            </div>
            {s.anonymized_at ? (
              <span className="shrink-0 text-[11px] text-[var(--g-mut)]">Dados excluídos</span>
            ) : (
              <div className="shrink-0 flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyId === s.id}
                  onClick={() => erase(s.id)}
                  className="px-2.5 py-1.5 rounded-lg text-[#EF4444]/80 hover:text-[#EF4444] hover:bg-[#EF4444]/10 font-bold disabled:opacity-50"
                  title="Excluir dados pessoais (LGPD)"
                >
                  Excluir dados
                </button>
                <button
                  type="button"
                  disabled={busyId === s.id}
                  onClick={() => reactivate(s.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white font-bold disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> {busyId === s.id ? 'Aguarde…' : 'Reativar'}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
