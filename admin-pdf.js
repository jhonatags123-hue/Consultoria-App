/* =============================================================
   PDF DO TREINO E DA DIETA (com a marca do Jhonata)
   Abre a ficha pronta numa aba nova; "Salvar como PDF" usa o
   imprimir do celular/computador (sai um PDF de verdade, A4).
============================================================= */
(function () {
  const MARCA = {
    nome: 'Jhonata Cavalcante',
    sub: 'Consultoria de Treino Online',
    fone: '(51) 99016-9026',
    site: 'jhonataconsultoria.com.br',
    instagram: '', // ex.: '@seuinstagram' — aparece no cabeçalho quando preenchido
    logo: 'minhafoto.jpg' // trocar pelo arquivo do logo quando tiver (ex.: 'logo.png')
  };
  // Logo/foto já carregada em memória: assim ela sempre aparece no PDF, mesmo com internet lenta
  let logoDataUrl = '';
  try {
    fetch(MARCA.logo).then(r => r.ok ? r.blob() : null).then(b => {
      if (!b) return; const fr = new FileReader(); fr.onload = () => { logoDataUrl = fr.result; }; fr.readAsDataURL(b);
    }).catch(() => {});
  } catch (e) {}
  const TECNICAS = { backoff_2x: '2x + Back-off', cluster: 'Cluster set', cluster_backoff: 'Cluster + Back-off', myoreps: 'Myo-reps' };
  const e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtData = (iso) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };

  function cabecalho(titulo, d) {
    const base = location.origin + location.pathname.replace(/[^/]*$/, '');
    const contato = [MARCA.instagram, MARCA.fone, MARCA.site].filter(Boolean).map(e).join('<br>');
    const ini = fmtData(d.data_inicio), fim = fmtData(d.data_vigencia || d.data_expiracao);
    const objetivo = (d.dadosAnamnese && (d.dadosAnamnese.objetivo || d.dadosAnamnese.objetivoPrincipal)) || '';
    return `
      <header class="pdf-h">
        <div class="logo"><img src="${logoDataUrl || base + MARCA.logo}" alt="" onerror="this.parentNode.textContent='JC'"></div>
        <div><h1>${e(titulo)}</h1><div class="s">${e(MARCA.nome)} • ${e(MARCA.sub)}</div></div>
        <div class="r">${contato}</div>
      </header>
      <div class="al">
        <div>Aluno: <b>${e(d.clientName || currentStudentCode)}</b></div>
        ${objetivo ? `<div>Objetivo: <b>${e(objetivo)}</b></div>` : ''}
        ${fim && fim !== '31/12/2099' ? `<div>Válido${ini ? `: <b>${ini} a ${fim}</b>` : ` até <b>${fim}</b>`}</div>` : ''}
      </div>`;
  }

  function corpoTreino(d) {
    const dias = Array.isArray(d.days) ? d.days : [];
    const descansoPadrao = (d.dadosAnamnese && d.dadosAnamnese.tempoDescanso) || '';
    let h = '';
    dias.forEach(dia => {
      const exs = dia.exercicios || [];
      const ehDescanso = dia.isDescanso || /descanso|off|recovery/i.test(dia.title || '');
      if (ehDescanso) {
        h += `<section class="bloco descanso"><div class="bh"><span>☕ ${e(dia.title || 'Descanso')}</span></div>
          ${exs.length ? `<ul class="lista">${exs.map(x => `<li>${e(x.nome)}</li>`).join('')}</ul>` : ''}</section>`;
        return;
      }
      if (!exs.length) return;
      h += `<section class="bloco"><div class="bh"><span>${e(dia.title || 'Treino')}</span>${dia.dias ? `<span>${e(dia.dias)}</span>` : ''}</div>
        <table><thead><tr><th class="n">#</th><th>Exercício</th><th class="c">Séries</th><th class="c">Repetições</th><th>Técnica / observação</th></tr></thead><tbody>
        ${exs.map((x, i) => {
          const tec = TECNICAS[String(x.tecnica || '').toLowerCase()] || '';
          const obs = [tec, x.obs || x.observacao || x.nota || ''].filter(Boolean).join(' • ');
          return `<tr><td class="n">${i + 1}</td><td><b>${e(x.nome)}</b></td><td class="c">${e(x.series || '-')}</td><td class="c">${e(x.reps || '-')}</td><td class="o">${e(obs)}</td></tr>`;
        }).join('')}
        </tbody></table></section>`;
    });
    if (!h) h = `<p class="vazio">Este aluno ainda não tem treino cadastrado.</p>`;
    const notas = String(d.notas_treinador || '').trim();
    return h
      + (descansoPadrao ? `<div class="info">⏱️ <b>Descanso entre séries:</b> ${e(descansoPadrao)}</div>` : '')
      + (notas ? `<div class="obs">📝 <b>Recado do Jhonata:</b> ${e(notas)}</div>` : '');
  }

  function textoDieta(d) {
    const r = d.refeicoes;
    if (typeof r === 'string') return r;
    if (!Array.isArray(r)) return '';
    return r.map(x => typeof x === 'string' ? x : `${x.titulo || x.mealTitle || ''}\n${x.alimentos || (x.baseItems || []).join('\n')}`).join('\n\n');
  }

  // "Arroz branco | 150 g" -> nome à esquerda, quantidade à direita
  const itemDieta = (txt) => {
    const t = String(txt).replace(/^\(op[çc][ãa]o de troca\)\s*/i, '').replace(/^\[(CARBO|PROT)\]\s*/i, '').trim();
    const [nome, ...q] = t.split('|');
    const qtd = q.join('|').trim();
    return `<li><span>${e(nome.trim())}</span>${qtd ? `<em>${e(qtd)}</em>` : ''}</li>`;
  };

  // Lê a dieta no formato do painel (resumo, suplementação, [ABA], REF 1 - CAFÉ DA MANHÃ (07:00), "- Alimento | Qtd")
  const RE_REF = /^(?:REF\s*\d+\s*[-–:.]?\s*|🍽\s*|\[\s*REFEI[ÇC][ÃA]O\s*\]\s*|\d+\s*ª\s*Refei[çc][ãa]o\s*[-–:]?\s*|Refei[çc][ãa]o\s*\d+\s*[-–:]?\s*)/i;
  const RE_NOME_REF = /^(CAF[ÉE] DA MANH[ÃA]|LANCHE[^|]*|ALMO[ÇC]O|JANTAR|CEIA|PR[ÉE][- ]TREINO|P[ÓO]S[- ]TREINO|CAF[ÉE] DA TARDE)\b/i;
  function lerDieta(raw) {
    const out = { metas: {}, metasLinhas: [], suplementos: [], abas: [] };
    let aba = null, ref = null, modo = '';
    const novaAba = (nome, dias) => { aba = { nome, dias: dias || '', refs: [] }; out.abas.push(aba); return aba; };
    String(raw).split('\n').map(l => l.trim()).forEach(l => {
      if (!l || l === '---') { if (l === '---') modo = ''; return; }
      const low = l.toLowerCase();
      if (/^\[\s*resumo|^\[\s*metas?/i.test(l)) { modo = 'metas'; return; }
      if (/^\[?\s*suplementa/i.test(l)) { modo = 'sup'; return; }
      if (/^\[\s*(aba|ciclo)\s*\]/i.test(l)) { novaAba(l.replace(/^\[\s*(aba|ciclo)\s*\]\s*/i, '') || 'Plano', ''); ref = null; modo = 'aba'; return; }
      if (/^dias\s*:/i.test(l) && aba && !aba.refs.length) { aba.dias = l.replace(/^dias\s*:\s*/i, ''); return; }
      const ehMeta = /kcal|calóric|calori|prote[ií]na|carboidrato|gordura|h[ií]dric|litros?\b|\bágua\b/i.test(l) && !/^[-•]/.test(l) && !RE_REF.test(l);
      if (ehMeta && (modo === 'metas' || !ref)) {
        out.metasLinhas.push(l.replace(/^[🎯🥩🍞🥑💧🔥]\s*/u, ''));
        const n = (re) => { const m = l.match(re); return m ? m[1].replace(',', '.') : ''; };
        if (/kcal/i.test(l) && !out.metas.kcal) out.metas.kcal = n(/(\d[\d.]*)\s*kcal/i).replace(/\.(?=\d{3})/g, '');
        if (/prote/i.test(low)) out.metas.prot = n(/(\d+[.,]?\d*)\s*g/i);
        if (/carbo/i.test(low)) out.metas.carb = n(/(\d+[.,]?\d*)\s*g/i);
        if (/gordura/i.test(low)) out.metas.gord = n(/(\d+[.,]?\d*)\s*g/i);
        if (/h[ií]dric|água|litro/i.test(low)) out.metas.agua = n(/(\d+[.,]?\d*)\s*(?:l\b|litro)/i) || '';
        return;
      }
      if (modo === 'sup' && /^[-•*]/.test(l)) { out.suplementos.push(l.replace(/^[-•*]\s*/, '')); return; }
      if (RE_REF.test(l) || (RE_NOME_REF.test(l) && !/\|/.test(l))) {
        if (!aba) novaAba('Plano alimentar', '');
        let t = l.replace(RE_REF, '').trim();
        const hora = (t.match(/\(?\s*(\d{1,2}[:h]\d{2})\s*\)?/) || [])[1] || '';
        t = t.replace(/\(?\s*\d{1,2}[:h]\d{2}\s*\)?/, '').replace(/[-–]\s*$/, '').trim();
        ref = { titulo: t || 'Refeição', hora: hora.replace('h', ':'), itens: [], carbo: [], prot: [], outras: [] };
        aba.refs.push(ref); modo = 'ref'; return;
      }
      if (ref) {
        const troca = /op[çc][ãa]o de troca|^\[(carbo|prot)\]/i.test(l);
        const limpo = l.replace(/^[-•*]\s*/, '');
        if (troca) {
          if (/\[carbo\]/i.test(l)) ref.carbo.push(limpo); else if (/\[prot\]/i.test(l)) ref.prot.push(limpo); else ref.outras.push(limpo);
        } else ref.itens.push(limpo);
      }
    });
    out.abas = out.abas.filter(a => a.refs.length);
    return out;
  }

  function corpoDieta(d) {
    const raw = textoDieta(d);
    if (!raw.trim()) return `<p class="vazio">Este aluno ainda não tem dieta cadastrada.</p>`;
    const D = lerDieta(raw);
    // Água: usa a meta da dieta; se não tiver, 35 ml por kg do peso da anamnese
    let litros = parseFloat(D.metas.agua);
    const peso = parseFloat(String((d.dadosAnamnese && d.dadosAnamnese.peso) || '').replace(',', '.'));
    if (!litros && peso > 30) litros = Math.round(peso * 0.035 * 10) / 10;
    let h = '';
    const tiles = [
      ['🔥', D.metas.kcal, 'kcal', 'Calorias'], ['🥩', D.metas.prot, 'g', 'Proteínas'],
      ['🍞', D.metas.carb, 'g', 'Carboidratos'], ['🥑', D.metas.gord, 'g', 'Gorduras'],
      ['💧', litros ? String(litros).replace('.', ',') : '', 'L', 'Água']
    ].filter(t => t[1]);
    if (tiles.length) {
      h += `<div class="sec-t">🎯 Suas metas do dia</div><div class="metas">${tiles.map(t => `<div class="meta"><div class="mi">${t[0]}</div><div class="mv">${e(t[1])}<small>${t[2]}</small></div><div class="ml">${t[3]}</div></div>`).join('')}</div>`;
    } else if (D.metasLinhas.length) {
      h += `<div class="info"><b>🎯 Metas do dia</b><div class="pre">${e(D.metasLinhas.join('\n'))}</div></div>`;
    }
    if (litros) {
      const copos = Math.round(litros * 1000 / 250);
      h += `<div class="agua"><div class="agua-t"><b>💧 Hidratação: ${String(litros).replace('.', ',')} litros por dia</b><span>≈ ${copos} copos de 250 ml</span></div>
        <div class="copos">${Array.from({ length: Math.min(copos, 20) }, () => '<i></i>').join('')}</div>
        <div class="agua-d">Distribua ao longo do dia: 1 a 2 copos ao acordar, 1 copo antes de cada refeição e uma garrafinha durante o treino. Xixi claro = hidratação em dia.</div></div>`;
    }
    if (!D.abas.length) {
      // formato desconhecido: usa o leitor do painel e, por último, o texto como está
      const P = parseDietaEstruturada(raw);
      P.abas.forEach(a => D.abas.push({ nome: a.abaNome, dias: a.abaDias, refs: a.meals.map(m => ({ titulo: m.mealTitle, hora: '', itens: m.baseItems, carbo: m.trocasCarbo, prot: m.trocasProt, outras: [] })) }));
      if (!D.abas.length) return h + `<div class="bloco"><div class="pre" style="padding:12px 14px">${e(raw)}</div></div>`;
    }
    D.abas.forEach(a => {
      h += `<div class="sec-t">🍽️ ${e(D.abas.length > 1 || !/plano (principal|alimentar)/i.test(a.nome) ? a.nome : 'Refeições do dia')}${a.dias ? ` <small>${e(a.dias)}</small>` : ''}</div><div class="linha-tempo">`;
      a.refs.forEach((r, i) => {
        const trocas = (rot, lista) => lista.length ? `<div class="troca"><b>🔁 ${rot}</b><ul class="lista">${lista.map(itemDieta).join('')}</ul></div>` : '';
        h += `<section class="refeicao"><div class="hora">${r.hora ? e(r.hora) : `${i + 1}ª`}</div>
          <div class="bloco ref"><div class="bh"><span>${e(r.titulo.charAt(0).toUpperCase() + r.titulo.slice(1).toLowerCase())}</span></div>
          <ul class="lista">${r.itens.map(itemDieta).join('')}</ul>
          ${trocas('Pode trocar o carboidrato por:', r.carbo)}${trocas('Pode trocar a proteína por:', r.prot)}${trocas('Outras opções:', r.outras)}</div></section>`;
      });
      h += `</div>`;
    });
    if (D.suplementos.length) {
      h += `<div class="sec-t">💊 Suplementação</div><div class="bloco"><table><thead><tr><th>Suplemento</th><th>Dose / quando tomar</th></tr></thead><tbody>${
        D.suplementos.map(x => { const [n, ...q] = x.split('|'); return `<tr><td><b>${e(n.trim())}</b></td><td class="o">${e(q.join('|').trim())}</td></tr>`; }).join('')}</tbody></table></div>`;
    }
    return h + `<div class="obs"><b>📌 Orientações:</b> respeite os horários o máximo possível e pese os alimentos nas primeiras semanas. Temperos naturais, café sem açúcar e chás são liberados. Dúvidas ou substituições: fale comigo no WhatsApp.</div>`;
  }

  const CSS = `
    @page { size: A4; margin: 10mm 0 12mm; }
    @page :first { margin-top: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: #fff; }
    body { font-family: Inter, Arial, sans-serif; color: #1c1114; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .barra { position: sticky; top: 0; z-index: 5; background: #1b0710; color: #fff; padding: 10px 14px; display: flex; gap: 10px; align-items: center; justify-content: space-between; font-size: 13px; }
    .barra button { background: #dcaa3a; color: #1a0b02; border: 0; border-radius: 12px; padding: 11px 16px; font-weight: 800; font-size: 14px; font-family: inherit; cursor: pointer; }
    .folha { width: 210mm; min-height: 297mm; margin: 0 auto; position: relative; padding-bottom: 22mm; }
    .wm { position: fixed; right: -10mm; top: 95mm; font-family: 'Bebas Neue', Impact, sans-serif; font-size: 150mm; color: rgba(92,15,29,.045); line-height: 1; pointer-events: none; z-index: 0; }
    .pdf-h { background: linear-gradient(135deg, #33070f, #5c0f1d); color: #fff; padding: 8mm 12mm; display: flex; align-items: center; gap: 5mm; }
    .logo { width: 20mm; height: 20mm; border-radius: 50%; border: 2px solid #dcaa3a; overflow: hidden; flex: 0 0 auto; display: grid; place-items: center; font-family: 'Bebas Neue', Impact, sans-serif; font-size: 11mm; color: #dcaa3a; background: #1a0408; }
    .logo img { width: 100%; height: 100%; object-fit: cover; }
    .pdf-h h1 { font-family: 'Big Shoulders Display', Impact, sans-serif; font-size: 11mm; font-weight: 800; line-height: 1; letter-spacing: .3px; text-transform: uppercase; }
    .pdf-h .s { font-size: 3.4mm; opacity: .85; margin-top: 1.5mm; }
    .pdf-h .r { margin-left: auto; text-align: right; font-size: 3.2mm; line-height: 1.6; }
    .conteudo { padding: 7mm 12mm 0; position: relative; z-index: 1; }
    .al { display: flex; flex-wrap: wrap; gap: 3mm 7mm; font-size: 3.5mm; background: #f6eef0; border-radius: 3mm; padding: 3.5mm 5mm; margin: 7mm 12mm 0; position: relative; z-index: 1; }
    .al b { color: #5c0f1d; }
    .bloco { border: 1px solid #ecdde1; border-radius: 3mm; overflow: hidden; margin-bottom: 5mm; break-inside: avoid; background: #fff; }
    .bh { background: #5c0f1d; color: #fff; padding: 2.6mm 4mm; font-weight: 800; font-size: 3.9mm; display: flex; justify-content: space-between; gap: 4mm; }
    .ref .bh { background: #33070f; }
    .descanso .bh { background: #6b5a5e; }
    table { width: 100%; border-collapse: collapse; font-size: 3.4mm; }
    th { background: #f6eef0; color: #5c0f1d; text-align: left; padding: 2mm 3mm; font-size: 2.8mm; text-transform: uppercase; letter-spacing: .4px; }
    td { padding: 2.2mm 3mm; border-top: 1px solid #f0e4e7; vertical-align: top; }
    .c { text-align: center; white-space: nowrap; } .n { width: 7mm; text-align: center; color: #8a7579; } .o { color: #5a4a4e; font-size: 3.1mm; }
    .lista { list-style: none; padding: 2mm 4mm; font-size: 3.5mm; }
    .lista li { padding: 1.6mm 0; border-bottom: 1px dashed #eedfe3; display: flex; justify-content: space-between; gap: 4mm; } .lista li:last-child { border: 0; }
    .lista li em { font-style: normal; color: #5c0f1d; font-weight: 700; white-space: nowrap; }
    .troca { font-size: 3.2mm; color: #5a4a4e; margin: 0 4mm 3mm; padding: 2mm 3mm 0; background: #faf5f6; border-radius: 2mm; }
    .troca .lista { padding: 0; font-size: 3.2mm; }
    .aba { font-family: 'Big Shoulders Display', Impact, sans-serif; color: #5c0f1d; font-size: 6.5mm; text-transform: uppercase; margin: 2mm 0 3mm; }
    .aba small { font-family: Inter, Arial, sans-serif; font-size: 3.2mm; color: #8a7579; text-transform: none; }
    .info { background: #f6eef0; border-radius: 3mm; padding: 3.5mm 4.5mm; font-size: 3.4mm; margin-bottom: 5mm; break-inside: avoid; }
    .info .lista { padding: 1mm 0 0; }
    .pre { white-space: pre-line; margin-top: 1.5mm; }
    .obs { background: #fff7e6; border: 1px solid #f0d9a6; border-radius: 3mm; padding: 3.5mm 4.5mm; font-size: 3.4mm; color: #5a4410; break-inside: avoid; }
    .sec-t { font-family: 'Big Shoulders Display', Impact, sans-serif; color: #5c0f1d; font-size: 6mm; text-transform: uppercase; margin: 2mm 0 3mm; break-after: avoid; }
    .sec-t small { font-family: Inter, Arial, sans-serif; font-size: 3.2mm; color: #8a7579; text-transform: none; font-weight: 600; }
    .metas { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2.5mm; margin-bottom: 5mm; }
    .meta { background: linear-gradient(160deg, #33070f, #5c0f1d); color: #fff; border-radius: 3mm; padding: 3mm 2mm; text-align: center; }
    .meta .mi { font-size: 5mm; } .meta .mv { font-size: 6.4mm; font-weight: 800; margin-top: 1mm; } .meta .mv small { font-size: 3mm; font-weight: 600; margin-left: .6mm; opacity: .85; }
    .meta .ml { font-size: 2.8mm; text-transform: uppercase; letter-spacing: .5px; opacity: .85; margin-top: .5mm; }
    .agua { background: #eef6fd; border: 1px solid #cfe4f7; border-radius: 3mm; padding: 3.5mm 4.5mm; margin-bottom: 6mm; break-inside: avoid; color: #173c5e; }
    .agua-t { display: flex; justify-content: space-between; gap: 4mm; font-size: 3.6mm; } .agua-t span { color: #3a6c96; font-weight: 700; }
    .copos { display: flex; flex-wrap: wrap; gap: 1.6mm; margin: 2.5mm 0; }
    .copos i { width: 4.6mm; height: 6mm; border: .5mm solid #3b8fd6; border-top: 0; border-radius: 0 0 1.2mm 1.2mm; background: linear-gradient(0deg, #7cc0f3 70%, transparent 70%); }
    .agua-d { font-size: 3.1mm; color: #3a5a76; }
    .linha-tempo { margin-bottom: 4mm; }
    .refeicao { display: flex; gap: 3mm; break-inside: avoid; }
    .refeicao .hora { flex: 0 0 14mm; text-align: center; font-weight: 800; font-size: 3.6mm; color: #5c0f1d; padding-top: 2.4mm; position: relative; }
    .refeicao .bloco { flex: 1; margin-bottom: 4mm; }
    .vazio { text-align: center; color: #8a7579; padding: 20mm 0; font-size: 4mm; }
    .pdf-f { position: fixed; bottom: 0; left: 0; right: 0; padding: 4mm 12mm; border-top: 1mm solid #5c0f1d; display: flex; justify-content: space-between; font-size: 3mm; color: #6b5a5e; background: #fff; z-index: 2; }
    @media screen { body { background: #3a3a3a; } .folha { background: #fff; box-shadow: 0 6px 30px rgba(0,0,0,.4); margin: 14px auto; } .pdf-f, .wm { position: absolute; } }
    @media screen and (max-width: 800px) { .folha { zoom: .48; } }
    @media print { .barra { display: none; } .folha { min-height: 0; padding-bottom: 0; } .pdf-f { position: static; margin-top: 8mm; } }
  `;

  function abrirFicha(tipo) {
    if (!currentStudentCode || !currentStudentData) return showToast('Selecione um aluno primeiro.', 'error');
    if (typeof alunoCarregadoCodigo !== 'undefined' && alunoCarregadoCodigo !== currentStudentCode) return showToast('Espere o aluno terminar de carregar.', 'error');
    const d = currentStudentData;
    const titulo = tipo === 'dieta' ? 'Plano Alimentar' : 'Ficha de Treino';
    const nomeArq = `${tipo === 'dieta' ? 'Dieta' : 'Treino'} - ${d.clientName || currentStudentCode}`;
    const corpo = tipo === 'dieta' ? corpoDieta(d) : corpoTreino(d);
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${e(nomeArq)}</title>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Big+Shoulders+Display:wght@800&family=Bebas+Neue&display=swap" rel="stylesheet">
      <style>${CSS}</style></head><body>
      <div class="barra"><span>Toque em <b>Salvar PDF</b> e escolha “Salvar como PDF” (no iPhone: compartilhar → Salvar em Arquivos).</span><button onclick="window.print()">📄 Salvar PDF</button></div>
      <div class="folha"><div class="wm">JC</div>
        ${cabecalho(titulo, d)}
        <div class="conteudo">${corpo}</div>
        <footer class="pdf-f"><span>© ${e(MARCA.nome)} — material exclusivo do aluno</span><span>Gerado em ${new Date().toLocaleDateString('pt-BR')}</span></footer>
      </div></body></html>`;
    const w = window.open('', '_blank');
    if (!w) return showToast('Libere as janelas (pop-up) do navegador para gerar o PDF.', 'error');
    w.document.open(); w.document.write(html); w.document.close();
  }

  window.baixarPdfTreino = () => abrirFicha('treino');
  window.baixarPdfDieta = () => abrirFicha('dieta');
  window.__montarFichaHtml = (tipo) => (tipo === 'dieta' ? corpoDieta : corpoTreino)(currentStudentData); // usado nos testes
})();
