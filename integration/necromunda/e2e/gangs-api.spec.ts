import { test, expect } from './fixtures';

const gang = (id: string, name = id) => ({
  gameSystem: 'necromunda',
  version: 1,
  revision: 0,
  id,
  name,
  house: 'House Orlock',
  budget: 1000,
  credits: 1000,
  reputation: 0,
  campaign: '',
  variant: '',
  notes: '',
  fighters: [],
  vehicles: [],
  stash: []
});

const profileHeaders = (profileId: string) => ({ 'x-depot-profile-id': profileId });

test.describe('Necromunda gang API', () => {
  test('keeps gangs isolated and enforces revisions on writes', async ({
    request,
    e2eProfileId
  }) => {
    const id = `gang-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const headers = profileHeaders(e2eProfileId);
    const create = await request.post('/api/gangs', { headers, data: gang(id, 'Rust Saints') });
    expect(create.status()).toBe(200);
    const created = await create.json();
    expect(created).toMatchObject({ id, name: 'Rust Saints', revision: 0 });

    const otherProfileResponse = await request.post('/api/profiles', {
      data: { displayName: `Gang isolation ${Date.now()}`, kind: 'e2e' }
    });
    expect(otherProfileResponse.ok()).toBeTruthy();
    const otherProfile = ((await otherProfileResponse.json()) as { id: string }).id;
    const otherRead = await request.get('/api/gangs', { headers: profileHeaders(otherProfile) });
    expect(otherRead.status()).toBe(200);
    expect(await otherRead.json()).toEqual([]);

    const update = await request.put(`/api/gangs/${encodeURIComponent(id)}`, {
      headers,
      data: { ...created, name: 'Rust Saints Updated', revision: 0 }
    });
    expect(update.status()).toBe(200);
    const updated = await update.json();
    expect(updated).toMatchObject({ id, name: 'Rust Saints Updated', revision: 1 });

    const stale = await request.put(`/api/gangs/${encodeURIComponent(id)}`, {
      headers,
      data: { ...updated, name: 'Stale write', revision: 0 }
    });
    expect(stale.status()).toBe(412);

    const duplicate = await request.post('/api/gangs', {
      headers,
      data: gang(id, 'Duplicate')
    });
    expect(duplicate.status()).toBe(409);

    const malformed = await request.post('/api/gangs', { headers, data: { id, name: '' } });
    expect(malformed.status()).toBeGreaterThanOrEqual(400);
    expect(malformed.status()).toBeLessThan(500);

    const staleDelete = await request.delete(`/api/gangs/${encodeURIComponent(id)}`, {
      headers: { ...headers, 'If-Match': '0' }
    });
    expect(staleDelete.status()).toBe(412);

    const deleted = await request.delete(`/api/gangs/${encodeURIComponent(id)}`, {
      headers: { ...headers, 'If-Match': String(updated.revision) }
    });
    expect(deleted.status()).toBe(204);
    const missing = await request.get(`/api/gangs/${encodeURIComponent(id)}`, { headers });
    expect(missing.status()).toBe(404);
  });

  test('round-trips gangs through JSON and YAML v1 backups', async ({ request }) => {
    const id = `backup-gang-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    // This test restores the entire backup with conflict=create, including 40K documents.
    // Another scenario may already have saved documents in the shared worker profile.
    const owner = await request.post('/api/profiles', {
      data: { displayName: 'Backup ' + Date.now(), kind: 'e2e' }
    });
    expect(owner.ok()).toBeTruthy();
    const headers = profileHeaders((await owner.json()).id);
    const sourceGang = gang(id, 'Backup Rust Saints');
    const create = await request.post('/api/gangs', { headers, data: sourceGang });
    expect(create.status()).toBe(200);

    const exported = await request.get('/api/export', { headers });
    expect(exported.status()).toBe(200);
    const jsonBundle = await exported.json();
    expect(jsonBundle).toMatchObject({ format: 'depot-user-data', formatVersion: 1 });
    expect(jsonBundle.gangs).toEqual([expect.objectContaining({ id, name: sourceGang.name })]);

    const current = await request.get(`/api/gangs/${encodeURIComponent(id)}`, { headers });
    const currentGang = await current.json();
    expect(
      (
        await request.delete(`/api/gangs/${encodeURIComponent(id)}`, {
          headers: { ...headers, 'If-Match': String(currentGang.revision) }
        })
      ).status()
    ).toBe(204);

    const restoredJson = await request.post('/api/import?conflict=create', {
      headers,
      data: jsonBundle
    });
    expect(restoredJson.status()).toBe(200);
    expect(await restoredJson.json()).toMatchObject({ gangs: 1 });

    const yaml = await request.get('/api/export.yaml', { headers });
    expect(yaml.status()).toBe(200);
    const yamlText = await yaml.text();
    expect(yamlText).toContain('gangs:');

    const restored = await request.get(`/api/gangs/${encodeURIComponent(id)}`, { headers });
    const restoredGang = await restored.json();
    expect(
      (
        await request.delete(`/api/gangs/${encodeURIComponent(id)}`, {
          headers: { ...headers, 'If-Match': String(restoredGang.revision) }
        })
      ).status()
    ).toBe(204);

    const restoredYaml = await request.post('/api/import?conflict=create', {
      headers: { ...headers, 'content-type': 'application/yaml' },
      data: yamlText
    });
    expect(restoredYaml.status()).toBe(200);
    expect(await restoredYaml.json()).toMatchObject({ gangs: 1 });
    const finalRead = await request.get(`/api/gangs/${encodeURIComponent(id)}`, { headers });
    expect(finalRead.status()).toBe(200);
    expect(await finalRead.json()).toMatchObject({ id, name: sourceGang.name });
  });

  test('accepts legacy backups and rolls back a mixed restore on conflict', async ({
    request,
    e2eProfileId
  }) => {
    const headers = profileHeaders(e2eProfileId);
    const id = 'conflict-' + Date.now();
    const legacy = { format: 'depot-user-data', formatVersion: 1, rosters: [], collections: [] };
    const restore = (data: unknown) =>
      request.post('/api/import?conflict=create', { headers, data });
    expect((await restore(legacy)).status()).toBe(200);
    expect((await request.post('/api/gangs', { headers, data: gang(id) })).status()).toBe(200);
    const failed = await restore({
      ...legacy,
      rosters: [{ id, name: id, factionId: 'test' }],
      gangs: [gang(id)]
    });
    expect(failed.status()).toBe(409);
    const backup = await (await request.get('/api/export', { headers })).json();
    expect(backup.rosters).not.toContainEqual(expect.objectContaining({ id }));
    expect(backup.gangs).toContainEqual(expect.objectContaining({ id, revision: 0 }));
    expect((await request.delete('/api/gangs/' + id, { headers })).status()).toBe(400);
    expect(
      (
        await request.put('/api/gangs/' + id, {
          headers,
          data: { ...gang(id), revision: undefined }
        })
      ).status()
    ).toBe(400);
  });

  test('persists a profile-scoped Necromunda collection with optimistic revisions', async ({
    request
  }) => {
    // This test leaves an item behind. A browser test may reuse the worker's profile.
    const owner = await request.post('/api/profiles', {
      data: { displayName: `Collection owner ${Date.now()}`, kind: 'e2e' }
    });
    expect(owner.ok()).toBeTruthy();
    const headers = profileHeaders((await owner.json()).id);
    const item = {
      id: `fighter-${Date.now()}`,
      kind: 'Fighter',
      house: 'House Orlock',
      name: 'Rivet',
      quantity: 2,
      state: 'Built',
      notes: 'Two fighters ready for the next cycle.'
    } as const;
    const absent = await request.get('/api/necromunda/collection', { headers });
    expect(absent.status()).toBe(200);
    expect(await absent.json()).toEqual({ revision: 0, items: [] });

    const first = await request.put('/api/necromunda/collection', {
      headers,
      data: { revision: 0, items: [item] }
    });
    expect(first.status()).toBe(200);
    const saved = await first.json();
    expect(saved).toMatchObject({ revision: expect.any(Number), items: [item] });
    expect(saved.revision).toBeGreaterThan(0);

    const read = await request.get('/api/necromunda/collection', { headers });
    expect(read.status()).toBe(200);
    expect(await read.json()).toEqual(saved);

    const stale = await request.put('/api/necromunda/collection', {
      headers,
      data: { revision: 0, items: [] }
    });
    expect(stale.status()).toBe(412);

    const invalid = await request.put('/api/necromunda/collection', {
      headers,
      data: { revision: saved.revision, items: [{ ...item, kind: 'Invalid' }] }
    });
    expect(invalid.status()).toBeGreaterThanOrEqual(400);
    expect(invalid.status()).toBeLessThan(500);

    const other = await request.post('/api/profiles', {
      data: { displayName: `Collection isolation ${Date.now()}`, kind: 'e2e' }
    });
    expect(other.ok()).toBeTruthy();
    const otherId = ((await other.json()) as { id: string }).id;
    const isolated = await request.get('/api/necromunda/collection', {
      headers: profileHeaders(otherId)
    });
    expect(isolated.status()).toBe(200);
    expect(await isolated.json()).toEqual({ revision: 0, items: [] });

    const updated = await request.put('/api/necromunda/collection', {
      headers,
      data: { revision: saved.revision, items: [{ ...item, quantity: 3 }] }
    });
    expect(updated.status()).toBe(200);
    expect(await updated.json()).toMatchObject({ items: [{ id: item.id, quantity: 3 }] });
    const bundle = await (await request.get('/api/export', { headers })).json();
    expect(bundle.necromundaCollection.items[0].quantity).toBe(3);
    const target = profileHeaders(otherId);
    const restore = () =>
      request.post('/api/import?conflict=create', { headers: target, data: bundle });
    expect((await restore()).status()).toBe(200);
    expect((await restore()).status()).toBe(409);
    const yaml = await (await request.get('/api/export.yaml', { headers })).text();
    expect(yaml).toContain('necromundaCollection:');
    expect(
      (
        await request.post('/api/import?conflict=replace', {
          headers: { ...target, 'content-type': 'application/yaml' },
          data: yaml
        })
      ).status()
    ).toBe(200);
    const legacy = { format: 'depot-user-data', formatVersion: 1, rosters: [], collections: [] };
    expect(
      (
        await request.post('/api/import?conflict=replace', { headers: target, data: legacy })
      ).status()
    ).toBe(200);
    const restored = await (
      await request.get('/api/necromunda/collection', { headers: target })
    ).json();
    expect(restored.items).toEqual(bundle.necromundaCollection.items);
  });
});
