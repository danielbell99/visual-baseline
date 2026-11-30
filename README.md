# Visual Baseline

Screenshot regression testing for any browser or mobile web app, whatever its stack. Your Playwright end-to-end specs double as the visual suite: in visual mode each test screenshots the state it ends on, plus any named checkpoints, and compares them with PNG baselines committed to the repository.

Every visual run happens inside the official Playwright Docker image, pinned to the `@playwright/test` version in `package.json`. Fonts, browser build and rendering are therefore identical on a laptop, in CI and in a Claude Code cloud session, so a baseline written on one passes on all of them.

## Requirements

- Docker
- Node.js 20+ and npm
- Bash (macOS, Linux, or WSL on Windows)

## Quick start

```sh
npm ci
bin/visual compare     # compare every screenshot with its baseline
bin/visual update      # write missing baselines and rewrite the ones that differ
```

The template includes a small demo app (`demo/`) and example spec (`tests/example.spec.ts`) with committed baselines for a desktop and a mobile viewport, so `bin/visual compare` passes straight away. Delete both once your own specs are in place.

## Commands

| Command | What it does |
| --- | --- |
| `bin/visual compare [specs...] [options...]` | Runs the suite in visual mode and fails on any difference. |
| `bin/visual update [specs...] [options...]` | Rewrites only the baselines that differ and creates missing ones. |
| `bin/visual-drift` | After `update`, lists changed baselines and copies old and new images into `.visual-drift/`. Exits nonzero on drift. |
| `npm run test:e2e` | Runs the same specs as plain functional tests on the host (run `npx playwright install chromium` once). Checkpoints take no screenshots. |

Arguments after the mode go to `playwright test`, for example `bin/visual update tests/checkout.spec.ts --project=mobile`.

Failed comparisons leave the expected, actual and diff images in `test-results/`.

## Pointing it at your app

| Variable | Use |
| --- | --- |
| `BASE_URL` | URL of your running app. Unset, `playwright.config.ts` starts the `webServer` command (the demo app). |
| `VISUAL_NETWORK` | Docker network to join, such as your `docker compose` network, so `BASE_URL` can use service names (`http://web:3000`). |
| `VISUAL_CLOCK_TIME` | ISO time the browser clock is frozen at. Defaults to `2030-01-15T12:00:00Z`. |

On Linux the container uses the host network, so `http://localhost:3000` works as is. On macOS and Windows, `localhost` in `BASE_URL` is rewritten to `host.docker.internal`.

The app must serve the same data on every run. Seed it from fixed fixtures before the suite runs; screenshots of shared or live data never settle.

## Writing specs

Import `test` and `expect` from `tests/fixtures/visual.ts` instead of `@playwright/test`:

```ts
import { expect, test } from './fixtures/visual';

test('checkout', async ({ page, visual }) => {
	await page.goto('/cart');
	await visual.checkpoint('cart');            // named screenshot
	await page.getByRole('button', { name: 'Pay' }).click();
	await expect(page.getByText('Paid')).toBeVisible();
	// The fixture captures `final` here automatically.
});
```

In visual mode the fixture:

- freezes the browser clock, so rendered dates are stable;
- disables animations and hides the text caret;
- waits for web fonts and visible images to finish loading;
- paints over every `[data-visual-mask]` element, plus any `mask` locators passed to `checkpoint`;
- takes a full-page `final` screenshot when a test passes, unless the test calls `visual.skipFinalScreenshot(reason)`.

Every spec runs in the `desktop` (Desktop Chrome) and `mobile` (Pixel 7) projects. Edit `projects` in `playwright.config.ts` to change devices or add browsers such as `webkit` for iPhone Safari rendering. Native iOS and Android apps are out of scope; this covers anything rendered in a browser.

Baselines are stored as `tests/visual-snapshots/<project>/<spec file>/<test name>/<checkpoint>.png`.

## CI

`.github/workflows/visual.yml` runs `bin/visual update`, then `bin/visual-drift`. Any changed or missing baseline fails the job and uploads a `visual-drift` artifact with the old and new image of each, plus the Playwright report. Start your app and set `BASE_URL` in the marked step if the specs need more than the `webServer` command.

## Claude Code cloud sessions

`.claude/hooks/session-start.sh` runs at the start of a cloud session. It starts the Docker daemon, routes Docker Hub pulls through a mirror to avoid rate limits, and installs npm dependencies. It does nothing on a local machine. `bin/visual` then works the same as locally.

## Adding it to an existing project

Copy `bin/`, `tests/fixtures/visual.ts`, `playwright.config.ts` (or merge its `snapshotPathTemplate`, `expect`, `launchOptions` and `projects` into yours), `.github/workflows/visual.yml`, `.claude/`, and the rules in `AGENTS.md`. Add `@playwright/test` at an exact version to the project's dev dependencies; `bin/visual` reads it to choose the image tag. If the tests live in a subdirectory, run `bin/visual` from there and adjust `snapshot_dir` in `bin/visual-drift`.

To upgrade Playwright, change the pinned version, run `bin/visual update`, and review every changed baseline: browser upgrades move pixels.
