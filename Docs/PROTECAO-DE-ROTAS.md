# Tarefa: Proteção de rotas e autenticação (Heracles)

> Documento de instruções para o agente (Antigravity). Leia tudo antes de editar qualquer arquivo.
> Stack: React + Vite + react-router-dom v6 + GSAP + Tailwind. Estado global em `src/context/HeraclesContext.jsx`.

---

## 1. Problema

Hoje qualquer pessoa abre `https://site/gym`, `https://site/app` ou `https://site/master` direto na barra de endereço e entra **sem fazer login**.

### Causas encontradas no código (confirmadas)

| # | Onde | Causa |
|---|------|-------|
| 1 | `context/HeraclesContext.jsx`, `useState` de `session` | Se não houver sessão salva e `IS_DEMO` for `true` (o padrão, pois só desliga com `VITE_DEMO_MODE=false`), o contexto **cria uma sessão `gym_admin` automática**. Ou seja, todo visitante já nasce "logado" como diretor. |
| 2 | `App.jsx`, função local `ProtectedRoute` | Usa `session?.role \|\| 'gym_admin'`: sem sessão, assume `gym_admin`. Nunca redireciona para `/login`. Só protege `/gym/mensalidades` e `/gym/caixa`. |
| 3 | `App.jsx`, rotas | `/gym`, `/app` e `/master/*` **não estão envolvidas por nenhum guard**. |
| 4 | `components/auth/ProtectedRoute.jsx` | Existe um guard correto (redireciona para `/login`), mas **não é importado em lugar nenhum**. |
| 5 | `HeraclesContext.jsx`, `selectActiveAcademy` | Se `session` for `null`, cria uma sessão `super_admin` do zero (escalada de privilégio). |
| 6 | `HeraclesContext.jsx`, `impersonateStaffUser` e `selectActiveStudentForPreview` | Não verificam se quem chama é `super_admin` / staff. |
| 7 | `pages/StudentAppPage.jsx` | `store.students.find(...) \|\| store.students[0]`: se não achar o aluno da sessão, mostra **os dados do primeiro aluno** (vazamento). |
| 8 | Sessão em `localStorage` (`heracles_active_session_v1`) | É aceita sem validar. Basta editar o JSON no DevTools para virar `super_admin`. Também não expira. |

---

## 2. Objetivo

1. Nenhuma página protegida renderiza sem sessão válida. Tentativa de acesso direto leva a `/login`.
2. Cada perfil só acessa o que lhe cabe (matriz abaixo). Perfil errado vai para a **sua própria home**, nunca para a página alheia.
3. Depois do login, o usuário volta para a página que tentou abrir (se permitida).
4. Sessão inválida, forjada ou expirada é descartada.
5. **Não alterar o visual** da `LoginPage` nem de nenhuma outra tela. Só lógica.

---

## 3. Matriz de acesso

| Rota | Pública | `student` | `instructor` | `gym_admin` | `super_admin` |
|------|:------:|:---------:|:------------:|:-----------:|:-------------:|
| `/` (landing) | sim | sim | sim | sim | sim |
| `/login` | só visitante* | não | não | não | não |
| `/app` | não | sim (só os próprios dados) | sim (modo preview) | sim (modo preview) | sim (modo preview) |
| `/gym` (layout) e `painel`, `alunos`, `treinos` | não | **não** | sim | sim | sim |
| `/gym/mensalidades`, `/gym/caixa` | não | não | **não** | sim | sim |
| `/master/*` | não | não | não | **não** | sim |

\* Usuário já logado que abre `/login` é redirecionado para a home do seu perfil.

Home de cada perfil: `super_admin → /master`, `gym_admin → /gym`, `instructor → /gym`, `student → /app`.

---

## 4. Escopo

**Fase 1 (fazer agora):** proteção no cliente, tudo descrito nas seções 5 e 6.

**Fase 2 (NÃO iniciar sem confirmação do responsável):** segurança real com Firebase Auth + Firestore Rules (seção 7).

> **Limite honesto da Fase 1:** os dados do sistema vivem em `localStorage`. A Fase 1 impede o acesso por URL e fecha as brechas de lógica, mas um usuário técnico ainda pode mexer no navegador. Segurança de verdade só vem com backend (Fase 2). Registre isso no resumo final.

---

## 5. Passo a passo (Fase 1)

### 5.1 Criar `src/utils/access.js` (arquivo novo)

Fonte única de verdade para papéis e acesso.

