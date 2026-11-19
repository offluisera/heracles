// Liga cada exercício (nome em português do catálogo) a um padrão de movimento.
// A ordem importa: regras mais específicas primeiro.
import { PATTERNS, DEFAULT_CUES } from './patterns';

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const RULES = [
  // nomes que confundem regras gerais (vêm primeiro)
  [/fazendeiro|farmer|carregamento|pinca/, 'farmer_walk'],
  [/monster walk|caminhada lateral/, 'hip_abduction'],
  [/bear crawl|caminhada do urso/, 'mountain_climber'],
  [/slam/, 'slam'],
  [/prancha com remada|renegade/, 'push_up'],
  [/prancha de copenhague/, 'hip_abduction'],
  [/prancha/, 'plank'],
  [/elevacao de pernas.*(barra|apoio|paralela)/, 'leg_raise_hanging'],
  [/elevacao de joelhos/, 'knee_raise_hanging'],
  [/abdominal bicicleta/, 'crunch'],
  [/panturrilha.*leg press/, 'leg_press'],
  [/panturrilha sentad/, 'calf_seated'],
  [/saltos de panturrilha|pogo/, 'jump_rope'],
  [/panturrilha/, 'calf_raise'],
  [/rosca.*polia|rosca bayesian|rosca alta/, 'curl_cable'],
  // cardio
  [/esteira.*(corrida|interval|hiit)|corrida|skipping|shuttle|agilidade/, 'run'],
  [/esteira|caminhada|eliptico|transport|escada ergometrica|simulador de escada/, 'walk'],
  [/bicicleta|bike|spinning/, 'bike'],
  [/remo ergometrico/, 'rower'],
  [/ski erg|lenhador|wood chop/, 'wood_chop'],
  [/pular corda|pogo/, 'jump_rope'],
  [/polichinelo/, 'jumping_jack'],
  [/shadow boxing|boxe/, 'boxing'],
  [/natacao/, 'run'],
  // funcional
  [/burpee|man maker/, 'burpee'],
  [/kettlebell swing/, 'kb_swing'],
  [/thruster|wall ball|medicine ball/, 'squat_press'],
  [/clean|arremesso|arranco|snatch/, 'olympic'],
  [/box jump|salto|com salto/, 'box_jump'],
  [/battle rope|corda naval/, 'battle_rope'],
  [/treno|sled/, 'sled_push'],
  [/virar pneu/, 'deadlift'],
  [/slam/, 'slam'],
  [/bear crawl|escalador|mountain climber/, 'mountain_climber'],
  [/renegade/, 'push_up'],
  [/gato e camelo/, 'cat_cow'],
  [/mobilidade|alongamento|liberacao|deslocamento de ombros|postura da crianca|turco|90 90/, 'mobility'],
  // peito
  [/supino.*inclinad/, 'bench_incline'],
  [/supino.*declinad/, 'bench_decline'],
  [/supino sentado|chest press|supino.*maquina/, 'chest_press_seated'],
  [/supino.*halter/, 'bench_db'],
  [/supino|floor press/, 'bench_flat'],
  [/crucifixo inverso|peck deck invertido|crucifixo inverso/, 'reverse_fly'],
  [/crossover|crucifixo.*polia|voador|peck deck/, 'fly_standing'],
  [/crucifixo/, 'fly'],
  [/pullover.*polia/, 'straight_pulldown'],
  [/pullover/, 'pullover'],
  [/flexao de braco|pike push/, 'push_up'],
  [/mergulho|dip/, 'dips'],
  [/svend/, 'chest_press_seated'],
  // costas
  [/bracos estendidos|pulldown com corda|puxada.*estendid/, 'straight_pulldown'],
  [/puxada|pulldown/, 'lat_pulldown'],
  [/australiana|remada invertida/, 'inverted_row'],
  [/dead hang|pegada isometrica/, 'dead_hang'],
  [/barra fixa/, 'pull_up'],
  [/remada alta/, 'upright_row'],
  [/remada baixa|remada sentada/, 'row_seated'],
  [/remada|serrote|cavalinho|pendlay|meadows/, 'row_bent'],
  [/levantamento terra romeno|stiff|pernas estendidas|pull through/, 'rdl'],
  [/levantamento terra|rack pull/, 'deadlift'],
  [/hiperextensao|extensao lombar|reverse hyper|superman|perdigueiro|bird dog/, 'back_extension'],
  [/bom dia|good morning/, 'good_morning'],
  // trapézio / ombros
  [/encolhimento/, 'shrug'],
  [/face pull/, 'face_pull'],
  [/fazendeiro|farmer|carregamento|pinca/, 'farmer_walk'],
  [/elevacao em y|elevacao frontal/, 'front_raise'],
  [/elevacao lateral|lu raise/, 'lateral_raise'],
  [/rotacao externa|rotacao interna/, 'lateral_raise'],
  [/desenvolvimento.*(sentado|maquina)|desenvolvimento arnold/, 'ohp_seated'],
  [/desenvolvimento|push press|landmine|bradford/, 'ohp'],
  // braços
  [/rosca de punho|punho|rolo de punho|desvio radial/, 'wrist_curl'],
  [/rosca scott|concentrada|spider|preacher/, 'preacher_curl'],
  [/rosca.*polia|rosca bayesian|rosca alta/, 'curl_cable'],
  [/rosca.*barra|rosca 21|rosca drag/, 'curl_bar'],
  [/rosca/, 'curl'],
  [/triceps testa|skull|jm press/, 'skull_crusher'],
  [/frances|overhead/, 'triceps_overhead'],
  [/triceps coice|coice com halter|coice na polia/, 'triceps_kickback'],
  [/triceps|supino fechado/, 'triceps_pushdown'],
  // pernas
  [/agachamento na parede|wall sit/, 'wall_sit'],
  [/bulgaro|afundo|passada|avanco|lunge|cossack|curtsy|pistol/, 'lunge'],
  [/subida no banco|step up/, 'step_up'],
  [/goblet|sumo|frontal|zercher/, 'squat_goblet'],
  [/agachamento livre peso corporal|agachamento livre \(peso|sissy|agachamento profundo/, 'squat_body'],
  [/agachamento|hack|belt squat|pendulo/, 'squat_bar'],
  [/leg press/, 'leg_press'],
  [/cadeira extensora|extensao de joelhos/, 'leg_ext'],
  [/mesa flexora|flexora deitad/, 'leg_curl_lying'],
  [/nordica|glute ham/, 'nordic'],
  [/flexora|flexao de joelhos/, 'leg_curl_seated'],
  [/ponte|frog pump/, 'glute_bridge'],
  [/elevacao pelvica|hip thrust/, 'hip_thrust'],
  [/abdutora|adutora/, 'seated_abduction'],
  [/abducao|aducao|ostra|clamshell|fire hydrant|copenhague|monster walk|caminhada lateral/, 'hip_abduction'],
  [/gluteo|kickback|extensao de quadril|coice/, 'glute_kickback'],
  [/panturrilha sentad/, 'calf_seated'],
  [/tibial|ponta de pe/, 'tibialis'],
  [/panturrilha/, 'calf_raise'],
  // core
  [/prancha/, 'plank'],
  [/abdominal na polia|crunch ajoelhado/, 'crunch_cable'],
  [/elevacao de pernas.*(barra|apoio|paralela)/, 'leg_raise_hanging'],
  [/elevacao de joelhos/, 'knee_raise_hanging'],
  [/abdominal infra|elevacao de pernas|tesoura|elevacao de quadril|dragon flag|l sit|hollow/, 'leg_raise_lying'],
  [/rolinho|ab wheel/, 'ab_wheel'],
  [/rotacao russa|russian twist/, 'twist'],
  [/pallof/, 'pallof'],
  [/dead bug|stir the pot|vacuum/, 'dead_bug'],
  [/flexao lateral/, 'shrug'],
  [/abdominal|crunch|toque nos calcanhares|canivete|remador/, 'crunch'],
];

const BY_GROUP = {
  peitoral: 'bench_flat', dorsais: 'row_bent', trapezio: 'shrug', lombar: 'back_extension', ombros: 'ohp', biceps: 'curl', triceps: 'triceps_pushdown',
  antebracos: 'wrist_curl', quadriceps: 'squat_bar', posteriores: 'rdl', gluteos: 'hip_thrust', 'adutores abdutores': 'seated_abduction', panturrilhas: 'calf_raise',
  'core abdomen': 'crunch', cardio: 'run', 'funcional mobilidade': 'mobility',
};

export function patternIdFor(name, muscleGroup) {
  const n = norm(name);
  for (const [re, id] of RULES) if (re.test(n) && PATTERNS[id]) return id;
  const g = norm(muscleGroup);
  return BY_GROUP[g] || 'squat_body';
}

export function motionFor(name, muscleGroup) {
  const id = patternIdFor(name, muscleGroup);
  const pattern = PATTERNS[id];
  return { id, pattern, cues: pattern.cues || DEFAULT_CUES };
}
