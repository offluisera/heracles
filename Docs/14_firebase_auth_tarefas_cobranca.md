# 14 — Login real, tarefas no servidor e cobrança automática

> Projeto Firebase: `heracles-olympic-saas` · Região: `southamerica-east1` · Data: 14/11/2026

## 0. Situação encontrada no Firebase (lida pelo MCP)

| Item | Estado | O que significa |
|---|---|---|
| Authentication | **Não ativado** (API responde `CONFIGURATION_NOT_FOUND`) | Ninguém consegue entrar de verdade ainda |
| Firestore | Criado, **vazio** | As regras já exigem login, então o app nunca conseguiu gravar; tudo ficava só no navegador |
| Regras publicadas | Modelo com perfis no token | Corretas para o login real |
| Plano | **Spark (sem cobrança)** | Cloud Functions agendadas, chamadas ao Asaas e token do aluno exigem o **Blaze** |
| App web | `heracles-web-app` registrado, `.env` preenchido | OK |

Nada foi publicado. Todo o código está pronto e desligado por chave.

## 0.1 Modo atual: plano Spark (sem Cloud Functions)

Decisão de 14/11/2026: o projeto continua no **Spark** por enquanto. O app foi adaptado para funcionar sem servidor:

| Parte | Como funciona no Spark |
|---|---|
| Perfil de acesso | Documento `users/{uid}` (role, academy_id, student_id, active). As regras leem esse documento, não o token. |
| Primeiro master | Já criado com `bootstrap-master.mjs` |
| Criar equipe | O master cria a conta pelo navegador (app secundário, sem sair da sessão). A senha provisória aparece uma vez. |
| Nova senha da equipe | Vai um **link por e-mail** (sem servidor não dá para trocar a senha de outra pessoa) |
| Remover equipe | O perfil fica `removed: true` e inativo. A conta continua no Auth, mas não lê nada. Criar de novo com o mesmo e-mail reativa e manda o link de senha. |
| Trocar e-mail da equipe | Não dá: remova e crie outro acesso |
| Login do aluno | Conta interna `<cpf>@aluno.heracles.app`, senha = **PIN aleatório de 6 dígitos** |
| Acesso do aluno | Nasce na matrícula. Aluno antigo: ficha do aluno → **Criar acesso**. **Novo PIN** troca a senha usando o PIN atual. |
| Tarefas do dia | Rodam 1x por dia quando o master abre o painel: licença vencida → atrasada → suspensa (15 dias) e limpeza do registro (180 dias) |
| Cobrança | **Manual**: crie as cobranças recorrentes no painel do Asaas e marque como paga no Faturamento. A chave do Asaas não pode ir para o navegador. |

Limites do Spark:
- O PIN do aluno fica na ficha (a equipe da academia vê, para entregar ao aluno). No Blaze, passa a ser hash.
- Sem trava própria de tentativas: vale o limite do Firebase Auth.
- Qualquer pessoa pode criar uma conta pela API do Auth, mas sem documento em `users` ela não lê nem grava nada.

Para ligar o login real: `.env` → `VITE_DEMO_MODE=false` (ligado em 14/11/2026).

### Firestore como fonte única (login real)
- O app não usa mais cópia local nem dados de exemplo: começa vazio e lê tudo do Firestore. Nada fica salvo no navegador.
- Master: academias, equipe, faturas, registro e catálogo. Ao **operar uma academia**, o app passa a ler alunos, pagamentos, despesas, fichas, avaliações e treinos **daquela** academia.
- Equipe: só a própria academia. Aluno: a própria ficha, os modelos da academia, os próprios treinos e avaliações.
- Gravação que falhar no servidor mostra aviso na tela (antes sumia em silêncio).
- Catálogo global: coleções `catalog_exercises` e `catalog_templates`. O catálogo padrão é gravado no primeiro acesso do master.
- Planos por academia: `academies/{id}/plans`. Painel da academia → **Planos** (criar, editar, arquivar). Enquanto a academia não salva nenhum, valem os planos padrão (Mensal, Trimestral, Anual); na primeira edição eles passam a ser dela. Só diretor e master editam; a equipe vê. Mudar o valor não altera quem já está no plano.

