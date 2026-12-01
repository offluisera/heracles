// Recepção: lê o QR do app do aluno (câmera ou leitor USB) ou busca pelo nome/CPF e mostra na hora se está em dia
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CameraOff, Search, ScanLine, CheckCircle2, AlertTriangle, XCircle, LogIn, CalendarCheck } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { parseCheckinPayload } from '../../utils/growth';
import { formatBRL, formatDateBR, getTodayISO } from '../../utils/formatters';
import { upcomingSessions } from '../../utils/classSchedule';

const TONE = {
  ok: { color: '#22C55E', icon: CheckCircle2, title: 'Liberado' },
  expiring: { color: '#F59E0B', icon: AlertTriangle, title: 'Liberado · vence logo' },
  overdue: { color: '#EF4444', icon: XCircle, title: 'Mensalidade vencida' },
};
const hhmm = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function useQrScanner(onCode) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [on, setOn] = useState(false);
  const [error, setError] = useState('');
  const stopRef = useRef(() => {});
  const cbRef = useRef(onCode);
  cbRef.current = onCode;

  const stop = () => {
    stopRef.current();
    setOn(false);
  };

  const start = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Este navegador não libera a câmera. Use o leitor USB ou a busca por nome.');
      return;
    }
    try {
      const detector = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
      // leitor em JS (pesado) só baixa quando o navegador não tem o leitor nativo
      const jsQR = detector ? null : (await import('jsqr')).default;
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();
      setOn(true);
      let raf = 0;
      let last = 0;
      let paused = 0;
      const tick = async (t) => {
        raf = requestAnimationFrame(tick);
        if (t - last < 160 || t < paused || video.readyState < 2) return;
        last = t;
        let text = null;
        try {
          if (detector) {
            const codes = await detector.detect(video);
            text = codes[0]?.rawValue || null;
          } else {
            const canvas = canvasRef.current;
            const w = (canvas.width = Math.min(640, video.videoWidth));
            const h = (canvas.height = Math.round((video.videoHeight / video.videoWidth) * w));
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(video, 0, 0, w, h);
            text = jsQR(ctx.getImageData(0, 0, w, h).data, w, h)?.data || null;
          }
        } catch {
          text = null;
        }
        if (text) {
          paused = t + 2500; // evita ler o mesmo QR várias vezes seguidas
          cbRef.current(text);
        }
      };
      raf = requestAnimationFrame(tick);
      stopRef.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((tr) => tr.stop());
        video.srcObject = null;
      };
    } catch (err) {
      setError(err?.name === 'NotAllowedError' ? 'Câmera bloqueada. Libere o acesso à câmera no navegador.' : 'Não foi possível abrir a câmera.');
    }
  };

  useEffect(() => () => stopRef.current(), []);
  return { videoRef, canvasRef, on, start, stop, error };
}