```js
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  GYM_ADMIN: 'gym_admin',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
};

export const homeForRole = (role) =>
  ({
    super_admin: '/master',
    gym_admin: '/gym',
    instructor: '/gym',
    student: '/app',
  }[role] || '/login');

// Só caminhos internos. Bloqueia open-redirect ("//evil.com", "https://...").
export const isSafeInternalPath = (p) =>
  typeof p === 'string' && p.startsWith('/') && !p.startsWith('//');

export const canAccessPath = (role, path = '') => {
  if (!role) return false;
  if (path.startsWith('/master')) return role === 'super_admin';
  if (path.startsWith('/gym/mensalidades') || path.startsWith('/gym/caixa'))
    return ['gym_admin', 'super_admin'].includes(role);
  if (path.startsWith('/gym')) return ['gym_admin', 'instructor', 'super_admin'].includes(role);
  if (path.startsWith('/app')) return true;
  return false;
};

export const resolvePostLoginPath = (role, from) =>
  isSafeInternalPath(from) && canAccessPath(role, from) ? from : homeForRole(role);
```

### 5.2 Remover a sessão automática (`HeraclesContext.jsx`)

No `useState` de `session`, apague o bloco que devolve a sessão `gym_admin` de demonstração. Resultado esperado: **sem sessão salva e válida, `session` é `null`**, sempre, inclusive com `IS_DEMO = true`.

`IS_DEMO` continua existindo, mas só controla se o login com credenciais locais é permitido e se botões de reset aparecem. **Nunca** faz login sozinho.

### 5.3 Validar e expirar a sessão (`HeraclesContext.jsx`)

Adicione um TTL e uma função de leitura que valida a sessão contra o `store`:

```js
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas

function readValidSession(store) {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s?.role || !s?.userId) return null;
    if (!s.expiresAt || Date.now() > s.expiresAt) return null;

    if (s.role === 'student') {
      if (!store.students.some((st) => st.id === s.userId)) return null;
    } else {
      const u = store.users.find((x) => x.id === s.userId);
      if (!u || u.role !== s.role) return null;
    }
    return s;
  } catch {
    return null;
  }
}
```

Use no estado inicial: `useState(() => readValidSession(store))` (o `store` já é declarado antes).

Em **todo** lugar que cria sessão (`loginAdmin`, `loginStudentByCPF`, `impersonateStaffUser`), inclua `expiresAt: Date.now() + SESSION_TTL_MS`.

Mais duas coisas:

- Quando `store` mudar (ex.: usuário apagado por `deleteStaffUser`) e a sessão deixar de ser válida, chame `setSession(null)`.
- No listener de `storage` já existente, trate também `SESSION_KEY`: se `e.newValue` for vazio, `setSession(null)`; caso contrário, revalide com `readValidSession`. Assim o logout em uma aba derruba as outras.

### 5.4 Fechar as brechas de privilégio (`HeraclesContext.jsx`)

- `selectActiveAcademy`: remova o fallback que fabrica sessão `super_admin`. Se `!session` ou `session.role !== 'super_admin'`, retorne sem fazer nada.
- `impersonateStaffUser`: só executa se `session?.role === 'super_admin'`. Caso contrário retorna `null`.
- `selectActiveStudentForPreview`: só executa se `session` existir e `session.role !== 'student'`.

### 5.5 Unificar o guard (`components/auth/ProtectedRoute.jsx`)

Substitua o conteúdo por:

```jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useHeracles } from '../../context/HeraclesContext';
import { homeForRole } from '../../utils/access';

export default function ProtectedRoute({ roles, children }) {
  const { session } = useHeracles();
  const location = useLocation();

  // 1) Sem sessão: vai para o login e lembra onde queria ir
  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  // 2) Logado, mas perfil errado: vai para a PRÓPRIA home (evita loop com /login)
  if (roles?.length && !roles.includes(session.role)) {
    return <Navigate to={homeForRole(session.role)} replace />;
  }

  return children;
}
```

Crie também `components/auth/GuestOnlyRoute.jsx`:

```jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useHeracles } from '../../context/HeraclesContext';
import { resolvePostLoginPath } from '../../utils/access';

// Envolve /login. Quem já tem sessão (ou acabou de logar) é enviado ao destino correto.
export default function GuestOnlyRoute({ children }) {
  const { session } = useHeracles();
  const location = useLocation();

  if (session) {
    return <Navigate to={resolvePostLoginPath(session.role, location.state?.from)} replace />;
  }
  return children;
}
```

### 5.6 Reescrever as rotas (`App.jsx`)

