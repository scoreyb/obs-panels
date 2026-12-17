import { test } from '@playwright/test';
import { open, settle, shot } from './helpers';

test.use({ viewport: { width: 1440, height: 900 } });

test('demo page', async ({ page }) => {
    await open(page, '/demo.html');
    await settle(page, 1500);
    await shot(page, 'demo', { fullPage: true });
});
