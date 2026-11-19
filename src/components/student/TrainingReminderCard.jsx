// Lembrete de treino: o aluno escolhe depois de quantos dias sem treinar quer ser lembrado
import React, { useState } from 'react';
import { BellRing } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import {
  REMINDER_OPTIONS,
  DEFAULT_REMINDER_DAYS,
  enableReminderNotifications,
  notificationPermission,
  notificationsSupported,
  isStandalone,
} from '../../lib/pwa';

export default function TrainingReminderCard({ student }) {
  const { setMyReminder, showToast, session } = useHeracles();
  const days = student.reminder_opt ?? DEFAULT_REMINDER_DAYS;
  const [perm, setPerm] = useState(notificationPermission());
  const isStudent = session?.role === 'student';

  const turnOnPhone = async () => {
    const res = await enableReminderNotifications();
    setPerm(notificationPermission());
    if (!res.notify) showToast('Notificações bloqueadas. Libere nas configurações do navegador.', 'error');
    else if (res.background) showToast('Pronto! O celular avisa mesmo com o app fechado.');
    else showToast(isStandalone() ? 'Avisos ligados. Você recebe o lembrete ao abrir o celular com o app.' : 'Avisos ligados. Instale o app para receber com ele fechado.');
  };

  return (
    <section className="gym-card space-y-3" aria-labelledby="rem-title">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 flex items-center justify-center text-[#CCFF00]">
          <BellRing className="w-4 h-4" />
        </div>
        <div>
          <h2 id="rem-title" className="text-base font-extrabold tracking-tight text-white">Lembrete de treino</h2>
          <p className="text-[11px] text-[var(--g-mut)]">Avisar quando eu ficar sem treinar por:</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Dias sem treinar">
        {REMINDER_OPTIONS.map((o) => (
          <button
            key={o.days}
            type="button"
            role="radio"
            aria-checked={days === o.days}
            disabled={!isStudent}
            onClick={() => setMyReminder(o.days)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors disabled:opacity-50 ${
              days === o.days ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]' : 'border-white/10 text-[var(--g-mut)] hover:text-white'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {days > 0 && notificationsSupported() && (
        perm === 'granted' ? (
          <p className="text-[11px] text-[#22C55E] font-semibold">Avisos no celular ligados.</p>
        ) : perm === 'denied' ? (
          <p className="text-[11px] text-[var(--g-mut)]">Os avisos estão bloqueados no navegador. O lembrete aparece aqui no app.</p>
        ) : (
          <button type="button" onClick={turnOnPhone} disabled={!isStudent} className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-white disabled:opacity-50">
            Avisar também no celular
          </button>
        )
      )}
    </section>
  );
}
