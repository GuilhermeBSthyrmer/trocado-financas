/* Trocado — gráficos em SVG, desenhados à mão (sem biblioteca).
 * Cores vêm do CSS por classe, então os gráficos seguem o tema claro/escuro.
 */
window.TROCADO = window.TROCADO || {};

(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const compacto = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 });
  const curto = (c) => compacto.format(c / 100);

  function el(nome, attrs = {}, pai) {
    const e = document.createElementNS(NS, nome);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (pai) pai.append(e);
    return e;
  }

  /** Ticks "redondos" entre min e max. */
  function ticks(min, max, n = 4) {
    const span = max - min || 1;
    const passoBruto = span / n;
    const mag = 10 ** Math.floor(Math.log10(passoBruto));
    const passo = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => span / p <= n) || 10 * mag;
    const ini = Math.floor(min / passo) * passo;
    const fim = Math.ceil(max / passo) * passo;
    const out = [];
    for (let v = ini; v <= fim + passo / 2; v += passo) out.push(Math.round(v));
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Linha: saldo acumulado dia a dia                                    */
  /* ------------------------------------------------------------------ */
  TROCADO.graficoLinha = function graficoLinha(caixa, { pontos, dias, rotuloDia }) {
    caixa.replaceChildren();
    const W = Math.max(280, caixa.clientWidth);
    const H = Math.round(Math.min(300, Math.max(200, W * .42)));
    const m = { t: 16, r: 18, b: 28, l: 64 };
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'g g--linha', role: 'img' }, caixa);
    if (!pontos.length) {
      const t = el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', class: 'g__vazio' }, svg);
      t.textContent = 'Sem lançamentos neste mês.';
      svg.setAttribute('aria-label', 'Sem lançamentos neste mês.');
      return;
    }
    const vals = pontos.map((p) => p.valor);
    const yt = ticks(Math.min(0, ...vals), Math.max(0, ...vals));
    const yMin = yt[0]; const yMax = yt[yt.length - 1];
    const x = (d) => m.l + ((d - 1) / Math.max(1, dias - 1)) * (W - m.l - m.r);
    const y = (v) => m.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - m.t - m.b);

    // grade
    yt.forEach((v) => {
      el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: v === 0 ? 'g__zero' : 'g__grade' }, svg);
      const t = el('text', { x: m.l - 10, y: y(v) + 4, 'text-anchor': 'end', class: 'g__eixo' }, svg);
      t.textContent = curto(v);
    });
    [1, 8, 15, 22, dias].filter((d, i, a) => a.indexOf(d) === i && (d === dias || dias - d > 3)).forEach((d) => {
      const t = el('text', { x: x(d), y: H - 8, 'text-anchor': d === 1 ? 'start' : d === dias ? 'end' : 'middle', class: 'g__eixo' }, svg);
      t.textContent = d;
    });

    // área e linha (degraus suaves: o saldo muda no dia do lançamento)
    let d = '';
    pontos.forEach((p, i) => { d += `${i ? 'L' : 'M'}${x(p.dia).toFixed(1)} ${y(p.valor).toFixed(1)}`; });
    const ultimo = pontos[pontos.length - 1];
    const area = `${d} L${x(ultimo.dia).toFixed(1)} ${y(0).toFixed(1)} L${x(pontos[0].dia).toFixed(1)} ${y(0).toFixed(1)} Z`;
    const defs = el('defs', {}, svg);
    const clipAcima = el('clipPath', { id: 'acima' }, defs);
    el('rect', { x: 0, y: 0, width: W, height: y(0) }, clipAcima);
    const clipAbaixo = el('clipPath', { id: 'abaixo' }, defs);
    el('rect', { x: 0, y: y(0), width: W, height: H }, clipAbaixo);
    el('path', { d: area, class: 'g__area', 'clip-path': 'url(#acima)' }, svg);
    el('path', { d: area, class: 'g__area g__area--neg', 'clip-path': 'url(#abaixo)' }, svg);
    const linha = el('path', { d, class: 'g__linha', pathLength: 1 }, svg);
    linha.style.setProperty('--comp', '1');
    el('circle', { cx: x(ultimo.dia), cy: y(ultimo.valor), r: 4.5, class: 'g__ponto' }, svg);

    // interação
    const regua = el('line', { y1: m.t, y2: H - m.b, class: 'g__regua', opacity: 0 }, svg);
    const marca = el('circle', { r: 5, class: 'g__marca', opacity: 0 }, svg);
    const dica = document.createElement('div');
    dica.className = 'g__dica';
    dica.hidden = true;
    caixa.append(dica);
    const porDia = new Map(pontos.map((p) => [p.dia, p]));
    const mover = (ev) => {
      const r = svg.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * W;
      const dia = Math.max(pontos[0].dia, Math.min(ultimo.dia, Math.round(1 + ((px - m.l) / (W - m.l - m.r)) * (dias - 1))));
      const p = porDia.get(dia) || pontos.filter((q) => q.dia <= dia).pop();
      if (!p) return;
      regua.setAttribute('x1', x(dia)); regua.setAttribute('x2', x(dia)); regua.setAttribute('opacity', 1);
      marca.setAttribute('cx', x(dia)); marca.setAttribute('cy', y(p.valor)); marca.setAttribute('opacity', 1);
      dica.hidden = false;
      dica.textContent = `${rotuloDia(dia)}: ${TROCADO.brl(p.valor)}`;
      const pct = (x(dia) / W) * 100;
      dica.style.left = `${pct}%`;
      dica.style.top = `${(y(p.valor) / H) * 100}%`;
      dica.classList.toggle('g__dica--esq', pct > 70);
    };
    svg.addEventListener('pointermove', mover);
    svg.addEventListener('pointerdown', mover);
    svg.addEventListener('pointerleave', () => { regua.setAttribute('opacity', 0); marca.setAttribute('opacity', 0); dica.hidden = true; });

    const min = pontos.reduce((a, b) => (b.valor < a.valor ? b : a));
    svg.setAttribute('aria-label', `Saldo acumulado do mês. Termina em ${TROCADO.brl(ultimo.valor)} no dia ${ultimo.dia}. O ponto mais baixo foi ${TROCADO.brl(min.valor)} no dia ${min.dia}.`);
  };

  /* ------------------------------------------------------------------ */
  /* Barras: entradas x saídas por mês                                   */
  /* ------------------------------------------------------------------ */
  TROCADO.graficoMeses = function graficoMeses(caixa, meses, aoEscolher) {
    caixa.replaceChildren();
    const W = Math.max(280, caixa.clientWidth);
    const H = 220;
    const m = { t: 12, r: 8, b: 30, l: 56 };
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'g g--meses', role: 'group' }, caixa);
    const max = Math.max(1, ...meses.flatMap((x) => [x.entradas, x.saidas]));
    const yt = ticks(0, max, 3);
    const yMax = yt[yt.length - 1];
    const y = (v) => m.t + (1 - v / yMax) * (H - m.t - m.b);
    yt.forEach((v) => {
      el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: v === 0 ? 'g__zero' : 'g__grade' }, svg);
      const t = el('text', { x: m.l - 10, y: y(v) + 4, 'text-anchor': 'end', class: 'g__eixo' }, svg);
      t.textContent = curto(v);
    });
    const faixa = (W - m.l - m.r) / meses.length;
    const larg = Math.min(26, faixa * .26);
    meses.forEach((mes, i) => {
      const cx = m.l + faixa * i + faixa / 2;
      const g = el('g', { class: `g__mes${mes.atual ? ' is-atual' : ''}`, tabindex: 0, role: 'button', 'aria-label': `${mes.nomeLongo}: entrou ${TROCADO.brl(mes.entradas)}, saiu ${TROCADO.brl(mes.saidas)}. Abrir este mês.` }, svg);
      el('rect', { x: cx - faixa / 2 + 2, y: m.t, width: faixa - 4, height: H - m.t - m.b + 22, class: 'g__fundo-mes', rx: 6 }, g);
      el('rect', { x: cx - larg - 2, y: y(mes.entradas), width: larg, height: Math.max(0, y(0) - y(mes.entradas)), class: 'g__barra g__barra--entrada', rx: 3 }, g);
      el('rect', { x: cx + 2, y: y(mes.saidas), width: larg, height: Math.max(0, y(0) - y(mes.saidas)), class: 'g__barra g__barra--saida', rx: 3 }, g);
      const t = el('text', { x: cx, y: H - 9, 'text-anchor': 'middle', class: 'g__eixo g__eixo--mes' }, g);
      t.textContent = mes.rotulo;
      const titulo = el('title', {}, g);
      titulo.textContent = `${mes.nomeLongo}\nEntrou ${TROCADO.brl(mes.entradas)}\nSaiu ${TROCADO.brl(mes.saidas)}`;
      g.addEventListener('click', () => aoEscolher(mes));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoEscolher(mes); } });
    });
    svg.setAttribute('aria-label', 'Entradas e saídas dos últimos seis meses.');
  };
})();
