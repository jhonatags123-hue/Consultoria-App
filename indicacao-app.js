/* =============================================================
   INDICAÇÃO (app)
   - Avaliação: campo de cupom (o usuário de quem indicou) ou o
     link ?ind=; com indicação válida, o pagamento sai com 10% off.
   - Aluno: tela "Indique" com cupom, link, prêmios (15%) e a
     escolha de receber no PIX ou como desconto na renovação.
============================================================= */
(function () {
  const SITE = 'https://' + 'jhonataconsultoria.com.br';
  const $ = id => document.getElementById(id);
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const reais = v => (typeof formatarReais === 'function' ? formatarReais(v) : 'R$ ' + Number(v).toFixed(2).replace('.', ','));
  let cupom = null; // { codigo, nome, desconto_pct }

  async function api(metodo, caminho, corpo, comLogin) {
    const r = await fetch(BACKEND_URL + caminho, { method: metodo, headers: comLogin ? authHeaders() : { 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
    let d = {}; try { d = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error(d.error || 'Não deu certo agora. Tente de novo em instantes.');
    return d;
  }
  const modoComDesconto = () => !(typeof isAmigosMode !== 'undefined' && isAmigosMode) && !(typeof isDuplaMode !== 'undefined' && isDuplaMode);

  /* ---------------- CUPOM NA AVALIAÇÃO ---------------- */
  function garantirCampoCupom() {
    if ($('anamCupomBox') || !$('resumoPlanoBox')) return;
    const box = document.createElement('div'); box.id = 'anamCupomBox'; box.className = 'cupom-box';
    box.innerHTML = `<label class="label-fdb" for="anamCupom">🎁 Foi indicado por um aluno? Cupom de indicação:</label>
      <div class="cupom-linha"><input id="anamCupom" class="input-field" maxlength="50" placeholder="Ex.: MARIANA" autocapitalize="characters" autocorrect="off" spellcheck="false">
      <button type="button" class="cupom-bt" onclick="verificarCupomIndicacao()">Aplicar</button></div>
      <div id="anamCupomMsg" class="cupom-msg"></div>`;
    $('resumoPlanoBox').insertAdjacentElement('afterend', box);
    $('anamCupom').addEventListener('change', () => verificarCupomIndicacao());
    const ind = new URLSearchParams(location.search).get('ind');
    if (ind) { $('anamCupom').value = ind.toUpperCase(); verificarCupomIndicacao(true); }
  }
  window.verificarCupomIndicacao = async function (silencioso) {
    const inp = $('anamCupom'), msg = $('anamCupomMsg'); if (!inp) return;
    const v = inp.value.trim().replace(/^@/, '');
    cupom = null;
    if (!v) { msg.textContent = ''; msg.className = 'cupom-msg'; atualizarResumoPrecoAnamnese(); return; }
    msg.textContent = 'Conferindo…'; msg.className = 'cupom-msg';
    try {
      const d = await api('GET', `/api/indicacao/cupom/${encodeURIComponent(v)}`);
      if (d.valido) {
        cupom = d;
        msg.innerHTML = `✅ Indicação de <b>${esc(d.nome)}</b>: você ganha <b>${d.desconto_pct}% de desconto</b> no pagamento!`;
        msg.className = 'cupom-msg ok';
      } else {
        msg.textContent = silencioso ? '' : 'Cupom não encontrado. Confira com quem te indicou (é o usuário dele no app).';
        msg.className = 'cupom-msg erro';
      }
    } catch (e) { msg.textContent = 'Não consegui conferir agora. Você pode seguir: o Jhonata confere depois.'; msg.className = 'cupom-msg erro'; }
    atualizarResumoPrecoAnamnese();
  };
  window.cupomIndicacaoAtual = () => (cupom && modoComDesconto() ? cupom.codigo : '');

  // Mostra o preço com desconto no resumo do plano
  if (typeof window.atualizarResumoPrecoAnamnese === 'function') {
    const orig = window.atualizarResumoPrecoAnamnese;
    window.atualizarResumoPrecoAnamnese = function () {
      orig.apply(this, arguments);
      garantirCampoCupom();
      const box = $('anamCupomBox'); if (box) box.classList.toggle('hidden', !modoComDesconto());
      const plano = typeof PLANOS !== 'undefined' && $('anamTipoConsultoria') ? PLANOS[$('anamTipoConsultoria').value] : null;
      if (!cupom || !plano || !modoComDesconto()) return;
      const k = 1 - cupom.desconto_pct / 100, partes = [];
      if (plano.cartao) partes.push(`${plano.cartao.parcelas}x de ${reais(Math.round(plano.cartao.total * k / plano.cartao.parcelas * 100) / 100)}`);
      if (plano.pix) partes.push(`${reais(Math.round(plano.pix * k * 100) / 100)} no PIX`);
      $('resumoPlanoValor').innerHTML = `${partes.join(' • ')} <span class="cupom-tag">-${cupom.desconto_pct}% indicação</span>`;
    };
  }

  /* ---------------- CHECKOUT COM DESCONTO ---------------- */
  window.htmlCheckoutIndicacao = function (plano, result) {
    const pct = result.indicacao.desconto_pct, k = 1 - pct / 100;
    const bt = (forma, cor, titulo, detalhe) => `<button type="button" class="btn-login" data-forma="${forma}" onclick="pagarComIndicacao('${forma}', this, '${esc(result.codigo)}')" style="display:flex; flex-direction:column; align-items:center; gap:3px; ${cor} padding:14px; border-radius:12px; margin-bottom:10px; font-weight:800; border:0;">
        <span>${titulo}</span><small style="font-size:11px; opacity:.9; font-weight:400;">${detalhe}</small></button>`;
    let botoes = '';
    if (plano.pix) botoes += bt('pix', 'background:#dcaa3a; color:#1a0b02;', `⚡ ${reais(Math.round(plano.pix * k * 100) / 100)} no PIX à vista`, `<s>${reais(plano.pix)}</s> • ${pct}% off pela indicação`);
    if (plano.cartao) botoes += bt('cartao', 'background:linear-gradient(135deg,#c4324f,#841628); color:#fff;', `💳 ${plano.cartao.parcelas}x de ${reais(Math.round(plano.cartao.total * k / plano.cartao.parcelas * 100) / 100)} no cartão`, `Total ${reais(Math.round(plano.cartao.total * k * 100) / 100)} • ${pct}% off`);
    if (plano.recorrente && plano.links && plano.links.recorrente) botoes += `<a href="${plano.links.recorrente}" data-forma="recorrente" target="_blank" rel="noopener" class="btn-login" style="display:flex; flex-direction:column; align-items:center; gap:3px; background:transparent; color:var(--ink,#fff); border:1px solid var(--line) !important; text-decoration:none; padding:14px; border-radius:12px; margin-bottom:10px; font-weight:800;">
        <span>🔁 ${reais(plano.recorrente)}/mês no cartão recorrente</span><small style="font-size:11px; opacity:.9; font-weight:400;">Nessa forma os ${pct}% viram desconto na sua renovação</small></a>`;
    return `<div style="text-align:center; padding:24px 10px;">
      <div style="font-size:48px; margin-bottom:12px;">🎁</div>
      <h2 style="font-size:24px; font-weight:700; color:var(--ink,#fff); font-family:var(--font-display);">Avaliação concluída!</h2>
      <p style="font-size:13.5px; color:var(--ink-dim,#e0d0d3); margin-top:8px; line-height:1.6;">Plano: <b style="color:var(--ink,#fff);">${esc(plano.nome)}</b><br>
        Indicação de <b style="color:var(--mark);">${esc(result.indicacao.nome)}</b>: <b style="color:var(--mark);">${pct}% de desconto</b> já aplicado 🎉</p>
      <div style="background:var(--panel-2,#150508); border:1px solid var(--line); border-radius:18px; padding:18px 16px 8px; margin-top:18px;">${botoes}
        <div id="pagIndicMsg" class="cupom-msg"></div></div>
      <p style="font-size:11.5px; color:var(--ink-dim); margin-top:14px;">O pagamento abre no Asaas, nosso sistema de cobrança. Assim que for confirmado, seu acesso é liberado sozinho.</p></div>`;
  };
  window.pagarComIndicacao = async function (forma, btn, codigo) {
    const msg = $('pagIndicMsg'); const janela = window.open('', '_blank');
    btn.disabled = true; const txt = btn.innerHTML; btn.innerHTML = '<span>Gerando seu pagamento…</span>';
    try {
      const d = await api('POST', '/api/anamnese/pagar-indicacao', { codigo, forma });
      if (janela && !janela.closed) janela.location.href = d.link; else location.href = d.link;
      if (msg) { msg.innerHTML = `Abrimos o pagamento numa nova aba. Não abriu? <a href="${esc(d.link)}" target="_blank" rel="noopener">Toque aqui</a>.`; msg.className = 'cupom-msg ok'; }
      fetch(`${BACKEND_URL}/api/anamnese/forma`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo, forma }) }).catch(() => {});
    } catch (e) {
      if (janela) janela.close();
      if (msg) { msg.textContent = e.message; msg.className = 'cupom-msg erro'; }
    }
    btn.disabled = false; btn.innerHTML = txt;
  };

  /* ---------------- TELA "INDIQUE" DO ALUNO ---------------- */
  let dados = null;
  const STATUS = { pendente: '👉 Escolha como receber', desconto: '🏷️ Desconto na próxima renovação', processando: '⏳ PIX a caminho', pago_pix: '✅ Pago no PIX', usado: '✅ Desconto usado' };
  window.abrirModalIndique = async function () {
    const m = $('modalIndique'); if (!m) return;
    m.classList.remove('hidden');
    const card = m.querySelector('.modal-card-finish');
    card.innerHTML = '<div style="text-align:center; padding:30px; color:var(--ink-dim)">Carregando…</div>';
    try { dados = await api('GET', '/api/indicacao/minhas', null, true); desenhar(); }
    catch (e) { card.innerHTML = `<div style="text-align:center; padding:20px">${esc(e.message)}</div><button class="btn-login" onclick="fecharModalIndique()">Fechar</button>`; }
  };
  function desenhar() {
    const d = dados, card = $('modalIndique').querySelector('.modal-card-finish');
    const link = `${SITE}/?ind=${encodeURIComponent(d.cupom.toLowerCase())}`;
    const saldo = d.creditos.filter(c => c.status === 'pendente').reduce((t, c) => t + c.valor, 0);
    const premios = d.creditos.length ? d.creditos.map(c => `<div class="ind-cr">
        <div class="ind-cr-t"><b>${reais(c.valor)}</b><small>${esc(c.motivo || '')}</small><span class="ind-st ${c.status}">${STATUS[c.status] || c.status}</span>${c.detalhe && c.status === 'pendente' ? `<small class="ind-erro">${esc(c.detalhe)}</small>` : ''}</div>
        ${c.status === 'pendente' ? `<div class="ind-cr-bts">${d.pix_automatico ? `<button type="button" class="ind-bt pix" onclick="resgatarIndicacao(${c.id}, 'pix', this)">💸 Receber no PIX</button>` : ''}<button type="button" class="ind-bt" onclick="resgatarIndicacao(${c.id}, 'desconto', this)">🏷️ Desconto na renovação</button></div>` : ''}</div>`).join('')
      : '<div class="ind-vazio">Quando um amigo seu fechar a consultoria, seu prêmio aparece aqui.</div>';
    const chave = d.chave_pix
      ? `<div class="ind-chave">Sua chave PIX: <b>${esc(d.chave_pix.mascarada)}</b> <a href="#" onclick="mostrarFormChavePix(); return false;">trocar</a></div>`
      : (d.pix_automatico ? `<div class="ind-chave">Para receber no PIX, <a href="#" onclick="mostrarFormChavePix(); return false;">cadastre sua chave PIX</a>.</div>` : '');
    card.innerHTML = `<div style="text-align:center;">
        <div style="font-size:36px;">🎁</div>
        <h2 style="font-family:var(--font-display); font-size:26px; color:var(--mark); margin:4px 0 0;">Indique e ganhe ${d.pct_indicador}%</h2>
        <p class="ind-sub">Seu amigo ganha <b>${d.pct_indicado}% de desconto</b> pra começar e você ganha <b>${d.pct_indicador}% do valor que ele pagar</b>, no PIX ou como desconto na sua renovação. Você escolhe!</p></div>
      <div class="ind-cupom"><small>SEU CUPOM</small><b>${esc(d.cupom)}</b><button type="button" onclick="copiarTextoIndicacao('${esc(d.cupom)}', this)">Copiar</button></div>
      <button type="button" class="ind-zap" onclick="compartilharIndicaoWpp()">📱 Mandar pro amigo no WhatsApp</button>
      <button type="button" class="ind-link" onclick="copiarTextoIndicacao('${esc(link)}', this)">🔗 Copiar meu link de indicação</button>
      <ol class="ind-como"><li>Mande o link ou o cupom <b>${esc(d.cupom)}</b> pro amigo.</li><li>Ele escolhe o plano e paga com ${d.pct_indicado}% off.</li><li>Pagou? Seu prêmio aparece aqui na hora.</li></ol>
      <div class="ind-tit">Seus prêmios ${saldo ? `<span>${reais(saldo)} pra escolher</span>` : ''}${d.fecharam ? `<small>${d.fecharam} amigo${d.fecharam > 1 ? 's' : ''} já fechou</small>` : ''}</div>
      ${premios}${chave}<div id="indChaveForm"></div>
      <button class="btn-login" style="background:var(--panel-2); border:1px solid var(--line); margin-top:14px;" onclick="fecharModalIndique()">Fechar</button>`;
  }
  window.mostrarFormChavePix = function () {
    $('indChaveForm').innerHTML = `<form class="ind-form" onsubmit="salvarChavePix(event)">
      <select id="indPixTipo" class="input-field"><option value="CPF">CPF</option><option value="PHONE">Celular</option><option value="EMAIL">E-mail</option><option value="EVP">Chave aleatória</option></select>
      <input id="indPixChave" class="input-field" placeholder="Sua chave PIX" required autocapitalize="none" autocorrect="off">
      <small>Use uma chave PIX no seu nome. Ao trocar a chave, o Jhonata é avisado.</small>
      <button type="submit" class="btn-login btn-gold">Salvar chave PIX</button></form>`;
  };
  window.salvarChavePix = async function (ev) {
    ev.preventDefault();
    const bt = ev.target.querySelector('button'); bt.disabled = true;
    try { await api('POST', '/api/indicacao/chave-pix', { tipo: $('indPixTipo').value, chave: $('indPixChave').value }, true); await abrirModalIndique(); }
    catch (e) { alert(e.message); bt.disabled = false; }
  };
  window.resgatarIndicacao = async function (id, como, btn) {
    const c = dados.creditos.find(x => x.id === id); if (!c) return;
    if (como === 'pix' && !dados.chave_pix) { mostrarFormChavePix(); $('indChaveForm').scrollIntoView({ behavior: 'smooth' }); return; }
    const pergunta = como === 'pix' ? `Receber ${reais(c.valor)} no PIX (${dados.chave_pix.mascarada})?` : `Usar ${reais(c.valor)} como desconto na sua próxima renovação?`;
    if (!confirm(pergunta)) return;
    btn.disabled = true;
    try {
      const r = await api('POST', '/api/indicacao/resgatar', { id, como }, true);
      alert(como === 'pix' ? (r.status === 'pago_pix' ? 'PIX enviado! 💸' : 'PIX pedido! Ele cai na sua conta em instantes. 💸') : 'Pronto! O desconto sai sozinho na sua próxima renovação pelo app. 🏷️');
      abrirModalIndique();
    } catch (e) { alert(e.message); btn.disabled = false; }
  };
  window.copiarTextoIndicacao = function (texto, btn) {
    const ok = () => { const t = btn.textContent; btn.textContent = '✅ Copiado'; setTimeout(() => { btn.textContent = t; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(texto).then(ok).catch(() => prompt('Copie:', texto));
    else prompt('Copie:', texto);
  };
  window.compartilharIndicaoWpp = function () {
    const codigo = (dados && dados.cupom) || String(typeof loggedUserCode !== 'undefined' ? loggedUserCode : '').toUpperCase();
    const pct = (dados && dados.pct_indicado) || 10;
    const msg = `Tô treinando com a consultoria do Jhonata Cavalcante e recomendo demais! 💪\n\nPelo meu link você ganha *${pct}% de desconto* pra começar:\n${SITE}/?ind=${encodeURIComponent(codigo.toLowerCase())}\n\nOu use meu cupom *${codigo}* na avaliação.`;
    window.open('https://' + 'wa.me/?text=' + encodeURIComponent(msg), '_blank');
  };

  // Notificação "Sua indicação fechou" abre direto a tela (app.html?aba=indique)
  if (typeof window.loadStudentData === 'function') {
    const original = window.loadStudentData;
    window.loadStudentData = function () {
      const r = original.apply(this, arguments);
      try { if (typeof ABA_DO_LINK !== 'undefined' && ABA_DO_LINK === 'indique' && !abrirModalIndique.viaLink) { abrirModalIndique.viaLink = true; abrirModalIndique(); } } catch (e) {}
      return r;
    };
  }
})();
