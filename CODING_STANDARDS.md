# Coding standards

Judgement calls for the `/code-review` Standards axis. Mechanical rules live in tooling (TypeScript, Playwright, Vitest, `check:licenses`), not here.

## UI and accessibility

- Toggle buttons keep a **stable accessible name** and express state through `aria-pressed`; never swap the label text to imply state. Share one helper for pressed-state updates across toggles.
- Live results are announced through `role="status"` + `aria-live="polite"` + `aria-atomic="true"`; the wheel canvas references the result via `aria-describedby`. Publish a spin result only once the wheel rests, so visual position, result text and announcement agree.

## Tests

- Test behaviour through public seams (Playwright page UI, Vitest engine API); do not assert on third-party internals.
- For randomized outcomes, drive the outcome deterministically (injected random source or controlled option set) or wait for an explicit completion signal. Never assert `not.toHaveText(previous)` on a random result — a repeat draw is a valid outcome and makes the test flaky.
- Extract repeated test setup and keyboard-navigation helpers into shared functions instead of copying the same `Tab` + focus sequence across files. Batch unrelated assertions into one test only when they share setup; prefer one behaviour per test.
- Derive every URL from the configured `baseURL` (including `browser.newContext({ baseURL })` for JavaScript-disabled contexts); never hardcode a host or port in a test.
