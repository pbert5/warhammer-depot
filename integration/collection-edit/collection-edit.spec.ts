import { test, expect } from './fixtures';

test('renames an empty collection in place and persists its name', async ({ page }) => {
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  const createSheet = page.getByTestId('create-collection-sheet');
  await createSheet.getByLabel('Name').fill('Original collection');
  await createSheet.getByLabel('Faction').selectOption('astra-militarum');
  await createSheet.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('heading', { name: 'Original collection' })).toBeVisible();
  const collectionUrl = page.url();

  const edit = page.getByRole('button', { name: 'Edit collection' });
  const editSheet = page.getByTestId('edit-collection-sheet');
  const name = editSheet.getByLabel('Name');
  const save = editSheet.getByRole('button', { name: 'Save' });

  await edit.click();
  await expect(name).toHaveValue('Original collection');
  await name.fill('   ');
  await expect(save).toBeDisabled();
  await name.fill('Discard this draft');
  await editSheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(editSheet).not.toBeVisible();

  await edit.click();
  await expect(name).toHaveValue('Original collection');
  await name.fill('  Renamed collection  ');
  await save.click();
  await expect(editSheet).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Renamed collection' })).toBeVisible();
  await expect(page).toHaveURL(collectionUrl);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Renamed collection' })).toBeVisible();
  await page.goto('/collections');
  await expect(page.getByText('Renamed collection', { exact: true })).toBeVisible();
});
