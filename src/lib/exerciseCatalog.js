// Biblioteca padrão de exercícios (catálogo global do master).
// Os 19 primeiros mantêm os ids antigos (ex_1…ex_19) para não duplicar no Firestore.
// Os demais ganham id estável a partir do nome (cat_<nome>), então "Completar catálogo" nunca repete.

export const MUSCLE_GROUPS = [
  'Peitoral',
  'Dorsais',
  'Trapézio',
  'Lombar',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Antebraços',
  'Quadríceps',
  'Posteriores',
  'Glúteos',
  'Adutores & Abdutores',
  'Panturrilhas',
  'Core & Abdômen',
  'Cardio',
  'Funcional & Mobilidade',
];

const LEGACY = [
  ['ex_1', 'Supino Inclinado com Halteres', 'Peitoral'],
  ['ex_2', 'Supino Reto com Barra Olímpica', 'Peitoral'],
  ['ex_3', 'Crucifixo na Polia Alta (Crossover)', 'Peitoral'],
  ['ex_4', 'Desenvolvimento Militar com Halteres', 'Ombros'],
  ['ex_5', 'Elevação Lateral na Polia Baixa', 'Ombros'],
  ['ex_6', 'Tríceps Corda na Polia Alta', 'Tríceps'],
  ['ex_7', 'Tríceps Francês Unilateral', 'Tríceps'],
  ['ex_8', 'Puxada Alta Pronada Aberta', 'Dorsais'],
  ['ex_9', 'Remada Curvada Pronada com Barra', 'Dorsais'],
  ['ex_10', 'Remada Baixa Triângulo', 'Dorsais'],
  ['ex_11', 'Rosca Direta na Barra W', 'Bíceps'],
  ['ex_12', 'Rosca Martelo com Halteres', 'Bíceps'],
  ['ex_13', 'Agachamento Livre na Gaiola Olímpica', 'Quadríceps'],
  ['ex_14', 'Leg Press 45° Pesado', 'Quadríceps'],
  ['ex_15', 'Cadeira Extensora Unilateral', 'Quadríceps'],
  ['ex_16', 'Stiff com Barra Olímpica', 'Posteriores'],
  ['ex_17', 'Mesa Flexora Deitada', 'Posteriores'],
  ['ex_18', 'Elevação Pélvica na Máquina', 'Glúteos'],
  ['ex_19', 'Panturrilha em Pé no Smith', 'Panturrilhas'],
];

