| Aluno | CPF | Senha (PIN) | Situação |
| --- | --- | :---: | :---: |
| Gabriel Costa Almeida | `412.889.301-44` (ou `41288930144`) | `0144` | Em dia |
| Beatriz Nogueira Prado | `389.112.448-90` (ou `38911244890`) | `4890` | Vencendo |
| Lucas Mendonça Viana | `277.654.908-12` (ou `27765490812`) | `0812` | Atrasado |
| Fernanda Ribeiro Tavares | `501.992.837-65` (ou `50199283765`) | `3765` | Em dia |
| Rafael Albuquerque Rocha | `194.883.726-55` (ou `19488372655`) | `2655` | Atrasado |

Analyzed PROTECAO-DE-ROTAS.md:L1-100
Analyzed LoginPage.jsx:L1-100
Ran search loginAdmin implementation
Ran find admin credentials in data
Analyzed LoginPage.jsx:L380-450
Analyzed LoginPage.jsx:L550-681
Ran search session handling in LoginPage
Analyzed App.jsx:L1-100
Analyzed GuestOnlyRoute.jsx:L1-15
Ran search previous login question in transcript
Ran read previous response about student login
Analyzed seedData.js:L165-200

Login de administração em `/login` na aba **"Sou da academia"**.

### Credenciais disponíveis

| Perfil | E-mail | Senha | Rota de Destino | Permissões |
|---|---|---|:---:|---|
| **Diretor / Admin Academia** (`gym_admin`) | `direcao@olympusiron.com.br` | `olympus123` | `/gym` | Acesso total: Painel, Alunos, Fichas, Mensalidades e Caixa |
| **Instrutor / Head Coach** (`instructor`) | `coach@olympusiron.com.br` | `coach123` | `/gym` | Prescrição de treinos e acompanhamento de alunos (financeiro bloqueado) |
| **Master SaaS** (`super_admin`) | `master@heracles.app` | `heracles2026` | `/master` | Gestão global do SaaS, controle de academias e faturamento geral |