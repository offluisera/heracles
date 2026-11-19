# Migração para o plano Blaze — o que fazer

> Guia único para quando o projeto `heracles-olympic-saas` sair do **Spark** (grátis, sem servidor) e for para o **Blaze** (paga pelo uso, com servidor).
> Hoje tudo roda no navegador. O Blaze libera as **Cloud Functions** (código no servidor), tarefas agendadas, backup automático e integrações pagas.
> Atualizado em 19/11/2026.

---

## 0. Antes de começar (5 minutos)

- [ ] **Ative o Blaze**: Console Firebase → engrenagem → *Uso e faturamento* → **Modificar plano** → Blaze.
- [ ] **Alerta de orçamento**: Google Cloud → *Faturamento* → *Orçamentos e alertas* → ex.: R$ 50/mês com aviso em 50%, 90% e 100%. O uso inicial costuma caber na cota grátis.
- [ ] **Troque a chave da conta de serviço** (a que apareceu no chat): Console → Configurações do projeto → *Contas de serviço* → apague a chave antiga e gere outra. Guarde **fora** do projeto, nunca no git.
- [ ] Rode tudo daqui em diante a partir da raiz do projeto: `C:\xampp\htdocs\AluraProjects\HERACLES`.

---

## 1. ⚠️ Atenção: o código em `functions/` foi escrito ANTES da versão Spark

A pasta `functions/` já tem as Functions prontas, mas algumas foram feitas para o modelo antigo de login (token com *custom claims*). O app atual usa o perfil em `users/{uid}` e o login do aluno por **CPF + PIN direto no Firebase Auth**. Por isso **não publique tudo de uma vez**:

| Function | Pode publicar? | Por quê |
|---|---|---|
| `licenseDailySweep` | ✅ Sim | Atrasa/suspende licenças vencidas todo dia 03:00. Hoje isso só roda quando o master abre o painel. |
| `auditCleanup` | ✅ Sim | Apaga o registro com mais de 180 dias (domingo 04:00). |
| `studentsDailySweep` | ⚪ Opcional | Marca `is_missing` nos alunos, mas o app calcula "sumidos" sozinho. Lê **todos** os alunos todo dia (custo). Pode ficar de fora. |
| `billingDailyRun`, `createChargeNow`, `billingWebhook` | ✅ Sim (seção 4) | Cobrança automática pelo Asaas. Ficam desligadas até `BILLING_ENABLED=true`. |
| `createStaffUser`, `updateStaffUser`, `deleteStaffUser` | ⚠️ Só com ajuste no app | Funcionam (gravam `users/{uid}`), mas o app hoje cria a equipe pelo navegador. Precisa religar as chamadas no front (seção 5). |
| `studentLogin` | ❌ **Não publicar como está** | Cria token com `uid = id do aluno`, sem perfil em `users/` → as regras atuais bloqueiam o aluno. E troca o PIN por hash apagando `pin_password`, o que quebra o botão "Novo PIN" da recepção. Ver seção 6. |

Publicar só as seguras:

```bash
cd functions && npm install && cd ..
npx firebase deploy --only functions:licenseDailySweep,functions:auditCleanup --project heracles-olympic-saas
```

Depois de ver que rodaram (Console → Functions → Logs), dá para **tirar a rotina diária do navegador**: em `src/context/HeraclesContext.jsx`, o efeito com a chave `heracles_daily_run` (atrasar licença, limpar registro) passa a ser desnecessário.

---

## 2. Backup automático diário (o mais importante)

Hoje o backup é um botão (Master → Visão geral / Configurações). Com o Blaze:

- [ ] Console → Firestore → **Recuperação de desastres** → *Agendar backup* → **diário**, retenção **7 dias** (ou 14).
- [ ] Opcional: um backup **semanal** com retenção de 8 semanas.
- [ ] Teste uma restauração uma vez (restaura num banco novo, não no principal).
- [ ] O lembrete "Baixar backup" do master pode continuar como cópia extra fora do Google.

---

## 3. Segurança que fica mais forte com servidor

- [ ] **App Check**: crie a chave reCAPTCHA v3, coloque `VITE_RECAPTCHA_SITE_KEY` no `.env`, publique, acompanhe as métricas por alguns dias e então **Aplicar** (enforce) no Firestore, Authentication e Functions. Nas Functions chamáveis, mude `enforceAppCheck: false` para `true`.
- [ ] **Limite de plano no servidor** (Spartan 150 / Titan 500): hoje a trava é no app. Criar uma Function `onDocumentCreated('academies/{a}/students/{s}')` que conta os ativos e desfaz/avisa se passar do limite. Regra de referência: `src/lib/license.js`.
- [ ] **Ranking à prova de trapaça**: hoje o aluno grava a própria linha do ranking (+1 por vez). Com servidor, uma Function recalcula `ranking/{aluno}` a partir de `workout_logs` (gatilho ao criar um treino) e as regras passam a deixar só o servidor gravar o ranking.
- [ ] **Exclusão de dados (LGPD) completa**: hoje a conta de login do aluno é apagada entrando com o PIN guardado. Com Admin SDK, uma Function apaga a conta de qualquer usuário sem precisar do PIN.

---

## 4. Cobrança automática da licença (Asaas)

Hoje: o diretor paga pelo **PIX copia e cola** do cartão "Sua licença" e o master dá baixa à mão. Com Asaas, a baixa é automática.

