# Repository instructions

## Project shape
- This is a static, browser-based expense tracker. The UI is in `index.html`, styling is in `style.css`, and application behavior is in `app.js`.
- There is no build system or package manager. Charts are rendered with inline SVG; Google Fonts are loaded from a CDN.

## Data and behavior
- Expenses and budgets are stored locally in browser `localStorage`; there is no authentication or backend.
- Preserve the existing storage keys and data shapes unless a requested migration explicitly changes them.
- Sample expenses and default category budgets are used when browser storage has no saved data.

## Implementation conventions
- Preserve the existing plain JavaScript, HTML, and CSS structure and the dark ledger theme.
- Keep expense category IDs aligned across the app's forms, rendering, and budget data.
- Use semantic labels, accessible button names, and keyboard-visible focus styles for UI changes.
- Keep changes focused and update `README.md` when setup or user-facing behavior changes.

## Validation
- Run `node --check app.js` after JavaScript changes.
- Verify expense entry, deletion, month navigation, charts, and budget editing when changing app behavior.