### Ferramentas do dono da academia (Spark)
- **Primeiros passos** (Painel): chave PIX, planos, primeiro aluno e primeira ficha. Some quando termina ou ao dispensar (`onboarding_dismissed`).
- **Chave PIX da academia** (`pix_key`, `pix_name`, `pix_city`): gera o PIX copia e cola (BR Code do Banco Central) com o valor da mensalidade, no navegador.
- **Avisos de vencimento** (Painel e Mensalidades): quem vence hoje ou nos próximos 3 dias, com a mensagem pronta no WhatsApp e o PIX. Marca `reminder_sent_for` para não repetir no mesmo ciclo. É 1 clique por aluno; envio sozinho exige a API oficial do WhatsApp + servidor (Blaze).
- **Baixa do pagamento**: continua manual ("Confirmar PIX"). Baixa automática exige gateway com webhook (Asaas, já preparado em `functions/`).
- **Relatórios** (Financeiro → Relatórios): receita, despesas, resultado, ticket médio, formas de pagamento, despesas por categoria, novos alunos, quem pagou com atraso, quem está em atraso e quem saiu ou está em risco (30+ dias sem pagar). "Baixar PDF" usa a impressão do navegador.
- **Encerrar matrícula** (ficha do aluno): grava `active: false`, `inactive_at`, `inactive_reason` e `inactive_note` no aluno e `active: false` em `users/{auth_uid}` (o login do app para de funcionar). O aluno sai das listas, métricas e cobranças; o histórico fica. **Alunos → Ex-alunos** lista quem saiu e permite reativar. Matricular de novo um CPF de ex-aluno é bloqueado com aviso para reativar. O relatório "Saíram" usa a data e o motivo reais.

### App do aluno (Spark)
- **Trocar o PIN** (Perfil): confirma o PIN atual (`reauthenticateWithCredential`), troca a senha e grava `pin_password` no aluno. Se a gravação falhar, volta o PIN antigo (a recepção precisa do PIN gravado para gerar outro). Bloqueia PIN fraco (repetido ou sequência). A regra só aceita `pin_password` com 6 números.
- **Evolução de carga** (Detalhes): cada treino concluído grava `loads: [{item_id, exercise_name, weight_kg}]` no `workout_logs`. O gráfico mostra atual, recorde e variação por exercício. Treinos antigos (sem `loads`) não entram.
- **Instalar como app (PWA)**: `public/sw.js` (só em produção) guarda a tela e os arquivos para abrir sem internet; os dados já ficam no aparelho pelo cache do Firestore. Ícones PNG 192/512/maskable e `apple-touch-icon`. Android mostra "Instalar app"; iPhone mostra o passo a passo do Safari. `firebase.json` manda não guardar o `sw.js` em cache.
- **Lembrete de treino** (Perfil): o aluno escolhe 2/3/5/7 dias ou desligado (`reminder_opt`, padrão 3). Passou do limite, aparece o aviso na tela inicial. Com o app instalado no Android e a notificação liberada, o service worker avisa mesmo com o app fechado (periodic background sync, 1x por dia). No iPhone e sem instalar, o aviso é só dentro do app. Lembrete garantido em qualquer celular exige push (FCM) + servidor (Blaze).

### LGPD
- **Termos de uso** (`/termos`) e **Política de privacidade** (`/privacidade`): texto-base (revisar com advogado). Os dados da empresa (razão social, CNPJ, e-mail do encarregado, cidade do foro) vêm de Master → Site → Dados legais.
- **Aceite**: no primeiro acesso (e quando `TERMS_VERSION` em `src/lib/legal.js` mudar) aparece a tela de aceite. Grava `terms_version` e `terms_accepted_at` em `users/{uid}`. O aluno também pode autorizar o uso dos dados de saúde (`health_consent`, opcional e revogável em Perfil → Meus dados).
- **Exclusão**: o aluno pede em Perfil → Meus dados (`data_deletion_requested_at`). A academia vê o pedido no Painel e clica em "Excluir dados" (também disponível em Alunos → Ex-alunos). Apaga nome, CPF, telefone, saúde, avaliações, treinos, ficha e a conta de login (entrando com o PIN guardado); mantém os pagamentos sem o nome.