const BY_GROUP = {
  Peitoral: [
    'Supino Reto com Halteres', 'Supino Reto no Smith', 'Supino Reto na Máquina Articulada', 'Supino Reto com Pegada Fechada',
    'Supino Inclinado com Barra', 'Supino Inclinado no Smith', 'Supino Inclinado na Máquina', 'Supino Inclinado Articulado Unilateral',
    'Supino Declinado com Barra', 'Supino Declinado com Halteres', 'Supino Declinado na Máquina', 'Supino com Halteres Pegada Neutra',
    'Supino Sentado na Máquina (Chest Press)', 'Supino Unilateral com Halter', 'Supino com Elástico',
    'Crucifixo Reto com Halteres', 'Crucifixo Inclinado com Halteres', 'Crucifixo Declinado com Halteres', 'Crucifixo na Máquina (Peck Deck)',
    'Crucifixo na Polia Média', 'Crucifixo na Polia Baixa (de Baixo para Cima)', 'Crossover Unilateral na Polia', 'Crucifixo Inclinado na Polia',
    'Voador Unilateral na Máquina', 'Pullover com Halter no Banco', 'Pullover na Polia Alta com Barra', 'Flexão de Braço',
    'Flexão de Braço com Pés Elevados', 'Flexão de Braço Inclinada (Mãos no Banco)', 'Flexão de Braço Diamante', 'Flexão de Braço com Pegada Aberta',
    'Flexão de Braço com Palmas', 'Mergulho nas Paralelas (Ênfase Peitoral)', 'Svend Press com Anilha', 'Supino Guilhotina',
    'Supino Reto com Correntes', 'Supino com Pausa (Paused Bench)', 'Supino no Chão (Floor Press)',
  ],
  Dorsais: [
    'Puxada Alta Pronada Fechada', 'Puxada Alta Supinada', 'Puxada Alta com Triângulo', 'Puxada Alta Unilateral na Polia',
    'Puxada Alta na Máquina Articulada', 'Puxada com Pegada Neutra Aberta', 'Puxada Atrás da Nuca', 'Puxada Alta com Braços Estendidos (Pulldown)',
    'Pulldown com Corda', 'Barra Fixa Pronada', 'Barra Fixa Supinada', 'Barra Fixa Pegada Neutra', 'Barra Fixa Assistida na Máquina',
    'Barra Fixa com Elástico', 'Barra Fixa Australiana (Remada Invertida)', 'Remada Curvada Supinada com Barra', 'Remada Pendlay',
    'Remada Unilateral com Halter (Serrote)', 'Remada Curvada com Halteres', 'Remada no Banco Inclinado com Halteres', 'Remada Cavalinho (T-Bar)',
    'Remada Cavalinho na Máquina', 'Remada Baixa Pegada Aberta', 'Remada Baixa Unilateral na Polia', 'Remada Baixa com Barra Reta',
    'Remada Sentada na Máquina Articulada', 'Remada Alta na Máquina Articulada Unilateral', 'Remada no Smith', 'Remada Meadows',
    'Remada Seal (Deitado no Banco)', 'Remada Gorila com Kettlebell', 'Remada com Elástico', 'Pullover na Máquina',
    'Levantamento Terra Convencional',
  ],
  'Trapézio': [
    'Encolhimento com Barra', 'Encolhimento com Halteres', 'Encolhimento no Smith', 'Encolhimento na Máquina',
    'Encolhimento na Polia Baixa', 'Encolhimento com Barra Hexagonal', 'Encolhimento Atrás do Corpo com Barra', 'Remada Alta com Barra',
    'Remada Alta com Halteres', 'Remada Alta na Polia Baixa', 'Face Pull na Polia com Corda', 'Elevação em Y no Banco Inclinado',
    'Caminhada do Fazendeiro (Farmer Walk)',
  ],
  Lombar: [
    'Hiperextensão Lombar no Banco Romano', 'Hiperextensão Lombar com Anilha', 'Extensão Lombar na Máquina', 'Bom Dia com Barra (Good Morning)',
    'Superman no Solo', 'Perdigueiro (Bird Dog)', 'Levantamento Terra com Barra Hexagonal', 'Rack Pull',
    'Reverse Hyper',
  ],
  Ombros: [
    'Desenvolvimento com Barra pela Frente', 'Desenvolvimento com Barra pela Nuca', 'Desenvolvimento no Smith', 'Desenvolvimento na Máquina',
    'Desenvolvimento Arnold', 'Desenvolvimento Unilateral com Halter', 'Desenvolvimento em Pé com Halteres', 'Push Press',
    'Landmine Press', 'Elevação Lateral com Halteres', 'Elevação Lateral Sentado', 'Elevação Lateral na Máquina',
    'Elevação Lateral Unilateral na Polia', 'Elevação Lateral Inclinada (Deitado de Lado)', 'Elevação Lateral com Elástico', 'Elevação Frontal com Halteres',
    'Elevação Frontal com Barra', 'Elevação Frontal com Anilha', 'Elevação Frontal na Polia Baixa', 'Elevação Frontal com Corda',
    'Crucifixo Inverso com Halteres', 'Crucifixo Inverso na Máquina (Peck Deck Invertido)', 'Crucifixo Inverso na Polia (Cruzado)', 'Crucifixo Inverso no Banco Inclinado',
    'Rotação Externa de Ombro na Polia', 'Rotação Interna de Ombro na Polia', 'Rotação Externa com Halter Deitado', 'Desenvolvimento Bradford',
    'Pike Push-up (Flexão Pike)', 'Elevação Lateral Parcial (Lu Raise)',
  ],
  'Bíceps': [
    'Rosca Direta com Barra Reta', 'Rosca Direta com Halteres', 'Rosca Alternada com Halteres', 'Rosca Alternada Sentado',
    'Rosca Concentrada', 'Rosca Scott com Barra W', 'Rosca Scott com Halter Unilateral', 'Rosca Scott na Máquina',
    'Rosca Martelo Alternada', 'Rosca Martelo na Polia com Corda', 'Rosca Martelo Cruzada', 'Rosca Inclinada com Halteres',
    'Rosca na Polia Baixa com Barra', 'Rosca Unilateral na Polia Baixa', 'Rosca Bayesian na Polia', 'Rosca Alta na Polia (Bíceps Crucifixo)',
    'Rosca 21', 'Rosca Spider (Banco Inclinado)', 'Rosca Drag com Barra', 'Rosca Zottman',
    'Rosca na Máquina', 'Rosca Direta com Elástico', 'Rosca Inversa com Barra W',
  ],
  'Tríceps': [
    'Tríceps na Polia Alta com Barra Reta', 'Tríceps na Polia Alta com Barra V', 'Tríceps Unilateral na Polia Pegada Supinada', 'Tríceps Unilateral na Polia Pegada Pronada',
    'Tríceps Testa com Barra W', 'Tríceps Testa com Halteres', 'Tríceps Testa na Polia', 'Tríceps Francês com Halter (Bilateral)',
    'Tríceps Francês na Polia com Corda', 'Tríceps Francês com Barra W', 'Tríceps Coice com Halter', 'Tríceps Coice na Polia',
    'Tríceps Mergulho no Banco', 'Mergulho nas Paralelas (Ênfase Tríceps)', 'Mergulho na Máquina (Dip Machine)', 'Tríceps na Máquina',
    'Supino Fechado com Barra', 'Tríceps JM Press', 'Tríceps Overhead com Elástico', 'Tríceps Cruzado na Polia',
  ],
  'Antebraços': [
    'Rosca de Punho com Barra', 'Rosca de Punho Inversa com Barra', 'Rosca de Punho com Halter', 'Rosca Inversa com Halteres',
    'Rolo de Punho (Wrist Roller)', 'Pegada Isométrica na Barra (Dead Hang)', 'Pinça com Anilhas', 'Desvio Radial com Halter',
  ],
  'Quadríceps': [
    'Agachamento Livre com Barra Baixa', 'Agachamento Frontal com Barra', 'Agachamento no Smith', 'Agachamento Hack na Máquina',
    'Hack Invertido', 'Agachamento Goblet com Halter', 'Agachamento Goblet com Kettlebell', 'Agachamento Sumô com Halter',
    'Agachamento Búlgaro com Halteres', 'Agachamento Búlgaro no Smith', 'Agachamento Pistol (Unilateral)', 'Agachamento Sissy',
    'Agachamento na Máquina Pêndulo', 'Agachamento Belt Squat', 'Agachamento com Salto', 'Agachamento Livre (Peso Corporal)',
    'Agachamento Zercher', 'Agachamento Box (Caixa)', 'Agachamento na Parede (Isometria)', 'Leg Press Horizontal',
    'Leg Press 45° Unilateral', 'Leg Press com Pés Baixos', 'Leg Press Vertical', 'Cadeira Extensora',
    'Cadeira Extensora com Pausa', 'Afundo com Halteres', 'Afundo no Smith', 'Afundo Reverso com Halteres',
    'Passada (Avanço) Caminhando', 'Passada com Barra', 'Subida no Banco (Step-up) com Halteres', 'Avanço Lateral (Cossack)',
    'Extensão de Joelhos com Elástico', 'Agachamento Spanish com Elástico',
  ],
  Posteriores: [
    'Stiff com Halteres', 'Stiff Unilateral com Halter', 'Stiff no Smith', 'Levantamento Terra Romeno com Barra',
    'Levantamento Terra Romeno com Halteres', 'Levantamento Terra Sumô', 'Levantamento Terra com Pernas Estendidas', 'Mesa Flexora Unilateral',
    'Cadeira Flexora Sentada', 'Cadeira Flexora Unilateral', 'Flexora em Pé na Máquina', 'Flexão de Joelhos na Polia em Pé',
    'Flexão Nórdica', 'Flexão de Joelhos na Bola Suíça', 'Glute-Ham Raise (GHR)', 'Flexão de Joelhos com Elástico',
    'Pull-through na Polia',
  ],
  'Glúteos': [
    'Elevação Pélvica com Barra (Hip Thrust)', 'Elevação Pélvica Unilateral', 'Elevação Pélvica no Smith', 'Elevação Pélvica com Elástico',
    'Ponte de Glúteo no Solo', 'Ponte de Glúteo Unilateral', 'Glúteo na Polia (Coice)', 'Glúteo Quatro Apoios com Caneleira',
    'Glúteo na Máquina (Coice)', 'Agachamento Sumô com Barra', 'Afundo Cruzado (Curtsy Lunge)', 'Abdução de Quadril na Polia',
    'Extensão de Quadril na Polia em Pé', 'Frog Pump', 'Hiperextensão com Ênfase em Glúteo', 'Subida no Banco Alta (Step-up Alto)',
    'Caminhada Lateral com Elástico (Monster Walk)', 'Ostra com Elástico (Clamshell)', 'Fire Hydrant', 'Kickback com Elástico',
  ],
  'Adutores & Abdutores': [
    'Cadeira Adutora', 'Cadeira Abdutora', 'Cadeira Abdutora com Tronco Inclinado', 'Adução de Quadril na Polia',
    'Adução no Solo (Deitado de Lado)', 'Abdução de Quadril Deitado de Lado', 'Prancha de Copenhague', 'Agachamento Sumô com Pausa',
  ],
  Panturrilhas: [
    'Panturrilha em Pé na Máquina', 'Panturrilha Sentado na Máquina', 'Panturrilha no Leg Press', 'Panturrilha no Leg Press Horizontal',
    'Panturrilha Unilateral com Halter', 'Panturrilha no Degrau (Peso Corporal)', 'Panturrilha Burrinho (Donkey)', 'Panturrilha no Hack',
    'Panturrilha Sentado com Barra', 'Elevação de Ponta de Pé (Tibial Anterior)', 'Saltos de Panturrilha (Pogo Jumps)',
  ],
  'Core & Abdômen': [
    'Abdominal Supra no Solo', 'Abdominal Supra na Máquina', 'Abdominal na Polia Alta (Crunch Ajoelhado)', 'Abdominal Infra no Solo',
    'Abdominal Infra no Banco Declinado', 'Elevação de Pernas na Barra Fixa', 'Elevação de Joelhos na Barra Fixa', 'Elevação de Pernas no Apoio (Paralelas)',
    'Abdominal Oblíquo Cruzado', 'Abdominal Bicicleta', 'Abdominal Remador', 'Abdominal Canivete (V-up)',
    'Abdominal Declinado com Anilha', 'Abdominal na Bola Suíça', 'Prancha Frontal', 'Prancha Lateral',
    'Prancha com Toque no Ombro', 'Prancha Dinâmica (Sobe e Desce)', 'Rolinho Abdominal (Ab Wheel)', 'Rotação Russa (Russian Twist)',
    'Pallof Press na Polia', 'Lenhador na Polia (Wood Chop)', 'Dead Bug', 'Hollow Hold',
    'Escalador (Mountain Climber)', 'Flexão Lateral de Tronco com Halter', 'Abdominal Tesoura', 'Toque nos Calcanhares',
    'Dragon Flag', 'L-sit nas Paralelas', 'Carregamento Unilateral (Suitcase Carry)', 'Abdominal com Elevação de Quadril',
    'Stir the Pot na Bola Suíça', 'Vacuum Abdominal',
  ],
  Cardio: [
    'Esteira (Caminhada)', 'Esteira (Corrida)', 'Esteira Inclinada (Caminhada em Rampa)', 'Esteira Intervalada (HIIT)',
    'Bicicleta Ergométrica Vertical', 'Bicicleta Ergométrica Horizontal', 'Bike de Spinning', 'Bike de Ar (Air Bike)',
    'Elíptico (Transport)', 'Escada Ergométrica (Simulador de Escada)', 'Remo Ergométrico', 'Ski Erg',
    'Pular Corda', 'Polichinelo', 'Corrida Estacionária', 'Corrida na Pista ou Rua',
    'Caminhada ao Ar Livre', 'Natação', 'Shadow Boxing',
  ],
  'Funcional & Mobilidade': [
    'Burpee', 'Kettlebell Swing', 'Kettlebell Swing Unilateral', 'Levantamento Turco (Turkish Get-up)',
    'Thruster com Barra', 'Thruster com Halteres', 'Wall Ball', 'Clean com Barra (Power Clean)',
    'Arremesso (Clean and Jerk)', 'Arranco (Snatch)', 'Snatch com Halter', 'Box Jump (Salto na Caixa)',
    'Salto em Distância', 'Battle Rope (Corda Naval)', 'Empurrar Trenó (Sled Push)', 'Puxar Trenó (Sled Pull)',
    'Virar Pneu', 'Slam Ball (Arremesso de Bola no Chão)', 'Arremesso de Medicine Ball na Parede', 'Bear Crawl (Caminhada do Urso)',
    'Corrida com Mudança de Direção (Shuttle Run)', 'Escada de Agilidade', 'Skipping Alto', 'Polichinelo com Agachamento',
    'Prancha com Remada (Renegade Row)', 'Man Maker', 'Mobilidade de Quadril (90/90)', 'Mobilidade Torácica (Livro Aberto)',
    'Mobilidade de Tornozelo na Parede', 'Gato e Camelo', 'Alongamento de Posteriores', 'Alongamento de Quadríceps',
    'Alongamento de Peitoral na Parede', 'Alongamento de Flexores do Quadril', 'Liberação Miofascial com Rolo', 'Deslocamento de Ombros com Bastão',
    'Agachamento Profundo com Pausa (Mobilidade)', 'Postura da Criança',
  ],
};

const slug = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 80);

export const normalizeExerciseName = (s) => slug(s).replace(/_/g, ' ');

export function buildExerciseCatalog() {
  const seen = new Set();
  const out = [];
  const push = (id, name, muscle_group) => {
    const key = normalizeExerciseName(name);
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ id, name, muscle_group });
  };
  LEGACY.forEach(([id, name, group]) => push(id, name, group));
  Object.entries(BY_GROUP).forEach(([group, names]) => names.forEach((name) => push(`cat_${slug(name)}`, name, group)));
  return out;
}
