import { test, expect } from './fixtures';

test('uploads, enlarges and removes a fighter portrait', async ({ page, request, e2eProfileId }) => {
  const id = `portrait-test-${Date.now()}`;
  const response = await request.post('/api/gangs', {
    headers: { 'x-depot-profile-id': e2eProfileId },
    data: {
      gameSystem: 'necromunda',
      version: 1,
      revision: 0,
      id,
      name: 'Portrait test gang',
      house: 'House Orlock',
      budget: 1000,
      credits: 1000,
      reputation: 0,
      campaign: '',
      variant: '',
      notes: '',
      fighters: [{
        id: 'road-boss', name: 'Portrait test fighter', type: 'Road Boss', role: 'Leader',
        cost: 130, xp: 0, status: 'Active', stats: Array(12).fill(null),
        equipment: [], skills: [], notes: ''
      }],
      vehicles: [],
      stash: []
    }
  });
  expect(response.ok()).toBe(true);

  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto(`/necromunda/gangs/${id}`);
  await button('Edit Portrait test fighter').click();
  const editor = page.getByTestId('fighter-editor');
  const input = editor.getByLabel('Fighter photo file');
  await input.setInputFiles({ name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('text') });
  await expect(editor.getByRole('alert')).toContainText('Choose a JPEG, PNG or WebP image.');

  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 12;
    canvas.height = 16;
    const context = canvas.getContext('2d')!;
    context.fillStyle = 'red';
    context.fillRect(0, 0, 12, 16);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await input.setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') });
  await expect(editor.locator('img[src^="data:image/jpeg;base64,"]')).toBeVisible();
  await button('Save fighter').click();

  await page.reload();
  await expect(page.locator('main img[src^="data:image/jpeg;base64,"]')).toBeVisible();
  await button('Edit Portrait test fighter').click();
  await editor.getByRole('button', { name: 'Enlarge photo for Road Boss' }).click();
  await expect(page.getByTestId('necromunda-photo-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await editor.getByRole('button', { name: 'Remove', exact: true }).click();
  await button('Save fighter').click();
  await expect(page.locator('main img[src^="data:image/jpeg;base64,"]')).toHaveCount(0);
});