1. **Apague** a função local `ProtectedRoute` (a que usa `|| 'gym_admin'`) e importe a de `./components/auth/ProtectedRoute`.
2. Importe `GuestOnlyRoute`.
3. Envolva as rotas:

```jsx
<Route path="/" element={<LandingPage />} />

<Route
  path="/login"
  element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>}
/>

<Route
  path="/gym"
  element={
    <ProtectedRoute roles={['gym_admin', 'instructor', 'super_admin']}>
      <GymLayout />
    </ProtectedRoute>
  }
>
  <Route index element={<Navigate to="painel" replace />} />
  <Route path="painel" element={<GymOverviewPage />} />
  <Route path="alunos" element={<GymStudentsPage />} />
  <Route path="treinos" element={<GymWorkoutsPage />} />
  <Route
    path="mensalidades"
    element={
      <ProtectedRoute roles={['gym_admin', 'super_admin']}>
        <GymPaymentsPage />
      </ProtectedRoute>
    }
  />
  <Route
    path="caixa"
    element={
      <ProtectedRoute roles={['gym_admin', 'super_admin']}>
        <GymCashflowPage />
      </ProtectedRoute>
    }
  />
  <Route path="*" element={<Navigate to="painel" replace />} />
</Route>

<Route
  path="/app"
  element={
    <ProtectedRoute roles={['student', 'instructor', 'gym_admin', 'super_admin']}>
      <StudentAppPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/master/*"
  element={
    <ProtectedRoute roles={['super_admin']}>
      <MasterAdminPage />
    </ProtectedRoute>
  }
/>

<Route path="*" element={<Navigate to="/" replace />} />
```

Regra importante: **o guard envolve o componente**, então o conteúdo protegido nem chega a montar sem sessão. Não pode haver "flash" da tela protegida antes do redirect.

### 5.7 Ajustar `pages/LoginPage.jsx` (só lógica, sem mexer no visual)

- Remova as chamadas `navigate('/app')`, `navigate('/master')` e `navigate('/gym')` dos handlers. O `GuestOnlyRoute` redireciona sozinho assim que a sessão existe e já respeita o `from`.
- Remova o `useNavigate` se ficar sem uso. Mantenha tudo o mais (layout, GSAP, vídeo, mensagens de erro).
- Os handlers continuam com `try/catch` e `setError(err.message)`.

### 5.8 Corrigir vazamento no `pages/StudentAppPage.jsx`

Troque a busca do aluno atual por:

```js
const currentStudent =
  session?.role === 'student'
    ? store.students.find((s) => s.id === session.studentId)
    : store.students.find((s) => s.id === session?.studentId) || store.students[0];
```

Aluno **nunca** cai no fallback `store.students[0]`. Se `currentStudent` for `undefined`, retorne `<Navigate to="/login" replace />` (depois de todos os hooks, para não quebrar a ordem deles).

O fallback para o primeiro aluno só vale no modo preview de staff.

### 5.9 Defesa em profundidade (camada 2)

Mesmo com o guard nas rotas, cada página raiz deve se recusar a renderizar sem o perfil certo. É barato e protege contra um guard removido por engano no futuro:

- `pages/MasterAdminPage.jsx`: se `session?.role !== 'super_admin'`, retorna `<Navigate to="/login" replace />`.
- `pages/gym/GymLayout.jsx`: se `!['gym_admin','instructor','super_admin'].includes(session?.role)`, retorna `<Navigate to="/login" replace />`.
- `pages/StudentAppPage.jsx`: se `!session`, retorna `<Navigate to="/login" replace />`.

Coloque o `return` condicional **depois** de todos os hooks.

### 5.10 Logout e topbar

- `logout()` deve: `setSession(null)`, remover `SESSION_KEY` do `localStorage` e mostrar o toast. Como as páginas protegidas já redirecionam sem sessão, não precisa de `navigate` extra. Ao apertar "voltar" do navegador, a tela protegida **não** pode reaparecer.
- `components/layout/TopCommandBar.jsx`: na landing (`/`), se já houver sessão, troque o botão "Entrar" por "Ir para meu painel" apontando para `homeForRole(session.role)`. É um ajuste pequeno, opcional.

---

## 6. Critérios de aceite (testar tudo)

Antes de cada cenário: DevTools → Application → Local Storage → limpar tudo.

