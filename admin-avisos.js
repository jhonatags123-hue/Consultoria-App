/* =============================================================
   AVISOS NO CELULAR DO ALUNO (notificações do app)
   - "📣 Avisos" na barra de Gestão: manda aviso para todos ou para alunos escolhidos
   - "🔔 Avisar no app": cobrança com valor, junto com o WhatsApp
   - Resumo do aluno: mostra se ele ativou os avisos
============================================================= */
(function () {
  const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s ?? ''));
  const lista = () => (typeof allStudentsList !== 'undefined' && Array.isArray(allStudentsList)) ? allStudentsList : [];
  const acharAluno = (codigo) => lista().find(a => a.codigo === codigo);
  const primeiro = (n) => String(n || '').trim().split(/\s+/)[0] || '';

  function aparelhosDoAluno(codigo) {
    const a = acharAluno(codigo);
    if (a && typeof a.push_aparelhos === 'number') return a.push_aparelhos;
    if (typeof currentStudentData !== 'undefined' && currentStudentData && codigo === currentStudentCode) {
      return (currentStudentData.push_inscricoes || []).length;
    }
    return 0;
  }

  async function enviarPush(corpo) {
    const res = await fetch(`${BACKEND_URL}/api/admin/push/enviar`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(corpo) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || 'Não foi possível enviar.');
    return j;
  }

  function infoVencimento(a) {
    const d = Object.assign({}, a.payload || {}, a);
    if (typeof calcularDiasRestantesFin === 'function') return calcularDiasRestantesFin(d.data_expiracao, d.dia_vencimento, d.isento, d.status_pagamento);
    return { dias: 0, dataFormatada: '' };
  }

  // Cobrança pelo app (o texto do WhatsApp é maior; aqui vai o resumo com o valor)
  window.avisarCobrancaApp = async function (codigo, btn) {
    const a = acharAluno(codigo);
    if (!a) return showToast('Aluno não encontrado.', 'error');
    if (!aparelhosDoAluno(codigo)) return showToast(`${primeiro(a.clientName || codigo)} ainda não ativou os avisos no app.`, 'error');
    const info = infoVencimento(a);
    const v = valoresRenovacao(a);
    const valor = v.principal ? `${formatarReais(v.principal)}${v.detalhe ? ` (${v.detalhe})` : ''}` : '';
    const titulo = info.dias > 1 ? `⏳ Seu plano vence em ${info.dias} dias`
      : info.dias === 1 ? '⏳ Seu plano vence amanhã'
      : info.dias === 0 ? '⚠️ Seu plano vence hoje' : '🔒 Seu plano venceu';
    const mensagem = `${valor ? `Valor: ${valor}. ` : ''}Toque pra pagar com PIX — o acesso libera na hora.`;
    if (btn) btn.disabled = true;
    try {
      const r = await enviarPush({ codigos: [codigo], titulo, mensagem, aba: 'plano' });
      showToast(r.alunos ? '🔔 Aviso de cobrança enviado no app.' : 'O celular do aluno não recebeu (avisos desativados).', r.alunos ? 'success' : 'error');
    } catch (e) { showToast(e.message, 'error'); }
    if (btn) btn.disabled = false;
  };

  // Botão "🔔 Avisar no app" da Central da Semana
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-acao="pushCobranca"]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const item = b.closest('.central-item');
    if (item) window.avisarCobrancaApp(item.dataset.codigo, b);
  }, true);

  /* ---------------- MODAL "📣 AVISOS" ---------------- */
  const MODELOS = [
    { id: 'retro', nome: '🎄 Retrospectiva + 2027', titulo: '🎄 Seu 2026 chegou, {nome}!', msg: 'Preparei sua retrospectiva com os seus números do ano, as novidades do app pra 2027 e um presente de 50 pontos. Toca aqui pra abrir! 🎁', aba: 'novidades' },
    { id: 'comu', nome: '🏆 Comunidade', titulo: '🏆 A Comunidade tá no ar!', msg: 'Poste seu treino, ganhe pontos nas missões e troque por prêmios: R$ 20 off, camiseta e até 1 mês grátis. Bora?', aba: 'comunidade' },
    { id: 'livre', nome: '✍️ Escrever do zero', titulo: '', msg: '', aba: '' },
    { id: 'feriado', nome: '📅 Feriado / folga', titulo: '📅 Aviso importante', msg: 'Nos dias de feriado as respostas podem demorar um pouco mais. Bons treinos!', aba: '' },
    { id: 'fotos', nome: '📸 Pedir fotos', titulo: '📸 Hora de atualizar as fotos', msg: 'Manda suas fotos de frente, costas e lado pela aba Feedback pra eu avaliar sua evolução!', aba: 'feedback' },
    { id: 'peso', nome: '⚖️ Pesagem', titulo: '⚖️ Dia de pesagem', msg: 'Se pese em jejum, depois do banheiro, e registre no app. Leva 10 segundos!', aba: 'feedback' },
    { id: 'treino', nome: '🏋️ Treino novo', titulo: '🏋️ Treino novo liberado', msg: 'Seu treino novo já está no app. Dá uma olhada antes do próximo treino!', aba: 'treino' },
    { id: 'motiva', nome: '🔥 Motivação', titulo: '🔥 Bora pra cima!', msg: 'Constância vence tudo. Registra teu treino hoje e me conta como foi!', aba: 'treino' }
  ];

  const TEXTO_WPP_RETRO = `🎄 *Feliz Natal, time!* 🎄

2026 foi o ano em que vocês provaram que constância vence tudo. Cada treino registrado, cada foto, cada mensagem: eu vi tudo e tenho muito orgulho de vocês. 💪

E pra 2027 eu preparei um app muito mais forte:

🏆 *Comunidade* – poste seu treino, recorde e evolução, reaja e comente com a galera
🎯 *Missões e pontos* – treinar 4x na semana, foto de evolução, comentar… tudo vale ponto
🎁 *Prêmios* – troque os pontos por R$ 20 off, camiseta ou até *1 mês grátis*
🤝 *Indique e ganhe 15%* – seu amigo entra com 10% off e você recebe no PIX ou como desconto
📈 *Sua evolução* – veja quanto cada exercício subiu desde o começo
📄 *Treino e dieta em PDF*

🎁 *Surpresa:* abre o app agora. Tem uma *retrospectiva com os SEUS números de 2026* e um presente de *50 pontos* pra você começar a liga de janeiro na frente.

👉 jhonataconsultoria.com.br/app.html?novidades=1

2027 é o ano de vocês. Bora juntos! 🔥
_Jhonata Cavalcante_`;

  function garantirModal() {
    let m = document.getElementById('modalAvisosPush');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'modalAvisosPush';
    m.className = 'modal-overlay hidden';
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target === m) m.classList.add('hidden'); });
    return m;
  }

  window.abrirAvisosPush = function (codigoPre) {
    const m = garantirModal();
    const alunos = lista().slice().sort((x, y) => String(x.clientName || x.codigo).localeCompare(String(y.clientName || y.codigo), 'pt-BR'));
    const com = alunos.filter(a => aparelhosDoAluno(a.codigo) > 0);
    m.innerHTML = `
      <div class="modal-card-finish" style="max-width:520px; width:calc(100% - 24px); background:#100305; border:1px solid var(--gold); border-radius:12px; padding:18px; text-align:left;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <h3 style="color:var(--gold); font-size:15px; margin:0;">📣 Enviar aviso no celular dos alunos</h3>
          <button type="button" data-fechar style="background:none; border:none; color:var(--accent); font-size:18px; font-weight:800; cursor:pointer;">✕</button>
        </div>
        <p style="font-size:12px; color:var(--muted); margin:0 0 12px;">🔔 <b style="color:var(--green, #22c55e);">${com.length}</b> de ${alunos.length} alunos ativaram os avisos no app. Quem não ativou não recebe.</p>
        <label style="display:grid; gap:4px; font-size:12px; color:var(--muted); font-weight:700;">Para quem
          <select id="avDest" style="background:var(--card, #1a0a0d); color:var(--text, #fff); border:1px solid var(--border); border-radius:8px; padding:8px;">
            <option value="__todos">Todos os alunos com avisos ativados (${com.length})</option>
            ${com.map(a => `<option value="${esc(a.codigo)}" ${a.codigo === codigoPre ? 'selected' : ''}>${esc(a.clientName || a.codigo)} (${aparelhosDoAluno(a.codigo)} 📱)</option>`).join('')}
          </select>
        </label>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin:12px 0 4px;">
          ${MODELOS.map(md => `<button type="button" data-modelo="${md.id}" style="padding:5px 9px; font-size:11.5px; border-radius:999px; cursor:pointer; background:transparent; color:var(--text, #fff); border:1px solid var(--border);">${md.nome}</button>`).join('')}
        </div>
        <label style="display:grid; gap:4px; font-size:12px; color:var(--muted); font-weight:700; margin-top:8px;">Título (aparece em negrito)
          <input id="avTitulo" maxlength="80" placeholder="Ex.: 📅 Aviso importante (use {nome} pro primeiro nome)" style="background:var(--card, #1a0a0d); color:var(--text, #fff); border:1px solid var(--border); border-radius:8px; padding:8px;">
        </label>
        <label style="display:grid; gap:4px; font-size:12px; color:var(--muted); font-weight:700; margin-top:8px;">Mensagem <span id="avConta" style="font-weight:400;">0/240</span>
          <textarea id="avMsg" maxlength="240" rows="3" placeholder="O que o aluno vai ler na notificação" style="background:var(--card, #1a0a0d); color:var(--text, #fff); border:1px solid var(--border); border-radius:8px; padding:8px; resize:vertical;"></textarea>
        </label>
        <label style="display:grid; gap:4px; font-size:12px; color:var(--muted); font-weight:700; margin-top:8px;">Ao tocar, abre
          <select id="avAba" style="background:var(--card, #1a0a0d); color:var(--text, #fff); border:1px solid var(--border); border-radius:8px; padding:8px;">
            <option value="">O app (tela inicial)</option><option value="treino">Aba Treino</option><option value="dieta">Aba Dieta</option><option value="feedback">Aba Feedback</option><option value="plano">Vencimento do plano</option><option value="novidades">🎄 Retrospectiva 2026 + novidades</option><option value="comunidade">🏆 Comunidade</option><option value="indique">🎁 Indique e ganhe</option>
          </select>
        </label>
        <div style="margin-top:12px; padding:10px 12px; border-radius:12px; background:#f3f3f3; color:#111; font-family:system-ui, sans-serif;">
          <div style="font-size:10.5px; color:#666; margin-bottom:2px;">Prévia da notificação</div>
          <div style="display:flex; gap:8px; align-items:flex-start;">
            <img src="logo-192.png" alt="" style="width:34px; height:34px; border-radius:8px; object-fit:cover; flex-shrink:0;" onerror="this.style.display='none'">
            <div style="min-width:0;"><b id="avPrevT" style="font-size:13px; display:block;">Título</b><span id="avPrevM" style="font-size:12.5px; color:#333; white-space:pre-wrap; word-break:break-word;">Mensagem</span></div>
          </div>
        </div>
        <div id="avWppBox" class="hidden" style="margin-top:10px; padding:10px; border:1px dashed var(--gold); border-radius:10px;">
          <div style="font-size:12px; color:var(--muted); margin-bottom:6px;">💬 Texto completo pro WhatsApp (lista de transmissão, grupo ou status):</div>
          <button type="button" id="avWppCopiar" class="btn btn-soft sm" style="width:100%;">📋 Copiar mensagem do WhatsApp</button>
        </div>
        <button type="button" id="avEnviar" class="btn-login" style="margin-top:14px; width:100%; padding:12px; border:none; border-radius:8px; font-size:14px; background:var(--gold); color:#000; font-weight:800; cursor:pointer;">📣 Enviar aviso</button>
      </div>`;
    const $ = (id) => m.querySelector('#' + id);
    const prev = () => {
      $('avPrevT').textContent = $('avTitulo').value.trim() || 'Título';
      $('avPrevM').textContent = $('avMsg').value.trim() || 'Mensagem';
      $('avConta').textContent = `${$('avMsg').value.length}/240`;
    };
    $('avTitulo').addEventListener('input', prev);
    $('avMsg').addEventListener('input', prev);
    m.querySelectorAll('[data-modelo]').forEach(b => b.addEventListener('click', () => {
      const md = MODELOS.find(x => x.id === b.dataset.modelo);
      $('avTitulo').value = md.titulo; $('avMsg').value = md.msg; $('avAba').value = md.aba;
      prev(); (md.titulo ? $('avMsg') : $('avTitulo')).focus();
      $('avWppBox').classList.toggle('hidden', md.id !== 'retro');
    }));
    $('avWppCopiar').onclick = async () => {
      try { await navigator.clipboard.writeText(TEXTO_WPP_RETRO); showToast('Mensagem copiada! É só colar no WhatsApp.', 'success'); }
      catch (e) { prompt('Copie a mensagem:', TEXTO_WPP_RETRO); }
    };
    m.querySelector('[data-fechar]').onclick = () => m.classList.add('hidden');
    $('avEnviar').onclick = async () => {
      const dest = $('avDest').value;
      const titulo = $('avTitulo').value.trim(), mensagem = $('avMsg').value.trim();
      if (!titulo || !mensagem) return showToast('Escreva o título e a mensagem.', 'error');
      if (dest === '__todos' && !confirm(`Enviar para ${com.length} aluno(s)?`)) return;
      $('avEnviar').disabled = true; $('avEnviar').textContent = 'Enviando...';
      try {
        const r = await enviarPush(dest === '__todos'
          ? { codigos: com.map(a => a.codigo), titulo, mensagem, aba: $('avAba').value }
          : { codigos: [dest], titulo, mensagem, aba: $('avAba').value });
        showToast(`📣 Aviso entregue para ${r.alunos} aluno(s)${r.semAvisos ? ` • ${r.semAvisos} sem avisos ativos` : ''}.`, r.alunos ? 'success' : 'error');
        if (r.alunos) m.classList.add('hidden');
      } catch (e) { showToast(e.message, 'error'); }
      $('avEnviar').disabled = false; $('avEnviar').textContent = '📣 Enviar aviso';
    };
    prev();
    m.classList.remove('hidden');
  };

  // Botão na barra de Gestão (a barra é criada pelo admin-central.js)
  function garantirBotaoBarra() {
    const bar = document.getElementById('barraGestao');
    if (!bar || document.getElementById('gBtnAvisos')) return !!bar;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gestao-btn'; b.id = 'gBtnAvisos';
    b.textContent = '📣 Avisos no app';
    b.onclick = () => window.abrirAvisosPush();
    const voltar = document.getElementById('gBtnAlunos');
    bar.insertBefore(b, voltar || null);
    return true;
  }
  const timer = setInterval(() => { if (garantirBotaoBarra()) clearInterval(timer); }, 800);

  /* ---------------- WHATSAPP AUTOMÁTICO (3 dias antes e no dia) ---------------- */
  window.abrirWhatsAuto = async function () {
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/whats/status`, { headers: authHeaders() });
      const st = await res.json().catch(() => ({}));
      if (!res.ok && res.status !== 404) return showToast(st.error || 'Não consegui consultar.', 'error');
      if (!st.ligado) {
        alert('📲 WhatsApp automático ainda DESLIGADO.\n\nFalta colocar no Render (Environment) as chaves da Meta: WHATSAPP_TOKEN e WHATSAPP_PHONE_ID.\n\nQuando estiver ligado, 3 dias antes e no dia do vencimento o servidor manda sozinho a mensagem pro aluno, e você recebe o resumo no Telegram.');
        return;
      }
      const num = prompt(`📲 WhatsApp automático LIGADO ✅\nModelos: "${st.modelos.tres_dias}" e "${st.modelos.hoje}"${st.ultimo ? `\nÚltima rodada: ${st.ultimo.split('-').reverse().join('/')}` : ''}\n\nPra testar, digite um número (DDD + número) que vai receber a mensagem de exemplo:`, '51990169026');
      if (!num) return;
      const r = await fetch(`${BACKEND_URL}/api/admin/whats/teste`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ telefone: num }) });
      const j = await r.json().catch(() => ({}));
      showToast(r.ok ? 'Mensagem de teste enviada! Confira o WhatsApp. ✅' : (j.error || 'Falhou.'), r.ok ? 'success' : 'error');
    } catch (e) { showToast('Sem conexão com o servidor.', 'error'); }
  };
  function garantirBotaoWhats() {
    const bar = document.getElementById('barraGestao');
    if (!bar || document.getElementById('gBtnWhatsAuto')) return !!bar;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gestao-btn'; b.id = 'gBtnWhatsAuto';
    b.textContent = '📲 WhatsApp automático';
    b.onclick = () => window.abrirWhatsAuto();
    const voltar = document.getElementById('gBtnAlunos');
    bar.insertBefore(b, voltar || null);
    return true;
  }
  const timerW = setInterval(() => { if (garantirBotaoWhats()) clearInterval(timerW); }, 800);

  /* ---------------- RESUMO DO ALUNO ---------------- */
  window.blocoAvisosAlunoHtml = function () {
    if (typeof currentStudentCode === 'undefined' || !currentStudentCode) return '';
    const n = aparelhosDoAluno(currentStudentCode);
    const cod = esc(currentStudentCode);
    const st = n
      ? `<span style="color:var(--green, #22c55e); font-weight:800;">🔔 Avisos ativados</span> <small style="color:var(--muted);">(${n} aparelho${n > 1 ? 's' : ''})</small>`
      : `<span style="color:var(--muted); font-weight:800;">🔕 Ainda não ativou os avisos</span> <small style="color:var(--muted);">— ele ativa no app, no card "Ative os avisos".</small>`;
    return `<div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; background:#100305; border:1px solid var(--border); border-radius:10px; padding:10px 12px;">
      <div style="font-size:12.5px;">${st}</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <button type="button" onclick="abrirAvisosPush('${cod}')" ${n ? '' : 'disabled style="opacity:.4;"'} class="btn btn-soft sm" style="font-size:11.5px; padding:6px 10px; border-radius:6px; cursor:pointer;">📣 Enviar aviso</button>
        <button type="button" onclick="cobrarAlunoAtual(this)" class="btn btn-soft sm" style="font-size:11.5px; padding:6px 10px; border-radius:6px; cursor:pointer; border:1px solid var(--gold); color:var(--gold); background:transparent;">💬 Cobrar (WhatsApp${n ? ' + app' : ''})</button>
      </div>
    </div>`;
  };

  // Cobrança do aluno aberto: abre o WhatsApp com a mensagem completa e, se ele tiver avisos, manda no app também
  window.cobrarAlunoAtual = function (btn) {
    const a = acharAluno(currentStudentCode) || Object.assign({ codigo: currentStudentCode }, currentStudentData || {});
    const d = Object.assign({}, a.payload || {}, currentStudentData || {}, a);
    const info = infoVencimento(d);
    const msg = mensagemCobrancaWhats(d, info);
    let fone = String((d.dadosAnamnese && (d.dadosAnamnese.telefone || d.dadosAnamnese.whatsapp)) || d.telefone || '').replace(/\D/g, '');
    if (fone.length === 10 || fone.length === 11) fone = '55' + fone;
    window.open('https://' + 'wa.me/' + fone + '?text=' + encodeURIComponent(msg), '_blank');
    if (aparelhosDoAluno(currentStudentCode)) window.avisarCobrancaApp(currentStudentCode, btn);
  };

  /* ---------------- MENSALIDADE AUTOMÁTICA (PIX recorrente) ---------------- */
  function dadosAlunoAtual() {
    const a = acharAluno(currentStudentCode) || {};
    return Object.assign({}, a.payload || {}, (typeof currentStudentData !== 'undefined' && currentStudentData) || {}, { assinatura_pix: (a.payload || {}).assinatura_pix || (currentStudentData || {}).assinatura_pix });
  }
  function valorMensalDe(d) {
    const v = typeof numeroPreco === 'function' ? numeroPreco(d.valor_mensalidade ?? d.valorMensal ?? (d.dadosAnamnese && d.dadosAnamnese.valor_mensalidade)) : parseFloat(d.valor_mensalidade);
    return v > 0 ? v : 0;
  }
  const boxEstilo = 'display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; background:#100305; border:1px solid var(--border); border-radius:10px; padding:10px 12px;';
  const btnEstilo = 'font-size:11.5px; padding:6px 10px; border-radius:6px; cursor:pointer;';
  window.blocoAssinaturaAlunoHtml = function () {
    if (typeof currentStudentCode === 'undefined' || !currentStudentCode) return '';
    const d = dadosAlunoAtual();
    const a = d.assinatura_pix && d.assinatura_pix.status === 'ATIVA' ? d.assinatura_pix : null;
    const reais = (v) => esc(typeof formatarReais === 'function' ? formatarReais(v) : 'R$ ' + v);
    if (a) {
      const debito = a.autorizacao_status === 'ACTIVE';
      const st = debito
        ? `<span style="color:var(--green, #22c55e); font-weight:800;">🔁 Pix Automático ligado</span> <small style="color:var(--muted);">— ${reais(a.valor)}/mês sai sozinho da conta dele.</small>`
        : `<span style="color:var(--gold); font-weight:800;">🔁 Mensalidade automática ligada</span> <small style="color:var(--muted);">— ${reais(a.valor)}/mês por PIX no app. Débito automático ainda não autorizado no banco.</small>`;
      return `<div style="${boxEstilo}"><div style="font-size:12.5px;">${st}</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${debito ? '' : `<button type="button" onclick="mandarLinkAssinatura(this)" class="btn btn-soft sm" style="${btnEstilo}">🔗 Reenviar link</button>`}
          <button type="button" onclick="desligarAssinaturaAdmin(this)" class="btn btn-soft sm" style="${btnEstilo} color:var(--muted);">Desligar</button>
        </div></div>`;
    }
    if (d.forma_pagamento === 'recorrente' && d.proxima_cobranca) return '';
    const v = valorMensalDe(d);
    if (!v) return '';
    return `<div style="${boxEstilo}"><div style="font-size:12.5px;"><span style="color:var(--muted); font-weight:800;">🔁 Mensalidade automática desligada</span> <small style="color:var(--muted);">— paga ${reais(v)}/mês manualmente.</small></div>
      <button type="button" onclick="mandarLinkAssinatura(this)" class="btn btn-soft sm" style="${btnEstilo} border:1px solid var(--gold); color:var(--gold); background:transparent;">🔗 Mandar link do PIX recorrente</button></div>`;
  };

  async function chamarAssinatura(caminho, corpo) {
    const res = await fetch(`${BACKEND_URL}${caminho}`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(corpo) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(j.error || 'Não foi possível.'); e.codigo = j.codigo; throw e; }
    return j;
  }
  function atualizarAssinaturaLocal(codigo, assin) {
    const a = acharAluno(codigo);
    if (a) { a.payload = a.payload || {}; a.payload.assinatura_pix = assin; }
    if (typeof currentStudentData !== 'undefined' && currentStudentData && codigo === currentStudentCode) currentStudentData.assinatura_pix = assin;
  }
  // Liga a assinatura (se ainda não tiver) e abre o WhatsApp com o link da 1ª cobrança
  window.mandarLinkAssinatura = async function (btn) {
    const codigo = currentStudentCode;
    const d = dadosAlunoAtual();
    let fone = String((d.dadosAnamnese && (d.dadosAnamnese.telefone || d.dadosAnamnese.whatsapp)) || d.telefone || '').replace(/\D/g, '');
    if (fone.length === 10 || fone.length === 11) fone = '55' + fone;
    // Abre a janela já (o navegador bloqueia pop-up aberto depois de esperar a resposta)
    const janela = window.open('', '_blank');
    const txtOrig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Gerando…'; }
    try {
      let r;
      try { r = await chamarAssinatura('/api/aluno/assinatura-pix', { codigo }); }
      catch (e) {
        if (e.codigo !== 'cpf') throw e;
        const cpf = prompt(`Para gerar o PIX recorrente, informe o CPF de ${primeiro(d.clientName || codigo)}:`);
        if (!cpf) throw new Error('Sem CPF não dá para gerar.');
        r = await chamarAssinatura('/api/aluno/assinatura-pix', { codigo, cpf });
      }
      atualizarAssinaturaLocal(codigo, Object.assign({}, d.assinatura_pix || {}, { status: 'ATIVA', valor: r.valor, autorizacao_status: r.assinatura && r.assinatura.debito }));
      const link = r.link || 'https://jhonataconsultoria.com.br/app.html?aba=plano';
      const venc = String(r.vencimento || '').split('-').reverse().slice(0, 2).join('/');
      const msg = `Oi, *${primeiro(d.clientName || codigo)}*! Tudo bem? 😊\n\n` +
        `Pra você não precisar lembrar da mensalidade todo mês, liguei a *mensalidade automática* (${typeof formatarReais === 'function' ? formatarReais(r.valor) : r.valor}/mês).\n\n` +
        `1️⃣ Abre o link e paga a 1ª no PIX${venc ? ` (vence ${venc})` : ''}:\n${link}\n\n` +
        `2️⃣ No app do banco, quando perguntar, toca em *Autorizar Pix Automático*.\n\n` +
        `Pronto! Nos próximos meses sai sozinho e o acesso nunca pausa. Dá pra desligar o débito automático quando quiser. 💪`;
      const url = 'https://' + 'wa.me/' + fone + '?text=' + encodeURIComponent(msg);
      if (janela) janela.location.href = url; else window.open(url, '_blank');
      showToast('Link do PIX recorrente pronto no WhatsApp! ✅', 'success');
      if (typeof renderResumoVisaoGeral === 'function') renderResumoVisaoGeral();
      else if (btn) btn.textContent = '✅ Link gerado';
    } catch (e) {
      if (janela) janela.close();
      showToast(e.message || 'Não foi possível gerar.', 'error');
      if (btn) { btn.disabled = false; btn.textContent = txtOrig; }
    }
  };
  window.desligarAssinaturaAdmin = async function (btn) {
    const codigo = currentStudentCode;
    if (!confirm('Desligar a mensalidade automática deste aluno? A assinatura é cancelada no Asaas e o débito automático para.')) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Desligando…'; }
    try {
      const r = await chamarAssinatura('/api/aluno/assinatura-pix/cancelar', { codigo });
      const d = dadosAlunoAtual();
      atualizarAssinaturaLocal(codigo, Object.assign({}, d.assinatura_pix || {}, { status: 'CANCELADA' }));
      showToast('Mensalidade automática desligada.', 'success');
      if (typeof renderResumoVisaoGeral === 'function') renderResumoVisaoGeral();
      else if (btn) btn.textContent = 'Desligada';
    } catch (e) { showToast(e.message, 'error'); if (btn) { btn.disabled = false; btn.textContent = 'Desligar'; } }
  };
})();
