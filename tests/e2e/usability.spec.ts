import { expect, test, type Locator, type Page } from '@playwright/test';

async function expectFitsWidth(page: Page, actions: Locator[]) {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

  const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
  for (const action of actions) {
    await expect(action).toBeVisible();
    const bounds = await action.boundingBox();
    if (!bounds) throw new Error(`Unable to measure ${action}`);
    expect(bounds.x).toBeGreaterThanOrEqual(-1);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewportWidth + 1);
  }
}

test.use({ reducedMotion: 'reduce' });

test('desktop keyboard can bypass navigation, switch atlas tabs and dismiss a modal', async ({ page, browserName }, testInfo) => {
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.goto('/');
  const header = (await page.locator('header[data-section="atlas"]').boundingBox())!;
  const intro = (await page.getByRole('heading', { level: 1 }).locator('..').boundingBox())!;
  const figure = (await page.getByRole('complementary', { name: 'Wealth equivalence' }).boundingBox())!;
  expect(header.x).toBeCloseTo(intro.x, 0);
  expect(header.x + header.width).toBeCloseTo(figure.x + figure.width, 0);
  const atlasScreenshot = testInfo.outputPath('desktop-atlas.png');
  await page.screenshot({ path: atlasScreenshot });
  await testInfo.attach('desktop-atlas', { path: atlasScreenshot, contentType: 'image/png' });
  const consent = page.getByRole('dialog', { name: 'Analytics cookies' });
  if (await consent.isVisible()) {
    await expect(consent.getByRole('heading')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(consent).toBeHidden();
    const settings = page.getByRole('button', { name: 'Cookie settings' });
    await settings.click();
    await expect(consent).toBeVisible();
    await consent.getByRole('button', { name: 'Decline analytics' }).click();
    await expect(settings).toBeFocused();
    await page.reload();
    await expect(consent).toBeHidden();
  }
  const skip = page.getByRole('link', { name: 'Skip to the atlas' });
  await page.keyboard.press(tab);
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#atlas$/);
  const views = page.getByRole('group', { name: 'Atlas view' });
  await page.keyboard.press(tab);
  await expect(views.getByRole('button', { name: 'Wealth' })).toBeFocused();
  await page.keyboard.press(tab);
  await expect(views.getByRole('button', { name: 'Housing' })).toBeFocused();
  await page.keyboard.press(tab);
  await expect(page.getByRole('button', { name: 'Timeline', exact: true })).toBeFocused();
  await page.keyboard.press(tab);
  await expect(page.getByRole('region', { name: 'Interactive map' })).toBeFocused();

  const first = page.getByRole('tab', { name: 'Billionaires' });
  const last = page.getByRole('tab', { name: 'Ranking' });
  await first.focus();
  await page.keyboard.press('End');
  await expect(last).toBeFocused();
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(first).toHaveAttribute('tabindex', '-1');
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press(tab);
  await expect(page.getByRole('tabpanel', { name: 'Breakdown' })).toBeFocused();
  await page.keyboard.press(tab);
  const trigger = page.getByRole('button', { name: 'Full breakdown' });
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: 'Who owns what?' });
  const close = dialog.getByRole('button', { name: 'Close panel' });
  await expect(close).toBeFocused();
  await page.keyboard.press(tab);
  await expect(dialog.getByRole('link', { name: /World Inequality Database/ })).toBeFocused();
  await page.keyboard.press('Shift+' + tab);
  await expect(close).toBeFocused();
  const screenshot = testInfo.outputPath('desktop-keyboard.png');
  await page.screenshot({ path: screenshot });
  await testInfo.attach('desktop-keyboard', { path: screenshot, contentType: 'image/png' });
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

for (const viewport of [{ width: 320, height: 740 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
  test.describe(`touch viewport ${viewport.width}px`, () => {
    test.use({ isMobile: true, hasTouch: true, viewport });

    test('can change the metric and reach the share actions without horizontal scrolling', async ({ page }, testInfo) => {
      const pageErrors: string[] = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      page.on('console', message => {
        if (message.type() === 'error' && message.text().includes('same key')) pageErrors.push(message.text());
      });
      await page.goto('/');
      const territory = page.getByRole('combobox', { name: 'Territory' });
      const metric = page.getByRole('button', { name: 'Top 1%', exact: true });
      const share = page.getByRole('button', { name: 'Share', exact: true });
      const header = page.locator('header[data-section="atlas"]');
      const figure = page.getByRole('complementary', { name: 'Wealth equivalence' });
      const headerBounds = (await header.boundingBox())!;
      const figureBounds = (await figure.boundingBox())!;
      expect(headerBounds.x).toBe(figureBounds.x);
      expect(headerBounds.width).toBe(figureBounds.width);

      const timeline = page.getByRole('button', { name: 'Timeline', exact: true });
      const map = page.getByRole('region', { name: 'Interactive map' });
      await timeline.tap();
      const timelineBounds = (await page.getByRole('region', { name: 'Timeline' }).boundingBox())!;
      expect(timelineBounds.y + timelineBounds.height).toBeLessThan((await map.boundingBox())!.y);
      const atlasScreenshot = testInfo.outputPath(`atlas-${viewport.width}px.png`);
      await page.screenshot({ path: atlasScreenshot });
      await testInfo.attach(`atlas-${viewport.width}px`, { path: atlasScreenshot, contentType: 'image/png' });
      await timeline.tap();

      await expectFitsWidth(page, [territory, metric, share]);
      await expect(metric).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'Top 0.1%', exact: true }).tap();
      await expect(metric).toHaveAttribute('aria-pressed', 'false');
      await metric.tap();
      await expect(metric).toHaveAttribute('aria-pressed', 'true');
      await share.tap();

      const dialog = page.getByRole('dialog', { name: 'Share this view' });
      const close = dialog.getByRole('button', { name: 'Close sharing' });
      const wide = dialog.getByRole('button', { name: /Wide card/ });
      const output = dialog.getByRole('button', { name: 'Create PNG' });
      const link = dialog.getByRole('textbox', { name: 'Link to this view' });
      await expect(output).toBeEnabled();
      await expect(link).toHaveValue(/\/s\/1\.en\.[^.]+\.WO\._\.\d{4}\.top1$/);
      await wide.tap();
      await expect(wide).toHaveAttribute('aria-pressed', 'true');
      await expectFitsWidth(page, [close, wide, output, link]);
      await expect.poll(() => dialog.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
      const screenshot = testInfo.outputPath(`share-${viewport.width}px.png`);
      await page.screenshot({ path: screenshot });
      await testInfo.attach(`share-${viewport.width}px`, { path: screenshot, contentType: 'image/png' });
      await close.tap();
      await expect(dialog).toBeHidden();
      await expect(metric).toHaveAttribute('aria-pressed', 'true');
      expect(pageErrors).toEqual([]);
    });
  });
}

test.describe('localized mobile layouts', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 740 } });

  test('keeps the language controls and long share option in their own bounds', async ({ page }) => {
    await page.goto('/is');
    const header = page.locator('header[data-section="atlas"]');
    const brand = header.getByRole('link', { name: 'Disparity' });
    const github = header.locator('a[href$="/CONTRIBUTING.md"]');
    const languages = header.locator('summary');
    await page.evaluate(() => document.fonts.ready);
    await expectFitsWidth(page, [brand, github, languages]);
    await expect(github.locator('svg')).toBeVisible();
    const brandBounds = (await brand.boundingBox())!;
    const githubBounds = (await github.boundingBox())!;
    expect(brandBounds.x + brandBounds.width).toBeLessThanOrEqual(githubBounds.x);
    await languages.tap();
    await expectFitsWidth(page, [header.getByRole('link', { name: 'Íslenska' })]);
    await languages.tap();

    const share = page.getByRole('complementary').locator('button[aria-haspopup="dialog"]').first();
    await expect(share.locator('svg[aria-hidden="true"]')).toHaveCount(1);
    await share.tap();
    const design = page.getByRole('dialog').getByRole('button', { name: 'Mannfjöldanet' });
    await expectFitsWidth(page, [design]);
    expect(await design.evaluate(button => button.scrollWidth - button.clientWidth)).toBeLessThanOrEqual(1);
  });

  test('shows the full editorial headline and source links', async ({ page }) => {
    await page.goto('/it/billionaires');
    const heading = page.getByRole('heading', { level: 1 });
    const sources = page.getByRole('link', { name: /Forbes/ });
    await page.evaluate(() => document.fonts.ready);
    await expectFitsWidth(page, [heading, sources]);
    const textFits = await heading.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const text = document.createRange();
      text.selectNodeContents(element);
      return [...text.getClientRects()].every(rect => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1);
    });
    expect(textFits).toBe(true);

    const search = page.getByRole('search');
    const shareDirectory = page.getByRole('button', { name: 'Condividi archivio', exact: true });
    const searchBounds = (await search.boundingBox())!;
    expect((await shareDirectory.boundingBox())!.y - (searchBounds.y + searchBounds.height)).toBeGreaterThan(24);

    await page.getByRole('button', { name: 'Condividi', exact: true }).tap();
    const dialog = page.getByRole('dialog', { name: 'Condividi questa vista' });
    await expectFitsWidth(page, [dialog.getByRole('button', { name: 'Chiudi condivisione' })]);
  });
});
