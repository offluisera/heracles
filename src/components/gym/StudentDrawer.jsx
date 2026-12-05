// src/components/gym/StudentDrawer.jsx
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHeracles } from '../../context/heraclesStore';
import {
  X,
  MessageCircle,
  Activity,
  Dumbbell,
  Flame,
  Check,
  UserX,
} from 'lucide-react';
import StatusPill from './StatusPill';
import EndEnrollmentModal from './modals/EndEnrollmentModal';
import { ReceiptModal } from '../student/PaymentHistoryCard';
import { feelingSummary } from '../../utils/workoutCycle';
import {
  formatBRL,
  formatDateBR,
  formatRelativeDays,
  buildWhatsAppUrl,
  buildStudentWhatsAppMessage,
} from '../../utils/formatters';

export default function StudentDrawer({
  student,
  isOpen,
  onClose,
  onConfirmPix,
  onOpenAssessment,
  onEditWorkout,
  assessments = [],
}) {
  const drawerRef = useRef(null);
  const { realAuth, session } = useHeracles();
  const isDirector = session?.role === 'gym_admin' || session?.role === 'super_admin';
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    if (!isOpen || ending) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, ending]);

  if (!isOpen || !student) return null;

  const sem = student.sem || {};
  const isOk = sem.paymentStatus === 'ok';
  const relativeText = formatRelativeDays(sem.daysUntilDue);
  const waUrl = student.phone
    ? buildWhatsAppUrl(student.phone, buildStudentWhatsAppMessage(student))
    : null;

  const studentAssessments = assessments
    .filter((a) => a.student_id === student.id)
    .sort((a, b) => new Date(b.assessed_at) - new Date(a.assessed_at));

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={drawerRef}
        className="w-full max-w-md h-full bg-[#161616] border-l border-white/10 p-6 shadow-2xl flex flex-col justify-between overflow-y-auto no-scrollbar space-y-6"
      >
        <div className="space-y-6">
          {/* Header do Drawer */}
          <div className="flex items-start justify-between pb-4 border-b border-white/[0.08]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <StatusPill status={sem.paymentStatus || 'ok'} size="sm" />
                {sem.isWorkoutBlocked && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EF4444]/20 text-[#EF4444]">
                    Ficha Bloqueada
                  </span>
                )}
              </div>
              <h3 className="text-xl font-extrabold text-white">
                {student.name}
              </h3>
              <p className="text-xs text-[var(--g-mut)] mt-0.5 font-mono">
                CPF: {student.cpf || '—'}
                {!realAuth && <> · PIN: {student.pin_password || '—'}</>}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[var(--g-mut)] hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Ações Imediatas de Cobrança e Regularização */}
          <div className="grid grid-cols-2 gap-2">
            {!isOk && (
              <button
                type="button"
                onClick={() => {
                  onConfirmPix(student.id);
                  onClose();
                }}
                className="py-2.5 px-3 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shadow-lg shadow-[#CCFF00]/10"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Confirmar PIX</span>
              </button>
            )}

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-3 rounded-xl bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#22C55E] border border-[#22C55E]/30 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>

          {realAuth && <AppAccessCard student={student} />}

          {isDirector && <TeacherCard student={student} />}

          <FeelingCard student={student} />

          {/* Dados do Contrato & Plano */}
          <div className="bg-[#1F1F1F] rounded-2xl p-4 border border-white/[0.06] space-y-3 text-xs">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">
              Contrato de Mensalidade
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--g-mut)]">Plano Atual:</span>
              <span className="font-bold text-white">{student.plan_name}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--g-mut)]">Valor:</span>
              <span className="font-extrabold text-[#CCFF00] num-tabular">
                {formatBRL(student.plan_price || 0)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--g-mut)]">Vencimento:</span>
              <span className="font-semibold text-white num-tabular">
                {formatDateBR(student.due_date)} ({relativeText})
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--g-mut)]">Ofensiva (Streak):</span>
              <span className="font-bold text-[#F59E0B] flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 fill-[#F59E0B]" />
                <span>{student.streak_count || 0} dias consecutivos</span>
              </span>
            </div>
          </div>

          {/* Ficha de Treino & Prescrição */}
          <div className="bg-[#1F1F1F] rounded-2xl p-4 border border-white/[0.06] space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">
                Ficha de Treino
              </div>
              {student.workout_request && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EF4444]/20 text-[#EF4444]">
                  Solicitou Nova Ficha
                </span>
              )}
            </div>

            <p className="text-[var(--g-mut)] text-xs">
              Último registro de treino:{' '}
              <strong className="text-white">
                {sem.daysSinceWorkout === 999
                  ? 'Nenhum treino registrado ainda'
                  : `Há ${sem.daysSinceWorkout} dias`}
              </strong>
            </p>

            <button
              type="button"
              onClick={() => {
                onClose();
                onEditWorkout && onEditWorkout(student.id);
              }}
              className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <Dumbbell className="w-4 h-4 text-[#CCFF00]" />
              <span>Editar Divisões de Treino (A–E)</span>
            </button>
          </div>

          {/* Avaliações Físicas Recentes */}
          <div className="bg-[#1F1F1F] rounded-2xl p-4 border border-white/[0.06] space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">
                Histórico de Avaliações ({studentAssessments.length})
              </div>
              <span className="flex items-center gap-3">
                {studentAssessments.length > 0 && (
                  <Link to={`/gym/avaliacao/${student.id}`} onClick={onClose} className="text-[11px] font-bold text-white hover:underline">
                    Evolução e PDF
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => onOpenAssessment(student)}
                  className="text-[11px] font-bold text-[#CCFF00] hover:underline flex items-center gap-1"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>+ Avaliar</span>
                </button>
              </span>
            </div>

            {studentAssessments.length === 0 ? (
              <p className="text-xs text-[var(--g-mut)]">
                Nenhuma avaliação física cadastrada para este aluno.
              </p>
            ) : (
              <div className="space-y-2">
                {studentAssessments.slice(0, 3).map((a) => (
                  <div
                    key={a.id}
                    className="p-2.5 bg-[#161616] rounded-xl flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-white">
                        {a.weight_kg} kg
                      </span>
                      <span className="text-[10px] text-[var(--g-mut)] ml-2">
                        {formatDateBR(a.assessed_at)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--g-mut)] font-mono">
                      Braço: {a.arm_cm || '—'}cm · Cintura: {a.waist_cm || '—'}cm
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isDirector && <PaymentsCard student={student} />}

          {/* Anamnese Médica */}
          <div className="bg-[#1F1F1F] rounded-2xl p-4 border border-white/[0.06] space-y-1.5 text-xs">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">
              Anamnese & Restrições Médicas
            </div>
            <p className="text-white/80 leading-relaxed">
              {student.medical_notes || 'Anamnese não preenchida.'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs uppercase tracking-wider"
          >
            Fechar Detalhes
          </button>
          <button
            type="button"
            onClick={() => setEnding(true)}
            className="w-full py-2 rounded-xl text-[#EF4444]/80 hover:text-[#EF4444] hover:bg-[#EF4444]/10 font-bold text-xs inline-flex items-center justify-center gap-1.5"
          >
            <UserX className="w-4 h-4" /> Encerrar matrícula
          </button>
        </div>
      </div>

      <EndEnrollmentModal
        student={student}
        isOpen={ending}
        onClose={() => setEnding(false)}
        onDone={() => {
          setEnding(false);
          onClose();
        }}
      />
    </div>
  );
}

// Acesso do aluno ao app: CPF + PIN de 6 dígitos (login real)
function AppAccessCard({ student: initial }) {
  const { store, createStudentAccess, resetStudentPin } = useHeracles();
  // a ficha aberta é uma cópia; lê a versão atual para ver o acesso novo na hora
  const student = (store?.students || []).find((s) => s.id === initial.id) || initial;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // o PIN não fica guardado: aparece só aqui, logo depois de criado ou trocado
  const [pin, setPin] = useState('');
  const hasAccess = Boolean(student.auth_uid);

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      const r = await fn(student.id);
      setPin(r?.pin || '');
    } catch (err) {
      setError(err?.message || 'Não foi possível concluir.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-[#1F1F1F] rounded-2xl p-4 border border-white/[0.06] space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">Acesso ao app</span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${hasAccess ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-white/10 text-[var(--g-mut)]'}`}>
          {hasAccess ? 'Ativo' : 'Sem acesso'}
        </span>
      </div>
      {hasAccess ? (
        <div className="flex items-center justify-between gap-3">
          {pin ? (
            <span className="text-[var(--g-mut)]">
              PIN novo: <span className="font-mono font-bold text-[#CCFF00] tracking-[0.25em]">{pin}</span>
              <span className="block text-[10px] mt-0.5">Passe ao aluno agora: ele não fica salvo.</span>
            </span>
          ) : (
            <span className="text-[var(--g-mut)]">Esqueceu o PIN? Gere um novo.</span>
          )}
          <button type="button" disabled={busy} onClick={() => run(resetStudentPin)} className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white font-bold disabled:opacity-50">
            {busy ? 'Gerando…' : 'Novo PIN'}
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="text-[var(--g-mut)]">O aluno entra com CPF e um PIN de 6 dígitos.</span>
          <button type="button" disabled={busy} onClick={() => run(createStudentAccess)} className="shrink-0 px-3 py-1.5 rounded-lg bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] font-extrabold disabled:opacity-50">
            {busy ? 'Criando…' : 'Criar acesso'}
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-[#EF4444] font-semibold">{error}</p>}
    </div>
  );
}

// Professor responsável: o professor só vê os alunos dele
function TeacherCard({ student: initial }) {
  const { store, instructorList, setStudentInstructor } = useHeracles();
  const student = (store?.students || []).find((s) => s.id === initial.id) || initial;
  const teachers = instructorList();
  const [error, setError] = useState('');
  return (
    <div className="bg-[#1F1F1F] rounded-2xl p-4 border border-white/[0.06] space-y-2 text-xs">
      <label htmlFor="teacher-pick" className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">Professor responsável</label>
      {teachers.length === 0 ? (
        <p className="text-[var(--g-mut)]">Nenhum professor cadastrado nesta unidade. O master cadastra em Equipe.</p>
      ) : (
        <select
          id="teacher-pick"
          value={student.instructor_id || ''}
          onChange={async (e) => {
            setError('');
            try {
              await setStudentInstructor(student.id, e.target.value || null);
            } catch (err) {
              setError(err?.message || 'Não foi possível salvar.');
            }
          }}
          className="w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
        >
          <option value="">Sem professor (só a direção vê)</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      )}
      {error && <p role="alert" className="text-[#EF4444] font-semibold">{error}</p>}
    </div>
  );
}

// Como o aluno sentiu os últimos treinos (ele marca ao concluir)
function FeelingCard({ student }) {
  const { store } = useHeracles();
  const f = feelingSummary(store?.workout_logs || [], student.id);
  if (!f.total) return null;
  return (
    <div className="bg-[#1F1F1F] rounded-2xl p-4 border border-white/[0.06] space-y-2 text-xs">
      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">Como o aluno sente o treino</div>
      <div className="flex gap-1.5">
        {f.recent.map((x, i) => (
          <span key={i} title={x.label} className={`px-2 py-1 rounded-lg text-[10px] font-bold ${x.tone}`}>{x.short}</span>
        ))}
      </div>
      {f.tip && <p className="text-white/90 font-semibold">{f.tip}</p>}
    </div>
  );
}

// Pagamentos do aluno com recibo (diretor)
function PaymentsCard({ student }) {
  const { store } = useHeracles();
  const [open, setOpen] = useState(null);
  const academy = (store?.academies || []).find((a) => a.id === student.academy_id);
  const list = (store?.payments || [])
    .filter((p) => p.student_id === student.id)
    .sort((a, b) => String(b.paid_at).localeCompare(String(a.paid_at)))
    .slice(0, 6);
  return (
    <div className="bg-[#1F1F1F] rounded-2xl p-4 border border-white/[0.06] space-y-2 text-xs">
      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">Pagamentos</div>
      {list.length === 0 ? (
        <p className="text-[var(--g-mut)]">Nenhum pagamento registrado.</p>
      ) : (
        <ul className="divide-y divide-white/[0.06]">
          {list.map((p) => (
            <li key={p.id} className="py-1.5 flex items-center justify-between gap-2">
              <span className="text-white/90">{formatDateBR(String(p.paid_at).slice(0, 10))} · {formatBRL(p.amount)}</span>
              <button type="button" onClick={() => setOpen(p)} className="text-[11px] font-bold text-[#CCFF00] hover:underline">Recibo</button>
            </li>
          ))}
        </ul>
      )}
      <ReceiptModal payment={open} student={student} academy={academy} onClose={() => setOpen(null)} />
    </div>
  );
}
