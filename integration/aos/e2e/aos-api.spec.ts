import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';

type Army = {
  gameSystem: 'age-of-sigmar';
  version: 1;
  id: string;
  revision: number;
  name: string;
  faction: string;
  limit: number;
  formation: string;
  spellLore: string;
  prayerLore: string;
  manifestationLore: string;
  terrain: string;
  notes: string;
  units: Array<{
    id: string;
    name: string;
    points: number;
    size: number;
    hero: boolean;
    unique: boolean;
    legends: boolean;
    reinforced: boolean;
    regiment: number;
    leader: boolean;
    trait: string;
    artefact: string;
    notes: string;
  }>;
};

const profile = async (request: APIRequestContext, displayName: string) => {
  const response = await request.post('/api/profiles', { data: { displayName, kind: 'e2e' } });
  await expect(response).toBeOK();
  return ((await response.json()) as { id: string }).id;
};

const identity = (id: string, extra: Record<string, string> = {}) => ({
  headers: { 'x-depot-profile-id': id, ...extra }
});

const army = (id = randomUUID(), name = `AoS API ${randomUUID().slice(0, 8)}`): Army => ({
  gameSystem: 'age-of-sigmar',
  version: 1,
  id,
  revision: 0,
  name,
  faction: 'Stormcast Eternals',
  limit: 2000,
  formation: '',
  spellLore: '',
  prayerLore: '',
  manifestationLore: '',
  terrain: '',
  notes: '',
  units: []
});

test('AoS armies are profile-scoped and reject stale writes and deletes', async ({ request }) => {
  const owner = await profile(request, 'AoS API owner');
  const other = await profile(request, 'AoS API other');
  const document = army();
  const route = `/api/aos-armies/${document.id}`;

  const created = await request.post('/api/aos-armies', { ...identity(owner), data: document });
  await expect(created).toBeOK();
  const saved = (await created.json()) as Army;
  expect(saved).toMatchObject({ id: document.id, revision: 0, name: document.name });

  expect(
    await request.get('/api/aos-armies', identity(other)).then((response) => response.json())
  ).toEqual([]);
  expect(await request.get(route, identity(other)).then((response) => response.status())).toBe(404);

  const stale = await request.put(route, {
    ...identity(owner),
    data: { ...saved, revision: 0, name: 'First update' }
  });
  await expect(stale).toBeOK();
  const current = (await stale.json()) as Army;
  expect(current.revision).toBe(1);
  expect(
    (
      await request.put(route, {
        ...identity(owner),
        data: { ...current, revision: 0, name: 'Stale update' }
      })
    ).status()
  ).toBe(412);

  expect((await request.delete(route, identity(owner, { 'if-match': '0' }))).status()).toBe(412);
  expect(
    (
      await request.delete(route, identity(owner, { 'if-match': String(current.revision) }))
    ).status()
  ).toBe(204);
  expect((await request.get(route, identity(owner))).status()).toBe(404);
});

test('AoS JSON and YAML backups include armies and malformed imports stay atomic', async ({
  request
}) => {
  const owner = await profile(request, 'AoS backup owner');
  const first = army(undefined, 'Backup first');
  const second = army(undefined, 'Backup second');
  await expect(await request.post('/api/aos-armies', { ...identity(owner), data: first })).toBeOK();
  await expect(
    await request.post('/api/aos-armies', { ...identity(owner), data: second })
  ).toBeOK();

  // IDs are independent across games, including in a single profile backup.
  const epic = {
    gameSystem: 'epic-40k',
    version: 1,
    revision: 0,
    id: first.id,
    name: 'Epic test army',
    faction: 'Orks',
    budget: 3000,
    notes: '',
    detachments: []
  };
  await expect(await request.post('/api/epic-armies', { ...identity(owner), data: epic })).toBeOK();
  const json = await request.get('/api/export', identity(owner));
  await expect(json).toBeOK();
  const bundle = (await json.json()) as {
    aosArmies?: Army[];
    rosters: unknown[];
    collections: unknown[];
  };
  expect(bundle.aosArmies).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: first.id, name: first.name }),
      expect.objectContaining({ id: second.id, name: second.name })
    ])
  );
  expect(bundle.rosters).toEqual(expect.any(Array));
  expect(bundle.collections).toEqual(expect.any(Array));

  const yaml = await request.get('/api/export.yaml', identity(owner));
  await expect(yaml).toBeOK();
  expect(yaml.headers()['content-type']).toContain('application/yaml');
  const data = await yaml.text();
  expect(data).toContain('Backup first');
  const other = await profile(request, 'Mixed backup destination');
  const restored = await request.post('/api/import?conflict=create', {
    ...identity(other, { 'content-type': 'application/yaml' }),
    data
  });
  await expect(restored).toBeOK();
  expect(await restored.json()).toMatchObject({ aosArmies: 2, epicArmies: 1 });
  const result = await request.get('/api/export', identity(other));
  expect(await result.json()).toMatchObject({
    epicArmies: [expect.objectContaining({ id: first.id, name: epic.name })],
    aosArmies: expect.arrayContaining([expect.objectContaining({ id: first.id, name: first.name })])
  });

  const invalid = await request.post('/api/import?conflict=create', {
    ...identity(owner),
    data: {
      format: 'depot-user-data',
      formatVersion: 1,
      rosters: [],
      collections: [],
      aosArmies: [{ ...first, id: '' }]
    }
  });
  expect(invalid.status()).toBeGreaterThanOrEqual(400);
  expect(
    await request.get('/api/aos-armies', identity(owner)).then((response) => response.json())
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: first.id }),
      expect.objectContaining({ id: second.id })
    ])
  );
});

test('AoS backup restore rolls back on conflict and preserves older document types', async ({
  request
}) => {
  const owner = await profile(request, 'AoS restore');
  const item = army();
  const other = army();
  const bundle = { format: 'depot-user-data', formatVersion: 1, rosters: [], collections: [] };
  const restore = (data: unknown, policy = 'create') =>
    request.post('/api/import?conflict=' + policy, { ...identity(owner), data });
  await expect(await restore({ ...bundle, aosArmies: [item] })).toBeOK();
  await expect(await restore(bundle, 'replace')).toBeOK();
  expect((await restore({ ...bundle, aosArmies: [other, item] })).status()).toBe(409);
  const items = await request.get('/api/aos-armies', identity(owner));
  expect(await items.json()).toEqual([item]);
  await expect(
    await restore({ ...bundle, aosArmies: [{ ...item, name: 'Updated' }] }, 'replace')
  ).toBeOK();
  const changed = await request.get('/api/aos-armies/' + item.id, identity(owner));
  expect(await changed.json()).toMatchObject({ id: item.id, name: 'Updated', revision: 1 });
});
