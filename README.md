# Trocado · personal finance tracker

A single-page expense tracker: log income and expenses in seconds, see where the money went, keep each category inside its budget. In Portuguese. All data stays in the browser.

**Live:** `https://cururupernatorta.github.io/trocado-financas/` (after GitHub Pages is enabled)

## Features

- **Quick entry** form always on screen: type, description, amount, category, date. Descriptions you've used before are suggested, and picking one fills in its last category.
- **Month view** with navigation (buttons or `Alt + ←/→`): what's left this month, income, expenses compared to the same period of last month, and average daily spend with an end-of-month projection.
- **Running balance chart**: cumulative balance day by day, hand-drawn SVG, positive area in copper and negative in red, with a hover/touch read-out.
- **Spending by category** as ranked bars; click one to filter the list.
- **Transactions** grouped by day with daily totals, filter by type, live search (`/`), edit in a dialog, delete with **undo**.
- **Monthly budgets** per category with inline limit editing and a **pace marker**: a tick showing where spending should be today if the month is on track.
- **Last six months** income vs. expense bars; click a month to open it.
- **CSV export** (month or everything) and **import** in Brazilian format (`;`, `dd/mm/yyyy`, `1.234,56`), with duplicate detection and a count of skipped rows.
- Light and dark themes (follows the system, with manual override), keyboard shortcuts, sample data with a one-click "start from zero".

## Technical notes

- Plain HTML, CSS and JavaScript. No build step, no dependencies, no chart library.
- **Money is stored as integer cents** so sums never drift with floating-point error. The amount parser accepts `12,50`, `1.234,56`, `R$ 30` and `12.5`.
- Data loaded from `localStorage` is validated before use; corrupt entries are dropped instead of breaking the app.
- Charts are SVG built with `createElementNS` and colored only through CSS classes, so they follow the theme without redrawing.
- Strict Content Security Policy with `connect-src 'none'`: the app cannot send data anywhere.

## Run locally

```bash
npx serve .
```

## Structure

```
index.html
css/style.css
js/tema.js       applies saved theme before first paint
js/dados.js      categories, icons, storage, sample data, CSV
js/graficos.js   SVG charts
js/app.js        state and UI
```

## License

MIT
