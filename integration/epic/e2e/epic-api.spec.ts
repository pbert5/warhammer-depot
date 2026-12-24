import { test, expect } from './fixtures';

const army = (id: string, name = id) => ({
  gameSystem: 'epic-40k',
  version: 1,
  revision: 0,
  id,
  name,
  faction: 'Adeptus Mechanicus',
  budget: 3000,
  notes: '',
  detachments: [
    {
      id: 'detachment-1',
      name: 'Cohort',
      template: 'battleline',
      notes: '',
      entries: [
        { id: 'entry-1', name: 'Warhound', role: 'Titan', quantity: 1, points: 250, notes: '' }
      ]
    }
  ]
});

const profileHeaders = (profileId: string) => ({ 'x-depot-profile-id': profileId });

test.describe('Epic 40,000 army API', () => {
  test('keeps armies private and enforces revisions and delete preconditions', async ({
    request,
    e2eProfileId
  }) => {
    const id = `epic-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const headers = profileHeaders(e2eProfileId);
    const create = await request.post('/api/epic-armies', {
      headers,
      data: army(id, 'Steel Cohort')
    });
    expect(create.status()).toBe(200);
    expect(create.headers()['cache-control']).toBe('no-store');
    const created = await create.json();
    expect(created).toMatchObject({ id, name: 'Steel Cohort', revision: 0 });

    const other = await request.post('/api/profiles', {
      data: { displayName: `Epic ${Date.now()}`, kind: 'e2e' }
    });
    expect(other.ok()).toBeTruthy();
    const otherId = ((await other.json()) as { id: string }).id;
    expect(
      await (await request.get('/api/epic-armies', { headers: profileHeaders(otherId) })).json()
    ).toEqual([]);

    const otherHeaders = profileHeaders(otherId);
    expect((await request.get('/api/epic-armies/' + id, { headers: otherHeaders })).status()).toBe(
      404
    );
    expect(
      (
        await request.post('/api/epic-armies', {
          headers: otherHeaders,
          data: army(id, 'Second profile')
        })
      ).status()
    ).toBe(200);
    expect((await request.delete('/api/epic-armies/' + id, { headers })).status()).toBe(400);
    const update = await request.put(`/api/epic-armies/${encodeURIComponent(id)}`, {
      headers,
      data: { ...created, name: 'Steel Cohort Updated', revision: 0 }
    });
    expect(update.status()).toBe(200);
    const updated = await update.json();
    expect(updated.revision).toBe(1);
    expect(
      (
        await request.put(`/api/epic-armies/${encodeURIComponent(id)}`, {
          headers,
          data: { ...updated, revision: 0 }
        })
      ).status()
    ).toBe(412);
    expect((await request.post('/api/epic-armies', { headers, data: army(id) })).status()).toBe(
      409
    );
    expect(
      (
        await request.delete(`/api/epic-armies/${encodeURIComponent(id)}`, {
          headers: { ...headers, 'If-Match': '0' }
        })
      ).status()
    ).toBe(412);
    expect(
      (
        await request.delete(`/api/epic-armies/${encodeURIComponent(id)}`, {
          headers: { ...headers, 'If-Match': String(updated.revision) }
        })
      ).status()
    ).toBe(204);
    expect(
      (await request.get(`/api/epic-armies/${encodeURIComponent(id)}`, { headers })).status()
    ).toBe(404);
  });

  test('round-trips Epic armies through JSON and YAML backups atomically', async ({ request }) => {
    const owner = await request.post('/api/profiles', {
      data: { displayName: `Epic backup ${Date.now()}`, kind: 'e2e' }
    });
    const headers = profileHeaders(((await owner.json()) as { id: string }).id);
    const id = `epic-backup-${Date.now()}`;
    const source = army(id, 'Backup Cohort');
    expect((await request.post('/api/epic-armies', { headers, data: source })).status()).toBe(200);
    const exported = await request.get('/api/export', { headers });
    expect(exported.status()).toBe(200);
    const bundle = await exported.json();
    expect(bundle.epicArmies).toEqual([expect.objectContaining({ id, name: source.name })]);

    const current = await (await request.get(`/api/epic-armies/${id}`, { headers })).json();
    expect(
      (
        await request.delete(`/api/epic-armies/${id}`, {
          headers: { ...headers, 'If-Match': String(current.revision) }
        })
      ).status()
    ).toBe(204);
    const restored = await request.post('/api/import?conflict=create', { headers, data: bundle });
    expect(restored.status()).toBe(200);
    expect(await restored.json()).toMatchObject({ epicArmies: 1 });

    const { epicArmies, ...legacy } = bundle;
    expect(
      (await request.post('/api/import?conflict=replace', { headers, data: legacy })).status()
    ).toBe(200);
    expect((await request.get('/api/epic-armies/' + id, { headers })).status()).toBe(200);
    const yaml = await request.get('/api/export.yaml', { headers });
    const content = await yaml.text();
    expect(content).toContain('epicArmies:');
    const yamlRestore = await request.post('/api/import?conflict=replace', {
      headers: { ...headers, 'content-type': 'application/yaml' },
      data: content
    });
    expect(yamlRestore.status()).toBe(200);
    expect(await (await request.get('/api/epic-armies/' + id, { headers })).json()).toMatchObject({
      ...source,
      revision: 1
    });
    const invalid = await request.post('/api/import?conflict=replace', {
      headers,
      data: { ...bundle, epicArmies: [{ ...source, budget: -1 }] }
    });
    expect(invalid.status()).toBe(400);
    const conflictId = `epic-conflict-${Date.now()}`;
    const failed = await request.post('/api/import?conflict=create', {
      headers,
      data: {
        ...bundle,
        rosters: [{ id: conflictId, name: conflictId, factionId: 'test' }],
        epicArmies: [army(id)]
      }
    });
    expect(failed.status()).toBe(409);
    const read = await request.get('/api/rosters/' + conflictId, { headers });
    expect(read.status()).toBe(200);
    expect(await read.json()).toBeNull();
    const after = await (await request.get('/api/export', { headers })).json();
    expect(after.rosters).not.toContainEqual(expect.objectContaining({ id: conflictId }));
    expect(after.epicArmies).toMatchObject([{ ...source, revision: 1 }]);
  });
});
