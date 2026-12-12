# Bugs

Out-of-scope bugs found during development. Newest at the bottom.

2026-12-12
Component: src/index.css (light-dark() app tokens used inside the board)
Expected: `pnpm dev` and the production build resolve an app token used inside a board the same way (0006: it follows the page scheme).
Actual: the build polyfills light-dark() into variables resolved at :root (page scheme); dev keeps native light-dark(), which resolves at the use site, so inside the light boards (Paper, Candy, color-scheme: light) the token takes its light value even in Dark appearance.
Repro: put an app token such as var(--background) on an element inside the Paper board; Dark appearance; compare pnpm dev with pnpm build && pnpm preview.
Workaround: check board token changes in a production preview.
