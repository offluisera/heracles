// Termos de uso e Política de privacidade (LGPD). Texto-base: revise com um advogado antes de vender.
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useHeracles } from '../context/heraclesStore';
import { legalInfo, TERMS_UPDATED_AT, TERMS_VERSION } from '../lib/legal';

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-extrabold text-white">{title}</h2>
      <div className="space-y-2 text-sm text-[#B8B8BE] leading-relaxed">{children}</div>
    </section>
  );
}

function Terms({ L }) {
  return (
    <>
      <Section title="1. Quem somos">
        <p>
          O HERACLES é um sistema de gestão de academias oferecido por <strong className="text-white">{L.company}</strong>, inscrita no CNPJ{' '}
          <strong className="text-white">{L.document}</strong>, com sede em {L.city}. Contato: {L.email}.
        </p>
      </Section>
      <Section title="2. Quem usa o sistema">
        <p>
          <strong className="text-white">Academias</strong> contratam o HERACLES para cadastrar alunos, controlar mensalidades e montar fichas de treino.{' '}
          <strong className="text-white">Alunos</strong> usam o app para ver a ficha, registrar treinos e acompanhar a evolução. A academia é responsável pelos dados que cadastra e pela relação com seus alunos.
        </p>
      </Section>
      <Section title="3. Acesso e senha">
        <p>
          A equipe da academia entra com e-mail e senha; o aluno entra com CPF e um PIN de 6 números. O acesso é pessoal: não compartilhe sua senha ou PIN. Se suspeitar de uso indevido, troque a senha ou o PIN e avise a academia.
        </p>
      </Section>
      <Section title="4. Ficha de treino e saúde">
        <p>
          As fichas são montadas pelos profissionais da academia. O HERACLES não presta orientação médica nem substitui a avaliação de um profissional de educação física ou de saúde. Informe à academia qualquer restrição ou condição de saúde antes de treinar.
        </p>
      </Section>
      <Section title="5. Mensalidade e bloqueio da ficha">
        <p>
          A academia pode configurar o bloqueio da ficha no app quando a mensalidade estiver vencida, liberando de novo após a confirmação do pagamento. Valores, planos e formas de pagamento são definidos por cada academia.
        </p>
      </Section>
      <Section title="6. Licença das academias">
        <p>
          A academia paga uma licença periódica pelo plano contratado. Sem pagamento, o acesso pode ser suspenso após aviso. Os dados ficam guardados durante a suspensão e podem ser exportados a pedido.
        </p>
      </Section>
      <Section title="7. Uso permitido">
        <p>
          Não é permitido usar o sistema para fins ilegais, tentar acessar dados de outras academias ou alunos, nem interferir no funcionamento do serviço. Podemos suspender acessos que violem estes termos.
        </p>
      </Section>
      <Section title="8. Disponibilidade">
        <p>
          Trabalhamos para manter o sistema no ar, mas podem ocorrer instabilidades e manutenções. Avisos ficam na página <Link to="/status" className="underline text-white">Status</Link>.
        </p>
      </Section>
      <Section title="9. Mudanças nestes termos">
        <p>Quando os termos mudarem, avisaremos no próximo acesso e pediremos um novo aceite.</p>
      </Section>
      <Section title="10. Foro">
        <p>Fica eleito o foro da comarca de {L.city}, salvo direito do consumidor de escolher o foro do seu domicílio.</p>
      </Section>
    </>
  );
}

