// Faixas fixas do master, em qualquer tela (inclusive /gym e /app, que não têm header):
//  - "Entrar como": o master está vendo o sistema como outra pessoa (com tempo restante)
//  - "Operando": o master abriu o painel de uma academia (sempre com "Voltar ao master")
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useHeracles } from '../../context/HeraclesContext';

const barCls =
  'sticky top-0 z-[70] bg-[#F59E0B] text-[#101010] px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-3';
const btnCls = 'h-8 px-3.5 rounded-full bg-[#101010] text-white hover:bg-black font-bold transition-colors';

export default function ImpersonationBar() {
  const { session, store, endImpersonation, selectActiveAcademy } = useHeracles();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const until = session?.impersonation?.until;
  const [, tick] = useState(0);

  useEffect(() => {
    if (!until) return undefined;
    const id = setInterval(() => tick((n) => n + 1), 20000);
    return () => clearInterval(id);
  }, [until]);

  if (session?.impersonation) {
    const minutes = Math.max(0, Math.ceil((until - Date.now()) / 60000));
    return (
      <aside role="status" aria-label="Você está acessando como outra pessoa" className={barCls}>
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#101010] animate-pulse motion-reduce:animate-none" aria-hidden="true" />
          Você está como <strong className="font-extrabold">{session.name}</strong>
          <span className="opacity-70">· termina em {minutes} min</span>
        </span>
        <button
          type="button"
          onClick={() => {
            endImpersonation();
            navigate('/master/equipe');
          }}
          className={btnCls}
        >
          Voltar ao master
        </button>
      </aside>
    );
  }

  // master operando uma academia (fora do painel master)
  const operating =
    session?.role === 'super_admin' &&
    session.academyId &&
    (pathname.startsWith('/gym') || pathname.startsWith('/app'))
      ? (store?.academies || []).find((a) => a.id === session.academyId)
      : null;

  if (!operating) return null;

  return (
    <aside role="status" aria-label="Você está operando uma academia" className={barCls}>
      <span className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#101010]" aria-hidden="true" />
        Operando <strong className="font-extrabold">{operating.name}</strong>
        <span className="opacity-70 hidden sm:inline">· como master</span>
      </span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate(pathname.startsWith('/app') ? '/gym' : '/app')}
          className="h-8 px-3.5 rounded-full bg-[#101010]/10 hover:bg-[#101010]/20 font-bold transition-colors"
        >
          {pathname.startsWith('/app') ? 'Painel da academia' : 'App do aluno'}
        </button>
        <button
          type="button"
          onClick={() => {
            selectActiveAcademy(null);
            navigate('/master/academias');
          }}
          className={btnCls}
        >
          Voltar ao master
        </button>
      </span>
    </aside>
  );
}
