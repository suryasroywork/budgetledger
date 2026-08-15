# Budget Ledger — Expense Dashboard

A static, month-wise and year-wise budget tracking dashboard built from your `EXP__1_.xlsx` ledger sheets (columns A–E: Date, Category, Detail, Value, Bank). No backend, no build step — just HTML/CSS/JS, so it hosts for free on GitHub Pages.

## What's inside

| File | Purpose |
|---|---|
| `index.html` | Dashboard markup |
| `style.css` | Design system / styling |
| `app.js` | Filtering, aggregation, charts, table logic |
| `data.js` | Your migrated transaction data (`EXPENSE_DATA`), generated from the spreadsheet |

**Features**
- Hero KPIs: total spend, avg/month, transaction count, days with spend
- Year toggle (All / 2025 / 2026) and a chronological month rail — click any month or bar to drill in
- Monthly trend chart, category breakdown (donut), bank/account breakdown, top line-item vendors
- Full transaction table with search + category filter + pagination

## Updating the data

Whenever you add new months to your spreadsheet, re-export the data:

1. Keep your workbook's monthly sheets in the same layout: `DATE | EXPENSE (category) | DETAIL | VALUE | BANK` in columns A–E.
2. Re-run the extraction script (ask Claude to regenerate `data.js` from your updated file), or manually append objects to the `EXPENSE_DATA` array in `data.js` in this shape:

```js
{ "date":"2026-07-05", "category":"Lifestyle (Wants)", "detail":"FOOD", "value":250, "bank":"HDFC", "month":"Jul 2026", "year":2026 }
```

3. Commit and push — GitHub Pages redeploys automatically.

## Hosting on GitHub Pages

1. Create a new GitHub repository (e.g. `budget-ledger`).
2. Upload these four files (`index.html`, `style.css`, `app.js`, `data.js`) to the repo root — either via the GitHub web UI ("Add file → Upload files") or:
   ```bash
   git init
   git add index.html style.css app.js data.js README.md
   git commit -m "Initial dashboard"
   git branch -M main
   git remote add origin https://github.com/<your-username>/budget-ledger.git
   git push -u origin main
   ```
3. In the repo, go to **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**.
5. Set **Branch** to `main` and folder to `/ (root)`, then **Save**.
6. After a minute, your dashboard will be live at:
   ```
   https://<your-username>.github.io/budget-ledger/
   ```

No further configuration is needed — the page only depends on two public CDN scripts (Chart.js and Google Fonts), both of which work fine on GitHub Pages.

## Notes on the source data

- 433 transactions were migrated across 11 tracked months (Jun 2025 – Mar 2026, plus Jun 2026).
- A few empty/placeholder sheets in the original workbook (Apr 2026, May 2026, Jul 2026, Aug 2026, and the scratch `Sheet1`) had no transaction rows and were skipped.
- `JUN-25` used a different column layout in the original file (no Date/Detail columns) — its entries were migrated with `category: "Uncategorized"` and the original label preserved in `detail`, and dates were carried forward from the nearest dated row above them.
- Two rows had a note swapped into the Bank column in the source sheet (values `MEDICINE` and `SHREYASI`); they were left as-is rather than guessed at, so you may want to fix those two in `data.js` directly.
