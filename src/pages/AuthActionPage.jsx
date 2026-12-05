// /auth/acao — abre pelos links dos e-mails do Firebase (URL de ação personalizada no Console).
// resetPassword: cria a senha nova. verifyEmail: confirma o e-mail. Outro modo: aviso simples.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { REAL_AUTH, checkResetCode, finishPasswordReset, confirmEmailLink } from '../lib/realAuth';

const MIN = 8;
const inputClass =
  'w-full h-12 rounded-[14px] bg-[#0E0E0E] border border-white/[0.10] px-4 pr-12 text-base sm:text-sm text-white placeholder:text-white/25 transition-[border-color,box-shadow] duration-200 hover:border-white/[0.18] focus:border-[#CCFF00] focus:shadow-[0_0_0_4px_rgba(204,255,0,0.12)] focus:outline-none';
const labelClass = 'block text-xs font-semibold text-[#B8B8BE] mb-2';
const buttonClass =
  'btn-kinetic-primary disabled:opacity-60 w-full h-12 rounded-full font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2';

function Shell({ children }) {
  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-12">
      <div className="relative w-full max-w-md rounded-[28px] border border-white/[0.08] bg-[#151515] p-7 sm:p-9 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        <span
          aria-hidden="true"
          className="absolute top-0 left-8 right-8 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#CCFF00] to-transparent"
        />
        <img src="/heracles-favicon.svg" alt="HERACLES." width="44" height="44" className="rounded-xl mb-6" />
        {children}
      </div>
    </main>
  );
}

function Message({ ok, title, text }) {
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <>
      <Icon className={`w-8 h-8 mb-4 ${ok ? 'text-[#CCFF00]' : 'text-[#EF4444]'}`} aria-hidden="true" />
      <h1 className="font-display-heracles text-3xl sm:text-4xl uppercase text-white leading-[0.95]">{title}</h1>
      <p className="text-sm text-[#A1A1A6] mt-3 leading-relaxed">{text}</p>
      <Link to="/login" className={`${buttonClass} mt-8`}>
        Ir para o login <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </>
  );
}

function ResetPassword({ code }) {
  const [state, setState] = useState('checking'); // checking | form | saving | done | error
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);

  useEffect(() => {
    let alive = true;
    checkResetCode(code).then(
      (mail) => alive && (setEmail(mail), setState('form')),
      (err) => alive && (setError(err.message), setState('error'))
    );
    return () => {
      alive = false;
    };
  }, [code]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (pw.length < MIN) return setError(`Use pelo menos ${MIN} caracteres.`);
    if (pw !== pw2) return setError('As duas senhas não são iguais.');
    setState('saving');
    try {
      await finishPasswordReset(code, pw);
      setState('done');
    } catch (err) {
      setError(err.message);
      setState('form');
    }
  };

  if (state === 'checking')
    return (
      <div className="flex items-center gap-3 text-sm text-[#A1A1A6]">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Conferindo o link…
      </div>
    );
  if (state === 'error') return <Message title="Link inválido" text={error} />;
  if (state === 'done')
    return <Message ok title="Senha nova salva" text="Pronto. Entre com o seu e-mail e a senha que você acabou de criar." />;

  return (
    <>
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/25 bg-[#CCFF00]/[0.07] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#CCFF00]">
        <KeyRound className="w-3 h-3" aria-hidden="true" /> Nova senha
      </div>
      <h1 className="font-display-heracles text-3xl sm:text-4xl uppercase text-white mt-3 leading-[0.95]">Crie sua senha</h1>
      <p className="text-sm text-[#8E8E93] mt-2 leading-relaxed">
        Para <span className="text-white font-semibold break-all">{email}</span>
      </p>

      <form onSubmit={submit} className="space-y-4 mt-7">
        <div>
          <label htmlFor="pw" className={labelClass}>
            Senha nova <span className="font-normal text-[#8E8E93]">(mín. {MIN} caracteres)</span>
          </label>
          <div className="relative">
            <input
              id="pw"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              autoFocus
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? 'Esconder senha' : 'Mostrar senha'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full grid place-items-center text-[#8E8E93] hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="pw2" className={labelClass}>
            Repita a senha
          </label>
          <input
            id="pw2"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            className={inputClass}
          />
        </div>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-[14px] p-3 bg-[#EF4444]/10 border border-[#EF4444]/50 text-sm font-semibold text-[#FCA5A5]">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#EF4444]" aria-hidden="true" /> {error}
          </p>
        )}

        <button type="submit" disabled={state === 'saving'} className={buttonClass}>
          {state === 'saving' ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : 'Salvar senha'}
        </button>
      </form>
    </>
  );
}

function VerifyEmail({ code }) {
  const [state, setState] = useState('checking');
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    confirmEmailLink(code).then(
      () => alive && setState('done'),
      (err) => alive && (setError(err.message), setState('error'))
    );
    return () => {
      alive = false;
    };
  }, [code]);
  if (state === 'checking')
    return (
      <div className="flex items-center gap-3 text-sm text-[#A1A1A6]">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Confirmando…
      </div>
    );
  if (state === 'error') return <Message title="Link inválido" text={error} />;
  return <Message ok title="E-mail confirmado" text="Obrigado. Seu e-mail está confirmado." />;
}

export default function AuthActionPage() {
  const [params] = useSearchParams();
  const mode = params.get('mode');
  const code = params.get('oobCode');

  let body;
  if (!REAL_AUTH) body = <Message title="Indisponível" text="Esta página só funciona no site oficial." />;
  else if (!code) body = <Message title="Link incompleto" text="Abra o link direto do e-mail, sem cortar nada." />;
  else if (mode === 'resetPassword') body = <ResetPassword code={code} />;
  else if (mode === 'verifyEmail') body = <VerifyEmail code={code} />;
  else body = <Message title="Link não reconhecido" text="Fale com o suporte da sua academia se precisar de ajuda." />;

  return <Shell>{body}</Shell>;
}