### Importar alunos
- Alunos → **Importar planilha**: colar do Excel/Google Planilhas ou enviar CSV (`;`, `,` ou tab). Colunas aceitas: nome, cpf (obrigatórias), telefone, plano, vencimento, nascimento, observações, valor. Prévia com erro/atenção por linha; CPF repetido ou já cadastrado é pulado.
- O acesso ao app não é criado na importação. Depois de importar há o botão "Criar acesso para os N", que cria um por um (o Firebase limita cerca de 100 contas novas por hora por IP).

### Backup
- O backup do master no login real busca tudo no Firestore (coleções globais e as subcoleções de cada academia) e baixa um JSON. A Visão geral lembra de baixar quando passar 7 dias. Backup agendado de verdade exige o plano Blaze (exportação gerenciada do Firestore).

### Vender e reter (academia)
- **Recepção** (`/gym/recepcao`): lê o QR do app do aluno pela câmera (BarcodeDetector ou jsQR) ou por leitor USB, ou busca por nome/CPF. Mostra na hora se está em dia e grava a entrada em `academies/{id}/checkins` (não duplica em 3 h). Em atraso, o diretor confirma o PIX ali mesmo. O QR (`HRC1|academia|aluno|verificador`) fica em App → QR de entrada e funciona sem internet.
- **Aulas coletivas** (`/gym/aulas`): grade semanal (`classes`, um cadastro por dia da semana) e reservas (`class_bookings`, id `aula_data_aluno`). O aluno reserva e cancela pelo app nos próximos 7 dias; com mensalidade vencida não reserva; vaga conferida antes de gravar. As regras deixam o aluno criar/apagar só a própria reserva.
- **Avaliação física** (`/gym/avaliacao/:aluno`): gráficos de peso, IMC, gordura, cintura, quadril, peitoral, braço e coxa, tabela e "Baixar PDF" (impressão do navegador). O formulário começa com os valores da última avaliação. O aluno vê os gráficos no Perfil.
- **Balcão** (`/gym/balcao`): produtos (`products`, estoque opcional) e diária; a venda vira um recebimento `kind: 'sale'` com os itens, entra no Caixa e nos Relatórios (seção Balcão) e baixa o estoque.
- **Cupons e indicação** (`/gym/cupons`, diretor): cupons em % ou R$, com limite de usos e validade. Indicação: cada aluno tem um código (Perfil → Indique um amigo); na matrícula, o amigo ganha `referral_friend_discount` e quem indicou ganha `referral_reward` como `next_discount`, abatido na próxima mensalidade (também no PIX copia e cola).

### Licença, limite de plano e comunicados
- **PIX da licença**: em Master → Faturamento o master cadastra a chave PIX que recebe (`cms/settings.billing_pix_key`, `billing_pix_name`, `billing_pix_city`). O diretor de cada academia vê no Painel o cartão "Sua licença" com valor, vencimento, PIX copia e cola (já com o valor) e QR; com o WhatsApp de vendas preenchido, aparece "Enviar comprovante". A mensagem de cobrança do master pelo WhatsApp também leva o código. A baixa continua manual (renovar no master).
- **Limite por plano** (`src/lib/license.js`): Spartan 150 alunos ativos, Titan 500, Olympus sem limite. Nova matrícula, importação e reativação param no limite com a sugestão de subir de plano; o cartão da licença mostra o uso e avisa a partir de 90%. A trava é no app (sem servidor, um usuário técnico poderia contornar).
- **Comunicados** (Master → Comunicados, coleção `announcements`): tipo (novidade, manutenção, importante, aviso), título, mensagem, para todas ou algumas academias e data para sair do ar. Aparecem no topo do painel da academia (diretor e equipe) e cada pessoa pode dispensar. Regras: a equipe das academias lê, só o master grava.

