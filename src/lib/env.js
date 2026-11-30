// Modo demonstração: atalhos de login, botão de reset e dados de exemplo.
// Desligado por padrão: só liga com VITE_DEMO_MODE=true (no .env local).
// Assim um build de produção sem .env nunca sobe em modo demo.
export const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';
