import { test } from '../src/playwright/healed-test';
import { expect } from '@playwright/test';

test.describe('AI Self-Healing Demo', () => {
  
  test('Login with healing', async ({ healedPage, page }) => {
    await healedPage.goto('https://www.saucedemo.com/');

    // CORRECT LOCATORS:
    // Username: #user-name
    // Password: #password
    // Login: #login-button

    // INTENTIONALLY BROKEN LOCATORS:
    await healedPage.locator('#wrong-user-name-id').fill('standard_user');
    await healedPage.locator('#wrong-password-id').fill('secret_sauce');
    await healedPage.locator('button:has-text("LOG-IN")').click();

    await page.waitForURL('**/inventory.html', { timeout: 20000 });
    await expect(page).toHaveURL(/inventory.html/);
  });

  test('Add to cart with healing', async ({ healedPage, page }) => {
    await healedPage.goto('https://www.saucedemo.com/');
    await healedPage.locator('#user-name').fill('standard_user');
    await healedPage.locator('#password').fill('secret_sauce');
    await healedPage.locator('#login-button').click();

    // BROKEN: Add to cart button
    // Correct is data-test="add-to-cart-sauce-labs-backpack"
    await healedPage.locator('.btn_primary_wrong').click();

    await healedPage.locator('.shopping_cart_link').click();
    await expect(page.locator('.cart_item')).toBeVisible();
  });
});