### Painel master
- **Saúde das academias** (Visão geral): último acesso da equipe (`users.last_login_at`, gravado no login no máximo a cada 6 h; a regra deixa a própria pessoa mudar só esse campo) e alunos ativos / que treinaram em 30 dias. No login real usa contagens no servidor (`getCountFromServer`), sem baixar os alunos. Destaca quem está 7+ dias sem entrar, com WhatsApp pronto.
- **Funil** (`/master/funil`): pedidos de demonstração do site (coleção `leads`: o visitante só cria, com campos e tamanhos validados nas regras; só o master lê), academias em teste, quem testou e não pagou (teste vencido ou suspensa sem fatura paga) e clientes pagantes. Cada pedido tem situação (novo, contatado, em teste, virou cliente, perdido).
- **Status** (`/master/status`): publica `cms/status` (tudo funcionando, instável, fora do ar, manutenção) com mensagem e histórico. Aparece como faixa no topo do site, painel e app do aluno, e na página pública `/status`.

### Professor, unidades, ciclo da ficha e recibos (nov/2026)
- **Professor só vê os alunos dele**: o aluno tem `instructor_id` (uid do professor) e `instructor_name`. O diretor escolhe na ficha do aluno (Alunos → abrir aluno → "Professor responsável"); quem o professor cadastra ou importa já fica com ele. Nas aulas, o diretor escolhe o professor de cada aula (`classes.instructor_id`); o professor vê só as dele.
  - Regras: o professor lê e altera só alunos com `instructor_id == uid`; apagar aluno é só do diretor; **mensalidades e despesas só o diretor lê**. O diretor lê os perfis de professor da unidade (para a lista).
  - **Atenção ao publicar**: professores que já existem passam a ver 0 alunos até o diretor atribuir os alunos a eles.
  - Fichas, treinos, avaliações e entradas continuam liberados para toda a equipe nas regras; a tela do professor mostra só os dos alunos dele.
- **Várias unidades por dono (Olympus)**: o perfil do diretor ganha `academy_ids` (outras unidades). O master marca em Equipe → Editar → "Outras unidades do mesmo dono"; só aceita se a academia principal for Olympus. O diretor troca de unidade no seletor do menu, com o mesmo login. As regras usam `academy_ids` em `inAcademy`. Cada unidade continua com a própria licença.
- **Presença na aula**: a entrada na recepção (QR ou busca) marca presença na reserva de hoje que começa em até 1 h ou já está em andamento (`class_bookings.attended_at`). A Recepção mostra "Aulas de hoje" com presentes/reservas.
- **Histórico de pagamentos e recibo**: o aluno vê "Meus pagamentos" no Perfil, com recibo para salvar em PDF (CPF mascarado). O diretor vê o mesmo na ficha do aluno. Regra nova: o aluno lê só os próprios `payments`.
- **Fácil / na medida / difícil**: ao finalizar o treino, o aluno marca como foi (`workout_logs.feeling`). O professor vê o resumo na ficha do aluno e em Treinos, com dica (3 fáceis seguidos = subir carga; 3 difíceis = baixar).
- **Ciclo da ficha (6–8 semanas)**: em Treinos → "Ciclo da ficha" (campos `cycle_weeks`, `cycle_start`, `auto_rotate`, `phase`, `history`, `next_divisions`). No fim do ciclo, com troca automática ligada, a ficha muda quando o aluno abre o app: usa a próxima fase preparada pelo professor ou gera uma variação com exercícios do mesmo grupo (séries e repetições iguais, carga em branco). As 3 fases anteriores ficam guardadas. "Trocar agora" força a troca.
- **Receita e churn** (`/master/receita`): MRR, churn de academias e de receita em 30 dias, MRR líquido do mês, LTV estimado, recebido por mês, entradas e saídas por mês e quanto cada academia já pagou. "Saiu" = licença suspensa; a data fica em `academies.churned_at` (gravada ao suspender, à mão ou pela rotina do dia; limpa ao reativar).
- **Segurança das bibliotecas**: Firebase 13, `@grpc/grpc-js` forçado para 1.14.7 (`overrides` no package.json), Vitest 5. Restam só avisos *moderate* do `firebase-tools` (ferramenta de publicar, não vai para o site). O pacote `re2js` que o Firestore 13 puxa foi trocado por `src/lib/re2js-lite.js` (só serve para "pipelines", que não usamos).

