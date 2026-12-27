/* =============================================================
   🎯 METAS DO ANO (painel do Jhonata)
   - 5 principais, 5 secundárias, 5 terciárias e os sonhos grandes
   - Cada meta: o quê, como medir (atual/alvo), prazo, por que, primeiros passos
   - "Alunos ativos" pode ser medido sozinho pela lista de alunos
   - Salva sozinho no servidor; baixa uma imagem pro papel de parede
============================================================= */
(function () {
  const ANO = 2027;
  const POR_NIVEL = 5;
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const $ = id => document.getElementById(id);

  const NIVEIS = [
    { id: 'principais', icone: '🥇', nome: 'Metas principais', sub: 'Se essas 5 acontecerem, 2027 foi um sucesso. É aqui que vai a maior parte da sua energia.', cor: 'ouro',
      ex: [
        ['Chegar a 60 alunos ativos até dezembro', 'alunos', 60, 'alunos', true],
        ['Faturar R$ 15.000 por mês até junho', 'faturamento', 15000, 'R$/mês'],
        ['Manter 85% dos alunos renovando', 'renovação', 85, '%'],
        ['Lançar meu produto digital (ebook/desafio)', 'lançamento', 1, 'lançado'],
        ['Treinar 4x por semana o ano inteiro', 'saúde', 200, 'treinos']
      ] },
    { id: 'secundarias', icone: '🥈', nome: 'Metas secundárias', sub: 'Importantes e ajudam as principais a acontecer. Entram quando as principais estiverem andando.', cor: 'prata',
      ex: [
        ['Postar 4 Reels por semana', 'conteúdo', 200, 'Reels'],
        ['Chegar a 10 mil seguidores no Instagram', 'seguidores', 10000, 'seguidores'],
        ['Juntar uma reserva de 6 meses de custo', 'reserva', 30000, 'R$'],
        ['Fazer uma especialização ou curso grande', 'estudo', 1, 'curso'],
        ['Gravar 30 depoimentos em vídeo de alunos', 'depoimentos', 30, 'vídeos']
      ] },
    { id: 'terciarias', icone: '🥉', nome: 'Metas terciárias', sub: 'Bom ter. Se sobrar tempo e energia, elas entram. Se não, tudo bem.', cor: 'bronze',
      ex: [
        ['Ler 12 livros (1 por mês)', 'leitura', 12, 'livros'],
        ['Fechar o financeiro todo dia 5', 'organização', 12, 'meses'],
        ['Lançar as camisetas da marca', 'marca', 1, 'lançado'],
        ['Automatizar as mensagens do WhatsApp', 'automação', 1, 'pronto'],
        ['Fazer uma viagem de descanso', 'descanso', 1, 'viagem']
      ] },
    { id: 'sonhos', icone: '🌌', nome: 'Sonhos grandes', sub: 'Parecem impossíveis hoje. Escreve mesmo assim: o que está no papel tem muito mais chance de acontecer.', cor: 'sonho',
      ex: [
        ['Ter 100 alunos e uma equipe trabalhando comigo', 'equipe', 100, 'alunos'],
        ['Abrir meu próprio estúdio', 'estúdio', 1, 'aberto'],
        ['Ser referência nacional em consultoria online', 'referência', 100000, 'seguidores'],
        ['Comprar o carro/casa dos sonhos', 'conquista', 1, 'conquistado'],
        ['Faturar R$ 50.000 em um único mês', 'faturamento', 50000, 'R$']
      ] }
  ];

  let dados = null, salvando = null, aberto = null;

  function vazio() {
    const d = { frase: '', palavra: '', habitos: [] };
    NIVEIS.forEach(n => { d[n.id] = Array.from({ length: POR_NIVEL }, () => ({})); });
    return d;
  }
  function normalizar(d) {
    const base = vazio();
    if (!d) return base;
    base.frase = d.frase || ''; base.palavra = d.palavra || '';
    base.habitos = Array.isArray(d.habitos) ? d.habitos.map(h => Object.assign({ dias: [] }, h)) : [];
    NIVEIS.forEach(n => { const l = Array.isArray(d[n.id]) ? d[n.id] : []; for (let i = 0; i < POR_NIVEL; i++) base[n.id][i] = l[i] || {}; });
    return base;
  }

  /* ---------- Alunos ativos (para a medida automática) ---------- */
  function alunosAtivos() {
    const lista = (typeof allStudentsList !== 'undefined' && Array.isArray(allStudentsList)) ? allStudentsList : [];
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    return lista.filter(a => {
      const d = Object.assign({}, a.payload || {}, a);
      if (d.aguardando_primeiro_pagamento) return false;
      const st = String(d.status_pagamento || '').toLowerCase();
      if (d.isento === true || d.isento === 'true' || st === 'isento' || st === 'vip') return true;
      if (d.data_expiracao) { const e = new Date(String(d.data_expiracao).slice(0, 10) + 'T12:00:00'); if (!isNaN(e)) return e >= new Date(hoje - 7 * 864e5); }
      return st === 'pago';
    }).length;
  }

  /* ---------- Cálculos ---------- */
  const preenchida = m => m && String(m.titulo || '').trim();
  function atualDe(m) { return m.auto === 'alunos' ? alunosAtivos() : (m.atual == null || m.atual === '' ? null : parseFloat(m.atual)); }
  function pctDe(m) {
    if (m.feito) return 100;
    const a = atualDe(m), alvo = parseFloat(m.alvo);
    if (a == null || !alvo) return 0;
    return Math.max(0, Math.min(100, Math.round(a / alvo * 100)));
  }
  const fmt = n => (n == null || isNaN(n)) ? '–' : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  function prazoTxt(p) {
    if (!p) return '';
    const [a, m] = p.split('-');
    const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    return `${nomes[parseInt(m, 10) - 1]}/${a.slice(2)}`;
  }
  function prazoEstado(m) {
    if (!m.prazo || m.feito) return '';
    const fim = new Date(m.prazo + '-28T12:00:00');
    const dias = Math.round((fim - Date.now()) / 864e5);
    if (dias < 0) return 'atrasada';
    if (dias <= 45) return 'perto';
    return '';
  }
  function resumo() {
    const r = { total: 0, feitas: 0, pctMedio: 0, niveis: {} };
    let soma = 0, peso = 0;
    const pesos = { principais: 3, secundarias: 2, terciarias: 1, sonhos: 0 };
    NIVEIS.forEach(n => {
      const l = dados[n.id].filter(preenchida);
      r.niveis[n.id] = { total: l.length, feitas: l.filter(m => m.feito).length };
      if (n.id !== 'sonhos') { r.total += l.length; r.feitas += l.filter(m => m.feito).length; }
      l.forEach(m => { soma += pctDe(m) * pesos[n.id]; peso += pesos[n.id]; });
    });
    r.pctMedio = peso ? Math.round(soma / peso) : 0;
    return r;
  }
  function progressoDoAno() {
    const ini = new Date(ANO, 0, 1), fim = new Date(ANO + 1, 0, 1);
    return Math.max(0, Math.min(100, Math.round((Date.now() - ini) / (fim - ini) * 100)));
  }

  /* ---------- Tela ---------- */
  function render() {
    const corpo = $('metasCorpo'); if (!corpo) return;
    const r = resumo(), ano = progressoDoAno();
    const circ = 2 * Math.PI * 52;
    corpo.innerHTML = `
      <div class="mt-topo">
        <div class="mt-anel">
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="fundo"/><circle cx="60" cy="60" r="52" class="valor" style="stroke-dasharray:${circ};stroke-dashoffset:${circ * (1 - r.pctMedio / 100)}"/></svg>
          <div><b>${r.pctMedio}%</b><small>do caminho</small></div>
        </div>
        <div class="mt-topo-info">
          <div class="mt-ano">${ANO}</div>
          <div class="mt-palavra-linha">Minha palavra do ano: <input id="mtPalavra" maxlength="30" placeholder="ex.: CONSTÂNCIA" value="${esc(dados.palavra)}"></div>
          <input id="mtFrase" class="mt-frase" maxlength="200" placeholder="Minha frase pro ano (ex.: “Em 2027 eu não negocio comigo mesmo.”)" value="${esc(dados.frase)}">
          <div class="mt-chips">
            <span>✅ <b>${r.feitas}</b> de ${r.total} metas concluídas</span>
            ${dados.habitos.length ? `<span>🔁 hábitos essa semana: <b>${semanaGeral()}%</b></span>` : ''}
            <span>📅 ${ano < 1 ? `faltam ${Math.ceil((new Date(ANO, 0, 1) - Date.now()) / 864e5)} dias pra ${ANO}` : `${ano}% do ano já passou`}</span>
            ${NIVEIS.map(n => `<span title="${n.nome}: concluídas de escritas">${n.icone} ${r.niveis[n.id].feitas} de ${r.niveis[n.id].total} feitas</span>`).join('')}
          </div>
        </div>
        <div class="mt-topo-bts">
          <button type="button" class="btn btn-soft sm" onclick="metasBaixarImagem(this)">🖼️ Imagem pro celular</button>
          <span class="mt-salvo" id="mtSalvo"></span>
        </div>
      </div>
      <details class="mt-dica"><summary>💡 Como escrever uma meta que acontece</summary>
        <ul>
          <li><b>Clara:</b> diz exatamente o quê. “Crescer” não é meta; “chegar a 60 alunos ativos” é.</li>
          <li><b>Medível:</b> tem número. Assim você sabe se está perto ou longe.</li>
          <li><b>Com prazo:</b> “até junho” muda tudo.</li>
          <li><b>Com porquê:</b> nos dias difíceis é o motivo que te segura.</li>
          <li><b>Com primeiro passo:</b> a ação que você faz <i>essa semana</i> pra começar.</li>
        </ul>
        <p>Comece pelas 5 principais. Menos é mais: quem tenta tudo ao mesmo tempo não termina nada.</p>
      </details>
      ${habitosHtml()}
      ${NIVEIS.map(n => nivelHtml(n)).join('')}`;
    ligar();
  }

  function nivelHtml(n) {
    const lista = dados[n.id];
    return `<section class="mt-nivel ${n.cor}">
      <div class="mt-nivel-topo"><span class="mt-nivel-ic">${n.icone}</span><div><h3>${n.nome}</h3><p>${n.sub}</p></div></div>
      <div class="mt-lista">${lista.map((m, i) => metaHtml(n, m, i)).join('')}</div>
    </section>`;
  }

  function metaHtml(n, m, i) {
    const ex = n.ex[i] || n.ex[0];
    const chave = `${n.id}:${i}`;
    const tem = preenchida(m);
    const pct = pctDe(m), atual = atualDe(m), est = prazoEstado(m);
    const ab = aberto === chave;
    return `<div class="mt-meta ${m.feito ? 'feita' : ''} ${tem ? '' : 'vazia'} ${ab ? 'aberta' : ''}" data-k="${chave}">
      <div class="mt-linha">
        <button type="button" class="mt-check" data-acao="feito" title="Marcar como concluída" ${tem ? '' : 'disabled'}>${m.feito ? '✓' : ''}</button>
        <span class="mt-num">${i + 1}</span>
        <input class="mt-titulo" data-campo="titulo" maxlength="120" value="${esc(m.titulo)}" placeholder="${esc(ex[0])}">
        ${tem ? `<span class="mt-pct">${pct}%</span>` : `<button type="button" class="mt-usar" data-acao="exemplo" title="Usar o exemplo">usar exemplo</button>`}
        <button type="button" class="mt-abrir" data-acao="abrir" title="Detalhes">${ab ? '▴' : '▾'}</button>
      </div>
      ${tem ? `<div class="mt-barra"><i style="width:${pct}%"></i></div>
        <div class="mt-info">${atual != null && m.alvo ? `<span>📏 ${fmt(atual)} de ${fmt(m.alvo)} ${esc(m.medida || '')}${m.auto === 'alunos' ? ' <em>(automático)</em>' : ''}</span>` : ''}${m.prazo ? `<span class="${est}">⏳ até ${prazoTxt(m.prazo)}${est === 'atrasada' ? ' • passou do prazo' : est === 'perto' ? ' • tá chegando' : ''}</span>` : ''}${m.feito && m.feito_em ? `<span>🏆 concluída em ${new Date(m.feito_em).toLocaleDateString('pt-BR')}</span>` : ''}${!m.alvo && !m.prazo && !m.feito ? '<span class="dica">Abra ▾ e coloque um número e um prazo</span>' : ''}</div>` : ''}
      ${ab ? `<div class="mt-det">
        <div class="mt-grade">
          <label>Como vou medir<select data-campo="auto"><option value="">Eu atualizo o número</option><option value="alunos" ${m.auto === 'alunos' ? 'selected' : ''}>Alunos ativos (automático: hoje ${alunosAtivos()})</option></select></label>
          <label>Onde estou hoje<input type="number" step="any" data-campo="atual" value="${m.atual == null ? '' : m.atual}" ${m.auto ? 'disabled' : ''} placeholder="0"></label>
          <label>Onde quero chegar<input type="number" step="any" data-campo="alvo" value="${m.alvo == null ? '' : m.alvo}" placeholder="${ex[2]}"></label>
          <label>Unidade<input data-campo="medida" maxlength="40" value="${esc(m.medida)}" placeholder="${esc(ex[3])}"></label>
          <label>Prazo<input type="month" data-campo="prazo" value="${esc(m.prazo)}" min="${ANO - 1}-01" max="${ANO + 1}-12"></label>
        </div>
        <label>Por que essa meta importa pra mim<textarea data-campo="porque" maxlength="300" rows="2" placeholder="O motivo que vai me segurar nos dias difíceis">${esc(m.porque)}</textarea></label>
        <label>Primeiros passos (o que eu faço essa semana)<textarea data-campo="passos" maxlength="400" rows="2" placeholder="1. ...&#10;2. ...">${esc(m.passos)}</textarea></label>
        <div class="mt-det-bts"><button type="button" class="btn btn-soft sm" data-acao="limpar">🗑️ Apagar essa meta</button></div>
      </div>` : ''}
    </div>`;
  }

  /* ---------- 🔁 HÁBITOS ---------- */
  const SUGESTOES = [
    ['🏋️', 'Treinar', 5], ['💧', 'Beber 3 litros de água', 7], ['😴', 'Dormir 7 horas ou mais', 7], ['🥗', 'Comer dentro da dieta', 6],
    ['📖', 'Ler 10 páginas', 7], ['📱', 'Postar conteúdo', 5], ['🌅', 'Acordar sem pegar o celular', 7], ['💰', 'Anotar os gastos do dia', 7],
    ['🙏', 'Escrever 3 gratidões', 7], ['🚶', '10 mil passos', 5], ['📞', 'Chamar 1 aluno pra conversar', 5], ['🧘', '10 min de silêncio/oração', 7]
  ];
  const DSEM = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hojeD = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
  const soma = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const segunda = d => soma(d, -((d.getDay() + 6) % 7));
  let habAberto = null;

  function semanaDe(h, ini) { const set = new Set(h.dias); let n = 0; for (let i = 0; i < 7; i++) if (set.has(iso(soma(ini, i)))) n++; return n; }
  function sequencia(h) {
    const set = new Set(h.dias), hoje = hojeD();
    if (parseInt(h.vezes, 10) >= 7) {
      // dias seguidos (conta até ontem se hoje ainda não marcou)
      let d = set.has(iso(hoje)) ? hoje : soma(hoje, -1), n = 0;
      while (set.has(iso(d))) { n++; d = soma(d, -1); }
      return { n, txt: n ? `🔥 ${n} dia${n > 1 ? 's' : ''} seguido${n > 1 ? 's' : ''}` : '' };
    }
    // semanas seguidas batendo a meta (a semana atual conta se já bateu)
    let ini = segunda(hoje), n = 0;
    if (semanaDe(h, ini) < h.vezes) ini = soma(ini, -7);
    while (semanaDe(h, ini) >= h.vezes) { n++; ini = soma(ini, -7); }
    return { n, txt: n ? `🔥 ${n} semana${n > 1 ? 's' : ''} batendo a meta` : '' };
  }
  function pctMes(h) {
    const hoje = hojeD(), ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1, 12);
    const diasPassados = hoje.getDate(), set = new Set(h.dias);
    let feitos = 0; for (let i = 0; i < diasPassados; i++) if (set.has(iso(soma(ini, i)))) feitos++;
    const esperado = Math.max(1, Math.round(diasPassados * h.vezes / 7));
    return Math.min(100, Math.round(feitos / esperado * 100));
  }
  function semanaGeral() {
    if (!dados.habitos.length) return 0;
    const ini = segunda(hojeD());
    const t = dados.habitos.reduce((a, h) => a + Math.min(1, semanaDe(h, ini) / (h.vezes || 7)), 0);
    return Math.round(t / dados.habitos.length * 100);
  }
  function mapa(h) {
    // últimas 12 semanas, coluna = semana (seg→dom)
    const set = new Set(h.dias), hoje = hojeD(), ini = soma(segunda(hoje), -77);
    let cols = '';
    for (let w = 0; w < 12; w++) {
      let c = '';
      for (let d = 0; d < 7; d++) { const dia = soma(ini, w * 7 + d); const fut = dia > hoje; c += `<i class="${set.has(iso(dia)) ? 'on' : ''} ${fut ? 'fut' : ''}" title="${dia.toLocaleDateString('pt-BR')}"></i>`; }
      cols += `<div>${c}</div>`;
    }
    return `<div class="hb-mapa">${cols}</div>`;
  }

  function habitosHtml() {
    const ini = segunda(hojeD()), hoje = iso(hojeD());
    const usados = new Set(dados.habitos.map(h => h.nome.toLowerCase()));
    return `<section class="mt-nivel habito">
      <div class="mt-nivel-topo"><span class="mt-nivel-ic">🔁</span><div><h3>Hábitos pra manter e melhorar</h3><p>As metas dizem aonde ir; os hábitos é que te levam até lá. Marque todo dia: o que é medido melhora.</p></div></div>
      <div class="hb-cab"><span></span><span class="hb-dias-cab">${DSEM.map((l, i) => `<b class="${iso(soma(ini, i)) === hoje ? 'hoje' : ''}">${l}<small>${soma(ini, i).getDate()}</small></b>`).join('')}</span><span></span></div>
      ${dados.habitos.map((h, k) => {
        const feitos = semanaDe(h, ini), seq = sequencia(h), ab = habAberto === k;
        return `<div class="hb-item ${ab ? 'aberto' : ''}" data-h="${k}">
          <div class="hb-linha">
            <div class="hb-nome"><span class="hb-ic">${esc(h.icone || '✅')}</span><div><b>${esc(h.nome)}</b><small>${h.vezes >= 7 ? 'todo dia' : `${h.vezes}x por semana`} • essa semana ${feitos}/${h.vezes}${seq.txt ? ` • <em>${seq.txt}</em>` : ''}</small></div></div>
            <div class="hb-dias">${DSEM.map((_, i) => { const d = soma(ini, i), id = iso(d), fut = id > hoje; return `<button type="button" class="hb-dia ${h.dias.includes(id) ? 'on' : ''} ${id === hoje ? 'hoje' : ''}" data-dia="${id}" ${fut ? 'disabled' : ''} title="${d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}">${h.dias.includes(id) ? '✓' : `<span>${DSEM[i]}</span>`}</button>`; }).join('')}</div>
            <button type="button" class="mt-abrir" data-hacao="abrir">${ab ? '▴' : '▾'}</button>
          </div>
          <div class="mt-barra"><i style="width:${Math.min(100, Math.round(feitos / h.vezes * 100))}%"></i></div>
          ${ab ? `<div class="hb-det">
            <div class="hb-det-l">${mapa(h)}<small>Últimas 12 semanas • esse mês: <b>${pctMes(h)}%</b> da meta</small></div>
            <div class="hb-det-r">
              <label>Nome<input data-hcampo="nome" maxlength="80" value="${esc(h.nome)}"></label>
              <div class="hb-2"><label>Ícone<input data-hcampo="icone" maxlength="4" value="${esc(h.icone)}"></label>
              <label>Meta<select data-hcampo="vezes">${[7, 6, 5, 4, 3, 2, 1].map(v => `<option value="${v}" ${+h.vezes === v ? 'selected' : ''}>${v === 7 ? 'Todo dia' : `${v}x por semana`}</option>`).join('')}</select></label></div>
              <label>Por que esse hábito<input data-hcampo="porque" maxlength="200" value="${esc(h.porque)}" placeholder="ex.: energia pra atender bem os alunos"></label>
              <button type="button" class="btn btn-soft sm" data-hacao="apagar">🗑️ Apagar hábito</button>
            </div></div>` : ''}
        </div>`;
      }).join('') || '<div class="hb-vazio">Nenhum hábito ainda. Escolha abaixo ou escreva o seu 👇</div>'}
      ${dados.habitos.length < 15 ? `<div class="hb-novo">
        <input id="hbIcone" maxlength="4" placeholder="✅" class="hb-novo-ic">
        <input id="hbNome" maxlength="80" placeholder="Novo hábito (ex.: Beber 3 litros de água)">
        <select id="hbVezes">${[7, 6, 5, 4, 3, 2, 1].map(v => `<option value="${v}">${v === 7 ? 'Todo dia' : `${v}x/semana`}</option>`).join('')}</select>
        <button type="button" class="btn btn-soft sm" id="hbAdd">+ Adicionar</button>
      </div>
      <div class="hb-sug">${SUGESTOES.filter(x => !usados.has(x[1].toLowerCase())).map((x, i) => `<button type="button" data-sug="${SUGESTOES.indexOf(x)}">${x[0]} ${esc(x[1])}</button>`).join('')}</div>` : ''}
    </section>`;
  }

  function ligarHabitos() {
    const corpo = $('metasCorpo');
    const add = (icone, nome, vezes) => {
      nome = String(nome || '').trim(); if (!nome) return;
      dados.habitos.push({ icone: icone || '✅', nome, vezes: parseInt(vezes, 10) || 7, porque: '', dias: [] });
      salvarDepois(true); render();
    };
    if ($('hbAdd')) {
      $('hbAdd').onclick = () => add($('hbIcone').value.trim(), $('hbNome').value, $('hbVezes').value);
      $('hbNome').onkeydown = e => { if (e.key === 'Enter') $('hbAdd').click(); };
    }
    corpo.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { const x = SUGESTOES[+b.dataset.sug]; add(x[0], x[1], x[2]); });
    corpo.querySelectorAll('.hb-item').forEach(el => {
      const k = +el.dataset.h, h = dados.habitos[k];
      el.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => {
        const d = b.dataset.dia, i = h.dias.indexOf(d);
        if (i >= 0) h.dias.splice(i, 1); else { h.dias.push(d); h.dias.sort(); }
        salvarDepois(); render();
        if (i < 0 && semanaDe(h, segunda(hojeD())) === +h.vezes && typeof showToast === 'function') showToast(`🔥 Meta da semana batida: ${h.nome}!`, 'success');
      });
      el.querySelectorAll('[data-hacao]').forEach(b => b.onclick = () => {
        if (b.dataset.hacao === 'abrir') { habAberto = habAberto === k ? null : k; render(); return; }
        if (b.dataset.hacao === 'apagar' && confirm(`Apagar o hábito "${h.nome}" e o histórico dele?`)) { dados.habitos.splice(k, 1); habAberto = null; salvarDepois(true); render(); }
      });
      el.querySelectorAll('[data-hcampo]').forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
        const c = inp.dataset.hcampo;
        h[c] = c === 'vezes' ? parseInt(inp.value, 10) : inp.value;
        salvarDepois();
        if (c === 'vezes') render();
      }));
      // nome/ícone: atualiza o título ao sair do campo
      el.querySelectorAll('[data-hcampo=nome],[data-hcampo=icone]').forEach(inp => inp.addEventListener('change', () => { if (!h.nome.trim()) h.nome = 'Hábito'; render(); }));
    });
  }

  function metaPor(k) { const [n, i] = k.split(':'); return { nivel: NIVEIS.find(x => x.id === n), lista: dados[n], i: parseInt(i, 10) }; }

  function ligar() {
    const corpo = $('metasCorpo');
    $('mtPalavra').oninput = e => { dados.palavra = e.target.value; salvarDepois(); };
    $('mtFrase').oninput = e => { dados.frase = e.target.value; salvarDepois(); };
    ligarHabitos();
    corpo.querySelectorAll('.mt-meta').forEach(el => {
      const { nivel, lista, i } = metaPor(el.dataset.k);
      el.querySelectorAll('[data-campo]').forEach(inp => {
        const ev = inp.tagName === 'SELECT' || inp.type === 'month' ? 'change' : 'input';
        inp.addEventListener(ev, () => {
          const m = lista[i], c = inp.dataset.campo;
          const tinha = !!preenchida(m);
          m[c] = (c === 'atual' || c === 'alvo') ? (inp.value === '' ? null : parseFloat(inp.value)) : inp.value;
          if (c === 'auto' && inp.value === 'alunos') { if (!m.medida) m.medida = 'alunos'; }
          salvarDepois();
          // Re-desenha quando muda algo que aparece no resumo (sem perder o foco ao digitar o título)
          if (c !== 'titulo' && c !== 'porque' && c !== 'passos' && c !== 'medida') render();
          else if (c === 'titulo' && tinha !== !!preenchida(m)) { const pos = inp.selectionStart; render(); const novo = document.querySelector(`.mt-meta[data-k="${el.dataset.k}"] .mt-titulo`); if (novo) { novo.focus(); novo.setSelectionRange(pos, pos); } }
        });
      });
      el.querySelectorAll('[data-acao]').forEach(bt => bt.onclick = () => {
        const m = lista[i], a = bt.dataset.acao;
        if (a === 'abrir') { aberto = aberto === el.dataset.k ? null : el.dataset.k; render(); return; }
        if (a === 'exemplo') {
          const ex = nivel.ex[i];
          Object.assign(m, { titulo: ex[0], alvo: ex[2], medida: ex[3], auto: ex[4] ? 'alunos' : '' });
          aberto = el.dataset.k; salvarDepois(); render(); return;
        }
        if (a === 'feito') {
          m.feito = !m.feito; m.feito_em = m.feito ? new Date().toISOString() : '';
          salvarDepois(true); render();
          if (m.feito) { comemorar(); if (typeof showToast === 'function') showToast(`🏆 Meta concluída: ${m.titulo}`, 'success'); }
          return;
        }
        if (a === 'limpar') {
          if (!confirm('Apagar essa meta?')) return;
          lista[i] = {}; aberto = null; salvarDepois(true); render();
        }
      });
    });
  }

  /* ---------- Salvar ---------- */
  function salvarDepois(ja) {
    const s = $('mtSalvo'); if (s) s.textContent = 'Salvando…';
    clearTimeout(salvando);
    salvando = setTimeout(salvar, ja ? 50 : 900);
  }
  async function salvar() {
    const s = $('mtSalvo');
    try {
      const corpo = Object.assign({}, dados);
      NIVEIS.forEach(n => { corpo[n.id] = dados[n.id].map(m => preenchida(m) ? Object.assign({}, m, m.auto === 'alunos' ? { atual: alunosAtivos() } : {}) : {}); });
      const r = await fetch(`${BACKEND_URL}/api/admin/metas/${ANO}`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(corpo) });
      if (!r.ok) throw new Error();
      if (s) s.textContent = '✓ Salvo';
    } catch (e) { if (s) s.textContent = '⚠️ Não salvou. Tentando de novo…'; clearTimeout(salvando); salvando = setTimeout(salvar, 5000); }
  }

  window.carregarMetasAdmin = async function () {
    const corpo = $('metasCorpo'); if (!corpo) return;
    if (!dados) corpo.innerHTML = '<div class="mt-carregando">Carregando suas metas…</div>';
    try {
      const r = await fetch(`${BACKEND_URL}/api/admin/metas/${ANO}`, { headers: authHeaders(), cache: 'no-cache' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Erro');
      dados = normalizar(j.dados);
      render();
    } catch (e) { corpo.innerHTML = `<div class="mt-carregando">Não consegui carregar as metas. <button class="btn btn-soft sm" onclick="carregarMetasAdmin()">Tentar de novo</button></div>`; }
  };

  /* ---------- Confete ao concluir ---------- */
  function comemorar() {
    const c = document.createElement('div'); c.className = 'mt-confete';
    c.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#dcaa3a', '#fff', '#e14b5a', '#7fe0a5'][i % 4]};animation-delay:${Math.random() * .4}s;animation-duration:${1.6 + Math.random()}s"></i>`).join('');
    document.body.appendChild(c); setTimeout(() => c.remove(), 3200);
  }

  /* ---------- Imagem pro papel de parede (1080x1920) ---------- */
  const img = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
  function quebrar(g, texto, max) {
    const pal = String(texto).split(/\s+/), linhas = []; let l = '';
    pal.forEach(p => { const t = l ? l + ' ' + p : p; if (g.measureText(t).width > max && l) { linhas.push(l); l = p; } else l = t; });
    if (l) linhas.push(l); return linhas;
  }
  window.metasBaixarImagem = async function (btn) {
    const txt = btn.textContent; btn.disabled = true; btn.textContent = 'Montando…';
    try {
      const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      try { await document.fonts.load('100px "Bebas Neue"'); await document.fonts.load('700 40px Inter'); } catch (e) {}
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2a0a12'); gr.addColorStop(.55, '#0d0306'); gr.addColorStop(1, '#3d0a15');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(220,170,58,.4)'; g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68);
      try { const logo = await img('logo-avatar.jpg'); g.save(); g.beginPath(); g.arc(W / 2, 190, 70, 0, 7); g.clip(); g.drawImage(logo, W / 2 - 70, 120, 140, 140); g.restore(); } catch (e) {}
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '220px "Bebas Neue", "Big Shoulders Display", Impact, sans-serif'; g.fillText(String(ANO), W / 2, 450);
      let y = 520;
      if (dados.palavra) { g.fillStyle = '#dcaa3a'; g.font = '800 44px Inter, Arial'; g.fillText(dados.palavra.toUpperCase(), W / 2, y); y += 60; }
      if (dados.frase) { g.fillStyle = 'rgba(255,255,255,.8)'; g.font = 'italic 500 34px Inter, Arial'; quebrar(g, `“${dados.frase}”`, W - 220).slice(0, 2).forEach(l => { g.fillText(l, W / 2, y); y += 46; }); }
      y += 40;
      const bloco = (titulo, lista, cor, tam) => {
        const l = lista.filter(preenchida); if (!l.length) return;
        g.textAlign = 'left'; g.fillStyle = cor; g.font = '800 34px Inter, Arial'; g.fillText(titulo, 110, y); y += 24;
        l.forEach(m => {
          g.font = `600 ${tam}px Inter, Arial`; const linhas = quebrar(g, m.titulo, W - 300).slice(0, 2);
          y += tam + 14;
          g.fillStyle = m.feito ? '#7fe0a5' : cor; g.beginPath(); g.arc(128, y - tam / 3, 10, 0, 7); g.fill();
          g.fillStyle = m.feito ? 'rgba(255,255,255,.55)' : '#fff';
          linhas.forEach((ln, k) => { g.fillText(ln + (m.feito && k === linhas.length - 1 ? '  ✓' : ''), 160, y + k * (tam + 8)); });
          y += (linhas.length - 1) * (tam + 8);
        });
        y += 100;
      };
      bloco('🥇 PRINCIPAIS', dados.principais, '#dcaa3a', 40);
      bloco('🥈 SECUNDÁRIAS', dados.secundarias, '#d8d8d8', 32);
      bloco('🔁 HÁBITOS', dados.habitos.map(h => ({ titulo: `${h.nome} • ${h.vezes >= 7 ? 'todo dia' : h.vezes + 'x/semana'}` })), '#7fe0a5', 30);
      bloco('🌌 SONHOS GRANDES', dados.sonhos, '#b9a3ff', 30);
      g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 28px Inter, Arial'; g.fillText('Jhonata Cavalcante • Metas ' + ANO, W / 2, H - 80);
      const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `metas-${ANO}.png`; a.click();
    } catch (e) { if (typeof showToast === 'function') showToast('Não consegui montar a imagem.', 'error'); }
    btn.disabled = false; btn.textContent = txt;
  };
  window.__metasDados = () => dados;
})();
