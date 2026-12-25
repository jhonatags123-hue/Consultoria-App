/* =============================================================
   RETROSPECTIVA 2026 + NOVIDADES 2027 (stories no app do aluno)
   Abre sozinha uma vez para cada aluno (até 31/01/2027).
   Para rever: app.html?novidades=1
   Os textos ficam todos aqui em cima (TEXTOS) para editar fácil.
============================================================= */
(function () {
  const ATE = '2027-01-31';
  const ANO = 2026;
  const TEXTOS = {
    mensagem2027: [
      'Obrigado por confiar em mim em 2026. Cada treino que você registrou, cada foto e cada mensagem me ajudaram a ajustar o seu plano de perto.',
      'Em 2027 eu quero você mais forte, mais constante e com o físico que você nunca teve. E agora a gente faz isso junto, em comunidade.',
      'Bora fazer de 2027 o seu melhor ano. Eu tô contigo. 💪'
    ],
    assinatura: 'Jhonata Cavalcante'
  };

  const $ = id => document.getElementById(id);
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const num = n => Number(n || 0).toLocaleString('pt-BR');
  let slides = [], atual = 0, stats = null;

  /* ---------- Números do aluno em 2026 ---------- */
  function calcular(d) {
    const nome = String(d.clientName || '').trim().split(/\s+/)[0] || 'Atleta';
    const dias = new Set();
    (d.historico_sessoes || []).forEach(s => { if (s && s.data && String(s.data).startsWith(String(ANO))) dias.add(String(s.data).slice(0, 10)); });
    const hc = d.historico_cargas || {};
    Object.values(hc).forEach(l => (l || []).forEach(x => { if (x && x.d && x.d.startsWith(String(ANO))) dias.add(x.d); }));
    const minutos = (d.historico_sessoes || []).filter(s => s && String(s.data || '').startsWith(String(ANO))).reduce((t, s) => t + (parseInt(s.duracaoMinutos, 10) || 0), 0);
    // Maior evolução de carga (primeiro registro x maior carga)
    const nomes = {};
    (d.days || []).forEach(day => (day.exercicios || []).forEach(ex => { if (ex && ex.nome && typeof sanitizeExKey === 'function') nomes[sanitizeExKey(ex.nome)] = ex.nome; }));
    let melhor = null;
    Object.entries(hc).forEach(([k, l]) => {
      const v = (l || []).filter(x => x && x.c > 0);
      if (v.length < 2) return;
      const ini = (d.logs_iniciais && d.logs_iniciais[k] && parseFloat(d.logs_iniciais[k].cargaMax)) || v[0].c;
      const max = Math.max(...v.map(x => x.c));
      const ganho = max - ini;
      if (ganho > 0 && ini > 0 && (!melhor || ganho > melhor.ganho)) melhor = { nome: nomes[k] || k, ini, max, ganho, pct: Math.round(ganho / ini * 100) };
    });
    const ini = d.data_inicio ? new Date(d.data_inicio + 'T12:00:00') : null;
    const meses = ini && !isNaN(ini) ? Math.max(1, Math.round((Date.now() - ini) / (30.4 * 864e5))) : 0;
    const c = d.contadores || {};
    return { nome, diasTreino: dias.size, minutos, melhor, meses, mensagens: parseInt(c.aluno, 10) || 0, fotos: parseInt(c.fotos, 10) || 0, exercicios: Object.keys(hc).length };
  }

  // Até 25/12 "Feliz Natal", até 31/12 "Boas festas", em janeiro "Feliz 2027"
  const hojeBR = () => new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
  const saudacao = () => { const h = hojeBR(); return h <= '2026-12-25' ? 'Feliz Natal' : h <= '2026-12-31' ? 'Boas festas' : 'Feliz 2027'; };
  const saudacaoEmoji = () => { const h = hojeBR(); return h <= '2026-12-25' ? '🎄' : h <= '2026-12-31' ? '✨' : '🎆'; };

  /* ---------- Slides ---------- */
  function montar() {
    const s = stats, L = [];
    L.push({ cls: 'nv-natal', html: `<img class="nv-logo" src="logo-avatar.jpg" alt="">
      <div class="nv-k">RETROSPECTIVA ${ANO}</div><h1>${saudacao()},<br>${esc(s.nome)}! ${saudacaoEmoji()}</h1>
      <p>Preparei uma surpresa pra você: o seu ${ANO} na consultoria, tudo que mudou no app e um <b>presente</b> no final.</p>
      <div class="nv-dica">Toque pra avançar ›</div>` });
    const nums = [
      s.diasTreino && ['🏋️', num(s.diasTreino), s.diasTreino === 1 ? 'dia de treino registrado' : 'dias de treino registrados'],
      s.minutos >= 60 && ['⏱️', num(Math.round(s.minutos / 60)), 'horas de treino no app'],
      s.exercicios && ['📒', num(s.exercicios), 'exercícios com carga anotada'],
      s.mensagens && ['💬', num(s.mensagens), 'mensagens trocadas comigo'],
      s.fotos && ['📸', num(s.fotos), s.fotos === 1 ? 'envio de fotos' : 'envios de fotos'],
      s.meses && ['📅', num(s.meses), s.meses === 1 ? 'mês com a gente' : 'meses com a gente']
    ].filter(Boolean).slice(0, 4);
    L.push({ cls: 'nv-nums', html: `<div class="nv-k">SEU ${ANO}</div>${nums.length
      ? `<h2>Olha o que você construiu</h2><div class="nv-grid">${nums.map(n => `<div class="nv-n"><span>${n[0]}</span><b>${n[1]}</b><small>${n[2]}</small></div>`).join('')}</div><p class="nv-pe">Cada número desses é você escolhendo não desistir.</p>`
      : `<h2>${ANO} foi o começo</h2><p>Você deu o passo mais difícil: começar. Em 2027 a gente transforma isso em resultado.</p>`}` });
    if (s.melhor) L.push({ cls: 'nv-evo', html: `<div class="nv-k">SUA MAIOR EVOLUÇÃO</div><h2>${esc(s.melhor.nome)}</h2>
      <div class="nv-carga"><div><small>Começou com</small><b>${num(s.melhor.ini)} kg</b></div><span>→</span><div><small>Chegou em</small><b class="g">${num(s.melhor.max)} kg</b></div></div>
      <div class="nv-pct">+${s.melhor.pct}%</div><p>Isso não é sorte. É progressão de carga feita do jeito certo, semana após semana.</p>` });
    L.push({ cls: 'nv-novo', html: `<div class="nv-k">O APP FICOU MAIS FORTE</div><h2>Novidades pra você</h2><ul class="nv-lista">
      <li><span>🏆</span><div><b>Comunidade</b><small>Poste treino, recorde e evolução, reaja e comente com a galera.</small></div></li>
      <li><span>🎯</span><div><b>Missões e pontos</b><small>Treinar 4x na semana, foto de evolução, comentar… tudo vale ponto.</small></div></li>
      <li><span>🎁</span><div><b>Indique e ganhe 15%</b><small>Seu amigo ganha 10% off e você recebe no PIX ou como desconto.</small></div></li>
      <li><span>📈</span><div><b>Sua evolução</b><small>Veja quanto cada exercício subiu desde o começo.</small></div></li>
      <li><span>📄</span><div><b>Treino e dieta em PDF</b><small>Peça o seu, com a minha marca, pra imprimir ou salvar.</small></div></li></ul>` });
    L.push({ cls: 'nv-premios', html: `<div class="nv-k">COMUNIDADE • LIGA MENSAL</div><h2>Treinar agora vale prêmio</h2>
      <p>Todo mês tem ranking novo. A primeira liga de 2027 começa em <b>1º de janeiro</b>.</p>
      <div class="nv-pr"><div><span>🏆</span><b>1 mês grátis</b><small>1.000 pts</small></div><div><span>🎽</span><b>Camiseta</b><small>600 pts</small></div><div><span>💸</span><b>R$ 20 off</b><small>200 pts</small></div></div>
      <p class="nv-pe">Postou no Instagram e me marcou? +20 pontos. 📸</p>` });
    L.push({ cls: 'nv-2027', html: `<div class="nv-k">2027</div><h2>Um recado meu pra você</h2>
      <div class="nv-carta">${TEXTOS.mensagem2027.map(p => `<p>${esc(p)}</p>`).join('')}<div class="nv-ass"><img src="logo-avatar.jpg" alt=""><b>${esc(TEXTOS.assinatura)}</b></div></div>` });
    L.push({ cls: 'nv-fim', html: `<div class="nv-presente">🎁</div><div class="nv-k">PRESENTE DE ANO NOVO</div>
      <h2>50 pontos pra você começar na frente</h2><p>Resgate agora e já entre na Comunidade com pontos na conta.</p>
      <button type="button" class="nv-bt ouro" onclick="novidadesResgatar(this)">🎁 Resgatar meus 50 pontos</button>
      <button type="button" class="nv-bt" onclick="novidadesCompartilhar(this)">📸 Postar meu ${ANO} no Instagram</button>
      <div class="nv-obs" id="nvObs">Poste o card no story, me marque e mande o print na missão do Instagram: +20 pontos.</div>` });
    return L;
  }

  /* ---------- Tela ---------- */
  function abrir() {
    if ($('nvTela')) return;
    slides = montar(); atual = 0;
    const t = document.createElement('div'); t.id = 'nvTela'; t.className = 'nv-tela';
    t.innerHTML = `<div class="nv-neve" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i * 0.7) % 9}s;animation-duration:${7 + (i % 5)}s"></i>`).join('')}</div>
      <div class="nv-barras">${slides.map((_, i) => `<i data-i="${i}"><b></b></i>`).join('')}</div>
      <button type="button" class="nv-x" onclick="novidadesFechar()" aria-label="Fechar">✕</button>
      <div class="nv-palco" id="nvPalco"></div>
      <div class="nv-nav"><button type="button" class="nv-ant" aria-label="Voltar"></button><button type="button" class="nv-prox" aria-label="Avançar"></button></div>`;
    document.body.appendChild(t);
    document.body.classList.add('nv-aberta');
    t.querySelector('.nv-ant').onclick = () => ir(atual - 1);
    t.querySelector('.nv-prox').onclick = () => ir(atual + 1);
    ir(0);
  }
  function ir(i) {
    if (i < 0) i = 0;
    if (i >= slides.length) return; // último slide: fecha só no ✕
    atual = i;
    const s = slides[i];
    $('nvPalco').className = 'nv-palco ' + s.cls;
    $('nvPalco').innerHTML = `<div class="nv-slide">${s.html}</div>`;
    document.querySelectorAll('#nvTela .nv-barras i').forEach((b, k) => b.className = k < i ? 'feito' : k === i ? 'atual' : '');
    // No último slide os botões precisam de clique: a área de toque não cobre
    $('nvTela').classList.toggle('ultimo', i === slides.length - 1);
  }
  window.novidadesFechar = function () {
    const t = $('nvTela'); if (t) t.remove();
    document.body.classList.remove('nv-aberta');
    try { localStorage.setItem(chave(), '1'); } catch (e) {}
  };
  window.novidadesResgatar = async function (btn) {
    btn.disabled = true; btn.textContent = 'Resgatando…';
    try {
      const r = await fetch(BACKEND_URL + '/api/comunidade/presente', { method: 'POST', headers: authHeaders() });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Não deu certo agora.');
      btn.textContent = d.ganhou ? `✅ +${d.pontos} pontos! Abrindo a Comunidade…` : '✅ Você já tinha resgatado! Abrindo a Comunidade…';
      setTimeout(() => { novidadesFechar(); if (typeof abrirComunidade === 'function') abrirComunidade('missoes'); }, 1300);
    } catch (e) { btn.disabled = false; btn.textContent = '🎁 Resgatar meus 50 pontos'; alert(e.message); }
  };

  /* ---------- Card pro story do Instagram (1080x1920, com a marca) ---------- */
  const img = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
  async function montarCard() {
    const s = stats, W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    try { await document.fonts.load('120px "Big Shoulders Display"'); await document.fonts.load('700 40px Inter'); } catch (e) {}
    let gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2a0a12'); gr.addColorStop(.55, '#12040a'); gr.addColorStop(1, '#5c0f1d');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(220,170,58,.08)'; g.beginPath(); g.arc(W - 80, 260, 420, 0, Math.PI * 2); g.fill();
    try { const logo = await img('logo-avatar.jpg'); g.save(); g.beginPath(); g.arc(W / 2, 250, 120, 0, Math.PI * 2); g.clip(); g.drawImage(logo, W / 2 - 120, 130, 240, 240); g.restore(); g.strokeStyle = '#dcaa3a'; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, 250, 120, 0, Math.PI * 2); g.stroke(); } catch (e) {}
    g.textAlign = 'center';
    g.fillStyle = '#dcaa3a'; g.font = '700 40px Inter, Arial'; g.fillText(`MEU ${ANO} NA CONSULTORIA`, W / 2, 470);
    g.fillStyle = '#fff'; g.font = '800 150px "Big Shoulders Display", Impact, sans-serif'; g.fillText(s.nome.toUpperCase(), W / 2, 630);
    const itens = [
      s.diasTreino && [num(s.diasTreino), 'DIAS DE TREINO'],
      s.minutos >= 60 && [num(Math.round(s.minutos / 60)), 'HORAS TREINANDO'],
      s.melhor && [`+${s.melhor.pct}%`, `NO ${String(s.melhor.nome).toUpperCase().slice(0, 22)}`],
      s.meses && [num(s.meses), s.meses === 1 ? 'MÊS DE FOCO' : 'MESES DE FOCO']
    ].filter(Boolean).slice(0, 3);
    if (!itens.length) itens.push(['2027', 'O ANO DA VIRADA']);
    itens.forEach((it, k) => {
      const y = 780 + k * 300;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.strokeStyle = 'rgba(220,170,58,.45)'; g.lineWidth = 3;
      const x0 = 110, w = W - 220, h = 250, r = 40;
      g.beginPath(); g.moveTo(x0 + r, y); g.arcTo(x0 + w, y, x0 + w, y + h, r); g.arcTo(x0 + w, y + h, x0, y + h, r); g.arcTo(x0, y + h, x0, y, r); g.arcTo(x0, y, x0 + w, y, r); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#dcaa3a'; g.font = '800 130px "Big Shoulders Display", Impact, sans-serif'; g.fillText(it[0], W / 2, y + 140);
      g.fillStyle = '#f1e6e8'; g.font = '700 38px Inter, Arial'; g.fillText(it[1], W / 2, y + 205);
    });
    g.fillStyle = '#fff'; g.font = '800 70px "Big Shoulders Display", Impact, sans-serif'; g.fillText('2027 VEM AÍ. 🔥', W / 2, 1720);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '600 31px Inter, Arial'; g.fillText('Consultoria Jhonata Cavalcante • jhonataconsultoria.com.br', W / 2, 1800);
    return c;
  }
  window.novidadesCompartilhar = async function (btn) {
    const txt = btn.textContent; btn.disabled = true; btn.textContent = 'Montando seu card…';
    try {
      const c = await montarCard();
      const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92));
      const arq = new File([blob], `meu-${ANO}-consultoria.jpg`, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [arq] })) {
        try { await navigator.share({ files: [arq], text: `Meu ${ANO} na consultoria do Jhonata Cavalcante 💪` }); } catch (e) {}
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = arq.name; a.click();
      }
      $('nvObs').innerHTML = '✅ Card pronto! Poste no story, me marque e mande o print em <b>Comunidade › Missões</b> pra ganhar +20 pontos.';
    } catch (e) { alert('Não consegui montar o card agora.'); }
    btn.disabled = false; btn.textContent = txt;
  };
  window.__novidadesCard = () => montarCard();

  /* ---------- Quando mostrar ---------- */
  const chave = () => `novidades2027_${(typeof loggedUserCode !== 'undefined' && loggedUserCode) || 'x'}`;
  function deveMostrar() {
    if (new URLSearchParams(location.search).get('novidades') === '1') return true;
    const hoje = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
    if (hoje > ATE) return false;
    try { return !localStorage.getItem(chave()); } catch (e) { return false; }
  }
  if (typeof window.loadStudentData === 'function') {
    const original = window.loadStudentData;
    window.loadStudentData = function (data) {
      const r = original.apply(this, arguments);
      try {
        if (deveMostrar() && !$('nvTela') && !(typeof ABA_DO_LINK !== 'undefined' && ABA_DO_LINK)) {
          stats = calcular(data || (typeof currentData !== 'undefined' ? currentData : {}) || {});
          setTimeout(abrir, 900);
        }
      } catch (e) { console.error('Novidades:', e); }
      return r;
    };
  }
  window.abrirNovidades = function () { stats = calcular((typeof currentData !== 'undefined' && currentData) || {}); abrir(); };
})();
