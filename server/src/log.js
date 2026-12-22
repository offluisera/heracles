// Log do worker. Fica fora de core.js para quem só precisa registrar não carregar o Firebase.
export const log = (...args) => console.log(new Date().toISOString(), ...args);
