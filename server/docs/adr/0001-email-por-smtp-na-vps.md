# ADR 0001: e-mail do worker por SMTP na própria VPS

Data: 2026-12-22. Estado: aceito.

## Contexto
O worker envia "Esqueci minha senha" e aviso de lead. A VPS já roda Postfix/Dovecot (aaPanel).

## Decisão
Enviar por SMTP autenticado (nodemailer), do contêiner para o host (`host.docker.internal`), com TLS
obrigatório. Nenhum e-mail sai pelo Brevo.

## Alternativas descartadas
- API do Brevo: dependência externa que deixou de ser desejada.
- Porta 25 sem autenticação: exigiria liberar relay para a rede do Docker.

## Consequências
- A entrega passa a depender da reputação do IP da VPS e de SPF, DKIM, DMARC e PTR corretos.
- Não há reenvio por outro provedor: se o Postfix recusar, a falha só aparece no log do worker.
- `SMTP_TLS_SERVERNAME` acompanha o certificado servido pelo Postfix.
