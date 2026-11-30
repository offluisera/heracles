// Carrega os dados de demonstração sob demanda (pacote separado).
// No modo demo, main.jsx espera o carregamento antes de desenhar a tela,
// então buildDemoSeed() pode ser chamado de forma síncrona dali em diante.
import { IS_DEMO } from './env';

let seedModule = null;

export async function loadSeedModule() {
  if (!seedModule) seedModule = await import('./seedData');
  return seedModule;
}

export const preloadDemoSeed = () => (IS_DEMO ? loadSeedModule() : Promise.resolve(null));

export function buildDemoSeed() {
  if (!seedModule) throw new Error('Dados de demonstração ainda não carregados.');
  return seedModule.buildInitialSeedData();
}