### Dados de exemplo
- Não são mais gravados sozinhos. Painel master → **Configurações** → **Dados de exemplo**:
  - **Apagar dados de exemplo**: remove as academias de exemplo e tudo dentro delas, além das faturas. Acessos ligados a elas ficam desativados. Academias criadas por você não são tocadas. Pede a palavra APAGAR.
  - **Carregar dados de exemplo**: aparece quando não há exemplo no banco.

### App Check (proteção contra robôs)
O código já está pronto; liga quando houver a chave.
1. Crie uma chave **reCAPTCHA v3** em https://www.google.com/recaptcha/admin (domínios: `localhost`, `heracles-olympic-saas.web.app` e o seu domínio).
2. Console Firebase → **App Check** → *Apps* → `heracles-web-app` → **reCAPTCHA v3** → cole a **chave secreta**.
3. No `.env`: `VITE_RECAPTCHA_SITE_KEY=<chave do site>`.
4. Em desenvolvimento, o navegador mostra no console um *debug token*. Cadastre em App Check → *Gerenciar tokens de depuração* (ou fixe em `VITE_APPCHECK_DEBUG_TOKEN`).
5. Acompanhe as métricas por alguns dias e só então clique em **Aplicar** (enforce) para Firestore e Authentication. Antes disso nada é bloqueado.

Quando for para o Blaze: publicar as Functions (seções 2.2 a 2.7). As Functions de equipe precisam gravar o mesmo `users/{uid}` (já gravam) e o `studentLogin` passa a ser opcional.

## 1. O que foi feito no código (versão Blaze, guardada em `functions/`)

### App (front)
- `src/lib/realAuth.js`: login com Firebase Auth. Liga quando `VITE_DEMO_MODE=false`.
  - Equipe: e-mail e senha (`signInWithEmailAndPassword`), com "Esqueci minha senha".
  - Aluno: CPF + PIN → Function `studentLogin` → token próprio (`signInWithCustomToken`).
  - A sessão vem do token: `role` e `academy_id` ficam nas *custom claims*.
- `HeraclesContext.jsx`: no login real, a sessão vem do Firebase (não do localStorage). Cada perfil assina só o que as regras liberam: o master vê academias, equipe, faturas e registro; a equipe vê a própria academia; o aluno vê só a própria ficha.
- Equipe no painel master: criar, editar, desativar, nova senha e remover passam pelas Functions.
- Faturamento: mostra o "Link de pagamento" das cobranças geradas pelo Asaas.
- Modo demonstração continua igual (padrão local).

### Servidor (`functions/`)
| Função | Tipo | O que faz |
|---|---|---|
| `createStaffUser` | chamável (master) | Cria acesso no Auth, define perfil e academia, devolve senha provisória |
| `updateStaffUser` | chamável (master) | Edita, desativa (derruba sessões), gera nova senha |
| `deleteStaffUser` | chamável (master) | Remove acesso (master não pode ser removido) |
| `studentLogin` | chamável (público) | CPF + PIN → token. Trava 15 min depois de 5 erros. Migra o PIN antigo para hash (scrypt) |
| `licenseDailySweep` | todo dia 03:00 | Ativa/trial vencida (além da tolerância) → atrasada; atrasada há 15+ dias → suspensa |
| `studentsDailySweep` | todo dia 03:30 | Marca alunos sumidos há 10+ dias (`is_missing`) |
| `auditCleanup` | domingo 04:00 | Apaga registro com mais de 180 dias |
| `billingDailyRun` | todo dia 06:00 | 5 dias antes do vencimento: cria a fatura e a cobrança no Asaas (1 por ciclo) |
| `createChargeNow` | chamável (master) | Gera a cobrança na hora |
| `billingWebhook` | HTTPS | Asaas avisa o pagamento → fatura paga + licença renovada 30 dias |

- Cobrança fica **desligada** até `BILLING_ENABLED=true` (`functions/.env`).
- Gateway: **Asaas** (PIX, boleto e cartão no mesmo link). Trocar de gateway = criar outro arquivo igual a `functions/src/billing/asaas.js`.

