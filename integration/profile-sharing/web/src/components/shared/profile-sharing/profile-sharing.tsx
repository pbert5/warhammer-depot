import { useEffect, useState, type FC } from 'react';
import { Share2 } from 'lucide-react';

import { Button, SelectField, Sheet } from '@/components/ui';
import { hideReservedProfiles, profilesApi, type Profile } from '@/data/profiles';

type SharingAccess = 'edit' | 'view';
type SharingScope = 'private' | 'all' | 'selected';

export interface SharingInfo {
  ownerId: string;
  ownerName?: string;
  access: 'owner' | SharingAccess;
  revision?: string;
}

export function portableDocument<T extends { id: string; _sharing?: SharingInfo }>(document: T): Omit<T, '_sharing'> {
  const { _sharing, ...content } = document;
  const prefix = _sharing && _sharing.access !== 'owner' ? `shared~${_sharing.ownerId}~` : '';
  return { ...content, id: content.id.startsWith(prefix) ? content.id.slice(prefix.length) : content.id };
}

interface Props {
  kind: 'rosters' | 'collections';
  documentId: string;
  documentName: string;
  sharing?: SharingInfo;
  onSaved?: () => void;
}

type Settings = {
  scope: SharingScope;
  access: SharingAccess;
  profiles: Array<{ profileId: string; access: SharingAccess }>;
};

const scopeOptions: { value: SharingScope; label: string }[] = [
  { value: 'private', label: 'Only me' },
  { value: 'all', label: 'All profiles' },
  { value: 'selected', label: 'Selected profiles' }
];

const accessOptions: { value: SharingAccess; label: string }[] = [
  { value: 'edit', label: 'Can edit' },
  { value: 'view', label: 'View only' }
];

const ShareSheet: FC<Props> = ({ kind, documentId, documentName, sharing, onSaved }) => {
  const [open, setOpen] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [scope, setScope] = useState<SharingScope>('private');
  const [access, setAccess] = useState<SharingAccess>('edit');
  const [selected, setSelected] = useState<Record<string, SharingAccess>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ownDocument = !sharing || sharing.access === 'owner';
  const url = `/api/${kind}/${encodeURIComponent(documentId)}/sharing`;

  useEffect(() => {
    if (!open || !ownDocument) return;
    const request = new AbortController();
    const closeForProfileSwitch = () => {
      request.abort();
      setOpen(false);
      setProfileId(null);
    };
    window.addEventListener('depot:profile-changed', closeForProfileSwitch);

    const load = async () => {
      const { active, profiles: available } = await profilesApi.list();
      if (request.signal.aborted) return;
      const response = await fetch(url, {
        signal: request.signal,
        headers: { 'x-depot-profile-id': active.id }
      });
      if (!response.ok) throw new Error(`Unable to load access (${response.status})`);
      const settings: Settings = await response.json();
      if (request.signal.aborted) return;
      setScope(settings.scope);
      setAccess(settings.access);
      setSelected(Object.fromEntries(settings.profiles.map((entry) => [entry.profileId, entry.access])));
      setProfiles(hideReservedProfiles(available).filter((entry) => entry.kind === 'main' && entry.id !== active.id));
      setProfileId(active.id);
    };
    void load().catch((reason: unknown) => {
      if (!request.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load access');
    });

    return () => {
      request.abort();
      window.removeEventListener('depot:profile-changed', closeForProfileSwitch);
    };
  }, [open, ownDocument, url]);

  if (!ownDocument) return null;

  const save = async () => {
    if (!profileId || saving) return;
    setSaving(true);
    setError(null);
    try {
      const body: Settings = {
        scope,
        access,
        profiles: scope === 'selected'
          ? Object.entries(selected).map(([id, permission]) => ({ profileId: id, access: permission }))
          : []
      };
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', 'x-depot-profile-id': profileId },
        body: JSON.stringify(body)
      });
      if (!response.ok) throw new Error(`Unable to save access (${response.status})`);
      setOpen(false);
      onSaved?.();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Unable to save access');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        className="self-start"
        onClick={() => {
          setProfileId(null);
          setError(null);
          setOpen(true);
        }}
        data-testid={`manage-sharing-${kind}`}
      >
        <Share2 size={16} aria-hidden="true" />
        Manage access
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Manage access"
        subtitle={documentName}
        data-testid={`sharing-sheet-${kind}`}
      >
        {!profileId && !error ? <p className="text-sm text-muted">Loading access…</p> : null}
        {profileId ? (
          <div className="flex flex-col gap-4">
            <SelectField
              label="Who can access this?"
              value={scope}
              onChange={(event) => setScope(event.target.value as SharingScope)}
              options={scopeOptions}
              disabled={saving}
            />
            {scope === 'all' ? (
              <SelectField
                label="Default access"
                value={access}
                onChange={(event) => setAccess(event.target.value as SharingAccess)}
                options={accessOptions}
                disabled={saving}
              />
            ) : null}
            {scope === 'selected' ? (
              <fieldset className="flex flex-col gap-2" disabled={saving}>
                <legend className="text-sm font-semibold text-foreground">Profiles</legend>
                {profiles.length === 0 ? (
                  <p className="text-sm text-muted">Create another profile to share with it.</p>
                ) : profiles.map((profile) => {
                  const checked = profile.id in selected;
                  return (
                    <div key={profile.id} className="flex items-center gap-3 text-sm">
                      <label className="flex min-w-0 flex-1 items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) => {
                            const enabled = event.target.checked;
                            setSelected((current) => {
                              const next = { ...current };
                              if (enabled) next[profile.id] = 'edit';
                              else delete next[profile.id];
                              return next;
                            });
                          }}
                        />
                        <span className="min-w-0 [overflow-wrap:anywhere]">{profile.displayName}</span>
                      </label>
                      {checked ? (
                        <select
                          className="rounded border border-border-subtle bg-surface px-2 py-1 text-xs"
                          value={selected[profile.id]}
                          aria-label={`Access for ${profile.displayName}`}
                          onChange={(event) =>
                            setSelected((current) => ({
                              ...current,
                              [profile.id]: event.target.value as SharingAccess
                            }))
                          }
                        >
                          {accessOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                        </select>
                      ) : null}
                    </div>
                  );
                })}
              </fieldset>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button
                onClick={() => void save()}
                disabled={saving || (scope === 'selected' && Object.keys(selected).length === 0)}
                data-testid={`save-sharing-${kind}`}
              >
                {saving ? 'Saving…' : 'Save access'}
              </Button>
            </div>
          </div>
        ) : null}
        {error ? <p className="text-sm text-danger-fg" role="alert">{error}</p> : null}
      </Sheet>
    </>
  );
};

export default ShareSheet;
