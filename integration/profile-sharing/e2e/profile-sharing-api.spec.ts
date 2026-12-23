import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';

type Access = 'owner' | 'edit' | 'view';
const reservedFixture = '00000000-0000-0000-0000-000000000002';
type SharedDocument = {
  id: string;
  name: string;
  factionId: string;
  collectionId?: string | null;
  _sharing?: { ownerId: string; ownerName: string; access: Access; revision: string };
};

async function profile(request: APIRequestContext, name: string, kind = 'main') {
  const response = await request.post('/api/profiles', { data: { displayName: name, kind } });
  await expect(response).toBeOK();
  return (await response.json() as { id: string }).id;
}

const identity = (id: string) => ({ headers: { 'x-depot-profile-id': id } });

for (const kind of ['rosters', 'collections']) {
  test(`${kind} share one editable document across selected and all profiles`, async ({ request }) => {
    const owner = await profile(request, 'Sharing owner');
    const editor = await profile(request, 'Selected editor');
    const excluded = await profile(request, 'Initially excluded');
    const fixture = await profile(request, 'Sharing E2E fixture', 'e2e');
    const document = { id: randomUUID(), name: 'Original', factionId: 'space-marines' };
    const library = `/api/${kind}`;
    const own = `${library}/${document.id}`;
    const settings = `${own}/sharing`;
    const sharedId = `shared~${owner}~${document.id}`;
    const incoming = `${library}/${encodeURIComponent(sharedId)}`;

    await expect(await request.put(own, { ...identity(owner), data: document })).toBeOK();
    await expect(await request.put(own, {
      ...identity(editor), data: { ...document, name: 'Same ID, private copy' }
    })).toBeOK();
    expect(await request.get(library, identity(editor)).then(r => r.json())).toEqual([
      expect.objectContaining({ id: document.id, name: 'Same ID, private copy' })
    ]);

    try {
      await expect(await request.put(settings, {
        ...identity(owner), data: { scope: 'selected', profiles: [{ profileId: editor }] }
      })).toBeOK();
      for (const invalidRecipients of [[fixture], [reservedFixture], [editor, editor], ['invalid-id']]) {
        const rejected = await request.put(settings, {
          ...identity(owner), data: { scope: 'selected', profiles: invalidRecipients.map(profileId => ({ profileId })) }
        });
        expect(rejected.status()).toBe(400);
      }
      expect(await request.get(own, identity(excluded)).then(r => r.json())).toBeNull();
      const received = await request.get(incoming, identity(editor));
      await expect(received).toBeOK();
      const copy = await received.json() as SharedDocument;
      expect(copy).toMatchObject({
        id: sharedId, name: 'Original',
        _sharing: { ownerId: owner, ownerName: 'Sharing owner', access: 'edit', revision: expect.any(String) }
      });
      const visible = await request.get(library, identity(editor)).then(r => r.json()) as SharedDocument[];
      expect(visible.map(({ id }) => id).sort()).toEqual([document.id, sharedId].sort());
      expect((await request.get(incoming, identity(excluded))).status()).toBe(404);
      expect((await request.get(`${incoming}/sharing`, identity(editor))).status()).toBeGreaterThanOrEqual(400);
      const ownerSnapshot = await request.get(own, identity(owner)).then(r => r.json()) as SharedDocument;
      expect(ownerSnapshot._sharing?.access).toBe('owner');

      const editOptions = {
        headers: { ...identity(editor).headers, 'if-match': copy._sharing!.revision },
        data: { ...copy, name: 'Recipient edit' }
      };
      await expect(await request.put(incoming, editOptions)).toBeOK();
      expect((await request.put(incoming, editOptions)).status()).toBe(412);
      expect((await request.put(own, {
        headers: { ...identity(owner).headers, 'if-match': ownerSnapshot._sharing!.revision },
        data: { ...document, name: 'Stale owner edit' }
      })).status()).toBe(412);
      expect(await request.get(own, identity(owner)).then(r => r.json())).toMatchObject({ name: 'Recipient edit' });
      expect(await request.get(own, identity(editor)).then(r => r.json())).toMatchObject({ name: 'Same ID, private copy' });
      expect((await request.delete(incoming, identity(editor))).status()).toBe(403);
      const ownerBackup = await request.get('/api/export', identity(owner)).then(r => r.json());
      expect(ownerBackup[kind]).toEqual([{ ...document, name: 'Recipient edit' }]);

      await expect(await request.put(settings, {
        ...identity(owner), data: { scope: 'all', access: 'view' }
      })).toBeOK();
      const future = await profile(request, 'Joined after sharing');
      const view = await request.get(incoming, identity(future)).then(r => r.json()) as SharedDocument;
      expect(view._sharing?.access).toBe('view');
      expect((await request.put(incoming, {
        headers: { ...identity(future).headers, 'if-match': view._sharing!.revision },
        data: { ...view, name: 'Forbidden edit' }
      })).status()).toBe(403);
      expect(await request.get(incoming, identity(excluded)).then(r => r.json())).toMatchObject({
        name: 'Recipient edit', _sharing: { access: 'view' }
      });
      expect((await request.get(incoming, identity(fixture))).status()).toBe(404);
      expect((await request.get(incoming, identity(reservedFixture))).status()).toBe(404);
      const backup = await request.get('/api/export', identity(future)).then(r => r.json());
      expect(backup[kind]).toEqual([]);

      await expect(await request.put(settings, {
        ...identity(owner), data: { scope: 'private' }
      })).toBeOK();
      expect((await request.get(incoming, identity(future))).status()).toBe(404);
      expect(await request.get(library, identity(future)).then(r => r.json())).toEqual([]);
    } finally {
      await request.delete(own, identity(owner));
      await request.delete(own, identity(editor));
    }
  });
}

test('shared rosters resolve their linked collection in the owner namespace', async ({ request }) => {
  const owner = await profile(request, 'Linked document owner');
  const viewer = await profile(request, 'Linked document viewer');
  const id = randomUUID();
  const collectionId = randomUUID();
  const roster = `/api/rosters/${id}`;
  const collection = `/api/collections/${collectionId}`;
  const document = { factionId: 'space-marines' };
  const incoming = `/api/rosters/shared~${owner}~${id}`;
  const viewOnly = { scope: 'selected', profiles: [{ profileId: viewer, access: 'view' }] };

  await expect(await request.put(collection, {
    ...identity(owner), data: { ...document, id: collectionId, name: 'Owner collection' }
  })).toBeOK();
  await expect(await request.put(collection, {
    ...identity(viewer), data: { ...document, id: collectionId, name: 'Unrelated collection' }
  })).toBeOK();
  await expect(await request.put(roster, {
    ...identity(owner), data: { ...document, id, collectionId, name: 'Linked roster' }
  })).toBeOK();

  try {
    await expect(await request.put(`${roster}/sharing`, { ...identity(owner), data: viewOnly })).toBeOK();
    const hidden = await request.get(incoming, identity(viewer)).then(r => r.json()) as SharedDocument;
    expect(hidden.collectionId ?? null).toBeNull();

    await expect(await request.put(`${collection}/sharing`, { ...identity(owner), data: viewOnly })).toBeOK();
    const visible = await request.get(incoming, identity(viewer)).then(r => r.json()) as SharedDocument;
    expect(visible.collectionId).toBe(`shared~${owner}~${collectionId}`);
  } finally {
    await request.delete(roster, identity(owner));
    await request.delete(collection, identity(owner));
    await request.delete(collection, identity(viewer));
  }
});
