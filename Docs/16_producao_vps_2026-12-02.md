# HERACLES em produção na VPS — o que foi feito em 02/12/2026 e próximos passos

> **PRÓXIMO PASSO (05/12/2026):** ligar o e-mail de "Esqueci minha senha" pelo **Brevo** — ver item 8 do "Roteiro para abrir a produção".

## Resumo

- Site no ar em **https://heraclesfit.com.br** (HTTPS Let's Encrypt, renova sozinho; `www` e `http` redirecionam).
- Hospedagem: VPS `193.202.85.89` (aaPanel), a mesma do Alura. Firebase continua como backend (Auth + Firestore, plano **Spark**).
- O que precisava de Cloud Functions (plano Blaze) agora roda **de graça na VPS**, num serviço Docker (`server/`).

## O que foi feito

### 1. Deploy do site
- `deploy/enviar.sh` (rodar no PC, Git Bash): faz o build, manda para a VPS e instala. Recusa subir com `VITE_DEMO_MODE=true`.
- `deploy/vps-setup.sh`: site em `/www/wwwroot/heraclesfit` (versão anterior fica em `heraclesfit.anterior`), vhost próprio `heraclesfit.conf`, certificado, cabeçalhos de segurança, cache igual ao `firebase.json`, `/api/` vai para o worker.
- Logs do site: `/www/wwwlogs/heraclesfit.log` e `heraclesfit.error.log`.
- SEO: `og:url`, `og:image`, `canonical`, `robots.txt`, `sitemap.xml`. Favicon novo: `public/heracles-favicon.svg`.
- Domínio autorizado no Firebase Auth (feito pelo usuário).

### 2. Alura (mesma VPS)
- `alura.net.br` não tinha HTTPS na VPS (a Cloudflare caía no site da API e dava 404). Ganhou certificado e porta 443.
- Backup da config antiga: `/root/alura.net.br.conf.bak-2026-12-02`.

### 3. Worker na VPS (`server/` → `/opt/heracles-worker`)
Node 22 em Docker, escuta só em `127.0.0.1:3200`, roda como uid 10001 (o uid 1000 da VPS é o `www` do aaPanel).

| Horário (SP) | Rotina |
|---|---|
| 02:00 | backup do Firestore inteiro → `/opt/heracles-worker/backups` (30 dias, `.ndjson.gz`) |
| 03:00 | licenças: vencida → atrasada; atrasada 15+ dias → suspensa |
| 06:00 | cobrança Asaas: fatura + cobrança 5 dias antes do vencimento (se ligada) |
| domingo 04:00 | apaga registro (`audit_log`) com mais de 180 dias |

Rotas:
- `GET /api/health` → estado (ambiente e cobrança ligada/desligada).
- `POST /api/asaas/webhook` → pago (+30 dias de licença), atrasado, apagado (fatura cancelada). Exige o token do header `asaas-access-token`.
- `POST /api/students/pin` e `/api/students/delete-login` → ver item 5.

Segredos ficam **só na VPS** em `/opt/heracles-worker/.env` (chmod 600): chaves do Asaas (uma por ambiente: `ASAAS_API_KEY` e `ASAAS_API_KEY_SANDBOX`), token do webhook, `BILLING_ENV`, `BILLING_ENABLED`. Conta de serviço do Firebase em `/opt/heracles-worker/service-account.json`.

Comandos úteis (na VPS):
```bash
cd /opt/heracles-worker
docker compose ps                                       # estado
docker compose logs -f worker                           # logs
docker compose exec worker node src/run-once.js backup  # roda uma rotina agora (billing|licenses|audit|backup)
docker compose exec worker node src/run-once.js charge <academyId>   # cobra uma academia agora
bash /root/heracles-setup.sh --asaas                    # grava/troca a chave do Asaas (não aparece na tela)
```

