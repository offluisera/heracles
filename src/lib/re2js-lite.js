// Substituto leve do pacote "re2js" (257 KB) que o Firestore 13 importa.
// O Firestore só usa isso para avaliar filtros de "pipelines" (LIKE/regex) no cache local,
// recurso que o HERACLES não usa. Se um dia for usado, cai no RegExp do navegador.
export const RE2JS = {
  compile(pattern) {
    const re = new RegExp(pattern);
    const full = new RegExp(`^(?:${pattern})$`);
    return {
      test: (s) => re.test(String(s)),
      matches: (s) => full.test(String(s)),
    };
  },
};