export default function CheckinPage() {
  const { store, checkInStudent, confirmStudentPayment, session } = useHeracles();
  const metrics = useGymMetrics();
  const academyId = metrics.academy?.id;
  const [result, setResult] = useState(null); // { student, sem, checkin, duplicate } | { error }
  const [query, setQuery] = useState('');
  const [usb, setUsb] = useState('');
  const isDirector = session?.role === 'gym_admin' || session?.role === 'super_admin';

  const handle = async (studentId, method) => {
    try {
      const r = await checkInStudent(studentId, method);
      const student = metrics.students.find((s) => s.id === studentId) || (store?.students || []).find((s) => s.id === studentId);
      setResult({ ...r, student });
      if (navigator.vibrate) navigator.vibrate(r.sem.isWorkoutBlocked ? [80, 60, 80] : 60);
    } catch (err) {
      setResult({ error: err?.message || 'Não foi possível registrar.' });
    }
  };

  const onCode = (text) => {
    const parsed = parseCheckinPayload(text);
    if (!parsed) return setResult({ error: 'QR não reconhecido. Peça para o aluno abrir o QR no app HERACLES.' });
    if (parsed.academyId !== academyId) return setResult({ error: 'Este QR é de outra academia.' });
    handle(parsed.studentId, 'qr');
  };
  const scanner = useQrScanner(onCode);

  const matches = useMemo(() => {
    const q = norm(query.trim());
    if (q.length < 2) return [];
    const digits = query.replace(/\D/g, '');
    return metrics.students
      .filter((s) => norm(s.name).includes(q) || (digits.length >= 3 && String(s.cpf || '').includes(digits)))
      .slice(0, 6);
  }, [query, metrics.students]);

  const today = getTodayISO();
  const todayList = (store?.checkins || [])
    .filter((c) => c.academy_id === academyId && String(c.at).slice(0, 10) === today)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const blockedToday = todayList.filter((c) => c.blocked).length;
  const todaySessions = upcomingSessions(
    (store?.classes || []).filter((c) => c.academy_id === academyId),
    (store?.class_bookings || []).filter((b) => b.academy_id === academyId),
    1
  );

  const r = result && !result.error ? result : null;
  const tone = r ? TONE[r.sem.paymentStatus] || TONE.ok : null;
  const ToneIcon = tone?.icon;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Recepção</h1>
        <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
          {todayList.length} {todayList.length === 1 ? 'entrada' : 'entradas'} hoje
          {blockedToday ? <strong className="text-[#EF4444]"> · {blockedToday} com mensalidade vencida</strong> : null}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-5">
        <div className="space-y-4">
          {/* Resultado */}
          <section aria-live="polite" className="rounded-3xl border p-5 min-h-[150px] flex items-center" style={r ? { borderColor: `${tone.color}66`, background: `${tone.color}12` } : { borderColor: 'rgba(255,255,255,0.08)', background: '#161616' }}>
            {result?.error ? (
              <p className="text-sm font-semibold text-[#EF4444] flex items-center gap-2"><XCircle className="w-5 h-5" /> {result.error}</p>
            ) : r ? (
              <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ToneIcon className="w-10 h-10 shrink-0" style={{ color: tone.color }} />
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: tone.color }}>{tone.title}</div>
                    <div className="text-2xl font-extrabold text-white leading-tight">{r.student?.name}</div>
                    <div className="text-xs text-[var(--g-mut)] mt-1">
                      {r.student?.plan_name} · vence {formatDateBR(r.student?.due_date)}
                      {r.sem.paymentStatus === 'overdue' ? ` · ${Math.abs(r.sem.daysUntilDue)} dias em atraso` : ''}
                    </div>
                    <div className="text-[11px] text-[var(--g-mut)] mt-0.5">
                      {r.duplicate ? `Já tinha entrado às ${hhmm(r.checkin.at)} (não duplicou)` : `Entrada registrada às ${hhmm(r.checkin.at)}`}
                    </div>
                    {r.classBooking && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#CCFF00]/10 border border-[#CCFF00]/30 px-2 py-1 text-[11px] font-bold text-[#CCFF00]">
                        <CalendarCheck className="w-3.5 h-3.5" /> Presença na aula: {r.classBooking.class_name} às {r.classBooking.start}
                      </div>
                    )}
                  </div>
                </div>
                {r.sem.paymentStatus === 'overdue' && isDirector && (
                  <button
                    type="button"
                    onClick={async () => {
                      await confirmStudentPayment(r.student.id, 'pix');
                      setResult(null);
                    }}
                    className="shrink-0 px-4 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold"
                  >
                    Recebeu? Confirmar PIX ({formatBRL(Math.max(0, Number(r.student.plan_price || 0) - Number(r.student.next_discount || 0)))})
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm text-[var(--g-mut)] flex items-center gap-2">
                <ScanLine className="w-5 h-5 text-[#CCFF00]" /> Aponte o QR do app do aluno para a câmera, use o leitor USB ou busque pelo nome.
              </p>
            )}
          </section>

          {/* Câmera */}
          <section className="rounded-3xl bg-[#161616] border border-white/[0.08] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-extrabold text-white">Ler QR pela câmera</h2>
              <button
                type="button"
                onClick={scanner.on ? scanner.stop : scanner.start}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${scanner.on ? 'bg-white/10 text-white' : 'bg-[#CCFF00] text-[#101010]'}`}
              >
                {scanner.on ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                {scanner.on ? 'Desligar câmera' : 'Ligar câmera'}
              </button>
            </div>
            {scanner.error && <p role="alert" className="text-xs text-[#F59E0B]">{scanner.error}</p>}
            <div className={`relative overflow-hidden rounded-2xl bg-black ${scanner.on ? 'aspect-video' : 'h-0'}`}>
              <video ref={scanner.videoRef} playsInline muted className="w-full h-full object-cover" />
              {scanner.on && <div className="absolute inset-[18%] border-2 border-[#CCFF00]/70 rounded-2xl pointer-events-none" aria-hidden="true" />}
            </div>
            <canvas ref={scanner.canvasRef} className="hidden" />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (usb.trim()) onCode(usb.trim());
                setUsb('');
              }}
            >
              <label className="block text-[11px] text-[var(--g-mut)] mb-1">Leitor USB: clique aqui e leia o QR (o leitor digita o código e aperta Enter)</label>
              <input
                value={usb}
                onChange={(e) => setUsb(e.target.value)}
                placeholder="Código do QR"
                className="w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#CCFF00]"
              />
            </form>
          </section>
        </div>

        <div className="space-y-4">
          {/* Busca manual */}
          <section className="rounded-3xl bg-[#161616] border border-white/[0.08] p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-white">Sem QR? Buscar aluno</h2>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--g-mut)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nome ou CPF"
                className="w-full bg-[#101010] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
              />
            </div>
            {matches.length > 0 && (
              <ul className="divide-y divide-white/[0.06]">
                {matches.map((s) => (
                  <li key={s.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{s.name}</div>
                      <div style={{ color: (TONE[s.sem.paymentStatus] || TONE.ok).color }}>{(TONE[s.sem.paymentStatus] || TONE.ok).title}</div>
                    </div>
                    <button type="button" onClick={() => { handle(s.id, 'manual'); setQuery(''); }} className="shrink-0 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-bold inline-flex items-center gap-1">
                      <LogIn className="w-3.5 h-3.5" /> Entrada
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Aulas de hoje: reservas x presenças (a presença marca sozinha na entrada) */}
          {todaySessions.length > 0 && (
            <section className="rounded-3xl bg-[#161616] border border-white/[0.08] p-4 space-y-2">
              <h2 className="text-sm font-extrabold text-white">Aulas de hoje</h2>
              <ul className="divide-y divide-white/[0.06]">
                {todaySessions.map((ss) => {
                  const came = ss.booked.filter((b) => b.attended_at).length;
                  return (
                    <li key={ss.key} className="py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white truncate">{ss.cls.start} · {ss.cls.name}</span>
                        <span className="shrink-0 num-tabular text-[var(--g-mut)]"><strong className="text-[#CCFF00]">{came}</strong>/{ss.booked.length} presentes</span>
                      </div>
                      {ss.booked.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {ss.booked.map((b) => (
                            <span key={b.id} className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${b.attended_at ? 'bg-[#CCFF00]/15 text-[#CCFF00]' : 'bg-white/5 text-[var(--g-mut)]'}`}>
                              {b.student_name}{b.attended_at ? ' ✓' : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Entradas de hoje */}
          <section className="rounded-3xl bg-[#161616] border border-white/[0.08] p-4 space-y-2">
            <h2 className="text-sm font-extrabold text-white">Entradas de hoje</h2>
            {todayList.length === 0 ? (
              <p className="text-xs text-[var(--g-mut)]">Ninguém entrou ainda hoje.</p>
            ) : (
              <ul className="divide-y divide-white/[0.06] max-h-[420px] overflow-y-auto no-scrollbar">
                {todayList.map((c) => (
                  <li key={c.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white truncate">{c.student_name}</span>
                    <span className="shrink-0 num-tabular" style={{ color: (TONE[c.payment_status] || TONE.ok).color }}>
                      {hhmm(c.at)}{c.blocked ? ' · vencida' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
