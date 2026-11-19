// O aluno troca o próprio PIN (6 números), confirmando o PIN atual
import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';

const onlyDigits = (v) => String(v).replace(/\D/g, '').slice(0, 6);

function PinInput({ label, value, onChange, autoComplete }) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-bold text-white">{label}</span>
      <input
        type="password"
        inputMode="numeric"
        autoComplete={autoComplete}
        pattern="[0-9]*"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(onlyDigits(e.target.value))}
        className="w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2.5 text-sm font-mono tracking-[0.4em] text-white focus:outline-none focus:border-[#CCFF00]"
      />
    </label>
  );
}

export default function ChangePinCard() {
  const { changeMyPin } = useHeracles();
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setCur('');
    setNext('');
    setAgain('');
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (next !== again) return setError('Os dois PINs novos não batem.');
    setBusy(true);
    try {
      await changeMyPin(cur, next);
      reset();
      setOpen(false);
    } catch (err) {
      setError(err?.message || 'Não foi possível trocar o PIN.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="gym-card space-y-3" aria-labelledby="pin-title">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 flex items-center justify-center text-[#CCFF00]">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 id="pin-title" className="text-base font-extrabold tracking-tight text-white">PIN de acesso</h2>
            <p className="text-[11px] text-[var(--g-mut)]">6 números que você usa com o CPF para entrar.</p>
          </div>
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-white">
            Trocar
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="space-y-3">
          <PinInput label="PIN atual" value={cur} onChange={setCur} autoComplete="current-password" />
          <PinInput label="PIN novo" value={next} onChange={setNext} autoComplete="new-password" />
          <PinInput label="Repita o PIN novo" value={again} onChange={setAgain} autoComplete="new-password" />
          <p className="text-[10px] text-[var(--g-mut)]">Evite datas de nascimento, 123456 e números repetidos.</p>
          {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { reset(); setOpen(false); }} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-white">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy || cur.length < 4 || next.length !== 6 || again.length !== 6}
              className="flex-1 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold disabled:opacity-40"
            >
              {busy ? 'Salvando…' : 'Salvar PIN'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