### 4. Asaas
- Webhook cadastrado na produção e no sandbox: `https://heraclesfit.com.br/api/asaas/webhook`, eventos `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `PAYMENT_DELETED` (outros são ignorados com 200).
- **Testado no sandbox de ponta a ponta**: cobrança criada (link + PIX), pagamento → fatura paga e licença +30 dias, cobrança apagada → fatura cancelada. Dados de teste limpos; a Academia Teste voltou a vencer em 14/12.
- Estado atual: **produção, cobrança DESLIGADA**.

### 5. PIN do aluno fora do Firestore
- Antes: o PIN ficava em texto puro na ficha (`pin_password`), porque o navegador precisava dele para trocar o PIN e apagar a conta.
- Agora: "Novo PIN" e a exclusão LGPD são feitos pelo worker com o Admin SDK. O PIN aparece **uma vez** na tela da recepção e não é gravado.
- O worker confere o ID token, as mesmas permissões das regras e que o `auth_uid` é mesmo daquele aluno (evita trocar o `auth_uid` pelo do master e mudar a senha dele).
- Testado no ar com aluno temporário (já apagado): PIN novo funciona; aluno não gera PIN; `auth_uid` trocado → recusado (409); apagar login ok.
- Regras novas (`firestore.rules`): ninguém grava `pin_password`; o curinga não escreve mais em `students`. Testes das regras: 17/17.

### Commits (branch `landing-sem-firebase`)
- `a3a1c8d` Deploy na VPS com domínio heraclesfit.com.br
- `faae89e` Worker na VPS: cobrança Asaas, rotinas diárias e backup
- `94a8390` PIN do aluno sai do Firestore; backup diário

## Pendente — fazer nesta ordem (foram bloqueados para o Claude)

1. **Apagar os PINs já gravados** (2 alunos; eles continuam entrando com o mesmo PIN) e refazer o backup (o de hoje ainda tem os PINs):
   ```bash
   ssh root@193.202.85.89 "cd /opt/heracles-worker && docker compose exec -T worker node src/run-once.js wipe-pins && rm -f backups/*.gz && docker compose exec -T worker node src/run-once.js backup"
   ```
2. **Publicar as regras** (só depois do passo 1, senão a equipe não edita fichas que ainda têm PIN):
   ```bash
   npx firebase deploy --only firestore:rules
   ```
3. ~~**Merge e push**~~ — feito em 05/12/2026 (`a7850b8` na main, enviado ao GitHub).

## Roteiro para abrir a produção (preparado em 05/12)

Ferramentas novas (vão para a VPS no próximo `bash deploy/enviar.sh`):
- `server/src/restore.js` — restaurar backup. Sem `--apply` só conta o que gravaria:
  ```bash
  docker compose exec worker node src/run-once.js restore firestore-2026-12-05.ndjson.gz                    # toda a base
  docker compose exec worker node src/run-once.js restore firestore-2026-12-05.ndjson.gz academies/<id>     # uma academia
  # depois de conferir, repita com --apply
  ```
- `deploy/baixar-backup.sh` — copia os backups da VPS para `backups-vps/` no PC (fora do git). Rodar 1x por semana.

Ordem:
1. ~~Passos 1 e 2 da seção acima~~ — feito em 05/12: `wipe-pins` (2 de 2), PIN tirado dos 4 backups (só o campo; 415 docs cada), regras publicadas.
2. ~~`bash deploy/enviar.sh` e testar o restore~~ — feito em 05/12: restore sem `--apply` leu 415 docs (base toda) e 4 (uma academia).
3. Segurança: trocar chave do Asaas (adiado pelo usuário em 05/12), senha do site. Senha do root: **não mexer por enquanto** (decisão de 05/12).
4. ~~UptimeRobot~~ — feito em 05/12: monitor HTTP do site + monitor Keyword em `/api/health` (alerta se faltar `ok · production`), 5 min, aviso por e-mail.
5. ~~Teste real de login~~ — ok em 05/12.
6. Conferir CNPJ e mensalidade das academias no painel master.
7. Ligar a cobrança (`BILLING_ENABLED=true`) e acompanhar a 1ª fatura no Asaas. Antes: chave nova do Asaas.
8. **E-mail de "Esqueci minha senha" pelo Brevo** (código pronto e no ar; falta ligar):
   1. Criar conta grátis em https://www.brevo.com (300 e-mails/dia).
   2. Brevo → *Remetentes e domínios* → adicionar `heraclesfit.com.br` e copiar os registros DNS (SPF/DKIM/DMARC) para a **Cloudflare**. Esperar o Brevo marcar como verificado.
   3. Brevo → *SMTP e API* → *Chaves de API* → criar chave (`xkeysib-...`).
   4. Na VPS: `bash /root/heracles-setup.sh --email` → remetente (Enter = `nao-responda@heraclesfit.com.br`) e colar a chave (não aparece na tela).
   5. Conferir `https://heraclesfit.com.br/api/health` → `e-mail ligado`, e testar "Esqueci minha senha" com um e-mail da equipe.
