# HERACLES — Análise e melhorias

## O que foi corrigido neste pacote

| # | Problema encontrado | Correção |
|---|---|---|
| 1 | **Nenhuma rota protegida**: qualquer visitante abria `/master` e `/gym` | `ProtectedRoute` por perfil em `App.jsx` |
| 2 | **Sessão padrão = diretor da academia** (todo visitante nascia logado como admin) | Sessão nula por padrão; só o modo demo pré-loga |
| 3 | Credenciais (`olympus123`, `heracles2026`) **pré-preenchidas e listadas na tela de login** | Campos vazios e atalhos visíveis apenas com `VITE_DEMO_MODE=true` |
| 4 | Login de aluno aceitava **PIN vazio** | PIN agora obrigatório |
| 5 | App do aluno trazia o **simulador**: o aluno trocava para qualquer outro aluno e clicava em "Simular baixa de PIX" para se desbloquear | Simulador só aparece para staff; aluno vê apenas seu cadastro (sem fallback para `students[0]`) |
| 6 | **Landing pública exibia lucro líquido e nº de alunos reais** da base | Valores ilustrativos fixos, rotulados como exemplo |
| 7 | Sem logout | Botão "Sair" |
| 8 | Menu mostrava todos os ambientes a todos | Menu filtrado por perfil; botão de reset só em demo |
| 9 | Bundle único com ~120 KB de páginas admin carregando na landing | `React.lazy` + `Suspense` nas 3 páginas pesadas |
| 10 | Pequenos ajustes de acessibilidade no login | `role="alert"`, `autoComplete`, `inputMode` |

Também incluídos: `firestore.rules` (modelo), `.env.example`, `lib/env.js`. Todos os arquivos passaram na validação de sintaxe (esbuild).

## Importante: o que ainda NÃO é seguro

As guardas de rota são só de interface. Enquanto a autenticação for feita no navegador
(`users` com `password_plain` no seed, CPF + 4 dígitos), **qualquer pessoa com o DevTools consegue
se passar por qualquer perfil**. Por isso o login real agora fica bloqueado fora do modo demo.
Para ir a produção é preciso:

1. **Migrar para Firebase Auth** (e-mail/senha para staff; para alunos, evitar "4 últimos dígitos do CPF": é adivinhável. Use código por WhatsApp/SMS ou senha própria).
2. Atribuir *custom claims* (`role`, `academy_id`) via Cloud Function e publicar o `firestore.rules`.
3. Remover `users`/`password_plain` do `seedData.js` e do localStorage.
4. Mover para Cloud Functions as ações sensíveis: baixa de pagamento, criação de academia, mudança de status de licença.

## Próximos passos recomendados (não aplicados)

- **Perda silenciosa de dados:** todos os `catch { // fallback local }` engolem erros do Firestore. O usuário vê "sucesso" mesmo se não salvou. Mostrar toast de erro e reverter a mudança otimista.
- **Tenant fixo:** o listener de alunos está preso a `academies/acad_olympus/students`. Qualquer outra academia fica sem sincronização.
- **Auto-seed no primeiro acesso** grava dados de demonstração no Firestore de produção se a coleção estiver vazia. Remover/limitar a demo.
- **Seed sequencial** com `await setDoc` em loop: usar `writeBatch`.
- **IDs com `Date.now()`** podem colidir; use `doc(collection(...)).id`.
- **Valores monetários em `Number`** (float): guardar em centavos.
- **`GymAdminPage.jsx` (58 KB), `StudentAppPage.jsx` (35 KB) e `MasterAdminPage.jsx` (32 KB)** são monolitos: dividir por aba/seção. Contexto único com ~25 funções re-renderiza tudo a cada mudança; separar em contextos (sessão / dados / toast) e usar `useMemo` nos cálculos de DRE e semáforo.
- **Landing:** hero/CTAs levam a ambientes internos (`/gym`, `/app`, `/master`). Para conversão, o CTA principal deveria ser "Agendar demonstração" (WhatsApp/formulário), e o login ficar discreto. Adicionar `<title>`, meta description e Open Graph no `index.html`.
- **Imagens do Unsplash** hotlinkadas e sem dimensões: hospede no Firebase Storage/CDN e defina `width`/`height` (evita CLS).
- **Persistência de sessão no localStorage** (JSON editável): substituir pelo estado do Firebase Auth.