### Regras e índices
- `firestore.rules`: novas coleções `users`, `audit_log`, `saas_invoices`, `login_attempts`. O diretor não muda plano, valor, vencimento nem status da própria academia. Validadas sem erro.
- `firestore.indexes.json`: índice de grupo em `students.cpf` (login do aluno) e `users(role, active)`.

## 2. Passo a passo para ligar (na ordem)

### 2.1 Ativar o Authentication
1. Console Firebase → **Authentication** → **Começar**.
2. Aba *Método de login* → ativar **E-mail/senha**.
3. Aba *Configurações* → *Domínios autorizados*: incluir o domínio do site (ex.: `heracles-olympic-saas.web.app` e o seu domínio próprio).

### 2.2 Mudar para o plano Blaze
Console → engrenagem → *Uso e faturamento* → **Modificar plano** → Blaze. Coloque um alerta de orçamento (ex.: R$ 50/mês). O uso esperado no começo cabe na cota gratuita.

### 2.3 Permissão para o token do aluno
O `studentLogin` assina tokens. As Functions (2ª geração) rodam com a conta padrão do Compute: `960534177572-compute@developer.gserviceaccount.com`. No Google Cloud Console → **IAM**, dê a ela o papel **"Criador de token da conta de serviço"** (*Service Account Token Creator*).

### 2.4 Publicar regras, índices e Functions
```bash
npx firebase-tools deploy --only firestore:rules,firestore:indexes
cd functions && npm install && cd ..
npx firebase-tools deploy --only functions
```

### 2.5 Criar o primeiro master
Baixe a chave da conta de serviço (Configurações do projeto → Contas de serviço → *Gerar nova chave privada*). Guarde **fora** do projeto. Depois:
```powershell
cd functions
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\chaves\heracles.json"
node scripts/bootstrap-master.mjs seu@email.com "Seu Nome"
```
O script cria (ou promove) o usuário como master e mostra uma senha provisória.

### 2.6 Ligar o login real no app
No `.env` da raiz: `VITE_DEMO_MODE=false` → `npm run build` → `npx firebase-tools deploy --only hosting`.
No primeiro login do master, o app grava os dados de exemplo no Firestore (academias, alunos, faturas). Apague depois o que não for real.

### 2.7 Cobrança automática (Asaas)
1. Crie conta em **sandbox.asaas.com** (testes). Gere a chave de API.
2. ```bash
   npx firebase-tools functions:secrets:set ASAAS_API_KEY
   npx firebase-tools functions:secrets:set ASAAS_WEBHOOK_TOKEN   # invente um texto longo
   ```
3. Copie `functions/.env.example` para `functions/.env` com `BILLING_ENABLED=true` e `BILLING_ENV=sandbox`. Publique as Functions de novo.
4. No Asaas → *Integrações* → *Webhooks*: URL = endereço da função `billingWebhook` (aparece no fim do deploy), token = o mesmo `ASAAS_WEBHOOK_TOKEN`, eventos de pagamento ligados.
5. Teste: no painel, academia com vencimento em até 5 dias → a fatura aparece com "Link de pagamento". Pague no sandbox → fatura vira **Paga** e a licença renova 30 dias.
6. Para valer: chave de produção + `BILLING_ENV=production`.

> Cada academia precisa de **CNPJ ou CPF** e, de preferência, e-mail do dono (`owner_email`) no cadastro, para o Asaas emitir a cobrança.

### 2.8 Backup diário
Com o Blaze ativo: Console → Firestore → **Recuperação de desastres** → agendar backup diário (retenção 7 dias). Posso criar isso pelo MCP quando o Blaze estiver ligado.

## 3. Limites conhecidos (próximos passos)
- O app ainda guarda uma cópia local dos dados e grava no Firestore ação por ação. Com o login real ativo, o próximo passo é ler **tudo** do Firestore (fonte única) e remover o seed local da produção.
- Ações feitas durante um "Entrar como" não entram no registro do Firestore (as regras exigem que quem grava seja o próprio autor). Ficam no registro local.
- O seed de exemplo tem PINs de alunos em texto; o `studentLogin` troca por hash no primeiro login. Para alunos reais, criar com PIN já em hash (Function de cadastro de aluno — próximo passo).
- App Check (proteção contra robôs) ainda não está ligado; recomendado antes de abrir para o público.
