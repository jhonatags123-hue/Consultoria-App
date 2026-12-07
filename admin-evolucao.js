/* =============================================================
   ABA "📈 EVOLUÇÃO" NA FICHA DO ALUNO (admin)
   Peso (pesagens do aluno + do treinador), medidas, força por
   exercício (histórico de cargas), adesão aos treinos e
   acompanhamento (feedbacks e fotos). Para desligar, remova o
   <script src="admin-evolucao.js"> do admin.html.
============================================================= */
(function () {
  'use strict';

  const DIA = 24 * 60 * 60 * 1000;
  const EV = { periodo: 'tudo', exercicio: null, graficos: {}, editandoPeso: false, editandoMedida: false };
  const esc = (v) => (typeof escapeHtml === 'function' ? escapeHtml(v) : String(v ?? ''));
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? null : n; };
  const fmt = (n, casas = 1) => (n === null || n === undefined || isNaN(n)) ? '—' : (Math.round(n * Math.pow(10, casas)) / Math.pow(10, casas)).toLocaleString('pt-BR');
  const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dataBR = (iso) => iso ? iso.split('-').reverse().join('/') : '—';
  const dataCurta = (iso) => iso ? iso.split('-').reverse().slice(0, 2).join('/') : '';
  const sinal = (n) => (n > 0 ? '+' : '') + fmt(n);

  // Verde quando a mudança é a desejada; vermelho quando é contrária; neutro quando não dá para saber
  function quer(objetivo) {
    const o = String(objetivo || '').toLowerCase();
    if (/emagre|perd|gordura|secar|defini|cutting/.test(o)) return 'perder';
    if (/massa|hipertrof|ganh|bulking|crescer/.test(o)) return 'ganhar';
    return null;
  }
  function classePeso(v, objetivo) {
    const q = quer(objetivo);
    if (v === null || !q || Math.abs(v) < 0.05) return '';
    return (q === 'perder') === (v < 0) ? 'ev-up' : 'ev-down';
  }
  function classeMedida(campo, v, objetivo) {
    if (v === null || Math.abs(v) < 0.05) return '';
    if (campo === 'gordura') return v < 0 ? 'ev-up' : 'ev-down';
    if (['cintura', 'abdomen', 'quadril'].includes(campo)) return quer(objetivo) === 'ganhar' ? '' : (v < 0 ? 'ev-up' : 'ev-down');
    return quer(objetivo) === 'perder' ? '' : (v > 0 ? 'ev-up' : 'ev-down');
  }

  const CAMPOS_MEDIDA = [['cintura', 'Cintura'], ['abdomen', 'Abdômen'], ['quadril', 'Quadril'], ['peito', 'Peito'], ['braco', 'Braço'], ['coxa', 'Coxa'], ['panturrilha', 'Panturrilha'], ['gordura', '% gordura']];

  /* ---------------- DADOS ---------------- */
  function pesoInicialAnamnese(d) { return num((d.dadosAnamnese || {}).peso); }
  function alturaM(d) {
    let a = num((d.dadosAnamnese || {}).altura);
    if (!a) return null;
    if (a > 3) a = a / 100; // digitado em cm
    return a > 1 && a < 2.5 ? a : null;
  }
  function serieDePeso(d) {
    const lista = (Array.isArray(d.pesagens) ? d.pesagens : []).map(p => ({ data: p.data, peso: num(p.peso), por: p.por })).filter(p => p.peso);
    const ini = pesoInicialAnamnese(d);
    const dataIni = String(d.data_inicio || d.created_at || '').slice(0, 10);
    if (ini && /^\d{4}-\d{2}-\d{2}$/.test(dataIni) && !lista.some(p => p.data <= dataIni)) lista.unshift({ data: dataIni, peso: ini, por: 'anamnese' });
    return lista.sort((a, b) => a.data.localeCompare(b.data));
  }
  // Registros antigos (weekly_logs / logs_iniciais) guardam só "dd/mm": deduz o ano
  function ddmmParaIso(ddmm) {
    const m = String(ddmm || '').match(/^(\d{2})\/(\d{2})$/);
    if (!m) return null;
    const hoje = new Date();
    let ano = hoje.getFullYear();
    if (parseInt(m[2], 10) > hoje.getMonth() + 1) ano -= 1;
    return `${ano}-${m[2]}-${m[1]}`;
  }
  function chaveEx(nome) { return typeof sanitizeExKey === 'function' ? sanitizeExKey(String(nome).replace(/\(.*?\)/g, '').replace(/\[.*?\]/g, '').trim()) : ''; }
  function serieDeCarga(d, k) {
    const mapa = {};
    const add = (iso, c, r) => { c = num(c); r = num(r); if (iso && c > 0) mapa[iso] = { d: iso, c, r: r > 0 ? r : null }; };
    const ini = (d.logs_iniciais || {})[k]; if (ini) add(ddmmParaIso(ini.data), ini.cargaMax, ini.repsMed);
    ((d.weekly_logs || {})[k] || []).forEach(x => add(ddmmParaIso(x.data), x.cargaMax, x.repsMed));
    ((d.historico_cargas || {})[k] || []).forEach(x => add(x.d, x.c, x.r));
    return Object.values(mapa).sort((a, b) => a.d.localeCompare(b.d));
  }
  const forca = (x) => x && x.c ? (x.r ? x.c * (1 + x.r / 30) : x.c) : null;
  function exerciciosDoAluno(d) {
    const vistos = new Set(); const lista = [];
    (d.days || []).forEach(day => (day.exercicios || []).forEach(ex => {
      if (!ex || !ex.nome) return;
      const k = chaveEx(ex.nome);
      if (!k || vistos.has(k)) return; vistos.add(k);
      const serie = serieDeCarga(d, k);
      if (!serie.length) return;
      const a = serie[0], b = serie[serie.length - 1];
      const fa = forca(a), fb = forca(b);
      lista.push({ nome: ex.nome, k, serie, primeiro: a, ultimo: b, pct: serie.length > 1 && fa && fb ? ((fb - fa) / fa) * 100 : null, treino: day.title || '' });
    }));
    return lista;
  }
  function dentroDoPeriodo(iso) {
    if (EV.periodo === 'tudo') return true;
    const dias = parseInt(EV.periodo, 10);
    return iso >= isoLocal(new Date(Date.now() - dias * DIA));
  }
  function adesao(d) {
    const sess = (d.historico_sessoes || []).map(s => ({ t: new Date(s.data).getTime(), min: num(s.duracaoMinutos) })).filter(s => !isNaN(s.t));
    const agora = Date.now();
    const ult30 = sess.filter(s => agora - s.t <= 30 * DIA);
    const semanas = [];
    const seg = new Date(); seg.setHours(0, 0, 0, 0); seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
    for (let i = 11; i >= 0; i--) {
      const ini = seg.getTime() - i * 7 * DIA, fim = ini + 7 * DIA;
      semanas.push({ rot: dataCurta(isoLocal(new Date(ini))), n: sess.filter(s => s.t >= ini && s.t < fim).length });
    }
    const previstos = num((d.dadosAnamnese || {}).diasSemana);
    const ultimo = sess.length ? Math.max(...sess.map(s => s.t)) : null;
    const comDur = ult30.filter(s => s.min > 0);
    return {
      n30: ult30.length, porSemana: ult30.length / (30 / 7), previstos: previstos > 0 && previstos <= 7 ? previstos : null,
      duracao: comDur.length ? comDur.reduce((s, x) => s + x.min, 0) / comDur.length : null,
      diasSemTreinar: ultimo ? Math.floor((agora - ultimo) / DIA) : null, semanas
    };
  }
  function acompanhamento(d) {
    const fbs = Array.isArray(d.feedbacks) ? d.feedbacks : [];
    const doAluno = fbs.filter(f => !/^(PERSONAL|TREINADOR)$/i.test(String(f.autor || '')));
    const doPersonal = fbs.filter(f => /^(PERSONAL|TREINADOR)$/i.test(String(f.autor || '')));
    const comFotos = doAluno.filter(f => (Array.isArray(f.fotos) && f.fotos.length) || f.qtdFotos > 0 || /Fotos no Drive|foto\(s\) anexada|Fotos anexadas|drive\.google\.com/i.test(String(f.mensagem || '')));
    const ult = (l) => l.length ? l.map(f => new Date(f.data).getTime()).filter(t => !isNaN(t)).sort((a, b) => b - a)[0] : null;
    const ini = new Date(String(d.data_inicio || d.created_at || '').slice(0, 10) + 'T12:00:00').getTime();
    // O chat guarda só 10 dias; os contadores do servidor guardam o total
    const c = d.contadores || {};
    const t = (v) => { const x = v ? new Date(v).getTime() : null; return x && !isNaN(x) ? x : null; };
    return {
      aluno: Math.max(doAluno.length, parseInt(c.aluno, 10) || 0),
      personal: Math.max(doPersonal.length, parseInt(c.personal, 10) || 0),
      fotos: Math.max(comFotos.length, parseInt(c.fotos, 10) || 0),
      ultFoto: Math.max(ult(comFotos) || 0, t(d.ultimas_fotos_em) || 0, t(c.ultima_foto_em) || 0) || null,
      ultFeedback: Math.max(ult(doAluno) || 0, t(c.ultimo_aluno_em) || 0) || null,
      diasConsultoria: isNaN(ini) ? null : Math.max(0, Math.floor((Date.now() - ini) / DIA))
    };
  }

  /* ---------------- TELA ---------------- */
  function garantirSecao() {
    if (document.getElementById('secEvolucao')) return;
    const resumo = document.getElementById('secResumo');
    if (!resumo) return;
    const sec = document.createElement('section');
    sec.id = 'secEvolucao';
    sec.className = 'tab-section panel-card hidden';
    resumo.insertAdjacentElement('afterend', sec);
    const tab1 = document.getElementById('tab1');
    if (tab1 && !document.getElementById('tabEvolucao')) {
      const b = document.createElement('button');
      b.id = 'tabEvolucao'; b.className = 'tab-btn'; b.type = 'button';
      b.textContent = '📈 Evolução';
      b.onclick = () => switchTab('evolucao');
      tab1.insertAdjacentElement('afterend', b);
    }
    const st = document.createElement('style');
    st.textContent = `
      .ev-topo{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
      .ev-topo h2{font-size:20px;margin:0}
      .ev-topo small{display:block;color:var(--muted);font-size:12px;font-weight:400}
      .ev-per{display:flex;gap:4px;background:var(--card-inner);border:1px solid var(--border);border-radius:999px;padding:3px}
      .ev-per button{border:0;background:transparent;color:var(--muted);font-weight:800;font-size:12px;border-radius:999px;padding:5px 12px;cursor:pointer}
      .ev-per button.on{background:var(--gold);color:#1a0b02}
      .ev-cards{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
      .ev-card{background:var(--card-inner);border:1px solid var(--border);border-radius:12px;padding:10px;text-align:center;min-width:0}
      .ev-card span{display:block;font-size:11px;color:var(--muted);font-weight:700}
      .ev-card b{display:block;font-size:21px;font-variant-numeric:tabular-nums;margin-top:2px}
      .ev-card small{display:block;font-size:11px;color:var(--muted)}
      .ev-bloco{background:var(--card-inner);border:1px solid var(--border);border-radius:14px;padding:14px;margin-top:12px}
      .ev-bloco h3{font-size:15px;margin:0 0 2px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
      .ev-bloco .desc{font-size:12px;color:var(--muted);margin-bottom:10px}
      .ev-graf{position:relative;height:230px}
      .ev-graf.baixo{height:170px}
      .ev-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      .ev-up{color:#7ee2a5}.ev-down{color:#ff9aa8}
      .ev-tab{width:100%;border-collapse:collapse;font-size:12.5px}
      .ev-tab th{text-align:left;color:var(--muted);font-size:11px;font-weight:800;padding:6px;border-bottom:1px solid var(--border)}
      .ev-tab td{padding:7px 6px;border-bottom:1px dashed var(--border);font-variant-numeric:tabular-nums}
      .ev-tab tr.sel td{background:rgba(220,170,58,.08)}
      .ev-tab tr[data-ev-ex]{cursor:pointer}
      .ev-tab tr[data-ev-ex]:hover td{background:rgba(255,255,255,.03)}
      .ev-vazio{font-size:13px;color:var(--muted);padding:12px 2px}
      .ev-form{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:10px;border-top:1px dashed var(--border);padding-top:10px}
      .ev-form label{font-size:11.5px;color:var(--muted);font-weight:700;display:grid;gap:3px}
      .ev-form input{background:var(--card);border:1px solid var(--border);color:var(--text);border-radius:8px;padding:7px 9px;font-size:13px;width:110px}
      .ev-mini{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
      .ev-x{background:transparent;border:0;color:var(--muted);cursor:pointer;font-size:14px}
      .ev-x:hover{color:#ff9aa8}
      @media(max-width:900px){.ev-cards{grid-template-columns:repeat(3,minmax(0,1fr))}.ev-grid2{grid-template-columns:1fr}.ev-mini{grid-template-columns:repeat(2,1fr)}}
      @media(max-width:520px){.ev-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
    `;
    document.head.appendChild(st);
  }

  function destruirGraficos() { Object.values(EV.graficos).forEach(g => { try { g.destroy(); } catch (e) {} }); EV.graficos = {}; }
  function cor(nome, alfa) {
    const css = getComputedStyle(document.documentElement);
    const v = (css.getPropertyValue(nome) || '').trim();
    return v || (alfa ? `rgba(220,170,58,${alfa})` : '#dcaa3a');
  }
  function grafico(id, cfg) {
    const el = document.getElementById(id);
    if (!el || typeof Chart === 'undefined') return;
    try { EV.graficos[id] = new Chart(el.getContext('2d'), cfg); } catch (e) { /* sem Chart.js */ }
  }
  const eixos = (sufixo) => ({
    x: { ticks: { color: '#9a8f92', font: { size: 10 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }, grid: { color: 'rgba(255,255,255,.04)' } },
    y: { ticks: { color: '#9a8f92', font: { size: 10 }, callback: (v) => v + (sufixo || '') }, grid: { color: 'rgba(255,255,255,.06)' } }
  });

  function render() {
    garantirSecao();
    const sec = document.getElementById('secEvolucao');
    if (!sec) return;
    destruirGraficos();
    const d = window.currentStudentData || (typeof currentStudentData !== 'undefined' ? currentStudentData : null);
    if (!d) { sec.innerHTML = '<div class="ev-vazio">Escolha um aluno na lista para ver a evolução.</div>'; return; }

    const pesos = serieDePeso(d);
    const pesosP = pesos.filter(p => dentroDoPeriodo(p.data));
    const ini = pesos[0], atual = pesos[pesos.length - 1];
    const varKg = ini && atual && pesos.length > 1 ? atual.peso - ini.peso : null;
    const alt = alturaM(d);
    const imc = alt && atual ? atual.peso / (alt * alt) : null;
    const imcIni = alt && ini ? ini.peso / (alt * alt) : null;
    const exs = exerciciosDoAluno(d);
    const comEvo = exs.filter(x => x.pct !== null);
    const mediaForca = comEvo.length ? comEvo.reduce((s, x) => s + x.pct, 0) / comEvo.length : null;
    const subindo = comEvo.filter(x => Math.round(x.pct) > 0).length;
    if (!EV.exercicio || !exs.some(x => x.k === EV.exercicio)) {
      const melhor = [...exs].sort((a, b) => b.serie.length - a.serie.length)[0];
      EV.exercicio = melhor ? melhor.k : null;
    }
    const exSel = exs.find(x => x.k === EV.exercicio);
    const ad = adesao(d);
    const ac = acompanhamento(d);
    const medidas = (Array.isArray(d.medidas) ? d.medidas : []).slice().sort((a, b) => a.data.localeCompare(b.data));
    const m0 = medidas[0], m1 = medidas[medidas.length - 1];
    const objetivo = (d.dadosAnamnese || {}).objetivo || '';
    const hoje = isoLocal(new Date());

    sec.innerHTML = `
      <div class="ev-topo">
        <div><h2>📈 Evolução de ${esc(d.clientName || d.nome || '')}</h2>
          <small>${ac.diasConsultoria !== null ? `${ac.diasConsultoria} dias de acompanhamento` : ''}${objetivo ? ` • objetivo: ${esc(objetivo)}` : ''}</small></div>
        <div class="ev-per" role="group" aria-label="Período dos gráficos">
          ${[['90', '90 dias'], ['180', '180 dias'], ['tudo', 'Tudo']].map(([v, t]) => `<button type="button" data-ev-per="${v}" class="${EV.periodo === v ? 'on' : ''}">${t}</button>`).join('')}
        </div>
      </div>

      <div class="ev-cards">
        <div class="ev-card"><span>Peso inicial</span><b>${ini ? fmt(ini.peso) : '—'}</b><small>${ini ? dataBR(ini.data) : 'sem registro'}</small></div>
        <div class="ev-card"><span>Peso atual</span><b>${atual ? fmt(atual.peso) : '—'}</b><small>${atual ? dataBR(atual.data) : ''}</small></div>
        <div class="ev-card"><span>Variação</span><b class="${classePeso(varKg, objetivo)}">${varKg === null ? '—' : sinal(varKg) + ' kg'}</b><small>${varKg !== null && ini.peso ? sinal((varKg / ini.peso) * 100) + '%' : ''}</small></div>
        <div class="ev-card"><span>Altura</span><b>${alt ? fmt(alt, 2) : '—'}</b><small>${alt ? 'metros' : 'não informada'}</small></div>
        <div class="ev-card"><span>IMC atual</span><b>${imc ? fmt(imc) : '—'}</b><small>${imcIni && imc && pesos.length > 1 ? `início ${fmt(imcIni)}` : ''}</small></div>
        <div class="ev-card"><span>Força média</span><b class="${mediaForca === null ? '' : mediaForca >= 0 ? 'ev-up' : 'ev-down'}">${mediaForca === null ? '—' : sinal(mediaForca) + '%'}</b><small>${comEvo.length ? `${subindo}/${comEvo.length} exercícios subindo` : 'precisa de 2 treinos'}</small></div>
      </div>

      <div class="ev-bloco">
        <h3>⚖️ Peso corporal <button type="button" class="btn btn-soft sm" id="evAddPeso">${EV.editandoPeso ? 'Fechar' : '➕ Lançar pesagem'}</button></h3>
        <div class="desc">${pesos.length} registro${pesos.length !== 1 ? 's' : ''}${pesos.some(p => p.por === 'aluno') ? ' • o aluno registra pelo app, na aba Feedback' : ' • peça para o aluno registrar o peso no app (aba Feedback)'}.</div>
        ${pesosP.length > 1 ? '<div class="ev-graf"><canvas id="evGrafPeso"></canvas></div>' : `<div class="ev-vazio">${pesos.length ? 'Ainda precisa de mais pesagens neste período para formar o gráfico.' : 'Nenhuma pesagem registrada ainda.'}</div>`}
        ${EV.editandoPeso ? `
          <div class="ev-form">
            <label>Data<input type="date" id="evPesoData" value="${hoje}" max="${hoje}"></label>
            <label>Peso (kg)<input type="text" inputmode="decimal" id="evPesoValor" placeholder="72,5"></label>
            <button type="button" class="btn btn-gold sm" id="evPesoSalvar">Salvar</button>
          </div>
          ${(d.pesagens || []).length ? `<table class="ev-tab" style="margin-top:8px"><tr><th>Data</th><th>Peso</th><th>Quem lançou</th><th></th></tr>
            ${[...(d.pesagens || [])].reverse().slice(0, 30).map(p => `<tr><td>${dataBR(p.data)}</td><td>${fmt(num(p.peso))} kg</td><td>${p.por === 'admin' ? 'você' : 'aluno'}</td><td style="text-align:right"><button type="button" class="ev-x" data-ev-del-peso="${esc(p.data)}" title="Apagar">✕</button></td></tr>`).join('')}</table>` : ''}` : ''}
      </div>

      <div class="ev-bloco">
        <h3>🏋️ Evolução das cargas</h3>
        <div class="desc">Força estimada = carga × repetições (fórmula de Epley), do primeiro ao último registro de cada exercício. Toque num exercício para ver o gráfico.</div>
        ${exs.length ? `
          ${exSel ? `<div style="font-weight:800;font-size:13px;margin-bottom:6px">${esc(exSel.nome)}</div>${exSel.serie.filter(x => dentroDoPeriodo(x.d)).length > 1 ? '<div class="ev-graf"><canvas id="evGrafCarga"></canvas></div>' : '<div class="ev-vazio">Precisa de pelo menos 2 treinos registrados neste período.</div>'}` : ''}
          <div style="overflow-x:auto;margin-top:10px"><table class="ev-tab">
            <tr><th>Exercício</th><th>Primeiro</th><th>Último</th><th>Força</th><th>Registros</th></tr>
            ${[...exs].sort((a, b) => (b.pct ?? -999) - (a.pct ?? -999)).map(x => `<tr data-ev-ex="${esc(x.k)}" class="${x.k === EV.exercicio ? 'sel' : ''}">
              <td>${esc(x.nome)}</td>
              <td>${fmt(x.primeiro.c)} kg${x.primeiro.r ? ` × ${fmt(x.primeiro.r, 0)}` : ''}<br><small style="color:var(--muted)">${dataCurta(x.primeiro.d)}</small></td>
              <td>${fmt(x.ultimo.c)} kg${x.ultimo.r ? ` × ${fmt(x.ultimo.r, 0)}` : ''}<br><small style="color:var(--muted)">${dataCurta(x.ultimo.d)}</small></td>
              <td class="${x.pct === null ? '' : Math.round(x.pct) > 0 ? 'ev-up' : Math.round(x.pct) < 0 ? 'ev-down' : ''}"><b>${x.pct === null ? '—' : (Math.round(x.pct) > 0 ? '▲ ' : Math.round(x.pct) < 0 ? '▼ ' : '= ') + fmt(Math.abs(x.pct), 0) + '%'}</b></td>
              <td>${x.serie.length}</td></tr>`).join('')}
          </table></div>` : '<div class="ev-vazio">Nenhuma carga registrada ainda nos exercícios do treino atual.</div>'}
      </div>

      <div class="ev-grid2">
        <div class="ev-bloco">
          <h3>📅 Adesão aos treinos</h3>
          <div class="desc">Treinos finalizados no app.</div>
          <div class="ev-mini">
            <div class="ev-card"><span>Últimos 30 dias</span><b>${ad.n30}</b><small>treinos</small></div>
            <div class="ev-card"><span>Por semana</span><b>${fmt(ad.porSemana)}</b><small>${ad.previstos ? `meta: ${ad.previstos}` : 'média'}</small></div>
            <div class="ev-card"><span>Duração média</span><b>${ad.duracao ? fmt(ad.duracao, 0) : '—'}</b><small>minutos</small></div>
            <div class="ev-card"><span>Último treino</span><b class="${ad.diasSemTreinar > 7 ? 'ev-down' : ''}">${ad.diasSemTreinar === null ? '—' : ad.diasSemTreinar === 0 ? 'hoje' : ad.diasSemTreinar + 'd'}</b><small>${ad.diasSemTreinar ? 'atrás' : ''}</small></div>
          </div>
          <div class="ev-graf baixo" style="margin-top:10px"><canvas id="evGrafSemanas"></canvas></div>
        </div>
        <div class="ev-bloco">
          <h3>💬 Acompanhamento</h3>
          <div class="desc">Feedbacks e fotos ao longo da consultoria.</div>
          <div class="ev-mini">
            <div class="ev-card"><span>Mensagens do aluno</span><b>${ac.aluno}</b><small>${ac.ultFeedback ? 'última ' + new Date(ac.ultFeedback).toLocaleDateString('pt-BR') : ''}</small></div>
            <div class="ev-card"><span>Suas respostas</span><b>${ac.personal}</b><small>feedbacks enviados</small></div>
            <div class="ev-card"><span>Envios de fotos</span><b>${ac.fotos}</b><small>${ac.ultFoto ? 'última ' + new Date(ac.ultFoto).toLocaleDateString('pt-BR') : 'nenhum'}</small></div>
            <div class="ev-card"><span>Fotos em dia?</span><b class="${ac.ultFoto && Date.now() - ac.ultFoto < 30 * DIA ? 'ev-up' : 'ev-down'}">${ac.ultFoto && Date.now() - ac.ultFoto < 30 * DIA ? 'sim' : 'não'}</b><small>a cada 30 dias</small></div>
          </div>
        </div>
      </div>

      <div class="ev-bloco">
        <h3>📏 Medidas <button type="button" class="btn btn-soft sm" id="evAddMedida">${EV.editandoMedida ? 'Fechar' : '➕ Lançar medidas'}</button></h3>
        <div class="desc">Lançadas por você (fita métrica, adipômetro ou bioimpedância). Deixe em branco o que não mediu.</div>
        ${medidas.length ? `<div style="overflow-x:auto"><table class="ev-tab">
          <tr><th>Data</th>${CAMPOS_MEDIDA.map(([, t]) => `<th>${t}</th>`).join('')}<th></th></tr>
          ${[...medidas].reverse().map(m => `<tr><td>${dataBR(m.data)}</td>${CAMPOS_MEDIDA.map(([c]) => `<td>${m[c] ? fmt(m[c]) : '—'}</td>`).join('')}<td style="text-align:right"><button type="button" class="ev-x" data-ev-del-medida="${esc(m.data)}" title="Apagar">✕</button></td></tr>`).join('')}
          ${medidas.length > 1 ? `<tr><td><b>Variação</b></td>${CAMPOS_MEDIDA.map(([c]) => { const v = m0[c] && m1[c] ? m1[c] - m0[c] : null; return `<td class="${classeMedida(c, v, objetivo)}"><b>${v === null ? '—' : sinal(v)}</b></td>`; }).join('')}<td></td></tr>` : ''}
        </table></div>` : (EV.editandoMedida ? '' : '<div class="ev-vazio">Nenhuma medida lançada ainda.</div>')}
        ${EV.editandoMedida ? `<div class="ev-form">
          <label>Data<input type="date" id="evMedData" value="${hoje}" max="${hoje}"></label>
          ${CAMPOS_MEDIDA.map(([c, t]) => `<label>${t}${c === 'gordura' ? '' : ' (cm)'}<input type="text" inputmode="decimal" data-ev-med="${c}"></label>`).join('')}
          <button type="button" class="btn btn-gold sm" id="evMedSalvar">Salvar medidas</button>
        </div>` : ''}
      </div>`;

    // gráficos
    if (pesosP.length > 1) {
      grafico('evGrafPeso', {
        type: 'line',
        data: { labels: pesosP.map(p => dataCurta(p.data)), datasets: [{ data: pesosP.map(p => p.peso), borderColor: '#dcaa3a', backgroundColor: 'rgba(220,170,58,.12)', fill: true, tension: 0.3, pointRadius: 3, pointBackgroundColor: '#dcaa3a' }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${fmt(c.parsed.y)} kg` } } }, scales: eixos(' kg') }
      });
    }
    if (exSel) {
      const s = exSel.serie.filter(x => dentroDoPeriodo(x.d));
      if (s.length > 1) grafico('evGrafCarga', {
        type: 'line',
        data: {
          labels: s.map(x => dataCurta(x.d)),
          datasets: [
            { label: 'Carga (kg)', data: s.map(x => x.c), borderColor: '#dcaa3a', backgroundColor: 'rgba(220,170,58,.12)', fill: true, tension: 0.3, pointRadius: 3, yAxisID: 'y' },
            { label: 'Repetições', data: s.map(x => x.r), borderColor: '#7ee2a5', borderDash: [5, 4], tension: 0.3, pointRadius: 2, yAxisID: 'y2', spanGaps: true }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { labels: { color: '#c9bfc2', boxWidth: 12, font: { size: 11 } } } },
          scales: { ...eixos(' kg'), y2: { position: 'right', ticks: { color: '#7ee2a5', font: { size: 10 } }, grid: { display: false } } }
        }
      });
    }
    grafico('evGrafSemanas', {
      type: 'bar',
      data: { labels: ad.semanas.map(s => s.rot), datasets: [{ data: ad.semanas.map(s => s.n), backgroundColor: ad.semanas.map(s => ad.previstos && s.n >= ad.previstos ? 'rgba(126,226,165,.7)' : 'rgba(220,170,58,.6)'), borderRadius: 4 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { title: (c) => 'Semana de ' + c[0].label, label: (c) => ` ${c.parsed.y} treino${c.parsed.y !== 1 ? 's' : ''}` } } }, scales: { ...eixos(''), y: { ...eixos('').y, beginAtZero: true, ticks: { ...eixos('').y.ticks, stepSize: 1 } } } }
    });

    // ações
    sec.querySelectorAll('[data-ev-per]').forEach(b => b.onclick = () => { EV.periodo = b.dataset.evPer; render(); });
    sec.querySelectorAll('[data-ev-ex]').forEach(tr => tr.onclick = () => { EV.exercicio = tr.dataset.evEx; render(); });
    document.getElementById('evAddPeso').onclick = () => { EV.editandoPeso = !EV.editandoPeso; render(); };
    document.getElementById('evAddMedida').onclick = () => { EV.editandoMedida = !EV.editandoMedida; render(); };
    const sp = document.getElementById('evPesoSalvar');
    if (sp) sp.onclick = async () => {
      const peso = num(document.getElementById('evPesoValor').value);
      const data = document.getElementById('evPesoData').value;
      if (!(peso >= 20 && peso <= 400) || !data) return showToast('Informe a data e o peso (ex.: 72,5).', 'error');
      const lista = (d.pesagens || []).filter(p => p.data !== data).concat([{ data, peso, por: 'admin' }]);
      await salvar(d, { pesagens: lista }, 'Pesagem salva.');
    };
    sec.querySelectorAll('[data-ev-del-peso]').forEach(b => b.onclick = async () => {
      if (!confirm(`Apagar a pesagem de ${dataBR(b.dataset.evDelPeso)}?`)) return;
      await salvar(d, { pesagens: (d.pesagens || []).filter(p => p.data !== b.dataset.evDelPeso) }, 'Pesagem apagada.');
    });
    const sm = document.getElementById('evMedSalvar');
    if (sm) sm.onclick = async () => {
      const data = document.getElementById('evMedData').value;
      const item = { data };
      sec.querySelectorAll('[data-ev-med]').forEach(i => { const v = num(i.value); if (v > 0) item[i.dataset.evMed] = v; });
      if (!data || Object.keys(item).length < 2) return showToast('Preencha a data e pelo menos uma medida.', 'error');
      const lista = (d.medidas || []).filter(m => m.data !== data).concat([item]);
      EV.editandoMedida = false;
      await salvar(d, { medidas: lista }, 'Medidas salvas.');
    };
    sec.querySelectorAll('[data-ev-del-medida]').forEach(b => b.onclick = async () => {
      if (!confirm(`Apagar as medidas de ${dataBR(b.dataset.evDelMedida)}?`)) return;
      await salvar(d, { medidas: (d.medidas || []).filter(m => m.data !== b.dataset.evDelMedida) }, 'Medidas apagadas.');
    });
  }

  async function salvar(d, corpo, msg) {
    const codigo = (typeof currentStudentCode !== 'undefined' && currentStudentCode) || d.codigo;
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/evolucao/${encodeURIComponent(codigo)}`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(corpo) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Erro ao salvar.');
      d.pesagens = j.pesagens; d.medidas = j.medidas;
      showToast(msg, 'success');
      render();
    } catch (err) { showToast(err.message, 'error'); }
  }

  /* ---------------- LIGAÇÃO COM O ADMIN ---------------- */
  const switchAnterior = window.switchTab;
  window.switchTab = function (tab) {
    const sec = document.getElementById('secEvolucao');
    if (sec) sec.classList.add('hidden');
    const b = document.getElementById('tabEvolucao');
    if (b) b.classList.remove('active');
    switchAnterior(tab);
    if (tab === 'evolucao') {
      garantirSecao();
      document.getElementById('secEvolucao').classList.remove('hidden');
      document.getElementById('tabEvolucao').classList.add('active');
      render();
    }
  };
  // Trocou de aluno com a aba aberta: redesenha
  const carregarAnterior = window.carregarAluno;
  if (typeof carregarAnterior === 'function') {
    window.carregarAluno = async function () {
      const r = await carregarAnterior.apply(this, arguments);
      const sec = document.getElementById('secEvolucao');
      if (sec && !sec.classList.contains('hidden')) render();
      return r;
    };
  }
  document.addEventListener('DOMContentLoaded', garantirSecao);
  window.renderEvolucaoAluno = render;
})();
