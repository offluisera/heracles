// Aceite dos Termos e da Política de privacidade no primeiro acesso (e quando a versão muda)
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';

const FREE_PATHS = ['/termos', '/privacidade', '/status', '/', '/login', '/demo/aluno'];

export default function TermsGate() {
  const { session, needsTermsAcceptance, acceptTerms, logout } = useHeracles();
  const { pathname } = useLocation();
  const [agree, setAgree] = useState(false);
  const [health, setHealth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!needsTermsAcceptance || FREE_PATHS.includes(pathname)) return null;
  const isStudent = session?.role === 'student';

  const submit = async (e) => {
    e.preventDefault();
    if (!agree) return setError('Para continuar, marque que leu e aceita os termos.');
    setBusy(true);
    setError('');
    try {
      await acceptTerms({ healthConsent: health });
    } catch (err) {
      setError(err?.message || 'Não foi possível registrar o aceite. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="terms-title">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-[#161616] border border-white/10 p-6 space-y-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 grid place-items-center text-[#CCFF00]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 id="terms-title" className="text-lg font-extrabold text-white">Seus dados no HERACLES</h2>
        </div>
        <p className="text-sm text-[#B8B8BE] leading-relaxed">
          {isStudent
            ? 'Antes de usar o app, leia como guardamos seus dados de cadastro, treino e saúde.'
            : 'Antes de usar o painel, leia como o sistema guarda os dados da academia e dos alunos.'}
        </p>

        <label className="flex items-start gap-2.5 text-sm text-white cursor-pointer">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 accent-[#CCFF00]" />
          <span>
            Li e aceito os{' '}
            <Link to="/termos" target="_blank" className="underline text-[#CCFF00]">Termos de uso</Link> e a{' '}
            <Link to="/privacidade" target="_blank" className="underline text-[#CCFF00]">Política de privacidade</Link>.
          </span>
        </label>

        {isStudent && (
          <label className="flex items-start gap-2.5 text-sm text-white cursor-pointer">
            <input type="checkbox" checked={health} onChange={(e) => setHealth(e.target.checked)} className="mt-1 accent-[#CCFF00]" />
            <span>
              Autorizo a academia a usar meus dados de saúde (observações, avaliações físicas e cargas) para montar meu treino.
              <span className="block text-xs text-[#8E8E93] mt-0.5">Opcional. Você pode revogar quando quiser em Perfil → Meus dados.</span>
            </span>
          </label>
        )}

        {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}

        <div className="flex gap-2">
          <button type="button" onClick={logout} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold">
            Sair
          </button>
          <button type="submit" disabled={busy} className="flex-1 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold disabled:opacity-50">
            {busy ? 'Salvando…' : 'Aceitar e continuar'}
          </button>
        </div>
      </form>
    </div>
  );
}
