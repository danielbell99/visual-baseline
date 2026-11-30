import { expect, test } from './fixtures/visual';

test('shows the home page', async ({ page, visual }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Demo app' })).toBeVisible();
	await visual.checkpoint('home');

	await page.getByRole('button', { name: 'Show details' }).click();
	await expect(page.getByText('These details appear')).toBeVisible();
	// The test ends here, so the fixture captures `final` with the details open.
});

test('shows the today card', async ({ page, visual }) => {
	await page.goto('/');
	await expect(page.locator('#today')).not.toBeEmpty();
	visual.skipFinalScreenshot('The first test already captures this page.');
});
