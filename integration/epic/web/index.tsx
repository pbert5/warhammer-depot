import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Download, Pencil, Plus, Trash2 } from 'lucide-react';
import AppLayout from '@/components/layout';
import { puppyConfirmation } from '@/configuration/puppy-copy';
import ImportButton from '@/components/shared/import-button';
import { Alert, Button, Card, Loader, Sheet } from '@/components/ui';
import { useProfileContext } from '@/contexts/profile/context';
import { Link, useNavigate } from '@/lib/navigation';
import { downloadFile } from '@/utils/file';
import { createId } from '@/utils/id';
import { armyPoints, validateEpicArmy, type EpicArmy } from './epic-model';
import { ArmyForm, FactionChooser } from './army-form';
import ArmyEditor from './editor';
import { Reference } from './reference';
import catalogue from './catalogue.json';
import { EpicPortrait, epicFactionForTemplate, epicFactionPhoto, epicPhotoFor } from './epic-art';

const home = '/epic-40k';
const detail = (id: string) => home + '/armies/' + encodeURIComponent(id);
const message = (cause: unknown) =>
  cause instanceof Error ? cause.message : 'Could not reach Depot. Check your connection.';

async function request<T>(profileId: string, id?: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch('/api/epic-armies' + (id ? '/' + encodeURIComponent(id) : ''), {
    ...options,
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      'x-depot-profile-id': profileId,
      ...options.headers
    }
  });
  if (response.status === 412)
    throw new Error('This army changed in another window. Reload to see the latest version.');
  if (response.status === 404) throw new Error('This army is unavailable in the current profile.');
  if (!response.ok)
    throw new Error((await response.json().catch(() => null))?.error || 'Could not save the army.');
  return response.status === 204 ? (undefined as T) : response.json();
}

type Panel =
  | { title: 'New army'; faction?: string; template?: string }
  | { title: 'Edit army' | 'Delete army' }
  | { title: 'Import army'; army: EpicArmy };

