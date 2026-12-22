// Envio por SMTP contra um servidor falso local (TLS direto, certificado gerado na hora com openssl).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import tls from 'node:tls';
import { after, before, test } from 'node:test';

const received = [];
let rejectRecipient = false;
let server;
let dir;

function smtpSession(socket) {
  let inData = false;
  let buffer = '';
  const reply = (line) => socket.write(`${line}\r\n`);
  reply('220 fake');
  socket.on('data', (chunk) => {
    buffer += chunk;
    for (let end = buffer.indexOf('\r\n'); end >= 0; end = buffer.indexOf('\r\n')) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (inData) {
        if (line === '.') { inData = false; reply('250 ok'); } else received.push(line);
      } else if (/^EHLO/i.test(line)) reply('250-fake\r\n250 AUTH PLAIN');
      else if (/^AUTH/i.test(line)) reply('235 ok');
      else if (/^RCPT/i.test(line) && rejectRecipient) reply('550 <pessoa@exemplo.com>: recusado');
      else if (/^DATA/i.test(line)) { inData = true; reply('354 go'); }
      else if (/^QUIT/i.test(line)) { reply('221 bye'); socket.end(); }
      else reply('250 ok');
    }
  });
}

let mail;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'heracles-smtp-'));
  const key = join(dir, 'key.pem');
  const cert = join(dir, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=fake', '-keyout', key, '-out', cert], { stdio: 'ignore' });
  server = tls.createServer({ key: readFileSync(key), cert: readFileSync(cert) }, smtpSession);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  Object.assign(process.env, {
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(server.address().port),
    SMTP_SECURE: 'true',
    SMTP_TLS_INSECURE: 'true',
    SMTP_USER: 'remetente@exemplo.com',
    SMTP_PASS: 'senha-de-teste',
    MAIL_FROM: 'remetente@exemplo.com',
    MAIL_REPLY_TO: 'contato@exemplo.com',
  });
  mail = await import('../src/mail.js');
});
after(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

const message = { to: 'pessoa@exemplo.com', subject: 'Teste', html: '<p>oi</p>', text: 'oi' };

test('envia pelo SMTP com remetente HERACLES. e Reply-To', async () => {
  await mail.sendMail(message);
  const raw = received.join('\n');
  assert.match(raw, /^From: "HERACLES\." <remetente@exemplo\.com>$/m);
  assert.match(raw, /^Reply-To: contato@exemplo\.com$/m);
});

test('falha do servidor não expõe o e-mail no erro nem no log', async (t) => {
  rejectRecipient = true;
  const lines = t.mock.method(console, 'log', () => {});
  await assert.rejects(mail.sendMail(message), (err) => !err.message.includes('pessoa@'));
  const logged = lines.mock.calls.map((c) => c.arguments.join(' ')).join('\n');
  assert.match(logged, /pe\*\*\*@exemplo\.com/);
  assert.doesNotMatch(logged, /pessoa@/);
});
