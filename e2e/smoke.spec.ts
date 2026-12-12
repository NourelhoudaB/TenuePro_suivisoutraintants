import { test, expect } from '@playwright/test';

test.describe('Tenue Pro Smoke Test', () => {
  test('login and create a subcontract order', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Connexion')).toBeVisible();

    await page.fill('input[name="email"]', 'production@tenuepro.tn');
    await page.fill('input[name="password"]', 'TenuePro2026!');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard');
    await expect(page.getByText('Tableau de bord')).toBeVisible();

    await page.goto('/orders');
    await expect(page.getByText('Commandes de sous-traitance')).toBeVisible();

    await page.getByRole('button', { name: 'Nouvelle commande' }).click();
    await expect(page.getByText('Créer une commande de sous-traitance')).toBeVisible();

    await page.fill('#ord-instr', 'Test Playwright E2E - Broderie poitrine');
    await page.getByRole('button', { name: 'Créer la commande' }).click();

    await expect(page.getByText(/Commande CMD-/)).toBeVisible({ timeout: 10000 });
  });
});