function Library({ profileId, armyId }: { profileId: string; armyId?: string }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const presetId = new URLSearchParams(search).get('detachment');
  const preset = !armyId && catalogue.detachments.find((d) => d.id === presetId);
  const [panel, setPanel] = useState<Panel | undefined>(() =>
    preset ? { title: 'New army', faction: preset.faction, template: preset.id } : undefined
  );
  const [armies, setArmies] = useState<EpicArmy[]>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const army = armyId ? armies?.[0] : undefined;

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const load = armyId
      ? request<EpicArmy>(profileId, armyId, options).then((a) => [a])
      : request<EpicArmy[]>(profileId, undefined, options);
    load.then(setArmies).catch((cause) => {
      if (!controller.signal.aborted) setError(message(cause));
    });
    return () => controller.abort();
  }, [profileId, armyId]);

  function show(next?: Panel) {
    setError('');
    setPanel(next);
    if (!next && preset) navigate(home, { replace: true });
  }

  async function run(action: () => Promise<void>) {
    if (busy) return false;
    setBusy(true);
    setError('');
    try {
      await action();
      return true;
    } catch (cause) {
      setError(message(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const save = (next: EpicArmy) =>
    run(async () => {
      const saved = await request<EpicArmy>(profileId, army?.id, {
        method: army ? 'PUT' : 'POST',
        body: JSON.stringify(validateEpicArmy(next))
      });
      setPanel(undefined);
      if (army) setArmies([saved]);
      else navigate(detail(saved.id), { replace: !!preset });
    });

  const remove = (target: EpicArmy) =>
    void run(async () => {
      await request(profileId, target.id, {
        method: 'DELETE',
        headers: { 'If-Match': String(target.revision) }
      });
      navigate(home, { replace: true });
    });

  const preview = ([file]: File[]) =>
    void run(async () => {
      if (file.size > 10000000) throw new Error('Choose an army file under 10 MB.');
      let raw: unknown;
      try {
        raw = JSON.parse(await file.text());
      } catch {
        throw new Error('Choose a valid JSON file containing one Epic army.');
      }
      const imported = validateEpicArmy(raw);
      show({ title: 'Import army', army: { ...imported, id: createId(), revision: 0 } });
    });

  const warning = error && (
    <Alert role="alert" variant="error" title="Epic 40,000">
      <p className="text-sm">{error}</p>
      <Button className="mt-2" size="sm" variant="secondary" onClick={() => location.reload()}>
        Reload
      </Button>
    </Alert>
  );

  const title = army?.name ?? (armyId ? 'Army' : 'Epic 40,000');
  return (
    <AppLayout
      title={armyId ? title + ' · Epic 40,000' : title}
      heading={{ title, subtitle: army?.faction ?? 'Third edition · 1997' }}
      back={armyId ? { to: home, label: 'Armies' } : undefined}
      toolbar={
        !armyId && armies ? (
          <Button disabled={busy} onClick={() => show({ title: 'New army' })}>
            <Plus size={16} /> New army
          </Button>
        ) : undefined
      }
      actions={
        army
          ? [
              {
                icon: <Pencil size={16} />,
                ariaLabel: 'Edit army',
                disabled: busy,
                onClick: () => show({ title: 'Edit army' })
              }
            ]
          : undefined
      }
    >
      <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
        {!panel && warning}
        {!armies && !error && <Loader className="mx-auto my-8" />}
        {!armyId && (
          <>
            {armies?.length === 0 && (
              <FactionChooser choose={(faction) => show({ title: 'New army', faction })} />
            )}
            {armies && armies.length > 0 && (
              <section className="grid gap-2 sm:grid-cols-2" aria-label="Your armies">
                {armies.map((a) => {
                  const cover = a.detachments
                    .map(({ template }) => epicPhotoFor(
                      epicFactionForTemplate(template) ?? a.faction,
                      'detachment',
                      template
                    ))
                    .find(Boolean) ?? epicFactionPhoto(a.faction);
                  return (
                  <div key={a.id} className="flex min-w-0 items-center gap-2">
                    <EpicPortrait
                      asset={cover}
                      name={a.name}
                      className="size-16 shrink-0"
                    />
                    <Link to={detail(a.id)} className="min-w-0 flex-1 focus-ring-primary">
                      <Card interactive className="flex h-full items-center justify-between gap-3">
                        <div className="grid min-w-0 gap-1">
                          <span className="type-label">{a.faction}</span>
                          <h2 className="font-bold text-foreground">{a.name}</h2>
                          <p className="text-sm text-muted">
                            {a.detachments.length}{' '}
                            {a.detachments.length === 1 ? 'detachment' : 'detachments'} ·{' '}
                            {armyPoints(a).toLocaleString()} pts
                          </p>
                        </div>
                        <ArrowRight className="shrink-0 text-accent" size={16} />
                      </Card>
                    </Link>
                  </div>
                  );
                })}
              </section>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to={home + '/reference'}
                className="focus-ring-primary flex items-center gap-2 text-sm font-bold text-accent"
              >
                <BookOpen size={16} /> Browse reference
              </Link>
              {armies && (
                <ImportButton
                  label="Import army"
                  disabled={busy}
                  accept="application/json,.json"
                  onFilesSelected={preview}
                />
              )}
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Armies are private to this profile. Import a Depot Epic army JSON file to create a
              separate copy.
            </p>
          </>
        )}
        {army && (
          <>
            <ArmyEditor army={army} busy={busy} save={save} error={error} />
            <div className="flex flex-wrap justify-between gap-2 border-t border-border-subtle pt-3">
              <Button
                variant="secondary"
                onClick={() => downloadFile(army.name + '.json', JSON.stringify(army))}
              >
                <Download size={16} /> Export army
              </Button>
              <Button
                variant="ghost"
                className="text-danger-fg"
                disabled={busy}
                onClick={() => show({ title: 'Delete army' })}
              >
                <Trash2 size={16} /> Delete army
              </Button>
            </div>
          </>
        )}
      </div>
      {panel && armies && (
        <Sheet open title={panel.title} onClose={() => !busy && show()}>
          {(panel.title === 'New army' || panel.title === 'Edit army') && (
            <ArmyForm
              initial={army}
              busy={busy}
              save={save}
              faction={panel.title === 'New army' ? panel.faction : undefined}
              template={panel.title === 'New army' ? panel.template : undefined}
            />
          )}
          {panel.title === 'Delete army' && army && (
            <div className="grid gap-4 text-sm text-body [overflow-wrap:anywhere]">
              <p data-puppy-original="">
                {puppyConfirmation('Permanently delete')}{' '}
                <strong>{army.name}</strong> and all of its detachments?
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" disabled={busy} onClick={() => show()}>
                  Cancel
                </Button>
                <Button variant="error" disabled={busy} onClick={() => remove(army)}>
                  Delete army
                </Button>
              </div>
            </div>
          )}
          {panel.title === 'Import army' && (
            <div className="grid gap-3 [overflow-wrap:anywhere]">
              <h3 className="font-bold text-foreground">{panel.army.name}</h3>
              <p className="text-sm text-body">
                {panel.army.faction} · {panel.army.detachments.length} detachments ·{' '}
                {armyPoints(panel.army).toLocaleString()} pts
              </p>
              <Button disabled={busy} onClick={() => void save(panel.army)}>
                Import as new army
              </Button>
            </div>
          )}
          {warning}
        </Sheet>
      )}
    </AppLayout>
  );
}

export default function Epic() {
  const { armyId } = useParams();
  const { pathname } = useLocation();
  const { profile, loading, refresh } = useProfileContext();
  if (pathname.startsWith(home + '/reference')) return <Reference />;
  if (!profile)
    return (
      <AppLayout title="Epic 40,000" heading={{ title: 'Epic 40,000' }}>
        {loading ? (
          <Loader />
        ) : (
          <Alert variant="warning" title="Connect to Depot to manage armies">
            <Button variant="secondary" onClick={() => void refresh()}>
              Retry
            </Button>
          </Alert>
        )}
      </AppLayout>
    );
  return <Library key={profile.id + '/' + (armyId ?? '')} profileId={profile.id} armyId={armyId} />;
}
