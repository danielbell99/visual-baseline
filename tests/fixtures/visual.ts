import { expect, test as base, type Locator, type Page } from '@playwright/test';

type CheckpointOptions = {
	/** Extra regions to paint over, on top of every `[data-visual-mask]` element. */
	mask?: Locator[];
};

type Visual = {
	/** Screenshots the page in a visual run; does nothing in a functional run. */
	checkpoint: (name: string, options?: CheckpointOptions) => Promise<void>;
	/** Skips the automatic `final` screenshot for this test. A reason is required. */
	skipFinalScreenshot: (reason: string) => void;
};

const isVisualRun = process.env.VISUAL === 'true';

// Every visual run sees the same date and time, so rendered dates never drift.
const clockTime = process.env.VISUAL_CLOCK_TIME ?? '2030-01-15T12:00:00.000Z';

const screenshotName = (name: string): string => {
	const slug = name
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/(^-|-$)/g, '');

	if (!slug) {
		throw new Error('Visual checkpoint names need at least one letter or number.');
	}

	return `${slug}.png`;
};

const waitForStablePage = async (page: Page): Promise<void> => {
	await page.evaluate(async () => {
		await document.fonts.ready;

		const images = Array.from(document.images).filter(
			(image) => image.getBoundingClientRect().width > 0,
		);

		for (const image of images) {
			image.loading = 'eager';
		}

		await Promise.all(
			images.map(async (image) => {
				if (!image.complete) {
					await new Promise<void>((resolve) => {
						image.addEventListener('load', () => resolve(), { once: true });
						image.addEventListener('error', () => resolve(), { once: true });
					});
				}

				if (image.naturalWidth > 0) {
					await image.decode().catch(() => undefined);
				}
			}),
		);
	});
};

export const test = base.extend<{ visual: Visual; finalScreenshot: void }>({
	visual: async ({ page }, use, testInfo) => {
		const names = new Set<string>();

		if (isVisualRun) {
			await page.clock.setSystemTime(new Date(clockTime));
		}

		await use({
			checkpoint: async (name, options = {}) => {
				const file = screenshotName(name);

				if (names.has(file)) {
					throw new Error(`Visual checkpoint "${name}" is already used by this test.`);
				}

				names.add(file);

				if (!isVisualRun) {
					return;
				}

				await waitForStablePage(page);
				await expect(page).toHaveScreenshot(file, {
					fullPage: true,
					mask: [page.locator('[data-visual-mask]'), ...(options.mask ?? [])],
				});
			},
			skipFinalScreenshot: (reason) => {
				if (!reason.trim()) {
					throw new Error('Skipping the final screenshot needs a reason.');
				}

				testInfo.annotations.push({ type: 'visual-skip', description: reason.trim() });
			},
		});
	},

	// Every passing test ends with a `final` screenshot of the state it leaves the page in.
	finalScreenshot: [
		async ({ page, visual }, use, testInfo) => {
			await use();

			if (
				isVisualRun &&
				testInfo.status === 'passed' &&
				!page.isClosed() &&
				!testInfo.annotations.some(({ type }) => type === 'visual-skip')
			) {
				await visual.checkpoint('final');
			}
		},
		{ auto: true },
	],
});

export { expect };
