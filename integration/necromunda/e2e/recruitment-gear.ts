import { expect, type Page } from './fixtures';

export async function equipFromList(page: Page, name: string) {
  const search = page.getByLabel('Filter recruitment gear', { exact: true });
  await search.fill(name);
  await page.getByRole('button', { name: 'Equip ' + name, exact: true }).click();
  await search.clear();
}
