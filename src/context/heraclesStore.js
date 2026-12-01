// Contexto do HERACLES sem dependências pesadas: a landing (PublicProvider) e o app (HeraclesProvider)
// usam o mesmo contexto, mas só o app carrega o Firebase.
import { createContext, useContext } from 'react';

export const HeraclesContext = createContext(null);

// marca no navegador que há login real ativo: a landing abre o app completo para quem está logado
export const SIGNED_IN_HINT = 'heracles_signed_in';

export function useHeracles() {
  const ctx = useContext(HeraclesContext);
  if (!ctx) throw new Error('useHeracles deve ser utilizado dentro de HeraclesProvider');
  return ctx;
}