9. **App Check**: token já em 1 dia. Olhar *App Check → Métricas* por 3–7 dias; se quase tudo "verificado", **Aplicar** no Firestore e no Auth.
10. **Academia Teste** vence em 14/12 (vira atrasada em 15/12, suspensa ~29/12): mudar a data ou apagar quando entrarem academias reais.
11. Cópia dos backups no PC: `bash deploy/baixar-backup.sh` 1x por semana (última: 05/12).

## Próximos passos

**Segurança (logo):**
- Trocar a **chave de produção do Asaas** (foi escrita no chat) e gravar com `bash /root/heracles-setup.sh --asaas`.
- Trocar a **senha do login** do site (foi escrita no chat).
- Usar só a chave SSH (já criada no PC) e trocar/desligar a senha do root — **adiado** (05/12: usuário pediu para não mexer por enquanto).

**Para ligar a cobrança real:**
- Conferir CNPJ e mensalidade de cada academia no painel master.
- Pedir ao Claude para ligar (`BILLING_ENABLED=true`). Com a Academia Teste, a 1ª cobrança real sairia em 09/12 (R$ 249).

**Melhorias combinadas:**
- ~~Aviso de erro~~ — feito em 05/12: `POST /api/client-error` grava no log do worker (`docker compose logs worker | grep navegador`). Tela "Algo deu errado" com Recarregar (`AppErrorBoundary`).
- E-mail de senha nova (05/12): o Firebase **não deixa editar modelos** neste projeto, então o worker manda o e-mail. `POST /api/auth/reset` gera o link (Admin SDK) apontando para `/auth/acao` (`src/pages/AuthActionPage.jsx`) e envia pelo **Brevo** com `server/src/templates/redefinir-senha.html` (logo em `public/email/heracles-logo.png`). Sem Brevo configurado, o app usa o e-mail padrão do Firebase. Ligar: conta no Brevo, domínio `heraclesfit.com.br` verificado (DNS na Cloudflare), chave de API e `bash /root/heracles-setup.sh --email` na VPS. O `/api/health` mostra `e-mail ligado/desligado`.
- ~~Ícones do app~~ — feito em 05/12 (PNGs 192/512/maskable/apple-touch e SVG; cache do SW v2).
- App Check: **funcionando desde 05/12** com **reCAPTCHA Enterprise** (o clássico/v3 foi descontinuado pelo Firebase). Chave do site no `.env` (`VITE_RECAPTCHA_SITE_KEY`), provedor `ReCaptchaEnterpriseProvider`. Teste num navegador normal: troca do token → 200. Grátis até 10 mil verificações/mês (cada token = 1); acima disso o Google pede cobrança. Falta: subir a vida do token para 1 dia (hoje 1 h), acompanhar as métricas alguns dias e só então **Aplicar** no Firestore e no Auth. Obs.: navegador automatizado tira nota baixa (403 "App attestation failed") e o SDK espera 1 dia antes de tentar de novo.
- Monitor de queda: cadastrar `https://heraclesfit.com.br/api/health` no UptimeRobot (grátis).
- Cópia do backup fora da VPS (ex.: baixar para o PC de vez em quando).
- Script de restaurar backup (hoje só existe o de salvar).
- Testar login real no site: academia e aluno.
- Trocar também os ícones do app instalado (PNGs 192/512/apple-touch) pelo favicon novo.

**Ainda limitado pelo plano Spark:** nada crítico. O que dependia do Blaze já está no worker.
