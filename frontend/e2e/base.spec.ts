import { expect, test } from '@playwright/test';
import { errorsOf, shot } from './helpers';

test('la web se abre', async ({ page }, info) => {
  const errors = errorsOf(page);
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'Gym Tracker' })).toBeVisible();
  await shot(page, info, '01-inicio'); expect(errors).toEqual([]);
});
