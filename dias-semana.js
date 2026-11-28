/* =============================================================
   LEITURA DOS DIAS DA SEMANA (usado pelo app e pelo admin)
   Entende: "Segunda a Sexta", "Seg, Qua e Sex", "seg-sex",
   "2ª e 4ª", "Terça/Quinta", "Todos os dias", "Fim de semana",
   "Dias úteis". Índices iguais ao Date.getDay(): 0 = domingo.
============================================================= */
const NOMES_DIA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function interpretarDiasSemana(texto) {
  if (!texto) return null;
  let t = ' ' + String(texto).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + ' ';
  t = t.replace(/º|°/g, 'a').replace(/ª/g, 'a');

  if (/todos os dias|todo dia|todos dias|diariamente|7 dias|sete dias/.test(t)) return new Set([0, 1, 2, 3, 4, 5, 6]);
  t = t.replace(/fi[mn]s? de semana|finais de semana|final de semana/g, ' sabado e domingo ');
  t = t.replace(/dias? uteis/g, ' segunda a sexta ');

  // Troca cada dia por um marcador #dN# (do nome mais longo para o mais curto)
  const padroes = [
    [0, /\bdomingos?\b|\bdom\b/g],
    [1, /\bsegunda(s)?([ -]feira)?s?\b|\bseg\b|\b2a([ -]feira)?\b/g],
    [2, /\bterca(s)?([ -]feira)?s?\b|\bter\b|\b3a([ -]feira)?\b/g],
    [3, /\bquarta(s)?([ -]feira)?s?\b|\bqua\b|\b4a([ -]feira)?\b/g],
    [4, /\bquinta(s)?([ -]feira)?s?\b|\bqui\b|\b5a([ -]feira)?\b/g],
    [5, /\bsexta(s)?([ -]feira)?s?\b|\bsex\b|\b6a([ -]feira)?\b/g],
    [6, /\bsabados?\b|\bsab\b/g]
  ];
  padroes.forEach(([n, re]) => { t = t.replace(re, ` #d${n}# `); });

  const dias = new Set();
  // Intervalos: "segunda a sexta", "seg-sex", "segunda ate quinta"
  t = t.replace(/#d(\d)#\s*(?:a|ao|ate|-|–|—|à)\s*#d(\d)#/g, (_, a, b) => {
    let i = parseInt(a, 10); const fim = parseInt(b, 10);
    for (let k = 0; k < 7; k++) { dias.add(i); if (i === fim) break; i = (i + 1) % 7; }
    return ' ';
  });
  (t.match(/#d(\d)#/g) || []).forEach(m => dias.add(parseInt(m.slice(2), 10)));
  return dias.size ? dias : null;
}

function textoDiasCurto(conjunto) {
  if (!conjunto || !conjunto.size) return '';
  if (conjunto.size === 7) return 'Todos os dias';
  return [1, 2, 3, 4, 5, 6, 0].filter(d => conjunto.has(d)).map(d => NOMES_DIA_CURTO[d]).join(', ');
}
