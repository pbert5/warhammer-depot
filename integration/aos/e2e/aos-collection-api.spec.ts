import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';

type Collection = {
  gameSystem: 'age-of-sigmar';
  version: 1;
  kind: 'collection';
  id: string;
  revision: number;
  name: string;
  faction: string;
  notes: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    state: 'sprue' | 'built' | 'battle-ready' | 'parade-ready';
    loadout: string;
    notes: string;
  }>;
};

const identity = (id: string, extra: Record<string, string> = {}) => ({
  headers: { 'x-depot-profile-id': id, ...extra }
});
const profile = async (request: APIRequestContext, displayName: string) => {
  const response = await request.post('/api/profiles', { data: { displayName, kind: 'e2e' } });
  await expect(response).toBeOK();
  return ((await response.json()) as { id: string }).id;
};
const collection = (id = randomUUID(), name = 'Stormcast shelf'): Collection => ({
  gameSystem: 'age-of-sigmar',
  version: 1,
  kind: 'collection',
  id,
  revision: 0,
  name,
  faction: 'Stormcast Eternals',
  notes: '',
  items: [
    {
      id: 'liberators',
      name: 'Liberators',
      quantity: 10,
      state: 'built',
      loadout: 'Warhammers',
      notes: ''
    }
  ]
});

test('AoS collections are profile-scoped and enforce revision preconditions', async ({
  request
}) => {
  const owner = await profile(request, 'AoS collection owner');
  const other = await profile(request, 'AoS collection other');
  const source = collection();
  const route = `/api/aos-collections/${source.id}`;
  const created = await request.post('/api/aos-collections', { ...identity(owner), data: source });
  await expect(created).toBeOK();
  expect(await created.json()).toMatchObject({ id: source.id, revision: 0 });
  expect(await (await request.get('/api/aos-collections', identity(other))).json()).toEqual([]);
  expect((await request.get(route, identity(other))).status()).toBe(404);
  const updated = await request.put(route, {
    ...identity(owner),
    data: { ...source, name: 'Updated shelf', revision: 0 }
  });
  await expect(updated).toBeOK();
  const current = (await updated.json()) as Collection;
  expect(current.revision).toBe(1);
  expect(
    (await request.put(route, { ...identity(owner), data: { ...current, revision: 0 } })).status()
  ).toBe(412);
  expect((await request.delete(route, identity(owner, { 'if-match': '0' }))).status()).toBe(412);
  expect((await request.delete(route, identity(owner, { 'if-match': '1' }))).status()).toBe(204);
});

test('AoS collections round-trip through JSON and YAML backups atomically', async ({ request }) => {
  const owner = await profile(request, 'AoS collection backup');
  const source = collection(undefined, 'Backup collection');
  await expect(
    await request.post('/api/aos-collections', { ...identity(owner), data: source })
  ).toBeOK();
  const exported = await request.get('/api/export', identity(owner));
  await expect(exported).toBeOK();
  const bundle = await exported.json();
  expect(bundle.aosCollections).toEqual([
    expect.objectContaining({ id: source.id, name: source.name })
  ]);
  const removed = await request.delete(
    `/api/aos-collections/${source.id}`,
    identity(owner, { 'if-match': '0' })
  );
  expect(removed.status()).toBe(204);
  const restored = await request.post('/api/import?conflict=create', {
    ...identity(owner),
    data: bundle
  });
  await expect(restored).toBeOK();
  expect(await restored.json()).toMatchObject({ aosCollections: 1 });
  const yaml = await request.get('/api/export.yaml', identity(owner));
  const yamlContent = await yaml.text();
  expect(yamlContent).toContain('aosCollections:');
  const yamlProfile = await profile(request, 'AoS collection YAML restore');
  const yamlRestore = await request.post('/api/import?conflict=create', {
    ...identity(yamlProfile, { 'content-type': 'application/yaml' }),
    data: yamlContent
  });
  await expect(yamlRestore).toBeOK();
  expect(
    await (await request.get(`/api/aos-collections/${source.id}`, identity(yamlProfile))).json()
  ).toEqual(source);
  const { aosCollections: _legacyCollections, ...legacyBundle } = bundle;
  await expect(
    await request.post('/api/import?conflict=replace', {
      ...identity(yamlProfile),
      data: legacyBundle
    })
  ).toBeOK();

  const first = collection(randomUUID(), 'Rollback first');
  const conflict = collection(source.id, 'Rollback conflict');
  const failed = await request.post('/api/import?conflict=create', {
    ...identity(owner),
    data: { ...bundle, aosCollections: [first, conflict] }
  });
  expect(failed.status()).toBe(409);
  expect((await request.get(`/api/aos-collections/${first.id}`, identity(owner))).status()).toBe(
    404
  );
  expect((await request.get(`/api/aos-collections/${source.id}`, identity(owner))).status()).toBe(
    200
  );
  const invalid = await request.post('/api/import?conflict=replace', {
    ...identity(owner),
    data: {
      ...bundle,
      aosCollections: [{ ...source, items: [{ ...source.items[0], quantity: 0 }] }]
    }
  });
  expect(invalid.status()).toBeGreaterThanOrEqual(400);
  expect((await request.get(`/api/aos-collections/${source.id}`, identity(owner))).status()).toBe(
    200
  );
});
