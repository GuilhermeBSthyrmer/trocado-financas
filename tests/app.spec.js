import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.use({ reducedMotion: 'reduce' });

function vigiarErros(page) {
  const erros = [];
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  page.on('pageerror', (e) => erros.push(e.message));
  return erros;
}

/** Lança um gasto pelo formulário rápido. */
async function lancar(page, desc, valor, { tipo = 'Saída', cat } = {}) {
  const form = page.locator('[data-rapido]');
  await form.getByRole('radio', { name: tipo }).click();
  await page.locator('#r-desc').fill(desc);
  if (cat) await page.locator('#r-cat').selectOption(cat);
  await page.locator('#r-valor').fill(valor);
  await form.getByRole('button', { name: 'Adicionar' }).click();
}

const lista = (page) => page.locator('[data-lista]');

test.describe('Trocado', () => {
  test('abre com dados de exemplo, sem erros e sem rolagem lateral', async ({ page }) => {
    const erros = vigiarErros(page);
    await page.goto('/');
    await expect(page.locator('[data-faixa-exemplo]')).toBeVisible();
    await expect(page.locator('[data-r="entradas"]')).toContainText('R$');
    await expect(page.locator('[data-grafico-linha] svg')).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
    expect(erros).toEqual([]);
  });

  test('lança, desfaz e lança de novo, e o lançamento sobrevive ao recarregar', async ({ page }) => {
    await page.goto('/');
    await lancar(page, 'Teste de feira', '12,34');
    await expect(lista(page)).toContainText('Teste de feira');
    await expect(page.locator('[data-aviso-texto]')).toHaveText('Lançado: Teste de feira, R$ 12,34.');

    await page.getByRole('button', { name: 'Desfazer' }).click();
    await expect(lista(page)).not.toContainText('Teste de feira');

    await lancar(page, 'Pão de queijo', '7,50');
    await page.reload();
    await expect(lista(page)).toContainText('Pão de queijo');
  });

  test('recusa valor inválido com mensagem que explica', async ({ page }) => {
    await page.goto('/');
    await lancar(page, 'Algo', 'doze reais');
    await expect(page.locator('[data-rapido-erro]')).toContainText('Valor inválido');
    await expect(page.locator('#r-valor')).toHaveAttribute('aria-invalid', 'true');
  });

  test('soma em centavos sem erro de ponto flutuante', async ({ page }) => {
    await page.goto('/');
    page.on('dialog', (d) => d.accept());
    // Começa do zero para conferir os totais com números conhecidos.
    await page.getByRole('button', { name: 'Começar do zero' }).click();
    await page.locator('[data-confirmar]').getByRole('button', { name: 'Apagar tudo' }).click();
    await lancar(page, 'Salário', '1.000,10', { tipo: 'Entrada' });
    await lancar(page, 'Café', '0,10');
    await lancar(page, 'Ônibus', '0,20');
    await expect(page.locator('[data-r="saidas"]')).toHaveText('R$ 0,30');
    await expect(page.locator('[data-r="saldo"]')).toHaveText('R$ 999,80');
  });

  test('edita um lançamento pelo diálogo', async ({ page }) => {
    await page.goto('/');
    await lancar(page, 'Livro usado', '30');
    await lista(page).getByRole('button', { name: /Livro usado/ }).click();
    const dialogo = page.locator('[data-editar]');
    await expect(dialogo).toBeVisible();
    await dialogo.locator('[data-ed="valor"]').fill('45,90');
    await dialogo.getByRole('button', { name: 'Salvar' }).click();
    await expect(lista(page).getByRole('button', { name: /Livro usado/ })).toContainText('R$ 45,90');
  });

  test('orçamento estourado fica marcado', async ({ page }) => {
    await page.goto('/');
    await lancar(page, 'Mercado grande', '50', { cat: 'mercado' });
    const linha = page.locator('.orc', { hasText: 'Mercado' });
    await linha.getByRole('button', { name: 'Mudar o limite de Mercado' }).click();
    const campo = linha.getByRole('textbox', { name: 'Limite de Mercado' });
    await campo.fill('10');
    await campo.press('Enter');
    await expect(page.locator('.orc', { hasText: 'Mercado' })).toHaveClass(/is-estourado/);
    await expect(page.locator('.orc', { hasText: 'Mercado' }).locator('.orc__resto')).toContainText('passou');
  });

  test('navega entre meses e volta para hoje', async ({ page }) => {
    await page.goto('/');
    const nome = page.locator('[data-mes-nome]');
    const atual = await nome.textContent();
    await page.getByRole('button', { name: 'Mês anterior' }).click();
    await expect(nome).not.toHaveText(atual);
    await page.getByRole('button', { name: 'Hoje' }).click();
    await expect(nome).toHaveText(atual);
  });

  test('exporta o mês em CSV no formato brasileiro', async ({ page }) => {
    await page.goto('/');
    await lancar(page, 'Pastel; com caldo', '9,50', { cat: 'mercado' });
    await page.getByRole('button', { name: 'Mais opções' }).click();
    const [arquivo] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: 'Exportar CSV do mês' }).click(),
    ]);
    expect(arquivo.suggestedFilename()).toMatch(/^trocado-\d{4}-\d{2}\.csv$/);
    const texto = await readFile(await arquivo.path(), 'utf8');
    expect(texto).toContain('data;descricao;categoria;tipo;valor');
    // Campo com ponto e vírgula vai entre aspas.
    expect(texto).toContain('"Pastel; com caldo";Mercado;saida;9,50');
  });

  test('alterna o tema claro e escuro', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Mais opções' }).click();
    await page.getByRole('menuitem', { name: /tema/ }).click();
    const tema = await page.evaluate(() => document.documentElement.dataset.theme);
    expect(['light', 'dark']).toContain(tema);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', tema);
  });
});