| # | Cenário | Resultado esperado |
|---|---------|--------------------|
| 1 | Sem login, digitar `/gym`, `/gym/alunos`, `/gym/caixa`, `/app`, `/master`, `/master/academias` | Todos vão para `/login`. Nada protegido aparece, nem por um instante. |
| 2 | Sem login, abrir `/gym/alunos`, fazer login como `direcao@olympusiron.com.br` | Volta para `/gym/alunos`. |
| 3 | Login como aluno (CPF + PIN) e digitar `/gym` e `/master` | Ambos redirecionam para `/app`. |
| 4 | Login como `instructor` (`coach@olympusiron.com.br`) | `/gym`, `painel`, `alunos`, `treinos` abrem. `/gym/caixa` e `/gym/mensalidades` voltam para o painel. `/master` vai para `/gym`. |
| 5 | Login como `gym_admin` e digitar `/master` | Vai para `/gym`. |
| 6 | Login como `super_admin` (`master@heracles.app`) | Acessa `/master`, `/gym` e `/app`. |
| 7 | Logado, abrir `/login` | Vai para a home do perfil. |
| 8 | Clicar em "Sair" dentro de `/gym` | Vai para `/login`. Botão "voltar" do navegador não mostra o painel. |
| 9 | Duas abas abertas, sair em uma | A outra também perde a sessão. |
| 10 | Editar `heracles_active_session_v1` no DevTools com `userId` inexistente | Sessão descartada, vai para `/login`. |
| 11 | Editar a sessão para `role: "super_admin"` mantendo o `userId` de um aluno | Sessão descartada (role não confere com o cadastro). |
| 12 | Colocar `expiresAt` no passado | Sessão descartada. |
| 13 | Aluno sem registro correspondente em `store.students` abrindo `/app` | Vai para `/login`. Nunca mostra o primeiro aluno. |
| 14 | `?from=` malicioso: forçar `state.from = "//evil.com"` | Ignorado, usa a home do perfil. |
| 15 | `VITE_DEMO_MODE=false` | Nenhuma sessão automática. Login local falha com a mensagem já existente (esperado até a Fase 2). |
| 16 | `npm run build` e `npm run lint` | Sem erros novos. Nenhum import quebrado ou sem uso. |

---

## 7. Fase 2 (somente com confirmação): segurança de verdade

A Fase 1 é proteção de interface. Para proteger os **dados**:

1. **Firebase Auth** para staff (e-mail e senha). Remover `password_plain` do `seedData.js` e do `store`.
2. **Aluno (CPF + PIN):** não é e-mail/senha. Usar uma Cloud Function que valida CPF/PIN no servidor e devolve um *custom token*. Remover `pin_password` do cliente.
3. **Custom claims** no token: `role` e `academyId`. O `ProtectedRoute` passa a ler a sessão do `onAuthStateChanged` e respeita `isLoading` (mostrar skeleton enquanto o Firebase resolve).
4. **Criar `firestore.rules`** (o comentário do `ProtectedRoute` original cita esse arquivo, mas ele não existe no projeto):
   - negar tudo por padrão;
   - `super_admin` lê e escreve tudo;
   - `gym_admin` e `instructor` só leem e escrevem documentos com `academy_id == request.auth.token.academyId`;
   - `instructor` sem acesso a coleções financeiras (mensalidades, caixa);
   - `student` só lê os próprios documentos (`studentId == request.auth.uid`).
5. Revisar `firebase.json` / hosting para que todas as rotas caiam no `index.html` (SPA).

---

## 8. Regras para o agente

- Mudanças **mínimas e cirúrgicas**. Não refatore o que não está aqui.
- **Não mexer** em layout, estilo, animações, vídeo ou textos da `LoginPage`.
- Não instalar dependências novas na Fase 1.
- Ao terminar, entregar um resumo com: lista de arquivos criados/alterados, resultado de cada cenário da seção 6 e qualquer ponto que não deu para testar.

### Arquivos

| Ação | Arquivo |
|------|---------|
| Criar | `src/utils/access.js` |
| Criar | `src/components/auth/GuestOnlyRoute.jsx` |
| Reescrever | `src/components/auth/ProtectedRoute.jsx` |
| Editar | `src/App.jsx` |
| Editar | `src/context/HeraclesContext.jsx` |
| Editar | `src/pages/LoginPage.jsx` (só navegação) |
| Editar | `src/pages/StudentAppPage.jsx` |
| Editar | `src/pages/MasterAdminPage.jsx` |
| Editar | `src/pages/gym/GymLayout.jsx` |
| Editar (opcional) | `src/components/layout/TopCommandBar.jsx` |
