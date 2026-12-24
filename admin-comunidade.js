/* =============================================================
   PAINEL › COMUNIDADE
   Prints do Instagram para aprovar, trocas de pontos, posts dos
   alunos (ocultar) e "Repostar com minha marca": monta a foto do
   aluno em 1080x1350 com o logo JC, nome e números, pronta pro Instagram.
============================================================= */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => escapeHtml(String(s == null ? '' : s));
  const fotos = {};
  let dados = null;

  async function api(metodo, caminho, corpo) {
    const r = await fetch(BACKEND_URL + caminho, { method: metodo, headers: authHeaders(), body: corpo ? JSON.stringify(corpo) : undefined });
    let d = {}; try { d = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error(d.error || 'Erro ao falar com o servidor.');
    return d;
  }
  async function fotoDoPost(id) {
    if (fotos[id]) return fotos[id];
    const r = await fetch(`${BACKEND_URL}/api/comunidade/foto/${id}`, { headers: authHeaders() });
    if (!r.ok) throw new Error('Foto não encontrada.');
    fotos[id] = URL.createObjectURL(await r.blob());
    return fotos[id];
  }
  const data = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

  window.abrirComunidadeAdmin = function () { switchTab('comunidade'); };
  window.carregarComunidadeAdmin = async function () {
    const box = $('comuAdminCorpo'); box.innerHTML = '<small style="color:var(--muted)">Carregando…</small>';
    try { dados = await api('GET', '/api/admin/comunidade'); desenhar(); }
    catch (e) { box.innerHTML = `<p style="color:#f87171">${esc(e.message)}</p>`; }
  };

  function desenhar() {
    const d = dados;
    const prints = d.prints.length ? d.prints.map(p => `<div class="ca-print">
        <img src="${p.foto}" alt="Print de ${esc(p.nome)}" onclick="window.open(this.src)">
        <div><b>${esc(p.nome)}</b><small>@${esc(p.codigo)} • ${data(p.criado_em)}</small>
        <div class="ca-bts"><button class="btn btn-gold sm" onclick="comuAdmPrint(${p.id}, true)">✅ Aprovar (+20)</button><button class="btn btn-soft sm" onclick="comuAdmPrint(${p.id}, false)">Recusar</button></div></div></div>`).join('')
      : '<small style="color:var(--muted)">Nenhum print esperando. Quando um aluno postar no Instagram e mandar o print, ele aparece aqui.</small>';
    const resgates = d.resgates.length ? d.resgates.map(r => `<div class="ca-linha"><span><b>${esc(r.nome)}</b> trocou ${r.pontos} pts por <b>${esc(r.premio_nome)}</b> <small>${data(r.criado_em)}</small></span>
        ${r.status === 'entregue' ? '<span class="ca-ok">✅ Entregue</span>' : `<button class="btn btn-soft sm" onclick="comuAdmResgate(${r.id})">Marcar entregue</button>`}</div>`).join('')
      : '<small style="color:var(--muted)">Nenhuma troca ainda.</small>';
    const ranking = d.ranking.length ? d.ranking.map(r => `<div class="ca-linha"><span>${r.posicao}º <b>${esc(r.nome)}</b> <small>@${esc(r.codigo)}</small></span><b style="color:var(--gold)">${r.pontos} pts</b></div>`).join('') : '<small style="color:var(--muted)">Ninguém pontuou neste mês.</small>';
    const posts = d.posts.length ? d.posts.map(p => `<div class="ca-post ${p.oculto ? 'oculto' : ''}">
        ${p.tem_foto ? `<div class="ca-thumb" data-foto="${p.id}"></div>` : '<div class="ca-thumb txt">💬</div>'}
        <div class="ca-pi"><b>${esc(p.nome)}</b> <small>${data(p.criado_em)} • ${esc(p.tipo)}</small>
          <div class="ca-pt">${esc(p.texto || '')}</div>
          ${p.tem_foto ? (p.autoriza_repost ? '<span class="ca-tag ok">✅ autorizou repost</span>' : '<span class="ca-tag">🚫 não autorizou repost</span>') : ''}
          <div class="ca-bts">
            ${p.tem_foto && p.autoriza_repost && !p.oculto ? `<button class="btn btn-gold sm" onclick="comuAdmRepost(${p.id})">📸 Repostar com minha marca</button>` : ''}
            <button class="btn btn-soft sm" onclick="comuAdmOcultar(${p.id}, ${!p.oculto})">${p.oculto ? 'Mostrar de novo' : 'Ocultar'}</button></div></div></div>`).join('')
      : '<small style="color:var(--muted)">Nenhum post ainda.</small>';
    $('comuAdminCorpo').innerHTML = `
      <div class="ca-grid">
        <div class="ca-bloco"><h4>📸 Prints do Instagram para conferir ${d.prints.length ? `<span class="ca-n">${d.prints.length}</span>` : ''}</h4>${prints}</div>
        <div class="ca-bloco"><h4>🎁 Trocas de pontos</h4>${resgates}
          <p class="ca-obs">O "R$ 20 off" sai sozinho na próxima renovação do aluno pelo PIX do app.</p></div>
        <div class="ca-bloco"><h4>🏆 Ranking do mês</h4>${ranking}
          <form class="ca-pontos" onsubmit="comuAdmPontos(event)"><input id="caPtsCod" placeholder="@usuário" required><input id="caPtsVal" type="number" placeholder="pontos (ex.: 50 ou -20)" required><input id="caPtsMot" placeholder="motivo (opcional)"><button class="btn btn-soft sm">Dar pontos</button></form></div>
      </div>
      <div class="ca-bloco"><h4>🖼️ Posts dos alunos</h4><p class="ca-obs">Só dá pra repostar as fotos que o aluno autorizou. O repost sai com seu logo e marca, sem marca do aluno.</p>${posts}</div>`;
    document.querySelectorAll('#comuAdminCorpo [data-foto]').forEach(async el => {
      try { el.style.backgroundImage = `url("${await fotoDoPost(el.dataset.foto)}")`; } catch (e) { el.textContent = '—'; }
    });
  }

  window.comuAdmPrint = async function (id, aprovar) {
    try { await api('POST', `/api/admin/comunidade/print/${id}`, { aprovar }); showToast(aprovar ? 'Aprovado! O aluno ganhou 20 pontos.' : 'Print recusado.', 'success'); abrirComunidadeAdmin(); }
    catch (e) { showToast(e.message, 'error'); }
  };
  window.comuAdmResgate = async function (id) {
    try { await api('POST', `/api/admin/comunidade/resgate/${id}`, { status: 'entregue' }); abrirComunidadeAdmin(); } catch (e) { showToast(e.message, 'error'); }
  };
  window.comuAdmOcultar = async function (id, ocultar) {
    if (ocultar && !confirm('Ocultar este post da Comunidade?')) return;
    try { await api('POST', `/api/admin/comunidade/post/${id}/ocultar`, { ocultar }); abrirComunidadeAdmin(); } catch (e) { showToast(e.message, 'error'); }
  };
  window.comuAdmPontos = async function (ev) {
    ev.preventDefault();
    try {
      const d = await api('POST', '/api/admin/comunidade/pontos', { codigo: $('caPtsCod').value.replace('@', ''), pontos: $('caPtsVal').value, motivo: $('caPtsMot').value });
      showToast(`Feito! Saldo agora: ${d.saldo} pts`, 'success'); abrirComunidadeAdmin();
    } catch (e) { showToast(e.message, 'error'); }
  };

  /* ---------- REPOST COM A MARCA ---------- */
  const carregarImg = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
  async function montarRepost(post) {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    try { await document.fonts.load('80px "Bebas Neue"'); await document.fonts.load('700 30px Inter'); } catch (e) {}
    const foto = await carregarImg(await fotoDoPost(post.id));
    const k = Math.max(W / foto.width, H / foto.height); // preenche o quadro sem distorcer
    g.drawImage(foto, (W - foto.width * k) / 2, (H - foto.height * k) / 2, foto.width * k, foto.height * k);
    let gr = g.createLinearGradient(0, 0, 0, 260); gr.addColorStop(0, 'rgba(10,2,4,.85)'); gr.addColorStop(1, 'rgba(10,2,4,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, 260);
    gr = g.createLinearGradient(0, H - 470, 0, H); gr.addColorStop(0, 'rgba(10,2,4,0)'); gr.addColorStop(.45, 'rgba(25,4,9,.82)'); gr.addColorStop(1, 'rgba(25,4,9,.97)');
    g.fillStyle = gr; g.fillRect(0, H - 470, W, 470);
    // logo + marca no topo
    try {
      const logo = await carregarImg('logo-avatar.jpg');
      g.save(); g.beginPath(); g.arc(110, 110, 62, 0, Math.PI * 2); g.clip(); g.drawImage(logo, 48, 48, 124, 124); g.restore();
      g.strokeStyle = '#dcaa3a'; g.lineWidth = 5; g.beginPath(); g.arc(110, 110, 62, 0, Math.PI * 2); g.stroke();
    } catch (e) {}
    g.fillStyle = '#fff'; g.font = '64px "Bebas Neue", Impact, sans-serif'; g.textBaseline = 'alphabetic';
    g.fillText('JHONATA CAVALCANTE', 198, 112);
    g.fillStyle = '#dcaa3a'; g.font = '600 26px Inter, Arial, sans-serif'; g.fillText('CONSULTORIA DE TREINO ONLINE', 200, 150);
    // aluno + números embaixo
    const nome = String(post.nome || '').trim().split(/\s+/)[0] || 'Aluno';
    const titulo = { evolucao: 'EVOLUÇÃO', recorde: 'NOVO RECORDE', treino: 'TREINO PAGO', texto: 'RESULTADO' }[post.tipo] || 'RESULTADO';
    g.fillStyle = '#dcaa3a'; g.font = '700 30px Inter, Arial, sans-serif'; g.fillText(`${titulo} DO(A) ALUNO(A)`, 60, H - 290);
    g.fillStyle = '#fff'; g.font = '150px "Bebas Neue", Impact, sans-serif'; g.fillText(nome.toUpperCase(), 56, H - 160);
    const st = post.stats || {};
    const linha = [st.recorde, st.treinos && `${st.treinos} treinos`, st.meses && `${st.meses} ${st.meses === '1' ? 'mês' : 'meses'} de consultoria`].filter(Boolean).join('  •  ');
    if (linha) { g.fillStyle = '#f1e6e8'; g.font = '600 34px Inter, Arial, sans-serif'; g.fillText(linha, 60, H - 105); }
    g.fillStyle = '#dcaa3a'; g.fillRect(60, H - 70, 120, 6);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 26px Inter, Arial, sans-serif'; g.textAlign = 'right';
    g.fillText('jhonataconsultoria.com.br', W - 60, H - 52); g.textAlign = 'left';
    // moldura fina dourada
    g.strokeStyle = 'rgba(220,170,58,.55)'; g.lineWidth = 6; g.strokeRect(18, 18, W - 36, H - 36);
    return c;
  }
  window.comuAdmRepost = async function (id) {
    const post = dados.posts.find(p => p.id === id); if (!post) return;
    if (!post.autoriza_repost) return showToast('Esse aluno não autorizou o repost.', 'error');
    showToast('Montando a imagem…', 'info');
    try {
      const c = await montarRepost(post);
      const url = c.toDataURL('image/jpeg', 0.92);
      const nomeArq = `repost-${(post.nome || 'aluno').split(' ')[0].toLowerCase()}-${id}.jpg`;
      let m = $('comuRepostModal');
      if (!m) { m = document.createElement('div'); m.id = 'comuRepostModal'; m.className = 'ca-modal'; document.body.appendChild(m); }
      m.innerHTML = `<div class="ca-modal-box"><img src="${url}" alt="Repost pronto">
        <div class="ca-bts"><button class="btn btn-gold" id="caBaixar">⬇️ Baixar / compartilhar</button><button class="btn btn-soft" onclick="document.getElementById('comuRepostModal').remove()">Fechar</button></div>
        <p class="ca-obs">Legenda sugerida: "Olha a ${post.tipo === 'recorde' ? 'força' : 'evolução'} do(a) ${esc((post.nome || '').split(' ')[0])}! 🔥 Quer resultado assim? Link na bio."</p></div>`;
      $('caBaixar').onclick = async () => {
        try {
          const blob = await (await fetch(url)).blob();
          const arq = new File([blob], nomeArq, { type: 'image/jpeg' });
          if (navigator.canShare && navigator.canShare({ files: [arq] })) { await navigator.share({ files: [arq] }); return; }
        } catch (e) { if (e && e.name === 'AbortError') return; }
        const a = document.createElement('a'); a.href = url; a.download = nomeArq; a.click();
      };
    } catch (e) { showToast('Não consegui montar a imagem: ' + e.message, 'error'); }
  };
  window.__montarRepost = montarRepost;
})();
