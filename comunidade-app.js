/* =============================================================
   COMUNIDADE (app do aluno)
   Banner no topo da tela inicial + tela cheia com Feed, Missões
   e Ranking/Prêmios. Fala com /api/comunidade/* no servidor.
============================================================= */
(function () {
  const REACOES = [['fogo', '🔥'], ['forca', '💪'], ['palmas', '👏']];
  const TIPOS = { evolucao: '📸 Evolução', recorde: '🏆 Recorde', treino: '🏋️ Treino', texto: '💬 Recado' };
  const fotosCache = {};
  let aba = 'feed', resumo = null, posts = [], fimFeed = false, carregandoFeed = false, tipoNovo = 'evolucao', fotoNova = '';

  const $ = id => document.getElementById(id);
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const iniciais = n => String(n || '?').replace(/\./g, '').split(/\s+/).map(p => p[0] || '').join('').slice(0, 2).toUpperCase();
  const pts = n => `${Number(n || 0).toLocaleString('pt-BR')} pts`;

  async function api(metodo, caminho, corpo) {
    const r = await fetch(BACKEND_URL + caminho, { method: metodo, headers: authHeaders(), body: corpo ? JSON.stringify(corpo) : undefined });
    let d = {}; try { d = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error(d.error || 'Não deu certo agora. Tente de novo em instantes.');
    return d;
  }
  function aviso(msg) {
    let t = $('comuToast');
    if (!t) { t = document.createElement('div'); t.id = 'comuToast'; t.className = 'comu-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(aviso.t); aviso.t = setTimeout(() => t.classList.remove('on'), 3200);
  }
  function tempo(iso) {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'agora';
    if (s < 3600) return `${Math.floor(s / 60)} min`;
    if (s < 86400) return `${Math.floor(s / 3600)} h`;
    if (s < 7 * 86400) return `${Math.floor(s / 86400)} d`;
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  }

  // Reduz a foto no próprio celular antes de enviar (máx. 1280 px, JPEG)
  function comprimirFoto(arquivo, max = 1280, qualidade = 0.82) {
    return new Promise((ok, erro) => {
      if (!arquivo || !/^image\//.test(arquivo.type || 'image/')) return erro(new Error('Escolha uma foto.'));
      const leitor = new FileReader();
      leitor.onerror = () => erro(new Error('Não consegui abrir essa foto.'));
      leitor.onload = () => {
        const img = new Image();
        img.onerror = () => erro(new Error('Não consegui abrir essa foto. Tente outra.'));
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', qualidade));
        };
        img.src = leitor.result;
      };
      leitor.readAsDataURL(arquivo);
    });
  }
  function escolherFoto() {
    return new Promise(ok => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
      i.onchange = () => ok(i.files && i.files[0]); i.click();
    });
  }

  /* ---------------- BANNER NA TELA INICIAL ---------------- */
  function garantirBanner() {
    let b = $('comuBanner');
    if (b) return b;
    const main = $('mainContent'); if (!main) return null;
    b = document.createElement('div'); b.id = 'comuBanner';
    const topo = main.querySelector('.header-app'); // logo abaixo do nome e dos botões Indique/Senha/Sair
    if (topo) topo.insertAdjacentElement('afterend', b); else main.prepend(b);
    return b;
  }
  function desenharBanner() {
    const b = garantirBanner(); if (!b) return;
    const r = resumo || {};
    const mes = new Date().toLocaleDateString('pt-BR', { month: 'long' });
    const pend = r.missoes_pendentes || 0;
    const posTxt = r.posicao ? `Você está em <b>${r.posicao}º lugar</b> na liga de ${mes}` : `A liga de ${mes} está rolando`;
    const fim = r.dias_fim_liga != null ? ` • ${r.dias_fim_liga <= 1 ? 'termina hoje' : `faltam ${r.dias_fim_liga} dias`}` : '';
    const visitas = parseInt(localStorage.getItem('comu_visitas') || '0', 10);
    if (visitas >= 6) { // quem já usa bastante vê a versão compacta
      b.className = 'comu-banner mini';
      b.innerHTML = `<button type="button" onclick="abrirComunidade()"><span>🏆 <b>Comunidade</b></span><span class="cb-pts">⭐ ${pts(r.pontos)}</span>${pend ? `<span class="cb-badge">${pend}</span>` : ''}<span class="cb-seta">›</span></button>`;
      return;
    }
    b.className = 'comu-banner';
    b.innerHTML = `<div class="cb-trofeu">🏆</div>
      <div class="cb-k">${visitas ? 'COMUNIDADE DA CONSULTORIA' : 'NOVIDADE • COMUNIDADE DA CONSULTORIA'}</div>
      <h2>Comunidade</h2>
      <div class="cb-row"><span class="cb-pts">⭐ ${pts(r.pontos)}</span>
        <span class="cb-mi">${pend ? `🎯 ${pend} ${pend === 1 ? 'missão' : 'missões'} pra fazer` : '✅ Missões em dia'}</span>
        <span class="cb-avs">${(r.recentes || []).map(n => `<i>${esc(iniciais(n))}</i>`).join('')}</span></div>
      <div class="cb-sub">${posTxt}${fim}</div>
      <button type="button" class="cb-go" onclick="abrirComunidade()">Entrar na Comunidade ›</button>`;
  }
  async function carregarResumo() {
    try { resumo = await api('GET', '/api/comunidade/resumo'); } catch (e) { resumo = resumo || {}; }
    desenharBanner();
  }

  /* ---------------- TELA CHEIA ---------------- */
  function garantirTela() {
    if ($('comuScreen')) return;
    const t = document.createElement('div'); t.id = 'comuScreen'; t.className = 'comu-screen hidden';
    t.innerHTML = `<div class="comu-top">
        <button type="button" class="comu-voltar" onclick="fecharComunidade()">‹ Voltar</button>
        <h2>Comunidade</h2><span class="cb-pts" id="comuPts">⭐ 0 pts</span></div>
      <div class="comu-seg">
        <button type="button" data-aba="feed" onclick="comuAba('feed')">Feed</button>
        <button type="button" data-aba="missoes" onclick="comuAba('missoes')">Missões</button>
        <button type="button" data-aba="ranking" onclick="comuAba('ranking')">Ranking</button></div>
      <div class="comu-corpo" id="comuCorpo"></div>
      <button type="button" class="comu-fab" id="comuFab" onclick="comuNovoPost()" aria-label="Postar">＋</button>
      <div class="comu-sheet hidden" id="comuSheet"></div>`;
    document.body.appendChild(t);
    $('comuCorpo').addEventListener('scroll', () => {
      const c = $('comuCorpo');
      if (aba === 'feed' && !fimFeed && !carregandoFeed && c.scrollTop + c.clientHeight > c.scrollHeight - 400) carregarFeed(true);
    });
  }
  window.abrirComunidade = function (qualAba) {
    garantirTela();
    localStorage.setItem('comu_visitas', String(parseInt(localStorage.getItem('comu_visitas') || '0', 10) + 1));
    $('comuScreen').classList.remove('hidden');
    document.body.classList.add('comu-aberta');
    $('comuPts').textContent = `⭐ ${pts(resumo && resumo.pontos)}`;
    comuAba(qualAba || aba);
  };
  window.fecharComunidade = function () {
    $('comuScreen').classList.add('hidden');
    document.body.classList.remove('comu-aberta');
    carregarResumo();
  };
  window.comuAba = function (a) {
    aba = a;
    document.querySelectorAll('#comuScreen .comu-seg button').forEach(b => b.classList.toggle('on', b.dataset.aba === a));
    $('comuFab').classList.toggle('hidden', a !== 'feed');
    $('comuCorpo').scrollTop = 0;
    if (a === 'feed') { posts = []; fimFeed = false; carregarFeed(); }
    else if (a === 'missoes') carregarMissoes();
    else carregarRanking();
  };
  const carregando = () => { $('comuCorpo').innerHTML = '<div class="comu-vazio">Carregando…</div>'; };

  /* ---------------- FEED ---------------- */
  async function carregarFeed(mais) {
    if (carregandoFeed) return; carregandoFeed = true;
    if (!mais) carregando();
    try {
      const antes = mais && posts.length ? posts[posts.length - 1].id : '';
      const d = await api('GET', '/api/comunidade/feed' + (antes ? `?antes=${antes}` : ''));
      if (d.posts.length < 15) fimFeed = true;
      posts = mais ? posts.concat(d.posts) : d.posts;
      desenharFeed();
    } catch (e) { if (!mais) $('comuCorpo').innerHTML = `<div class="comu-vazio">${esc(e.message)}</div>`; }
    carregandoFeed = false;
  }
  function htmlPost(p) {
    const st = p.stats || {};
    const sticker = p.tem_foto && (st.treinos || st.meses || st.forca || st.recorde) ? `<div class="cp-sticker">${
      [st.forca && `<b>${esc(st.forca)}</b> força`, st.treinos && `<b>${esc(st.treinos)}</b> treinos`, st.meses && `<b>${esc(st.meses)}</b> ${st.meses === '1' ? 'mês' : 'meses'}`, st.recorde && `🏆 ${esc(st.recorde)}`].filter(Boolean).join(' • ')}</div>` : '';
    return `<article class="comu-post" id="cp${p.id}">
      <div class="cp-h"><div class="cp-av">${esc(iniciais(p.autor))}</div>
        <div><div class="cp-nm">${esc(p.autor)}${p.meu ? ' <small>(você)</small>' : ''}</div><div class="cp-tm">${esc(TIPOS[p.tipo] || '')} • ${tempo(p.criado_em)}</div></div>
        ${p.meu ? `<button type="button" class="cp-menu" onclick="comuApagarPost(${p.id})" aria-label="Apagar">🗑</button>` : ''}</div>
      ${p.tem_foto ? `<div class="cp-foto" data-foto="${p.id}"><span>carregando foto…</span>${sticker}</div>` : ''}
      ${p.texto ? `<div class="cp-txt">${esc(p.texto)}</div>` : ''}
      <div class="cp-acts">${REACOES.map(([k, e]) => `<button type="button" class="${(p.minhas_reacoes || []).includes(k) ? 'on' : ''}" onclick="comuReagir(${p.id}, '${k}', this)">${e} <span>${(p.reacoes || {})[k] || ''}</span></button>`).join('')}
        <button type="button" class="cp-com" onclick="comuComentarios(${p.id})">💬 <span>${p.comentarios || ''}</span></button></div>
      <div class="cp-coms hidden" id="cpc${p.id}"></div></article>`;
  }
  function desenharFeed() {
    const c = $('comuCorpo');
    if (!posts.length) {
      c.innerHTML = `<div class="comu-vazio"><div style="font-size:44px">📸</div><b>Ninguém postou ainda.</b><br>Seja o primeiro: poste seu treino de hoje ou sua evolução e ganhe pontos!</div>`;
      return;
    }
    c.innerHTML = `<div class="comu-dica">Poste seu treino, recorde ou evolução e ganhe pontos. Só os alunos da consultoria veem.</div>` + posts.map(htmlPost).join('') + (fimFeed ? '<div class="comu-fim">Isso é tudo por enquanto 💪</div>' : '');
    observarFotos();
  }
  let observador = null;
  function observarFotos() {
    const carregar = async el => {
      const id = el.dataset.foto; el.removeAttribute('data-foto');
      try {
        if (!fotosCache[id]) {
          const r = await fetch(`${BACKEND_URL}/api/comunidade/foto/${id}`, { headers: authHeaders() });
          if (!r.ok) throw new Error();
          fotosCache[id] = URL.createObjectURL(await r.blob());
        }
        const img = new Image(); img.alt = 'Foto do post'; img.src = fotosCache[id];
        const s = el.querySelector('span'); if (s) s.remove();
        el.prepend(img);
      } catch (e) { const s = el.querySelector('span'); if (s) s.textContent = 'Não foi possível carregar a foto.'; }
    };
    const els = document.querySelectorAll('#comuCorpo [data-foto]');
    if (!('IntersectionObserver' in window)) { els.forEach(carregar); return; }
    if (!observador) observador = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { observador.unobserve(e.target); carregar(e.target); } }), { root: $('comuCorpo'), rootMargin: '600px' });
    els.forEach(el => observador.observe(el));
  }
  window.comuReagir = async function (id, tipo, btn) {
    btn.disabled = true;
    try {
      const d = await api('POST', '/api/comunidade/reagir', { post_id: id, tipo });
      btn.classList.toggle('on', d.ativo); btn.querySelector('span').textContent = d.total || '';
      const p = posts.find(x => x.id === id);
      if (p) { p.reacoes = p.reacoes || {}; p.reacoes[tipo] = d.total; p.minhas_reacoes = (p.minhas_reacoes || []).filter(x => x !== tipo).concat(d.ativo ? [tipo] : []); }
    } catch (e) { aviso(e.message); }
    btn.disabled = false;
  };
  window.comuComentarios = async function (id, recarregar) {
    const box = $('cpc' + id);
    if (!recarregar && !box.classList.contains('hidden')) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden'); box.innerHTML = '<div class="cp-c-vazio">Carregando…</div>';
    try {
      const d = await api('GET', `/api/comunidade/comentarios/${id}`);
      box.innerHTML = (d.comentarios.length ? d.comentarios.map(c => `<div class="cp-c"><b>${esc(c.autor)}</b> ${esc(c.texto)}<small>${tempo(c.criado_em)}${c.meu ? ` • <a href="#" onclick="comuApagarComentario(${c.id}, ${id}); return false;">apagar</a>` : ''}</small></div>`).join('') : '<div class="cp-c-vazio">Seja o primeiro a comentar 👇</div>')
        + `<form class="cp-c-form" onsubmit="comuComentar(event, ${id})"><input maxlength="300" placeholder="Escreva um comentário…" required><button type="submit">Enviar</button></form>`;
      const n = document.querySelector(`#cp${id} .cp-com span`); if (n) n.textContent = d.comentarios.length || '';
    } catch (e) { box.innerHTML = `<div class="cp-c-vazio">${esc(e.message)}</div>`; }
  };
  window.comuComentar = async function (ev, id) {
    ev.preventDefault();
    const inp = ev.target.querySelector('input'), bt = ev.target.querySelector('button');
    bt.disabled = true;
    try { await api('POST', '/api/comunidade/comentar', { post_id: id, texto: inp.value }); await comuComentarios(id, true); }
    catch (e) { aviso(e.message); bt.disabled = false; }
  };
  window.comuApagarComentario = async function (cid, pid) {
    if (!confirm('Apagar este comentário?')) return;
    try { await api('POST', `/api/comunidade/comentario/${cid}/apagar`); comuComentarios(pid, true); } catch (e) { aviso(e.message); }
  };
  window.comuApagarPost = async function (id) {
    if (!confirm('Apagar este post? A foto também será apagada.')) return;
    try { await api('POST', `/api/comunidade/post/${id}/apagar`); posts = posts.filter(p => p.id !== id); desenharFeed(); aviso('Post apagado.'); } catch (e) { aviso(e.message); }
  };

  /* ---------------- NOVO POST ---------------- */
  function meusNumeros() {
    const d = (typeof currentData !== 'undefined' && currentData) || {};
    const treinos = (d.historico_sessoes || []).length;
    const ini = d.data_inicio ? new Date(d.data_inicio) : null;
    const meses = ini && !isNaN(ini) ? Math.max(1, Math.round((Date.now() - ini) / (30.4 * 864e5))) : 0;
    return { treinos: treinos ? String(treinos) : '', meses: meses ? String(meses) : '' };
  }
  window.comuNovoPost = function (tipo) {
    tipoNovo = tipo || 'evolucao'; fotoNova = '';
    const n = meusNumeros();
    const s = $('comuSheet');
    s.innerHTML = `<div class="cs-box">
      <div class="cs-h"><b>Novo post</b><button type="button" onclick="comuFecharSheet()">✕</button></div>
      <div class="cs-tipos">${Object.entries(TIPOS).map(([k, v]) => `<button type="button" data-t="${k}" class="${k === tipoNovo ? 'on' : ''}" onclick="comuTipo('${k}')">${v}</button>`).join('')}</div>
      <div class="cs-foto" id="csFoto" onclick="comuEscolherFoto()"><span>📷 Toque para escolher a foto</span></div>
      <input id="csRecorde" class="cs-in ${tipoNovo === 'recorde' ? '' : 'hidden'}" maxlength="80" placeholder="Qual o recorde? Ex.: Agachamento 120 kg">
      <textarea id="csTexto" class="cs-in" maxlength="600" rows="3" placeholder="Conta pra galera como foi…"></textarea>
      ${n.treinos || n.meses ? `<label class="cs-chk"><input type="checkbox" id="csNumeros" checked> Mostrar meus números na foto (${[n.treinos && n.treinos + ' treinos', n.meses && n.meses + (n.meses === '1' ? ' mês' : ' meses')].filter(Boolean).join(' • ')})</label>` : ''}
      <label class="cs-chk"><input type="checkbox" id="csRepost"> Autorizo o Jhonata a repostar minha foto no Instagram dele</label>
      <div class="cs-obs">Só os alunos da consultoria veem a Comunidade. Fotos de corpo são opcionais: poste só o que você se sentir à vontade.</div>
      <button type="button" class="cs-enviar" id="csEnviar" onclick="comuPublicar()">Publicar</button></div>`;
    s.classList.remove('hidden');
  };
  window.comuFecharSheet = function () { $('comuSheet').classList.add('hidden'); };
  window.comuTipo = function (t) {
    tipoNovo = t;
    document.querySelectorAll('#comuSheet .cs-tipos button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    $('csRecorde').classList.toggle('hidden', t !== 'recorde');
  };
  window.comuEscolherFoto = async function () {
    const f = await escolherFoto(); if (!f) return;
    try {
      fotoNova = await comprimirFoto(f);
      $('csFoto').innerHTML = `<img src="${fotoNova}" alt="Foto escolhida"><button type="button" class="cs-trocar">Trocar foto</button>`;
    } catch (e) { aviso(e.message); }
  };
  window.comuPublicar = async function () {
    const bt = $('csEnviar');
    const texto = $('csTexto').value.trim();
    if (tipoNovo === 'evolucao' && !fotoNova) return aviso('A evolução precisa de uma foto 📸');
    if (!texto && !fotoNova) return aviso('Escreva algo ou coloque uma foto.');
    const n = meusNumeros(); const comNumeros = $('csNumeros') && $('csNumeros').checked;
    const stats = { treinos: comNumeros ? n.treinos : '', meses: comNumeros ? n.meses : '', recorde: tipoNovo === 'recorde' ? $('csRecorde').value.trim() : '' };
    bt.disabled = true; bt.textContent = 'Publicando…';
    try {
      const d = await api('POST', '/api/comunidade/post', { tipo: tipoNovo, texto, foto: fotoNova || undefined, stats, autoriza_repost: $('csRepost').checked });
      comuFecharSheet();
      aviso(d.pontos_ganhos ? `Postado! +${d.pontos_ganhos} pontos 🔥` : 'Postado! 🔥');
      await carregarResumo(); $('comuPts').textContent = `⭐ ${pts(resumo && resumo.pontos)}`;
      comuAba('feed');
    } catch (e) { aviso(e.message); bt.disabled = false; bt.textContent = 'Publicar'; }
  };

  /* ---------------- MISSÕES ---------------- */
  async function carregarMissoes() {
    carregando();
    try {
      const d = await api('GET', '/api/comunidade/missoes');
      $('comuPts').textContent = `⭐ ${pts(d.pontos)}`;
      const sem = d.missoes.filter(m => !m.mensal && !m.sempre), mes = d.missoes.filter(m => m.mensal), sempre = d.missoes.filter(m => m.sempre);
      const card = m => {
        let acao = '';
        if (m.feito) acao = '<span class="cm-feito">✓ Feita</span>';
        else if (m.pendente) acao = '<span class="cm-pend">⏳ Conferindo</span>';
        else if (m.acao === 'print') acao = `<button type="button" class="cm-bt" onclick="comuMandarPrint(this)">Mandar print</button>`;
        else if (m.acao === 'post') acao = `<button type="button" class="cm-bt" onclick="comuAba('feed'); comuNovoPost('evolucao')">Postar</button>`;
        else if (m.acao === 'indicar') acao = `<button type="button" class="cm-bt" onclick="typeof abrirModalIndique === 'function' && abrirModalIndique()">Indicar</button>`;
        return `<div class="comu-card cm ${m.feito ? 'ok' : ''}"><div class="cm-l"><div class="cm-ic">${m.icone}</div>
          <div class="cm-t"><b>${esc(m.titulo)}</b><small>${esc(m.desc)}</small></div><div class="cm-p">+${m.pontos}</div></div>
          ${m.progresso != null && !m.feito ? `<div class="cm-bar"><i style="width:${Math.round(m.progresso * 100)}%"></i></div>` : ''}
          <div class="cm-a">${acao}</div></div>`;
      };
      $('comuCorpo').innerHTML = `<div class="comu-mini">Desta semana <small>renova toda segunda</small></div>${sem.map(card).join('')}
        <div class="comu-mini">Do mês</div>${mes.map(card).join('')}
        <div class="comu-mini">Sempre vale</div>${sempre.map(card).join('')}
        <div class="comu-dica">Junte pontos e troque por prêmios na aba <b>Ranking</b>. Os 3 primeiros do mês aparecem no pódio! 🏆</div>`;
    } catch (e) { $('comuCorpo').innerHTML = `<div class="comu-vazio">${esc(e.message)}</div>`; }
  }
  window.comuMandarPrint = async function (btn) {
    const f = await escolherFoto(); if (!f) return;
    btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      await api('POST', '/api/comunidade/print', { foto: await comprimirFoto(f, 1400, 0.8) });
      aviso('Print enviado! O Jhonata confere e libera os pontos 📸');
      carregarMissoes();
    } catch (e) { aviso(e.message); btn.disabled = false; btn.textContent = 'Mandar print'; }
  };

  /* ---------------- RANKING E PRÊMIOS ---------------- */
  async function carregarRanking() {
    carregando();
    try {
      const d = await api('GET', '/api/comunidade/ranking');
      premiosAtuais = d.premios;
      $('comuPts').textContent = `⭐ ${pts(d.eu.saldo)}`;
      const mes = new Date().toLocaleDateString('pt-BR', { month: 'long' });
      const top = d.lista.slice(0, 3);
      const ordem = [top[1], top[0], top[2]];
      const podio = top.length ? `<div class="rk-podio">${ordem.map((p, i) => p ? `<div class="rk-pd p${p.posicao}"><div class="cp-av">${esc(iniciais(p.nome))}</div><div class="rk-pn">${esc(p.nome)}${p.eu ? ' (você)' : ''}</div><div class="rk-pp">${pts(p.pontos)}</div><div class="rk-blk">${p.posicao}º</div></div>` : '<div class="rk-pd vazio"></div>').join('')}</div>` : '';
      const lista = d.lista.slice(3).map(p => `<div class="rk-l ${p.eu ? 'eu' : ''}"><span class="rk-pos">${p.posicao}º</span><span class="rk-nm">${esc(p.nome)}${p.eu ? ' (você)' : ''}</span><b>${pts(p.pontos)}</b></div>`).join('');
      const premios = d.premios.map(p => {
        const da = d.eu.saldo >= p.pontos;
        return `<div class="rk-pr"><span class="rk-pri">${p.icone}</span><div class="rk-prt"><b>${esc(p.nome)}</b><small>${pts(p.pontos)}</small></div>
          <button type="button" class="${da ? 'on' : ''}" ${da ? `onclick="comuResgatar('${p.id}')"` : 'disabled'}>${da ? 'Trocar' : `Faltam ${p.pontos - d.eu.saldo}`}</button></div>`;
      }).join('');
      $('comuCorpo').innerHTML = `<div class="comu-card rk-head"><div class="comu-mini" style="margin:0">Liga de ${mes}</div>
          <div class="rk-eu">${d.eu.no_ranking ? 'Você está fora do ranking' : d.eu.posicao ? `Você está em <b>${d.eu.posicao}º</b> com <b>${pts(d.eu.pontos_mes)}</b>` : 'Ganhe pontos para entrar no ranking'}</div>
          <small>${d.dias_fim_liga <= 1 ? 'Termina hoje' : `Termina em ${d.dias_fim_liga} dias`} • todo dia 1º começa uma liga nova</small></div>
        ${podio || '<div class="comu-vazio">Ninguém pontuou neste mês ainda. Bora ser o primeiro? 💪</div>'}
        ${lista ? `<div class="comu-card">${lista}</div>` : ''}
        <div class="comu-mini">🎁 Troque seus pontos <small>você tem ${pts(d.eu.saldo)}</small></div>
        <div class="comu-card">${premios}</div>
        ${d.resgates.length ? `<div class="comu-mini">Suas trocas</div><div class="comu-card">${d.resgates.map(r => `<div class="rk-l"><span class="rk-nm">${esc(r.premio)}</span><small>${r.status === 'entregue' ? '✅ Entregue' : '⏳ Com o Jhonata'}</small></div>`).join('')}</div>` : ''}
        <label class="cs-chk rk-part"><input type="checkbox" ${d.eu.no_ranking ? '' : 'checked'} onchange="comuParticipar(this.checked)"> Aparecer no ranking (seus pontos continuam valendo de qualquer jeito)</label>`;
    } catch (e) { $('comuCorpo').innerHTML = `<div class="comu-vazio">${esc(e.message)}</div>`; }
  }
  let premiosAtuais = [];
  window.comuResgatar = async function (id) {
    const p = premiosAtuais.find(x => x.id === id); if (!p) return;
    if (!confirm(`Trocar ${p.pontos} pontos por "${p.nome}"?`)) return;
    try { await api('POST', '/api/comunidade/resgatar', { premio: id }); aviso('Troca feita! 🎉 O Jhonata já foi avisado.'); carregarRanking(); carregarResumo(); }
    catch (e) { aviso(e.message); }
  };
  window.comuParticipar = async function (sim) {
    try { await api('POST', '/api/comunidade/ranking/participar', { participa: sim }); carregarRanking(); } catch (e) { aviso(e.message); }
  };

  /* ---------------- LIGA COM O APP ---------------- */
  if (typeof window.loadStudentData === 'function') {
    const original = window.loadStudentData;
    window.loadStudentData = function () {
      const r = original.apply(this, arguments);
      carregarResumo().then(() => {
        try { if (typeof ABA_DO_LINK !== 'undefined' && ABA_DO_LINK === 'comunidade' && !abrirComunidade.viaLink) { abrirComunidade.viaLink = true; abrirComunidade(); } } catch (e) {}
      });
      return r;
    };
  }
})();