1. [ ] **Cadastro das academias**: o Asaas exige **CPF/CNPJ** (campo `cnpj` já existe) e, de preferência, **e-mail do dono** (`owner_email`). ⚠️ O campo `owner_email` **ainda não existe** nos formulários de academia (`NewTenantModal.jsx` / `EditTenantModal.jsx`) — adicionar antes.
2. [ ] Conta de testes em **sandbox.asaas.com** → gere a chave de API.
3. [ ] Segredos (nunca no `.env` do site):
   ```bash
   npx firebase functions:secrets:set ASAAS_API_KEY --project heracles-olympic-saas
   npx firebase functions:secrets:set ASAAS_WEBHOOK_TOKEN --project heracles-olympic-saas   # texto longo inventado
   ```
4. [ ] Crie `functions/.env` com:
   ```
   BILLING_ENABLED=true
   BILLING_ENV=sandbox
   ```
5. [ ] Publique: `npx firebase deploy --only functions:billingDailyRun,functions:createChargeNow,functions:billingWebhook --project heracles-olympic-saas`
6. [ ] No Asaas → *Integrações* → *Webhooks*: URL = endereço da `billingWebhook` (aparece no fim do deploy), token = o mesmo `ASAAS_WEBHOOK_TOKEN`, eventos de pagamento ligados.
7. [ ] Teste: academia com vencimento em até 5 dias → fatura nasce com link de pagamento → pague no sandbox → fatura **Paga** e licença **+30 dias**.
8. [ ] Para valer: chave de produção + `BILLING_ENV=production` + publicar de novo.
9. [ ] **Ajuste no app**: o cartão "Sua licença" (`src/components/gym/LicenseCard.jsx`) passa a mostrar o PIX/boleto da **fatura do Asaas** (campos gravados em `saas_invoices`) em vez do PIX montado no navegador, e o botão "Enviar comprovante" deixa de ser necessário.

> Mesmo caminho serve para cobrar **os alunos** das academias no futuro (cada academia com sua própria conta/subconta no gateway).

---

## 5. Equipe pelo servidor (opcional, recomendado)

Hoje o master cria a equipe pelo navegador (um "app secundário" do Firebase) e "remover" só desativa. Com as Functions de equipe:

- [ ] Publicar `createStaffUser`, `updateStaffUser`, `deleteStaffUser`.
- [ ] No app, trocar em `HeraclesContext.jsx` (`createStaffUserReal`, `updateStaffUserReal`, `deleteStaffUserReal`) para chamar as Functions (`httpsCallable`).
- Ganhos: desativar **derruba a sessão na hora**, gera senha nova sem e-mail, remove a conta de verdade no Auth.
- As Functions já gravam `users/{uid}` (compatível com as regras atuais). Elas também gravam *custom claims*, que hoje não são usadas — sem problema.

---

## 6. Login do aluno com PIN protegido (opcional)

Hoje o PIN fica em texto (`pin_password`) na ficha para a recepção ver e para o botão "Novo PIN" funcionar. Para guardar só o hash:

- [ ] Reescrever `studentLogin` para: conferir CPF + PIN (hash), achar o `auth_uid` do aluno e devolver um token para **esse** uid (que já tem perfil em `users/`), em vez de usar o id do aluno.
- [ ] Criar uma Function `resetStudentPin` (recepção chama) que troca a senha com Admin SDK — aí a recepção não precisa do PIN antigo.
- [ ] Só então apagar `pin_password` das fichas e esconder o PIN da recepção (mostra só uma vez, ao gerar).
- [ ] IAM: dar à conta do Compute (`960534177572-compute@developer.gserviceaccount.com`) o papel **Criador de token da conta de serviço** (só se usar token próprio).
- [ ] Índice: `students.cpf` em grupo de coleção (já está em `firestore.indexes.json`).

---

## 7. Avisos automáticos (precisam de serviço externo também)

| O que | Hoje (Spark) | Com Blaze |
|---|---|---|
| Aviso de vencimento ao aluno | 1 clique por aluno no WhatsApp | Function diária + **API oficial do WhatsApp** (Meta Cloud API, cobra por conversa) ou e-mail/SMS |
| Cobrança da licença por WhatsApp | Botão do master | Mesma Function, mensagem automática com o link do Asaas |
| Lembrete de treino | Aviso no app; Android instalado avisa com app fechado | **Push (FCM)** para qualquer celular, inclusive iPhone com app instalado: salvar o token do aparelho e uma Function diária manda o push |
| Comunicados do master | Faixa no painel | Pode mandar também por e-mail/push |

Para push: gerar a chave VAPID (Console → Cloud Messaging → *Web Push certificates*), salvar o token do aparelho em `users/{uid}`, Function agendada que lê quem está há X dias sem treinar e envia.

---

## 8. Ordem sugerida

1. Seção 0 (Blaze + orçamento + trocar a chave).
2. Seção 2 (backup diário) — **primeiro**, protege os dados.
3. Seção 1 (Functions seguras: licença e limpeza).
4. Seção 4 (Asaas no sandbox → produção).
5. Seção 3 (App Check, limite de plano e ranking no servidor).
6. Seções 5 e 6 (equipe e PIN pelo servidor).
7. Seção 7 (push/WhatsApp automático), conforme o orçamento.

## 9. Depois de cada etapa

- [ ] Ver os logs: `npx firebase functions:log --project heracles-olympic-saas`.
- [ ] Testar com login real (master, diretor, aluno).
- [ ] Conferir o custo no Console depois de uma semana.
- [ ] Atualizar este arquivo marcando o que foi feito.

## Referências no código

- Functions: `functions/src/index.js`, `accounts.js`, `jobs.js`, `billing.js`, `billing/asaas.js`
- Script do primeiro master: `functions/scripts/bootstrap-master.mjs`
- Regras: `firestore.rules` · índices: `firestore.indexes.json`
- Detalhes do modo Spark atual: `Docs/14_firebase_auth_tarefas_cobranca.md`
