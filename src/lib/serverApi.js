// Chamadas ao worker da VPS (mesmo domínio: /api/...). Manda o ID token do Firebase;
// o servidor confere quem é e se pode. Usado onde o navegador não pode agir sozinho (PIN do aluno).
import { auth } from './firebase';

export async function callServer(path, body) {
  const user = auth?.currentUser;
  if (!user) throw new Error('Entre de novo para continuar.');
  const token = await user.getIdToken();
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Sem conexão com o servidor. Verifique a internet.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Não foi possível concluir agora.');
  return json;
}
