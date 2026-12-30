# Ledger — Expense Tracker

A single-page expense tracker: log daily expenses, see spend-by-category and
daily-trend charts, set per-category monthly budgets, and get alerts when
you're nearing or over budget.

## Files

- `index.html` — page structure
- `style.css` — all styling (dark "ledger" theme, responsive down to mobile)
- `app.js` — app logic: storage, rendering, charts, budgets, alerts

## Getting started

1. Clone this repository and move into its folder:
   ```
   git clone https://github.com/anmol914/expense-tracker.git
   cd expense-tracker
   ```
   Or use **Code → Download ZIP** on GitHub and unzip the project.
2. Open `index.html` in a browser, or start a local web server from the
   project folder:
   ```
   python3 -m http.server 8000
   ```
3. If you started the server, visit `http://localhost:8000` in your browser.

No app installation or build step is required. If you have Node.js installed,
you can also run `npx serve .` and open the local URL it prints.

## How it works

- **Add an entry**: fill in amount, description, category, and date on the
  left, then "Add to ledger." It appears in the ledger table on the right,
  with a running total for the month.
- **Budgets**: click "Edit" under Monthly budgets to set a limit per
  category (or leave at 0 for no limit). Bars turn amber near 90% and red at
  100%+, and an alert banner appears at the top when any category is at or
  over budget.
- **Charts**: a donut of spend-by-category and a bar chart of daily spend,
  both scoped to the month you're viewing. Use the ‹ › arrows next to the
  month name to browse other months.
- **Delete an entry**: hover a ledger row and click the ✕ that appears on
  the right.

## Data

Expense data and budgets are stored in the browser's `localStorage` — there's
no backend or account. Data persists across page reloads on the same
browser/device but won't sync anywhere else. Clearing browser storage will
reset it. Charts are generated with inline SVG from the selected month's
expenses and do not depend on a charting library. Google Fonts load from a
CDN, so custom fonts require network access. The app ships with a few sample
entries and default budgets on first load so the charts aren't empty;
delete/edit them as you like.

## Customizing

- **Categories**: edit the `CATEGORIES` array at the top of `app.js` (id,
  label, a CSS color variable for the UI, and a hex value for the charts).
  If you add a category, add a matching `--cat-*` variable in `style.css`.
- **Colors/fonts**: CSS custom properties are defined at the top of
  `style.css` under `:root`.
- **Charts**: inline SVG charts update from the selected month's expenses.
  Hover a category segment or daily bar to see its amount. Both chart headings
  and the ledger show the month's total.

## Connect

[LinkedIn](https://www.linkedin.com/in/anmol-singh-14346b39a/)
