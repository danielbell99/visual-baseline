import { defineConfig, devices } from '@playwright/test';

// bin/visual sets VISUAL=true and runs inside the pinned Playwright image.
// Outside it, the same specs run as plain functional E2E tests and take no screenshots,
// so a host machine never writes baselines that render differently from the container.
const isVisualRun = process.env.VISUAL === 'true';

// Point BASE_URL at your running app. Without it, the bundled demo app is started.
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4173';

export default defineConfig({
	testDir: './tests',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
	snapshotPathTemplate: './tests/visual-snapshots/{projectName}/{testFilePath}/{testName}/{arg}{ext}',
	expect: {
		toHaveScreenshot: {
			animations: 'disabled',
			caret: 'hide',
			scale: 'css',
		},
	},
	use: {
		baseURL,
		trace: 'on-first-retry',
		launchOptions: isVisualRun
			? {
					// Subpixel (LCD) text antialiasing varies between runs; grayscale is deterministic.
					args: ['--disable-lcd-text', '--font-render-hinting=none'],
				}
			: undefined,
	},
	webServer: process.env.BASE_URL
		? undefined
		: {
				command: 'node demo/server.mjs',
				url: baseURL,
				reuseExistingServer: !process.env.CI,
			},
	projects: [
		{
			name: 'desktop',
			use: { ...devices['Desktop Chrome'] },
		},
		{
			name: 'mobile',
			use: { ...devices['Pixel 7'] },
		},
	],
});
