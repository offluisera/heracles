// Lembrete semanal de backup (no plano Spark não há exportação agendada; no Blaze dá para automatizar)
import React, { useState } from 'react';
import { DatabaseBackup } from 'lucide-react';

export const BACKUP_EVERY_DAYS = 7;

export function lastBackupAt(auditLog = []) {
  const fromLog = auditLog.filter((e) => e.action === 'backup_export').map((e) => e.at).sort().pop() || null;
  let local = null;
  try {
    local = localStorage.getItem('heracles_last_backup_at');
  } catch {
    local = null;
  }
  return [fromLog, local].filter(Boolean).sort().pop() || null;
}

export default function BackupReminderCard({ auditLog = [], onExportBackup }) {
  const [busy, setBusy] = useState(false);
  const last = lastBackupAt(auditLog);
  const days = last ? Math.floor((Date.now() - Date.parse(last)) / 86400000) : null;
  if (days !== null && days < BACKUP_EVERY_DAYS) return null;

  const run = async () => {
    setBusy(true);
    try {
      await onExportBackup();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ms-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[#F59E0B]/30">
      <div className="flex items-start gap-3">
        <DatabaseBackup className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-white">
            {days === null ? 'Nenhum backup baixado ainda' : `Último backup há ${days} dias`}
          </p>
          <p className="text-xs text-[#8E8E93]">
            Baixe uma cópia de tudo toda semana e guarde fora do computador (Drive, pendrive). O arquivo tem dados pessoais: não compartilhe.
          </p>
        </div>
      </div>
      <button type="button" onClick={run} disabled={busy} className="ms-btn-primary !h-9 !px-4 shrink-0 disabled:opacity-50">
        {busy ? 'Gerando…' : 'Baixar backup agora'}
      </button>
    </div>
  );
}
