// Importar alunos por planilha: colar do Excel/Google Planilhas ou enviar CSV → prévia → importar → (opcional) criar acessos
import React, { useMemo, useRef, useState } from 'react';
import { X, Upload, FileSpreadsheet, Download, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useHeracles } from '../../../context/HeraclesContext';
import { parseTable, validateRows, missingRequiredColumns, TEMPLATE_CSV } from '../../../utils/studentImport';
import { formatBRL, formatCPF, formatDateBR, formatPhoneBR } from '../../../utils/formatters';

const STATUS = {
  ok: { icon: CheckCircle2, color: '#22C55E', label: 'Ok' },
  warn: { icon: AlertTriangle, color: '#F59E0B', label: 'Atenção' },
  error: { icon: XCircle, color: '#EF4444', label: 'Erro' },
  skip: { icon: XCircle, color: '#8E8E93', label: 'Pulado' },
};

export default function ImportStudentsModal({ isOpen, onClose, academyId }) {
  const { store, importStudents, createStudentAccess, realAuth } = useHeracles();
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [defaultPlanId, setDefaultPlanId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [importedIds, setImportedIds] = useState(null);
  const [access, setAccess] = useState({ done: 0, failed: 0, running: false, stopped: '' });
  const fileRef = useRef(null);

  const plans = (store?.plans || []).filter((p) => p.active !== false);
  const existing = (store?.students || []).filter((s) => s.academy_id === academyId);
  const table = useMemo(() => parseTable(text), [text]);
  const missing = table.headers.length ? missingRequiredColumns(table.headers) : [];
  const rows = useMemo(
    () => (missing.length || !table.rows.length ? [] : validateRows(table, { plans, defaultPlanId: defaultPlanId || plans[0]?.id, existing })),
    [table, missing.length, plans, defaultPlanId, existing]
  );
  const importable = rows.filter((r) => r.status === 'ok' || r.status === 'warn');
  const counts = rows.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {});

  if (!isOpen) return null;

  const close = () => {
    if (busy || access.running) return;
    setText('');
    setFileName('');
    setImportedIds(null);
    setAccess({ done: 0, failed: 0, running: false, stopped: '' });
    setError('');
    onClose();
  };

  const readFile = (file) => {
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) {
      setError('Arquivo do Excel: abra a planilha, selecione tudo (Ctrl+A), copie e cole no campo abaixo. Ou salve como CSV.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      let content = String(reader.result || '');
      // CSV salvo pelo Excel no Windows costuma vir em Latin-1: tenta de novo se aparecer caractere quebrado
      if (content.includes('�')) {
        const r2 = new FileReader();
        r2.onload = () => setText(String(r2.result || ''));
        r2.readAsText(file, 'windows-1252');
      } else setText(content);
      setFileName(file.name);
      setError('');
    };
    reader.readAsText(file, 'utf-8');
  };

  const downloadTemplate = () => {
    const blob = new Blob(['﻿' + TEMPLATE_CSV], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo_importacao_alunos.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const runImport = async () => {
    setBusy(true);
    setError('');
    try {
      const ids = await importStudents(importable.map((r) => r.data));
      setImportedIds(ids);
    } catch (err) {
      setError(err?.message || 'Não foi possível importar.');
    } finally {
      setBusy(false);
    }
  };

  // cria o acesso ao app um por um (o Firebase limita contas novas por hora vindas do mesmo lugar)
  const runAccess = async () => {
    setAccess({ done: 0, failed: 0, running: true, stopped: '' });
    let done = 0;
    let failed = 0;
    for (const id of importedIds) {
      try {
        await createStudentAccess(id);
        done += 1;
      } catch (err) {
        failed += 1;
        if (/too-many|muitas|quota|limite/i.test(String(err?.message || err?.code || ''))) {
          setAccess({ done, failed, running: false, stopped: 'O Firebase pausou a criação de contas (limite por hora). Continue depois na ficha de cada aluno.' });
          return;
        }
      }
      setAccess({ done, failed, running: true, stopped: '' });
    }
    setAccess({ done, failed, running: false, stopped: '' });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md grid place-items-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="imp-title">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto no-scrollbar rounded-3xl bg-[#161616] border border-white/10 p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="imp-title" className="text-lg font-extrabold text-white inline-flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#CCFF00]" /> Importar alunos
            </h2>
            <p className="text-xs text-[var(--g-mut)] mt-0.5">
              Colunas: <strong className="text-white">nome</strong> e <strong className="text-white">cpf</strong> (obrigatórias), telefone, plano, vencimento, nascimento e observações.
            </p>
          </div>
          <button type="button" onClick={close} aria-label="Fechar" className="p-1.5 rounded-xl text-[var(--g-mut)] hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {importedIds ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#22C55E]/30 bg-[#22C55E]/[0.06] p-4 text-sm text-white">
              <strong>{importedIds.length} alunos importados.</strong>{' '}
              {realAuth ? 'Eles ainda não têm acesso ao app.' : 'No modo demonstração o PIN é o final do CPF.'}
            </div>
            {realAuth && (
              <div className="rounded-2xl border border-white/10 bg-[#101010] p-4 space-y-3 text-xs">
                <p className="text-white font-bold">Criar acesso ao app (CPF + PIN de 6 números)</p>
                <p className="text-[var(--g-mut)]">
                  O Firebase aceita cerca de 100 contas novas por hora. Se parar, continue depois em cada ficha (botão "Criar acesso").
                </p>
                {access.running || access.done || access.failed ? (
                  <div className="space-y-2">
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-[#CCFF00] rounded-full transition-[width]" style={{ width: `${((access.done + access.failed) / importedIds.length) * 100}%` }} />
                    </div>
                    <p className="text-white num-tabular">
                      {access.done} de {importedIds.length} com acesso{access.failed ? ` · ${access.failed} com erro` : ''}
                      {access.running ? '…' : ''}
                    </p>
                    {access.stopped && <p className="text-[#F59E0B] font-semibold">{access.stopped}</p>}
                  </div>
                ) : (
                  <button type="button" onClick={runAccess} className="px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] font-extrabold">
                    Criar acesso para os {importedIds.length}
                  </button>
                )}
              </div>
            )}
            <div className="flex justify-end">
              <button type="button" onClick={close} disabled={access.running} className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold disabled:opacity-50">
                Concluir
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <input ref={fileRef} type="file" accept=".csv,.txt,.tsv,.xls,.xlsx" className="hidden" onChange={(e) => readFile(e.target.files?.[0])} />
              <button type="button" onClick={() => fileRef.current?.click()} className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5">
                <Upload className="w-4 h-4" /> Enviar CSV
              </button>
              <button type="button" onClick={downloadTemplate} className="px-3.5 py-2 rounded-xl text-[var(--g-mut)] hover:text-white text-xs font-bold inline-flex items-center gap-1.5">
                <Download className="w-4 h-4" /> Baixar modelo
              </button>
              {fileName && <span className="text-[11px] text-[var(--g-mut)]">{fileName}</span>}
            </div>

            <label className="block space-y-1.5">
              <span className="text-[11px] font-bold text-white">Ou cole aqui as linhas da planilha (com a linha de títulos)</span>
              <textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setFileName('');
                }}
                rows={5}
                placeholder={'nome;cpf;telefone;plano;vencimento\nAna Clara Menezes;529.982.247-25;11987654321;Mensal;10/12/2026'}
                className="w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder:text-white/25 focus:outline-none focus:border-[#CCFF00]"
              />
            </label>

            {plans.length > 0 && (
              <label className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[var(--g-mut)]">Quando o plano não bater com nenhum cadastrado, usar:</span>
                <select
                  value={defaultPlanId || plans[0]?.id}
                  onChange={(e) => setDefaultPlanId(e.target.value)}
                  className="bg-[#101010] border border-white/10 rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-[#CCFF00]"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} · {formatBRL(p.price)}</option>
                  ))}
                </select>
              </label>
            )}

            {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}
            {missing.length > 0 && (
              <p role="alert" className="text-xs font-semibold text-[#EF4444]">
                Não achei a coluna {missing.join(' e ')}. Confira a linha de títulos (ex.: nome;cpf;telefone).
              </p>
            )}

            {rows.length > 0 && (
              <>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                  {['ok', 'warn', 'error', 'skip'].map((k) =>
                    counts[k] ? (
                      <span key={k} className="px-2 py-1 rounded-full" style={{ background: `${STATUS[k].color}22`, color: STATUS[k].color }}>
                        {STATUS[k].label}: {counts[k]}
                      </span>
                    ) : null
                  )}
                </div>
                <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
                  <table className="w-full text-[11px] min-w-[760px]">
                    <thead className="bg-white/[0.03] text-[var(--g-mut)] text-left">
                      <tr>
                        <th className="px-2.5 py-2 font-semibold">Linha</th>
                        <th className="px-2.5 py-2 font-semibold">Nome</th>
                        <th className="px-2.5 py-2 font-semibold">CPF</th>
                        <th className="px-2.5 py-2 font-semibold">Telefone</th>
                        <th className="px-2.5 py-2 font-semibold">Plano</th>
                        <th className="px-2.5 py-2 font-semibold">Vencimento</th>
                        <th className="px-2.5 py-2 font-semibold">Situação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {rows.slice(0, 300).map((r) => {
                        const st = STATUS[r.status];
                        const Icon = st.icon;
                        return (
                          <tr key={r.line} className={r.status === 'error' || r.status === 'skip' ? 'opacity-60' : ''}>
                            <td className="px-2.5 py-1.5 num-tabular text-[var(--g-mut)]">{r.line}</td>
                            <td className="px-2.5 py-1.5 text-white font-semibold">{r.data.name || '—'}</td>
                            <td className="px-2.5 py-1.5 num-tabular text-white whitespace-nowrap">{r.data.cpf ? formatCPF(r.data.cpf) : '—'}</td>
                            <td className="px-2.5 py-1.5 num-tabular text-white whitespace-nowrap">{r.data.phone ? formatPhoneBR(r.data.phone) : '—'}</td>
                            <td className="px-2.5 py-1.5 text-white">{r.data.plan_name} · {formatBRL(r.data.plan_price)}</td>
                            <td className="px-2.5 py-1.5 num-tabular text-white whitespace-nowrap">{formatDateBR(r.data.due_date)}</td>
                            <td className="px-2.5 py-1.5">
                              <span className="inline-flex items-start gap-1" style={{ color: st.color }}>
                                <Icon className="w-3.5 h-3.5 shrink-0 mt-px" />
                                <span>{[...r.errors, ...r.warnings].join(' · ') || st.label}</span>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {rows.length > 300 && <p className="text-[11px] text-[var(--g-mut)]">Mostrando as 300 primeiras linhas da prévia; todas as válidas serão importadas.</p>}
              </>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button type="button" onClick={close} className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold">
                Cancelar
              </button>
              <button
                type="button"
                onClick={runImport}
                disabled={busy || importable.length === 0}
                className="px-4 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold disabled:opacity-40"
              >
                {busy ? 'Importando…' : importable.length ? `Importar ${importable.length} ${importable.length === 1 ? 'aluno' : 'alunos'}` : 'Importar'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
