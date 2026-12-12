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
    const valor = v.principal ? `${formatarReais(v.principal)}${v.linhas[0] && v.linhas[0].rotulo === 'PIX à vista' ? ' no PIX' : ''}` : '';
    const titulo = info.dias > 1 ? `⏳ Seu plano vence em ${info.dias} dias`
      : info.dias === 1 ? '⏳ Seu plano vence amanhã'
      : info.dias === 0 ? '⚠️ Seu plano vence hoje' : '🔒 Seu plano venceu';
    const mensagem = `${valor ? `Renovação: ${valor}. ` : ''}Toque pra ver a chave PIX e renovar sem perder o acesso.`;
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
    { id: 'livre', nome: '✍️ Escrever do zero', titulo: '', msg: '', aba: '' },
    { id: 'feriado', nome: '📅 Feriado / folga', titulo: '📅 Aviso importante', msg: 'Nos dias de feriado as respostas podem demorar um pouco mais. Bons treinos!', aba: '' },
    { id: 'fotos', nome: '📸 Pedir fotos', titulo: '📸 Hora de atualizar as fotos', msg: 'Manda suas fotos de frente, costas e lado pela aba Feedback pra eu avaliar sua evolução!', aba: 'feedback' },
    { id: 'peso', nome: '⚖️ Pesagem', titulo: '⚖️ Dia de pesagem', msg: 'Se pese em jejum, depois do banheiro, e registre no app. Leva 10 segundos!', aba: 'feedback' },
    { id: 'treino', nome: '🏋️ Treino novo', titulo: '🏋️ Treino novo liberado', msg: 'Seu treino novo já está no app. Dá uma olhada antes do próximo treino!', aba: 'treino' },
    { id: 'motiva', nome: '🔥 Motivação', titulo: '🔥 Bora pra cima!', msg: 'Constância vence tudo. Registra teu treino hoje e me conta como foi!', aba: 'treino' }
  ];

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
          <input id="avTitulo" maxlength="80" placeholder="Ex.: 📅 Aviso importante" style="background:var(--card, #1a0a0d); color:var(--text, #fff); border:1px solid var(--border); border-radius:8px; padding:8px;">
        </label>
        <label style="display:grid; gap:4px; font-size:12px; color:var(--muted); font-weight:700; margin-top:8px;">Mensagem <span id="avConta" style="font-weight:400;">0/240</span>
          <textarea id="avMsg" maxlength="240" rows="3" placeholder="O que o aluno vai ler na notificação" style="background:var(--card, #1a0a0d); color:var(--text, #fff); border:1px solid var(--border); border-radius:8px; padding:8px; resize:vertical;"></textarea>
        </label>
        <label style="display:grid; gap:4px; font-size:12px; color:var(--muted); font-weight:700; margin-top:8px;">Ao tocar, abre
          <select id="avAba" style="background:var(--card, #1a0a0d); color:var(--text, #fff); border:1px solid var(--border); border-radius:8px; padding:8px;">
            <option value="">O app (tela inicial)</option><option value="treino">Aba Treino</option><option value="dieta">Aba Dieta</option><option value="feedback">Aba Feedback</option><option value="plano">Vencimento do plano</option>
          </select>
        </label>
        <div style="margin-top:12px; padding:10px 12px; border-radius:12px; background:#f3f3f3; color:#111; font-family:system-ui, sans-serif;">
          <div style="font-size:10.5px; color:#666; margin-bottom:2px;">Prévia da notificação</div>
          <div style="display:flex; gap:8px; align-items:flex-start;">
            <img src="minhafoto.jpg" alt="" style="width:34px; height:34px; border-radius:8px; object-fit:cover; flex-shrink:0;" onerror="this.style.display='none'">
            <div style="min-width:0;"><b id="avPrevT" style="font-size:13px; display:block;">Título</b><span id="avPrevM" style="font-size:12.5px; color:#333; white-space:pre-wrap; word-break:break-word;">Mensagem</span></div>
          </div>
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
    }));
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
})();
