/* Aplica o tema salvo antes da primeira pintura, para não piscar. */
(() => {
  try {
    const t = localStorage.getItem('trocado:tema');
    if (t === 'claro' || t === 'escuro') document.documentElement.dataset.theme = t === 'claro' ? 'light' : 'dark';
  } catch { /* sem armazenamento: segue o sistema */ }
})();