function Privacy({ L }) {
  return (
    <>
      <Section title="1. Quem cuida dos seus dados">
        <p>
          Para os dados dos <strong className="text-white">alunos</strong>, a <strong className="text-white">academia</strong> é a controladora (decide o que cadastrar) e o HERACLES (
          {L.company}, CNPJ {L.document}) é o operador (guarda e processa em nome dela). Para os dados das <strong className="text-white">academias e suas equipes</strong> e dos pedidos de demonstração do site, o HERACLES é o controlador.
        </p>
        <p>Contato do encarregado de dados (DPO): {L.email}.</p>
      </Section>
      <Section title="2. Quais dados guardamos">
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="text-white">Aluno:</strong> nome, CPF, telefone, data de nascimento, plano, vencimento e pagamentos.</li>
          <li><strong className="text-white">Saúde do aluno (dado sensível):</strong> observações de saúde informadas na matrícula, avaliações físicas (peso, medidas) e histórico de treinos e cargas.</li>
          <li><strong className="text-white">Equipe da academia:</strong> nome, e-mail, perfil de acesso e data do último acesso.</li>
          <li><strong className="text-white">Pedidos de demonstração:</strong> nome, academia, cidade, número de alunos e WhatsApp.</li>
          <li><strong className="text-white">Registro de uso:</strong> ações administrativas importantes (quem fez e quando), para segurança.</li>
        </ul>
      </Section>
      <Section title="3. Para que usamos">
        <ul className="list-disc pl-5 space-y-1">
          <li>Executar o contrato: matrícula, ficha de treino, controle de mensalidade e acesso ao app.</li>
          <li>Dados de saúde: com o seu consentimento, para a academia prescrever o treino com segurança.</li>
          <li>Avisos de vencimento e lembretes de treino, que você pode desligar no app.</li>
          <li>Cumprir obrigações legais (por exemplo, registros financeiros) e proteger o sistema contra fraudes.</li>
        </ul>
        <p>Não vendemos dados e não usamos os dados dos alunos para publicidade.</p>
      </Section>
      <Section title="4. Onde ficam e com quem compartilhamos">
        <p>
          Os dados ficam no Google Firebase (Google Cloud), com banco de dados na região de São Paulo (southamerica-east1) e tráfego criptografado. O Google atua como suboperador. Mensagens de WhatsApp são abertas no seu aparelho; o HERACLES não envia seus dados para o WhatsApp. Os e-mails do sistema (senha nova, avisos) saem do nosso próprio servidor. Para medir visitas ao site público usamos o Umami, hospedado no nosso servidor, sem cookies e sem identificar o visitante; as áreas logadas (academia, recepção e aluno) não são medidas.
        </p>
      </Section>
      <Section title="5. Por quanto tempo">
        <p>
          Enquanto a matrícula ou o contrato estiver ativo. Depois do encerramento, os dados podem ser excluídos a pedido; registros financeiros podem ser mantidos pelo prazo exigido em lei, sem os dados de saúde.
        </p>
      </Section>
      <Section title="6. Seus direitos (LGPD, art. 18)">
        <p>
          Você pode pedir confirmação e acesso aos seus dados, correção, portabilidade, informação sobre compartilhamento, revogação do consentimento e exclusão. Alunos podem pedir a exclusão pelo próprio app em <strong className="text-white">Perfil → Meus dados</strong>; a academia é avisada e conclui o pedido. Também é possível pedir pelo e-mail {L.email}.
        </p>
      </Section>
      <Section title="7. Segurança">
        <p>
          Acesso por senha ou PIN, regras de acesso que separam os dados de cada academia, e registro das ações administrativas. Em caso de incidente de segurança relevante, avisaremos os afetados e a ANPD.
        </p>
      </Section>
      <Section title="8. Cookies e armazenamento no aparelho">
        <p>
          Usamos o armazenamento do navegador apenas para manter você conectado, guardar preferências e permitir o uso sem internet. Não usamos cookies de publicidade.
        </p>
      </Section>
    </>
  );
}

export default function LegalPage({ kind = 'termos' }) {
  const { store, session } = useHeracles();
  const L = legalInfo(store?.cms_settings);
  const isTerms = kind === 'termos';

  return (
    <main id="conteudo" className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div>
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E8E93] hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao site
        </Link>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-3">
          {isTerms ? 'Termos de uso' : 'Política de privacidade'}
        </h1>
        <p className="text-xs text-[#8E8E93] mt-2">
          Versão {TERMS_VERSION} · atualizada em {TERMS_UPDATED_AT} ·{' '}
          <Link to={isTerms ? '/privacidade' : '/termos'} className="underline hover:text-white">
            {isTerms ? 'Política de privacidade' : 'Termos de uso'}
          </Link>
        </p>
        {!L.complete && session?.role === 'super_admin' && (
          <p className="mt-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-2 text-xs text-[#FCD34D]">
            Faltam os dados da empresa. Preencha em Master → Site → Dados legais.
          </p>
        )}
      </div>
      {isTerms ? <Terms L={L} /> : <Privacy L={L} />}
    </main>
  );
}
