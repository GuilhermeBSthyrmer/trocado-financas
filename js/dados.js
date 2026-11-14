/* Trocado — categorias, armazenamento e dados de exemplo.
 * Valores sempre em centavos (inteiros): R$ 12,34 é guardado como 1234,
 * para soma de dinheiro não sofrer com ponto flutuante.
 */
window.TROCADO = window.TROCADO || {};

(() => {
  'use strict';

  const I = {
    moradia: '<path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5z"/>',
    mercado: '<path d="M3 4h2.2l2.3 10.6a1.2 1.2 0 0 0 1.2.9h8.6a1.2 1.2 0 0 0 1.2-.9L20 8H6.3"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="16.5" cy="19.5" r="1.3"/>',
    transporte: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 17v3M16 17v3"/><circle cx="8.5" cy="14" r=".6"/><circle cx="15.5" cy="14" r=".6"/>',
    restaurantes: '<path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.2 1.6-3 4.4-3 7.5 0 1.7.9 2.5 3 2.5"/>',
    contas: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
    assinaturas: '<path d="M17 3l3 3-3 3M4 11V9.5A3.5 3.5 0 0 1 7.5 6H20M7 21l-3-3 3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4"/>',
    saude: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/><path d="M8 12h2l1.2-2 1.6 4 1.2-2h2"/>',
    lazer: '<path d="M3.5 7.5h17v3a2 2 0 0 0 0 4v3h-17v-3a2 2 0 0 0 0-4z"/><path d="M14.5 7.5v10" stroke-dasharray="1.5 2"/>',
    educacao: '<path d="M4 18.5V5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H20"/><path d="M8 7.5h7"/>',
    outros: '<circle cx="12" cy="12" r="8.5"/><circle cx="8.5" cy="12" r=".7"/><circle cx="12" cy="12" r=".7"/><circle cx="15.5" cy="12" r=".7"/>',
    salario: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18"/>',
    freela: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19M10 9l-2 1.5 2 1.5M14 9l2 1.5-2 1.5"/>',
    rendimentos: '<path d="M4 17l5.5-5.5 4 4L20 9"/><path d="M15 9h5v5"/>',
  };

  TROCADO.CATEGORIAS = [
    { id: 'moradia', nome: 'Moradia', tipo: 'saida' },
    { id: 'mercado', nome: 'Mercado', tipo: 'saida' },
    { id: 'transporte', nome: 'Transporte', tipo: 'saida' },
    { id: 'restaurantes', nome: 'Restaurantes', tipo: 'saida' },
    { id: 'contas', nome: 'Contas da casa', tipo: 'saida' },
    { id: 'assinaturas', nome: 'Assinaturas', tipo: 'saida' },
    { id: 'saude', nome: 'Saúde', tipo: 'saida' },
    { id: 'lazer', nome: 'Lazer', tipo: 'saida' },
    { id: 'educacao', nome: 'Educação', tipo: 'saida' },
    { id: 'outros', nome: 'Outros', tipo: 'saida' },
    { id: 'salario', nome: 'Salário', tipo: 'entrada' },
    { id: 'freela', nome: 'Freelas', tipo: 'entrada' },
    { id: 'rendimentos', nome: 'Rendimentos', tipo: 'entrada' },
    { id: 'outros-entrada', nome: 'Outras entradas', tipo: 'entrada', icone: 'outros' },
  ];
  TROCADO.cat = (id) => TROCADO.CATEGORIAS.find((c) => c.id === id) || TROCADO.CATEGORIAS.find((c) => c.id === 'outros');
  TROCADO.icone = (id) => {
    const c = TROCADO.cat(id);
    return `<svg viewBox="0 0 24 24" aria-hidden="true" class="ico">${I[c.icone || c.id] || I.outros}</svg>`;
  };

  /* ---------------- datas ---------------- */
  const pad = (n) => String(n).padStart(2, '0');
  TROCADO.iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  TROCADO.chaveMes = (ano, mes) => `${ano}-${pad(mes + 1)}`;
  TROCADO.diasNoMes = (ano, mes) => new Date(ano, mes + 1, 0).getDate();

  /* ---------------- dinheiro ---------------- */
  const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  TROCADO.brl = (centavos) => fmt.format(centavos / 100);
  /** "1.234,56", "1234.56", "12,5", "R$ 30" → centavos. Devolve NaN se não der. */
  TROCADO.lerValor = (texto) => {
    let t = String(texto).replace(/[R$\s]/g, '');
    if (!t) return NaN;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, '');
    if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return NaN;
    return Math.round(Number(t) * 100);
  };

  /* ---------------- armazenamento ---------------- */
  const CHAVE = 'trocado:v1';
  TROCADO.ORCAMENTO_PADRAO = { moradia: 230000, mercado: 140000, transporte: 45000, restaurantes: 50000, contas: 45000, assinaturas: 20000, saude: 25000, lazer: 30000, educacao: 15000 };

  TROCADO.novoId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`);

  TROCADO.carregar = () => {
    try {
      const j = JSON.parse(localStorage.getItem(CHAVE));
      if (j && Array.isArray(j.lancamentos)) {
        const validos = j.lancamentos.filter((l) => l && typeof l.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(l.data)
          && Number.isInteger(l.valor) && typeof l.desc === 'string' && typeof l.cat === 'string');
        return { lancamentos: validos, orcamentos: { ...TROCADO.ORCAMENTO_PADRAO, ...(j.orcamentos || {}) }, exemplo: !!j.exemplo };
      }
    } catch { /* corrompido ou indisponível: recomeça com exemplo */ }
    return { lancamentos: TROCADO.gerarExemplo(new Date()), orcamentos: { ...TROCADO.ORCAMENTO_PADRAO }, exemplo: true };
  };
  TROCADO.salvar = (estado) => {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); return true; } catch { return false; }
  };

  /* ---------------- dados de exemplo ---------------- */
  function prng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  TROCADO.gerarExemplo = (hoje) => {
    const lista = [];
    const r = prng(20261114);
    const entre = (a, b) => Math.round((a + r() * (b - a)) * 100);
    const escolha = (arr) => arr[Math.floor(r() * arr.length)];
    for (let k = 5; k >= 0; k--) {
      const ref = new Date(hoje.getFullYear(), hoje.getMonth() - k, 1);
      const ano = ref.getFullYear(); const mes = ref.getMonth();
      const dias = TROCADO.diasNoMes(ano, mes);
      const limite = k === 0 ? hoje.getDate() : dias;
      const add = (dia, desc, cat, valor) => {
        if (dia > limite || dia < 1) return;
        lista.push({ id: TROCADO.novoId(), data: TROCADO.iso(new Date(ano, mes, dia)), desc, cat, valor });
      };
      const algumDia = () => 1 + Math.floor(r() * dias);

      add(5, 'Salário', 'salario', 620000);
      if (r() < .7) add(algumDia(), escolha(['Projeto de site', 'Ajuste em loja virtual', 'Landing page', 'Manutenção mensal']), 'freela', entre(400, 1600));
      add(28, 'Rendimento da reserva', 'rendimentos', entre(38, 62));

      add(10, 'Aluguel', 'moradia', 185000);
      add(10, 'Condomínio', 'moradia', 42000);
      add(15, 'Conta de luz', 'contas', entre(138, 226));
      add(12, 'Internet', 'contas', 10990);
      add(18, 'Plano de celular', 'contas', 5990);
      add(3, 'Streaming de vídeo', 'assinaturas', 3990);
      add(7, 'Streaming de música', 'assinaturas', 2190);
      add(1, 'Academia', 'saude', 11990);
      add(20, 'Curso online', 'educacao', 8900);

      const nMercado = 6 + Math.floor(r() * 4);
      for (let i = 0; i < nMercado; i++) add(algumDia(), escolha(['Mercado', 'Mercado', 'Feira de sábado', 'Padaria', 'Açougue', 'Hortifrúti']), 'mercado', entre(28, 340));
      const nTransp = 8 + Math.floor(r() * 6);
      for (let i = 0; i < nTransp; i++) add(algumDia(), escolha(['Metrô', 'Ônibus', 'Corrida de app', 'Corrida de app', 'Combustível']), 'transporte', entre(4.4, 64));
      const nRest = 5 + Math.floor(r() * 5);
      for (let i = 0; i < nRest; i++) add(algumDia(), escolha(['Almoço', 'Almoço', 'Pizzaria', 'Café', 'Lanche', 'Japonês']), 'restaurantes', entre(18, 138));
      const nLazer = 2 + Math.floor(r() * 3);
      for (let i = 0; i < nLazer; i++) add(algumDia(), escolha(['Cinema', 'Show', 'Livro', 'Bar com amigos', 'Jogo']), 'lazer', entre(28, 190));
      if (r() < .8) add(algumDia(), 'Farmácia', 'saude', entre(22, 118));
      if (r() < .4) add(algumDia(), escolha(['Presente de aniversário', 'Conserto do celular', 'Corte de cabelo']), 'outros', entre(40, 220));
    }
    return lista.map((l) => ({ ...l, valor: TROCADO.cat(l.cat).tipo === 'entrada' ? Math.abs(l.valor) : -Math.abs(l.valor) }));
  };

  /* ---------------- CSV ---------------- */
  // Formato brasileiro: ponto e vírgula, data dd/mm/aaaa, valor com vírgula.
  const aspas = (s) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  TROCADO.paraCsv = (lancs) => {
    const linhas = ['data;descricao;categoria;tipo;valor'];
    lancs.forEach((l) => {
      const [a, m, d] = l.data.split('-');
      const v = (Math.abs(l.valor) / 100).toFixed(2).replace('.', ',');
      linhas.push([`${d}/${m}/${a}`, aspas(l.desc), aspas(TROCADO.cat(l.cat).nome), l.valor < 0 ? 'saida' : 'entrada', v].join(';'));
    });
    return '﻿' + linhas.join('\r\n');
  };

  function dividirLinha(linha) {
    const out = []; let atual = ''; let dentro = false;
    for (let i = 0; i < linha.length; i++) {
      const c = linha[i];
      if (dentro) {
        if (c === '"' && linha[i + 1] === '"') { atual += '"'; i++; } else if (c === '"') dentro = false; else atual += c;
      } else if (c === '"') dentro = true;
      else if (c === ';') { out.push(atual); atual = ''; } else atual += c;
    }
    out.push(atual);
    return out.map((s) => s.trim());
  }

  /** Devolve { lancamentos, ignoradas }. Aceita o mesmo formato que o exportado. */
  TROCADO.deCsv = (texto) => {
    const linhas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
    if (linhas.length && /data/i.test(linhas[0])) linhas.shift();
    const porNome = new Map(TROCADO.CATEGORIAS.map((c) => [c.nome.toLowerCase(), c.id]));
    const out = []; let ignoradas = 0;
    linhas.forEach((l) => {
      const [data, desc, cat, tipo, valor] = dividirLinha(l);
      const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(data || '');
      const v = TROCADO.lerValor(valor || '');
      if (!m || !desc || Number.isNaN(v) || !['entrada', 'saida'].includes(tipo)) { ignoradas++; return; }
      const catId = porNome.get((cat || '').toLowerCase()) || (tipo === 'entrada' ? 'outros-entrada' : 'outros');
      out.push({ id: TROCADO.novoId(), data: `${m[3]}-${m[2]}-${m[1]}`, desc: desc.slice(0, 60), cat: catId, valor: tipo === 'saida' ? -Math.abs(v) : Math.abs(v) });
    });
    return { lancamentos: out, ignoradas };
  };
})();
