/* Trocado — aplicação
 * Estado em memória + localStorage. Toda renderização parte de render().
 */
(() => {
  'use strict';

  const T = window.TROCADO;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  /* ---------------- estado ---------------- */
  const est = T.carregar();
  const hoje = new Date();
  const ver = { ano: hoje.getFullYear(), mes: hoje.getMonth() };
  const filtro = { tipo: '', cat: '', busca: '' };
  let tipoRapido = 'saida';

  function salvar() {
    if (!T.salvar(est)) aviso('Não deu para salvar neste navegador. As mudanças somem ao fechar a página.');
  }

  /* ---------------- consultas ---------------- */
  const ehMesAtual = (a = ver.ano, m = ver.mes) => a === hoje.getFullYear() && m === hoje.getMonth();
  const doMes = (a, m) => { const k = T.chaveMes(a, m); return est.lancamentos.filter((l) => l.data.startsWith(k)); };
  const totais = (lista) => lista.reduce((t, l) => { if (l.valor > 0) t.entradas += l.valor; else t.saidas -= l.valor; t.saldo += l.valor; return t; }, { entradas: 0, saidas: 0, saldo: 0 });
  const mesRelativo = (delta) => { const d = new Date(ver.ano, ver.mes + delta, 1); return { ano: d.getFullYear(), mes: d.getMonth() }; };
  const diaLimite = () => (ehMesAtual() ? hoje.getDate() : T.diasNoMes(ver.ano, ver.mes));
  const noMesAteDia = (a, m, dia) => doMes(a, m).filter((l) => Number(l.data.slice(8)) <= dia);

  /* ---------------- render geral ---------------- */
  function render() {
    const nome = `${cap(MESES[ver.mes])} de ${ver.ano}`;
    $('[data-mes-nome]').textContent = nome;
    document.title = `${nome} · Trocado`;
    $('[data-hoje]').hidden = ehMesAtual();
    $('[data-faixa-exemplo]').hidden = !est.exemplo;
    renderResumo();
    renderLinha();
    renderCats();
    renderLista();
    renderOrcs();
    renderMeses();
    renderSugestoes();
  }

  /* ---------------- resumo ---------------- */
  function variacao(atual, anterior, nomeMes) {
    if (!anterior) return '';
    const p = Math.round(((atual - anterior) / anterior) * 100);
    if (p === 0) return `igual a ${nomeMes}`;
    const dir = p < 0 ? 'menos' : 'mais';
    return `${Math.abs(p)}% a ${dir} que ${nomeMes}`;
  }
  function renderResumo() {
    const lista = doMes(ver.ano, ver.mes);
    const t = totais(lista);
    const ant = mesRelativo(-1);
    const lim = diaLimite();
    const tAnt = totais(ehMesAtual() ? noMesAteDia(ant.ano, ant.mes, lim) : doMes(ant.ano, ant.mes));
    const nomeAnt = MESES[ant.mes];
    const r = (k, v) => { $(`[data-r="${k}"]`).textContent = v; };

    r('saldo', T.brl(t.saldo));
    $('[data-r="saldo"]').classList.toggle('is-negativo', t.saldo < 0);
    r('saldo-nota', ehMesAtual() ? `até hoje, dia ${lim}` : 'mês fechado');
    r('entradas', T.brl(t.entradas));
    const nEnt = lista.filter((l) => l.valor > 0).length;
    r('entradas-nota', `${nEnt} ${nEnt === 1 ? 'entrada' : 'entradas'}`);
    r('saidas', T.brl(t.saidas));
    r('saidas-nota', tAnt.saidas ? `${variacao(t.saidas, tAnt.saidas, nomeAnt)}${ehMesAtual() ? ' no mesmo período' : ''}` : '');
    const media = Math.round(t.saidas / Math.max(1, lim));
    r('media', T.brl(media));
    r('media-nota', ehMesAtual() ? `no ritmo atual, o mês fecha com ${T.brl(media * T.diasNoMes(ver.ano, ver.mes))} de saídas` : `em ${lim} dias`);
  }

  /* ---------------- linha do saldo ---------------- */
  const caixaLinha = $('[data-grafico-linha]');
  function renderLinha() {
    const lista = doMes(ver.ano, ver.mes);
    const dias = T.diasNoMes(ver.ano, ver.mes);
    const lim = diaLimite();
    const porDia = new Array(dias + 1).fill(0);
    lista.forEach((l) => { porDia[Number(l.data.slice(8))] += l.valor; });
    let acc = 0;
    const pontos = lista.length ? Array.from({ length: lim }, (_, i) => { acc += porDia[i + 1]; return { dia: i + 1, valor: acc }; }) : [];
    $('[data-linha-sub]').textContent = lista.length ? `Começa em zero no dia 1 e soma cada entrada e saída.` : '';
    T.graficoLinha(caixaLinha, { pontos, dias, rotuloDia: (d) => `${d} de ${MESES[ver.mes]}` });
  }

  /* ---------------- categorias ---------------- */
  function renderCats() {
    const lista = doMes(ver.ano, ver.mes).filter((l) => l.valor < 0);
    const soma = new Map();
    lista.forEach((l) => soma.set(l.cat, (soma.get(l.cat) || 0) - l.valor));
    const total = [...soma.values()].reduce((a, b) => a + b, 0);
    const ordem = [...soma.entries()].sort((a, b) => b[1] - a[1]);
    const max = ordem.length ? ordem[0][1] : 1;
    const ol = $('[data-cats]');
    if (!ordem.length) {
      ol.innerHTML = '<li class="cats__vazio">Nenhuma saída neste mês.</li>';
      return;
    }
    ol.replaceChildren(...ordem.map(([id, v]) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat';
      b.setAttribute('aria-pressed', String(filtro.cat === id));
      b.innerHTML = `${T.icone(id)}<span class="cat__nome"></span><span class="cat__valor"></span><span class="cat__pct"></span><span class="cat__barra"><i></i></span>`;
      $('.cat__nome', b).textContent = T.cat(id).nome;
      $('.cat__valor', b).textContent = T.brl(v);
      $('.cat__pct', b).textContent = `${Math.round((v / total) * 100)}%`;
      $('.cat__barra i', b).style.width = `${(v / max) * 100}%`;
      b.addEventListener('click', () => { filtro.cat = filtro.cat === id ? '' : id; renderCats(); renderLista(); });
      li.append(b);
      return li;
    }));
  }

  /* ---------------- lista ---------------- */
  const caixaLista = $('[data-lista]');
  const fmtDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  function renderLista() {
    const q = filtro.busca.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const lista = doMes(ver.ano, ver.mes)
      .filter((l) => (!filtro.tipo || (filtro.tipo === 'entrada' ? l.valor > 0 : l.valor < 0))
        && (!filtro.cat || l.cat === filtro.cat)
        && (!q || `${l.desc} ${T.cat(l.cat).nome}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)))
      .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));

    const chip = $('[data-filtro-cat-limpar]');
    chip.hidden = !filtro.cat;
    if (filtro.cat) chip.textContent = `${T.cat(filtro.cat).nome}  ×`;

    if (!lista.length) {
      const vazio = document.createElement('div');
      vazio.className = 'lista__vazio';
      const algum = doMes(ver.ano, ver.mes).length > 0;
      vazio.textContent = algum ? 'Nada encontrado com esses filtros.' : 'Nenhum lançamento neste mês. Use o campo acima para começar.';
      if (algum) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'link'; b.textContent = 'Limpar filtros';
        b.addEventListener('click', limparFiltros);
        vazio.append(' ', b);
      }
      caixaLista.replaceChildren(vazio);
      return;
    }

    const grupos = new Map();
    lista.forEach((l) => { if (!grupos.has(l.data)) grupos.set(l.data, []); grupos.get(l.data).push(l); });
    const frag = document.createDocumentFragment();
    grupos.forEach((itens, data) => {
      const [a, m, d] = data.split('-').map(Number);
      const sec = document.createElement('section');
      sec.className = 'dia';
      const cab = document.createElement('h3');
      cab.className = 'dia__cab';
      const soma = itens.reduce((s, l) => s + l.valor, 0);
      cab.innerHTML = '<span></span><span class="dia__soma"></span>';
      cab.firstChild.textContent = cap(fmtDia.format(new Date(a, m - 1, d)));
      cab.lastChild.textContent = T.brl(soma);
      const ul = document.createElement('ul');
      itens.forEach((l) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `lanc${l.valor > 0 ? ' lanc--entrada' : ''}`;
        b.innerHTML = `${T.icone(l.cat)}<span class="lanc__desc"></span><span class="lanc__cat"></span><span class="lanc__valor"></span>`;
        $('.lanc__desc', b).textContent = l.desc;
        $('.lanc__cat', b).textContent = T.cat(l.cat).nome;
        $('.lanc__valor', b).textContent = `${l.valor > 0 ? '+' : '−'} ${T.brl(Math.abs(l.valor))}`;
        b.setAttribute('aria-label', `${l.desc}, ${T.cat(l.cat).nome}, ${l.valor > 0 ? 'entrada' : 'saída'} de ${T.brl(Math.abs(l.valor))}. Editar.`);
        b.addEventListener('click', () => abrirEdicao(l.id));
        li.append(b);
        ul.append(li);
      });
      sec.append(cab, ul);
      frag.append(sec);
    });
    caixaLista.replaceChildren(frag);
  }

  function limparFiltros() {
    filtro.tipo = ''; filtro.cat = ''; filtro.busca = '';
    $('#f-busca').value = '';
    $$('[data-filtro-tipo]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.filtroTipo === '')));
    renderCats(); renderLista();
  }

  /* ---------------- orçamentos ---------------- */
  function renderOrcs() {
    const gastos = new Map();
    doMes(ver.ano, ver.mes).filter((l) => l.valor < 0).forEach((l) => gastos.set(l.cat, (gastos.get(l.cat) || 0) - l.valor));
    const ritmo = ehMesAtual() ? hoje.getDate() / T.diasNoMes(ver.ano, ver.mes) : 1;
    const cats = T.CATEGORIAS.filter((c) => c.tipo === 'saida' && c.id !== 'outros');
    let estourados = 0; let acimaRitmo = 0;
    const ul = $('[data-orcs]');
    ul.replaceChildren(...cats.map((c) => {
      const limite = est.orcamentos[c.id] || 0;
      const gasto = gastos.get(c.id) || 0;
      const frac = limite ? gasto / limite : 0;
      if (limite && gasto > limite) estourados++;
      else if (limite && frac > ritmo + .05) acimaRitmo++;
      const li = document.createElement('li');
      li.className = `orc${limite && gasto > limite ? ' is-estourado' : ''}${!limite ? ' is-sem' : ''}`;
      li.innerHTML = `${T.icone(c.id)}<span class="orc__nome"></span><span class="orc__conta"></span>
        <span class="orc__barra" aria-hidden="true"><i></i><b class="orc__ritmo"></b></span>
        <span class="orc__resto"></span>
        <button type="button" class="orc__editar" aria-label=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z M14 6l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>`;
      $('.orc__nome', li).textContent = c.nome;
      $('.orc__conta', li).textContent = limite ? `${T.brl(gasto)} de ${T.brl(limite)}` : `${T.brl(gasto)} · sem limite`;
      $('.orc__barra i', li).style.width = `${Math.min(100, frac * 100)}%`;
      const r = $('.orc__ritmo', li);
      if (ehMesAtual() && limite) r.style.left = `${ritmo * 100}%`; else r.remove();
      $('.orc__resto', li).textContent = !limite ? '' : gasto > limite ? `passou ${T.brl(gasto - limite)}` : `sobram ${T.brl(limite - gasto)}`;
      const ed = $('.orc__editar', li);
      ed.setAttribute('aria-label', `Mudar o limite de ${c.nome}`);
      ed.addEventListener('click', () => editarLimite(li, c));
      return li;
    }));
    const partes = [];
    if (estourados) partes.push(`${estourados} ${estourados === 1 ? 'categoria passou' : 'categorias passaram'} do limite`);
    if (acimaRitmo) partes.push(`${acimaRitmo} acima do ritmo do mês`);
    $('[data-orc-sub]').textContent = partes.length ? cap(partes.join(', ')) + '.' : (ehMesAtual() ? 'Tudo dentro do ritmo do mês. O traço mostra onde você deveria estar hoje.' : 'Tudo dentro do limite.');
  }

  function editarLimite(li, c) {
    const conta = $('.orc__conta', li);
    const form = document.createElement('form');
    form.className = 'orc__form';
    form.innerHTML = '<label class="sr"></label><span aria-hidden="true">R$</span><input inputmode="decimal"><button type="submit">OK</button>';
    const input = $('input', form);
    const id = `lim-${c.id}`;
    input.id = id;
    $('label', form).htmlFor = id;
    $('label', form).textContent = `Limite de ${c.nome}`;
    input.value = est.orcamentos[c.id] ? (est.orcamentos[c.id] / 100).toFixed(2).replace('.', ',') : '';
    input.placeholder = 'sem limite';
    conta.replaceWith(form);
    input.focus();
    input.select();
    let feito = false;
    const fechar = (salvarValor) => {
      if (feito) return;
      feito = true;
      if (salvarValor) {
        const v = input.value.trim() ? T.lerValor(input.value) : 0;
        if (Number.isNaN(v) || v < 0) { feito = false; input.setAttribute('aria-invalid', 'true'); return; }
        est.orcamentos[c.id] = v;
        salvar();
      }
      renderOrcs();
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); fechar(true); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); fechar(false); } });
    input.addEventListener('blur', () => setTimeout(() => fechar(true), 120));
  }

  /* ---------------- seis meses ---------------- */
  const caixaMeses = $('[data-grafico-meses]');
  function renderMeses() {
    const meses = [];
    for (let k = 5; k >= 0; k--) {
      const r = mesRelativo(-k);
      const t = totais(doMes(r.ano, r.mes));
      meses.push({ ...r, entradas: t.entradas, saidas: t.saidas, atual: k === 0, rotulo: MES_CURTO[r.mes], nomeLongo: `${cap(MESES[r.mes])} de ${r.ano}` });
    }
    T.graficoMeses(caixaMeses, meses, (m) => irPara(m.ano, m.mes));
  }

  /* ---------------- sugestões de descrição ---------------- */
  const memoria = new Map(); // descrição → categoria mais recente
  function renderSugestoes() {
    const cont = new Map();
    memoria.clear();
    [...est.lancamentos].sort((a, b) => (a.data < b.data ? -1 : 1)).forEach((l) => {
      cont.set(l.desc, (cont.get(l.desc) || 0) + 1);
      memoria.set(l.desc.toLowerCase(), l.cat);
    });
    const top = [...cont.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([d]) => d);
    $('#sugestoes').replaceChildren(...top.map((d) => { const o = document.createElement('option'); o.value = d; return o; }));
  }

  /* ---------------- navegação de mês ---------------- */
  function irPara(ano, mes) {
    ver.ano = ano; ver.mes = mes;
    filtro.cat = '';
    ajustarDataRapida();
    render();
  }
  $$('[data-mes]').forEach((b) => b.addEventListener('click', () => { const r = mesRelativo(Number(b.dataset.mes)); irPara(r.ano, r.mes); }));
  $('[data-hoje]').addEventListener('click', () => irPara(hoje.getFullYear(), hoje.getMonth()));

  /* ---------------- lançamento rápido ---------------- */
  const fRapido = $('[data-rapido]');
  const rDesc = $('#r-desc');
  const rValor = $('#r-valor');
  const rCat = $('#r-cat');
  const rData = $('#r-data');
  const rErro = $('[data-rapido-erro]');

  function opcoesCategoria(select, tipo, atual) {
    select.replaceChildren(...T.CATEGORIAS.filter((c) => c.tipo === tipo).map((c) => {
      const o = document.createElement('option');
      o.value = c.id; o.textContent = c.nome;
      return o;
    }));
    if (atual && T.cat(atual).tipo === tipo) select.value = atual;
  }
  function trocarTipo(grupo, tipo, select) {
    $$('[data-tipo]', grupo).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.tipo === tipo)));
    opcoesCategoria(select, tipo, select.value);
  }
  function ajustarDataRapida() {
    const dia = Math.min(hoje.getDate(), T.diasNoMes(ver.ano, ver.mes));
    rData.value = ehMesAtual() ? T.iso(hoje) : T.iso(new Date(ver.ano, ver.mes, dia));
  }

  const grupoTipoRapido = $('.tipo', fRapido);
  $$('[data-tipo]', grupoTipoRapido).forEach((b) => b.addEventListener('click', () => {
    tipoRapido = b.dataset.tipo;
    trocarTipo(grupoTipoRapido, tipoRapido, rCat);
  }));
  rDesc.addEventListener('change', () => {
    const cat = memoria.get(rDesc.value.trim().toLowerCase());
    if (!cat) return;
    const tipo = T.cat(cat).tipo;
    if (tipo !== tipoRapido) { tipoRapido = tipo; trocarTipo(grupoTipoRapido, tipo, rCat); }
    rCat.value = cat;
  });

  fRapido.addEventListener('submit', (e) => {
    e.preventDefault();
    const desc = rDesc.value.trim();
    const v = T.lerValor(rValor.value);
    rErro.textContent = '';
    [rDesc, rValor, rData].forEach((i) => i.removeAttribute('aria-invalid'));
    if (!desc) { rErro.textContent = 'Escreva o que foi, por exemplo “mercado”.'; rDesc.setAttribute('aria-invalid', 'true'); rDesc.focus(); return; }
    if (Number.isNaN(v) || v <= 0) { rErro.textContent = 'Valor inválido. Use números, por exemplo 12,50.'; rValor.setAttribute('aria-invalid', 'true'); rValor.focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rData.value)) { rErro.textContent = 'Escolha a data.'; rData.setAttribute('aria-invalid', 'true'); rData.focus(); return; }
    const l = { id: T.novoId(), data: rData.value, desc, cat: rCat.value, valor: tipoRapido === 'entrada' ? v : -v };
    est.lancamentos.push(l);
    salvar();
    render();
    rDesc.value = ''; rValor.value = '';
    rDesc.focus();
    const [a, m] = l.data.split('-').map(Number);
    const outroMes = a !== ver.ano || m - 1 !== ver.mes;
    aviso(`Lançado: ${desc}, ${T.brl(v)}${outroMes ? ` em ${MESES[m - 1]} de ${a}` : ''}.`, () => {
      est.lancamentos = est.lancamentos.filter((x) => x.id !== l.id);
      salvar(); render();
    });
  });

  /* ---------------- filtros ---------------- */
  $$('[data-filtro-tipo]').forEach((b) => b.addEventListener('click', () => {
    filtro.tipo = b.dataset.filtroTipo;
    $$('[data-filtro-tipo]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    renderLista();
  }));
  let atrasoBusca;
  $('#f-busca').addEventListener('input', (e) => { clearTimeout(atrasoBusca); atrasoBusca = setTimeout(() => { filtro.busca = e.target.value.trim(); renderLista(); }, 120); });
  $('[data-filtro-cat-limpar]').addEventListener('click', () => { filtro.cat = ''; renderCats(); renderLista(); });

  /* ---------------- edição ---------------- */
  const dlg = $('[data-editar]');
  const fEd = $('[data-form-editar]');
  const ed = (k) => $(`[data-ed="${k}"]`, dlg);
  const grupoTipoEd = $('.tipo', dlg);
  let editando = null;
  let tipoEd = 'saida';
  $$('[data-tipo]', grupoTipoEd).forEach((b) => b.addEventListener('click', () => { tipoEd = b.dataset.tipo; trocarTipo(grupoTipoEd, tipoEd, ed('cat')); }));

  function abrirEdicao(id) {
    const l = est.lancamentos.find((x) => x.id === id);
    if (!l) return;
    editando = l;
    tipoEd = l.valor > 0 ? 'entrada' : 'saida';
    opcoesCategoria(ed('cat'), tipoEd, l.cat);
    trocarTipo(grupoTipoEd, tipoEd, ed('cat'));
    ed('cat').value = l.cat;
    ed('desc').value = l.desc;
    ed('valor').value = (Math.abs(l.valor) / 100).toFixed(2).replace('.', ',');
    ed('data').value = l.data;
    $('[data-ed-erro]').textContent = '';
    dlg.showModal();
    ed('desc').focus();
  }
  fEd.addEventListener('submit', (e) => {
    e.preventDefault();
    const desc = ed('desc').value.trim();
    const v = T.lerValor(ed('valor').value);
    const erro = $('[data-ed-erro]');
    if (!desc) { erro.textContent = 'A descrição não pode ficar vazia.'; ed('desc').focus(); return; }
    if (Number.isNaN(v) || v <= 0) { erro.textContent = 'Valor inválido. Use números, por exemplo 12,50.'; ed('valor').focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ed('data').value)) { erro.textContent = 'Escolha a data.'; ed('data').focus(); return; }
    Object.assign(editando, { desc, valor: tipoEd === 'entrada' ? v : -v, cat: ed('cat').value, data: ed('data').value });
    salvar();
    dlg.close();
    render();
    aviso('Lançamento atualizado.');
  });
  $('[data-ed-cancelar]').addEventListener('click', () => dlg.close());
  $('[data-ed-apagar]').addEventListener('click', () => {
    const l = editando;
    const pos = est.lancamentos.indexOf(l);
    est.lancamentos.splice(pos, 1);
    salvar();
    dlg.close();
    render();
    aviso(`Apagado: ${l.desc}.`, () => { est.lancamentos.splice(pos, 0, l); salvar(); render(); });
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  /* ---------------- confirmação ---------------- */
  const dlgCf = $('[data-confirmar]');
  function confirmar(titulo, texto, rotuloSim) {
    $('[data-cf-titulo]').textContent = titulo;
    $('[data-cf-texto]').textContent = texto;
    $('[data-cf-sim]').textContent = rotuloSim;
    dlgCf.returnValue = '';
    dlgCf.showModal();
    return new Promise((ok) => dlgCf.addEventListener('close', () => ok(dlgCf.returnValue === 'sim'), { once: true }));
  }

  /* ---------------- aviso com desfazer ---------------- */
  const caixaAviso = $('[data-aviso]');
  const btnDesfazer = $('[data-aviso-desfazer]');
  let timerAviso; let desfazerAtual = null;
  function aviso(texto, desfazer) {
    $('[data-aviso-texto]').textContent = texto;
    desfazerAtual = desfazer || null;
    btnDesfazer.hidden = !desfazer;
    caixaAviso.hidden = false;
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => { caixaAviso.hidden = true; desfazerAtual = null; }, desfazer ? 6000 : 3500);
  }
  btnDesfazer.addEventListener('click', () => {
    if (desfazerAtual) desfazerAtual();
    desfazerAtual = null;
    caixaAviso.hidden = true;
  });

  /* ---------------- menu ---------------- */
  const btnMenu = $('[data-menu]');
  const menu = $('#menu-opcoes');
  const abrirMenu = (sim) => {
    menu.hidden = !sim;
    btnMenu.setAttribute('aria-expanded', String(sim));
    if (sim) $('button', menu).focus();
  };
  btnMenu.addEventListener('click', () => abrirMenu(menu.hidden));
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('.menu-mais')) abrirMenu(false); });
  menu.addEventListener('keydown', (e) => {
    const itens = $$('button', menu);
    const i = itens.indexOf(document.activeElement);
    if (e.key === 'Escape') { abrirMenu(false); btnMenu.focus(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); itens[(i + 1) % itens.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); itens[(i - 1 + itens.length) % itens.length].focus(); }
  });

  function baixar(nome, texto) {
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const arquivo = $('[data-arquivo]');
  arquivo.addEventListener('change', async () => {
    const f = arquivo.files[0];
    arquivo.value = '';
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { aviso('Arquivo grande demais. O limite é 2 MB.'); return; }
    const { lancamentos, ignoradas } = T.deCsv(await f.text());
    if (!lancamentos.length) { aviso(`Nenhum lançamento reconhecido no arquivo${ignoradas ? ` (${ignoradas} linhas ignoradas)` : ''}.`); return; }
    const chave = (l) => `${l.data}|${l.desc}|${l.valor}`;
    const existentes = new Set(est.lancamentos.map(chave));
    const novos = lancamentos.filter((l) => !existentes.has(chave(l)));
    const ok = await confirmar('Importar lançamentos?', `${novos.length} novos lançamentos encontrados${lancamentos.length - novos.length ? `, ${lancamentos.length - novos.length} já existiam` : ''}${ignoradas ? ` e ${ignoradas} linhas não reconhecidas` : ''}.`, 'Importar');
    if (!ok) return;
    est.lancamentos.push(...novos);
    salvar(); render();
    aviso(`${novos.length} lançamentos importados.`);
  });

  const ACOES = {
    exportar: () => baixar(`trocado-${T.chaveMes(ver.ano, ver.mes)}.csv`, T.paraCsv(doMes(ver.ano, ver.mes).sort((a, b) => (a.data < b.data ? -1 : 1)))),
    'exportar-tudo': () => baixar('trocado-tudo.csv', T.paraCsv([...est.lancamentos].sort((a, b) => (a.data < b.data ? -1 : 1)))),
    importar: () => arquivo.click(),
    tema: () => {
      const escuroAgora = document.documentElement.dataset.theme
        ? document.documentElement.dataset.theme === 'dark'
        : matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.dataset.theme = escuroAgora ? 'light' : 'dark';
      try { localStorage.setItem('trocado:tema', escuroAgora ? 'claro' : 'escuro'); } catch { /* ok */ }
      renderLinha(); renderMeses();
    },
    exemplo: async () => {
      if (!(await confirmar('Restaurar dados de exemplo?', 'Os lançamentos atuais serão trocados pelos de exemplo.', 'Restaurar'))) return;
      est.lancamentos = T.gerarExemplo(new Date()); est.exemplo = true; salvar(); render();
    },
    zerar: async () => {
      if (!(await confirmar('Apagar todos os lançamentos?', `São ${est.lancamentos.length} lançamentos. Os orçamentos continuam. Se quiser guardar, exporte o CSV antes.`, 'Apagar tudo'))) return;
      est.lancamentos = []; est.exemplo = false; salvar(); render();
      aviso('Tudo apagado. Comece lançando um gasto acima.');
    },
  };
  ACOES['zerar-exemplo'] = ACOES.zerar;
  $$('[data-acao]').forEach((b) => b.addEventListener('click', () => { abrirMenu(false); ACOES[b.dataset.acao](); }));

  /* ---------------- atalhos ---------------- */
  $('[data-novo]').addEventListener('click', () => { rDesc.scrollIntoView({ block: 'center', behavior: 'smooth' }); rDesc.focus({ preventScroll: true }); });
  document.addEventListener('keydown', (e) => {
    const digitando = e.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]');
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      const r = mesRelativo(e.key === 'ArrowLeft' ? -1 : 1);
      irPara(r.ano, r.mes);
      return;
    }
    if (digitando || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); $('[data-novo]').click(); }
    if (e.key === '/') { e.preventDefault(); $('#f-busca').focus(); }
  });

  /* ---------------- redesenho no resize ---------------- */
  let larguraAnterior = 0; let rafResize;
  new ResizeObserver(() => {
    cancelAnimationFrame(rafResize);
    rafResize = requestAnimationFrame(() => {
      const w = caixaLinha.clientWidth;
      if (Math.abs(w - larguraAnterior) < 4) return;
      larguraAnterior = w;
      renderLinha(); renderMeses();
    });
  }).observe(document.body);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { renderLinha(); renderMeses(); });

  /* ---------------- início ---------------- */
  opcoesCategoria(rCat, 'saida');
  ajustarDataRapida();
  if (est.exemplo) salvar();
  render();
})();
