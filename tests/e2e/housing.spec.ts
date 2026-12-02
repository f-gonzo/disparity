import { expect, test } from '@playwright/test';

test('switches atlas maps locally and opens the corresponding housing analysis', async ({ page, browserName }, testInfo) => {
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.goto('/it');
  const view = page.getByRole('group', { name: 'Vista dell’atlante' });
  await view.getByRole('button', { name: 'Casa' }).press('Enter');
  await expect(page).toHaveURL(/\/it#housing\?country=IT&year=2025$/);
  await expect(page.getByRole('group', { name: 'Mappa dell’abitare' })).toBeVisible();

  const figure = page.getByRole('complementary', { name: 'Accessibilità economica della casa' });
  await expect(figure.getByText('15,1%')).toBeVisible();
  await figure.getByRole('button', { name: 'Prima casa' }).click();
  await expect(figure.getByText('4,6×')).toBeVisible();
  await expect(figure.getByText('Dato confrontabile per il 2015 non disponibile.')).toBeVisible();
  await expect(figure.getByText('Rispetto al 2016')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('housing-atlas-desktop.png'), animations: 'disabled' });

  await figure.getByRole('combobox', { name: 'Paese' }).selectOption('IE');
  await figure.getByRole('combobox', { name: 'Anno' }).selectOption('2024');
  await view.getByRole('button', { name: 'Ricchezza' }).click();
  await expect(page.getByRole('group', { name: 'Mappa della ricchezza' })).toBeVisible();
  await view.getByRole('button', { name: 'Casa' }).click();
  await expect(figure.getByRole('heading', { name: 'Irlanda' })).toBeVisible();

  await figure.getByRole('link', { name: 'Esplora il costo della casa' }).click();
  await expect(page).toHaveURL(/\/it\/housing\?country=IE&year=2024$/);
  await expect(page.getByRole('heading', { name: 'Il costo dell’abitare' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Irlanda 2024' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Anno' }).focus();
  await page.keyboard.press(tab);
  const firstRentBar = page.getByRole('group', { name: 'Affitto medio mensile nel tempo' }).getByRole('button', { name: /2015/ });
  await expect(firstRentBar).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('combobox', { name: 'Anno' })).toHaveValue('2015');

  await page.getByRole('combobox', { name: 'Anno' }).selectOption('2025');
  const rent = page.getByRole('region', { name: 'Affitto', exact: true });
  const purchase = page.getByRole('region', { name: 'Prima casa' });
  await expect(rent.getByRole('strong').filter({ hasText: '32,9%' })).toBeVisible();
  await expect(purchase.getByRole('strong').filter({ hasText: '6,5×' })).toBeVisible();
  await expect(purchase.getByText('Rispetto al 2015')).toBeVisible();
  await rent.getByText('Mostra la tabella dei dati').click();
  await expect(rent.getByRole('rowheader', { name: '2015', exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('housing-analysis-desktop.png'), fullPage: true, animations: 'disabled' });

  await page.getByRole('link', { name: 'Atlante dell’abitare' }).click();
  await expect(page.getByRole('heading', { name: 'Atlante dell’abitare' })).toBeVisible();
  await expect(figure.getByRole('heading', { name: 'Irlanda' })).toBeVisible();
  await expect(figure.getByRole('combobox', { name: 'Anno' })).toHaveValue('2025');
});

test('shows United States and Canada housing data and labels the entry-level purchase references', async ({ browser }, testInfo) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await page.goto('/it#housing?country=US&year=2025');
  const figure = page.getByRole('complementary', { name: 'Accessibilità economica della casa' });
  await expect(figure.getByRole('heading', { name: 'Stati Uniti' })).toBeVisible();
  const atlasYear = figure.getByRole('combobox', { name: 'Anno' });
  expect((await atlasYear.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(figure.getByText('23,8%')).toBeVisible();
  await expect(figure.getByText(/1\.?721\sUSD di affitto medio al mese/)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('housing-north-atlantic-mobile.png'), fullPage: true, animations: 'disabled' });
  await atlasYear.selectOption('2020');
  await expect(figure.getByText('Dato non disponibile per questo indicatore nel 2020.')).toBeVisible();
  await figure.getByRole('button', { name: 'Abitazione di fascia economica' }).tap();
  await expect(figure.getByText(/USD come prezzo di riferimento/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await figure.getByRole('combobox', { name: 'Paese' }).selectOption('CA');
  await atlasYear.selectOption('2025');
  await expect(figure.getByText('6,4×')).toBeVisible();
  await figure.getByRole('link', { name: 'Esplora il costo della casa' }).tap();
  await expect(page).toHaveURL(/\/it\/housing\?country=CA&year=2025$/);
  const rent = page.getByRole('region', { name: 'Affitto', exact: true });
  const purchase = page.getByRole('region', { name: 'Abitazione di fascia economica' });
  await expect(rent.getByRole('strong').filter({ hasText: '20,9%' })).toBeVisible();
  await expect(purchase.getByText(/550\.000\s?CAD come prezzo di riferimento/)).toBeVisible();
  await expect(purchase.getByText('Rispetto al 2015')).toBeVisible();
  await purchase.getByText('Mostra la tabella dei dati').tap();
  await expect(purchase.getByRole('columnheader', { name: 'Prezzo di riferimento' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('housing-canada-analysis-mobile.png'), fullPage: true, animations: 'disabled' });
  await page.getByRole('combobox', { name: 'Paese' }).selectOption('US');
  const missingRent = rent.getByRole('button', { name: '2020 · Nessun dato' });
  await expect(missingRent).toBeVisible();
  await missingRent.tap();
  await expect(page.getByRole('heading', { name: 'Stati Uniti 2020' })).toBeVisible();
  await expect(purchase.getByText(/USD come prezzo di riferimento/)).toBeVisible();
  await page.close();
});

test('keeps the atlas view and selection when navigating back on a phone', async ({ browser }, testInfo) => {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await page.goto('/it');
  const view = page.getByRole('group', { name: 'Vista dell’atlante' });
  const wealth = view.getByRole('button', { name: 'Ricchezza' });
  const housing = view.getByRole('button', { name: 'Casa' });
  await expect(wealth).toHaveAttribute('aria-pressed', 'true');
  expect((await housing.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await housing.tap();
  await expect(housing).toHaveAttribute('aria-pressed', 'true');
  const panel = page.getByRole('complementary', { name: 'Accessibilità economica della casa' });
  await panel.getByRole('combobox', { name: 'Paese' }).selectOption('CA');
  await panel.getByRole('combobox', { name: 'Anno' }).selectOption('2024');
  await panel.getByRole('button', { name: 'Abitazione di fascia economica' }).tap();
  await expect(page).toHaveURL(/\/it#housing\?country=CA&year=2024&metric=purchase$/);
  await panel.getByRole('link', { name: 'Esplora il costo della casa' }).tap();
  await expect(page).toHaveURL(/\/it\/housing\?country=CA&year=2024$/);
  await page.goBack();
  await expect(housing).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('combobox', { name: 'Paese' })).toHaveValue('CA');
  await expect(panel.getByRole('combobox', { name: 'Anno' })).toHaveValue('2024');
  await expect(panel.getByRole('button', { name: 'Abitazione di fascia economica' })).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: testInfo.outputPath('housing-switch-mobile.png'), animations: 'disabled' });

  const sections = page.getByRole('navigation', { name: 'Sezioni' });
  await sections.getByRole('link', { name: 'Atlante' }).tap();
  await expect(wealth).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/\/it$/);
  await sections.getByRole('link', { name: 'Casa' }).tap();
  await expect(page.getByRole('heading', { name: 'Il costo dell’abitare' })).toBeVisible();
  await sections.getByRole('link', { name: 'Ricchezza' }).tap();
  await expect(wealth).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('group', { name: 'Mappa della ricchezza' })).toBeVisible();
  await page.close();
});

test('keeps both analyses usable on a narrow phone layout', async ({ browser }, testInfo) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await page.goto('/housing?country=GB&year=2025');
  await expect(page.getByRole('heading', { name: 'The cost of housing' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'First home' }).getByText(/Great Britain/)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Rent', exact: true }).getByRole('strong').filter({ hasText: '34.7%' })).toBeVisible();
  const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(contentWidth).toBeLessThanOrEqual(320);
  await page.screenshot({ path: testInfo.outputPath('housing-analysis-mobile.png'), fullPage: true, animations: 'disabled' });
  const rentBar = page.getByRole('group', { name: 'Average monthly rent over time' }).getByRole('button', { name: /2019/ });
  expect((await rentBar.boundingBox())!.width).toBeGreaterThanOrEqual(24);
  await rentBar.tap();
  await expect(page.getByRole('combobox', { name: 'Year' })).toHaveValue('2019');
  await expect(page).toHaveURL(/year=2019$/);
  await page.getByRole('link', { name: 'Housing atlas' }).tap();
  await expect(page.getByRole('heading', { name: 'The housing atlas' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Housing affordability' }).getByRole('combobox', { name: 'Year' })).toHaveValue('2019');
  await page.screenshot({ path: testInfo.outputPath('housing-atlas-mobile.png'), fullPage: true, animations: 'disabled' });
  await page.close();
});
