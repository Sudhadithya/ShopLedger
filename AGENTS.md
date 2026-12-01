# Repository Guidelines

## Project Structure

- `server.js` starts Express, serves the browser UI, mounts the API routers, and handles printable invoices.
- `routes/` contains the products, orders, customers, and reports HTTP handlers. `lib/` contains pricing, GST, inventory, order history, Khata, reporting, and persistence logic.
- `public/` contains the HTML, CSS, and browser JavaScript. `config.js` holds shop and business settings. `data/db.json` holds the seeded JSON store. See `docs/architecture.svg` for the order placement flow.

## Local Development

- Run `npm install` from the repository root to install Express and body-parser. Keep the locally generated lockfile out of workshop PRs.
- Run `npm start` to serve the app at `http://localhost:3000` by default. The app has no build step. Use a temporary checkout for manual flows that place orders or record settlements because those actions write to `data/db.json`.

## Coding Style

Match nearby code. Use two-space indentation, single quotes, and semicolons in JavaScript. Server modules use CommonJS (`require` and `exports`). Use lowercase module filenames and camelCase function names such as `recordSettlement`. The repository configures no formatter or linter.

## Testing and Ticket Scope

Use Node's built-in `node:test` for new tests. Put them in `test/<module>.test.js` and run `node --test`. The repository has no configured coverage threshold, and `npm test` is a failing placeholder.

Read the relevant code first and capture current behavior with tests before editing. Use in-memory fixtures or a temporary copy for persistence checks. Keep tests away from the real `data/db.json`. For Order History and Khata, keep production edits scoped to `lib/orders.js` (`list()` only), `lib/dates.js`, `lib/ledger.js`, and `routes/customers.js`. Show a failing regression before the smallest fix, then rerun the suite.

## Commits and Pull Requests

Use short, descriptive subjects. Existing commits use lowercase summaries such as `express routes for products and orders`. Review the diff before opening a PR from a `fix/` branch. Start the PR body with `Fixes #<issue>` when there is a linked issue, then describe the tests added first, the cause, the fix, and the verification result. Attach before-and-after screenshots for visible workshop fixes.
