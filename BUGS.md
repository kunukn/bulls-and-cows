# Bugs

Out-of-scope bugs found during development. Newest at the bottom.

2026-11-28
Component: e2e/daily.spec.ts ("share copies the result without the code")
Expected: The e2e suite passes; the expected share text matches what the app copies
Actual: Fails since 3e187e4 (lucky wins marked in the shared result): a first-guess win now copies "⚫⚫⚫⚫ 🦄", but the test still expects "⚫⚫⚫⚫"
Repro: pnpm e2e e2e/daily.spec.ts
Workaround: none
