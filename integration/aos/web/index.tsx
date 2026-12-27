import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Download, Pencil, Plus } from 'lucide-react';
import AppLayout from '@/components/layout';
import { puppyConfirmation } from '@/configuration/puppy-copy';
import { Alert, Button, Loader, Sheet } from '@/components/ui';
import { CardNavigation } from '@/components/shared/card-navigation';
import ImportButton from '@/components/shared/import-button';
import { useProfileContext } from '@/contexts/profile/context';
import { Link, useNavigate } from '@/lib/navigation';
import { downloadFile } from '@/utils/file';
import { factions, type Faction, type Profile } from './catalogue';
import { armyCost, copyArmy, fromProfile, validateArmy, type Army, type Unit } from './army-model';
import { Library, home, detail } from './library';
import { ArmyEditor, UnitEditor } from './editors';
import { ArmyDetail, UnitDetails } from './army-detail';
import Reference from './reference';
import { AosPortrait, aosPhotoFor } from './aos-art';
import { groups, rosterText } from './roster';

import { requestArmy as request, requestCollection } from './request';
import { Collections, collectionHome } from './collections';
import { ArmyStock } from './army-stock';
import type { AosCollection } from './army-model';

type Panel =
  | { title: 'New army'; faction?: string; preset?: Profile }
  | { title: 'Edit army' }
  | { title: 'Delete army' }
  | { title: 'Add unit'; regiment?: number }
  | { title: 'Unit details'; unitId: string }
  | { title: 'Edit unit'; unit: Unit; returnToDetails?: boolean }
  | { title: 'Remove unit'; unit: Unit }
  | { title: 'Import army' | 'Duplicate army'; copy: Army };

function Armies({
  profileId,
  armyId,
  faction,
  preset
}: {
  profileId: string;
  armyId?: string;
  faction?: Faction;
  preset?: Profile;
}) {
  const navigate = useNavigate();
  const [items, setItems] = useState<Army[]>();
  const [panel, setPanel] = useState<Panel | undefined>(() =>
    !armyId && faction ? { title: 'New army', faction: faction.name, preset } : undefined
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const army = armyId ? items?.[0] : undefined;
  const [collections, setCollections] = useState<AosCollection[]>();
  const [collectionError, setCollectionError] = useState('');
  const needsCollections =
    !!army?.collectionId || panel?.title === 'New army' || panel?.title === 'Edit army';
  useEffect(() => {
    if (!needsCollections) return;
    const controller = new AbortController();
    const { signal } = controller;
    setCollectionError('');
    requestCollection<AosCollection[]>(profileId, undefined, { signal })
      .then((rows) => {
        if (!signal.aborted) setCollections(rows);
      })
      .catch(() => {
        if (!signal.aborted)
          setCollectionError('Could not load collections. Reload to check owned models.');
      });
    return () => controller.abort();
  }, [profileId, needsCollections]);
  const collection = collections?.find(
    (item) => item.id === army?.collectionId && item.faction === army?.faction
  );
  const selectedUnit =
    panel?.title === 'Unit details'
      ? army?.units.find((unit) => unit.id === panel.unitId)
      : undefined;
  const unitOrder = army
    ? groups(army).flatMap(({ members }) => members.map((unit) => unit.id))
    : [];
  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    const { signal } = controller;
    const load = armyId
      ? request<Army>(profileId, armyId, { signal }).then((army) => [army])
      : request<Army[]>(profileId, undefined, { signal });
    load
      .then((rows) => {
        if (!signal.aborted) setItems(rows);
      })
      .catch((cause) => {
        if (!signal.aborted) setError(cause.message);
      });
    return () => {
      active.current = false;
      controller.abort();
    };
  }, [profileId, armyId]);

  const show = (next?: Panel) => {
    setError('');
    setPanel(next);
  };
  const close = () =>
    show(
      panel?.title === 'Edit unit' && panel.returnToDetails
        ? { title: 'Unit details', unitId: panel.unit.id }
        : undefined
    );
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      if (active.current)
        setError(cause instanceof Error ? cause.message : 'Could not reach Depot. Try again.');
    } finally {
      if (active.current) setBusy(false);
    }
  };
  const save = (next: Army, create = !army) =>
    void run(async () => {
      if (panel?.title === 'New army' && panel.preset && panel.faction === next.faction)
        next = { ...next, units: [fromProfile(panel.preset, 1, panel.preset.hero)] };
      const saved = await request<Army>(profileId, create ? undefined : armyId, {
        method: create ? 'POST' : 'PUT',
        body: JSON.stringify(validateArmy(next))
      });
      if (!active.current) return;
      close();
      if (create) navigate(detail(saved.id), { replace: !!faction });
      else setItems([saved]);
    });
  const remove = (target: Army) =>
    void run(async () => {
      await request(profileId, target.id, {
        method: 'DELETE',
        headers: { 'If-Match': String(target.revision) }
      });
      if (active.current) navigate(home, { replace: true });
    });
  const preview = ([file]: File[]) =>
    void run(async () => {
      if (file.size > 5000000) throw new Error('Choose a single army JSON file under 5 MB.');
      const raw = await file.text();
      let input: unknown;
      try {
        input = JSON.parse(raw);
      } catch {
        throw new Error('Choose a valid JSON file containing one Age of Sigmar army.');
      }
      if (active.current) show({ title: 'Import army', copy: copyArmy(validateArmy(input)) });
    });
  const warning = error && (
    <Alert role="alert" title="Army management" variant="error">
      <p className="text-sm">{error}</p>
      <Button size="sm" className="mt-2" variant="secondary" onClick={() => location.reload()}>
        Reload
      </Button>
    </Alert>
  );
  const title = army?.name ?? (armyId ? 'Army' : 'Age of Sigmar');
  return (
    <AppLayout
      title={army ? title + ' · Age of Sigmar' : title}
      heading={{ title, subtitle: army?.faction ?? 'Army builder' }}
      back={armyId ? { to: home, label: 'Armies' } : undefined}
      toolbar={
        !armyId && items ? (
          <Button disabled={busy} onClick={() => show({ title: 'New army' })}>
            <Plus size={16} />
            New army
          </Button>
        ) : undefined
      }
      actions={
        army
          ? [
              {
                icon: <Pencil size={16} />,
                ariaLabel: 'Edit army',
                onClick: () => show({ title: 'Edit army' })
              },
              {
                icon: <Download size={16} />,
                ariaLabel: 'Export army',
                onClick: () => downloadFile(army.name + '.json', JSON.stringify(army, null, 2))
              }
            ]
          : undefined
      }
    >
      <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
        {!panel && warning}
        {!items && !error && <Loader className="mx-auto my-8" />}
        {!items && error && (
          <Link className="text-accent underline" to={home + '/reference'}>
            Browse battle profiles and rules
          </Link>
        )}
        {!armyId && items && (
          <>
            <Library armies={items} start={(name) => show({ title: 'New army', faction: name })} />
            <div className="flex flex-wrap items-center gap-3">
              <ImportButton
                disabled={busy}
                label="Import army"
                accept="application/json,.json"
                onFilesSelected={preview}
              />
              <p className="text-xs text-muted">
                Preview a Depot army JSON file and save a separate copy.
              </p>
            </div>
          </>
        )}
        {army?.collectionId &&
          (collectionError ? (
            <p role="alert" className="text-warning-fg">
              {collectionError}
            </p>
          ) : (
            collections && <ArmyStock army={army} collection={collection} />
          ))}
        {army && (
          <ArmyDetail
            army={army}
            add={(regiment) => show({ title: 'Add unit', regiment })}
            view={(unit) => show({ title: 'Unit details', unitId: unit.id })}
            edit={(unit) => show({ title: 'Edit unit', unit })}
            remove={(unit) => show({ title: 'Remove unit', unit })}
            duplicate={() =>
              show({
                title: 'Duplicate army',
                copy: { ...copyArmy(army), name: army.name.slice(0, 113) + ' (copy)' }
              })
            }
            destroy={() => show({ title: 'Delete army' })}
          />
        )}
      </div>
      {panel && (
        <Sheet
          key={panel.title}
          open
          bodyKey={panel.title === 'Unit details' ? panel.unitId : undefined}
          footer={
            panel.title === 'Unit details' && selectedUnit ? (
              <CardNavigation
                ids={unitOrder}
                selectedId={selectedUnit.id}
                onSelect={(unitId) => show({ title: 'Unit details', unitId })}
                label="Age of Sigmar unit navigation"
                currentLabel={selectedUnit.name}
              />
            ) : undefined
          }
          title={selectedUnit?.name ?? panel.title}
          onClose={() => {
            if (!busy) {
              close();
              if (faction && !armyId) navigate(home, { replace: true });
            }
          }}
        >
          <div className="grid min-w-0 gap-3 [overflow-wrap:anywhere]">
            {selectedUnit && (
              <>
                <Button
                  variant="secondary"
                  className="justify-self-start"
                  onClick={() =>
                    show({ title: 'Edit unit', unit: selectedUnit, returnToDetails: true })
                  }
                >
                  <Pencil size={16} aria-hidden="true" /> Edit unit
                </Button>
                <UnitDetails unit={selectedUnit} faction={army?.faction} />
              </>
            )}
            {(panel.title === 'New army' || panel.title === 'Edit army') && (
              <>
                {panel.title === 'New army' && panel.preset && (
                  <p className="flex items-center gap-3 text-sm text-muted">
                    {panel.faction && (
                      <AosPortrait
                        asset={aosPhotoFor('unit', panel.faction, panel.preset.name)}
                        name={panel.preset.name}
                      />
                    )}
                    Keep {panel.faction} to include {panel.preset.name} · {panel.preset.points} pts.
                  </p>
                )}
                {collectionError && (
                  <p role="alert" className="text-warning-fg">
                    {collectionError}
                  </p>
                )}
                <ArmyEditor
                  collections={collections}
                  initial={army}
                  faction={panel.title === 'New army' ? panel.faction : undefined}
                  busy={busy || !items}
                  onSave={save}
                />
              </>
            )}
            {army && (panel.title === 'Add unit' || panel.title === 'Edit unit') && (
              <UnitEditor
                collection={collection}
                army={army}
                initial={panel.title === 'Edit unit' ? panel.unit : undefined}
                regiment={panel.title === 'Add unit' ? panel.regiment : undefined}
                busy={busy}
                onSave={(unit) =>
                  save({
                    ...army,
                    units:
                      panel.title === 'Edit unit'
                        ? army.units.map((u) => (u.id === unit.id ? unit : u))
                        : [...army.units, unit]
                  })
                }
              />
            )}
            {panel.title === 'Edit unit' && panel.returnToDetails && (
              <Button variant="secondary" disabled={busy} onClick={close}>
                Cancel
              </Button>
            )}
            {(panel.title === 'Import army' || panel.title === 'Duplicate army') && (
              <>
                <p className="text-sm">
                  {panel.copy.units.length} units · {armyCost(panel.copy)} pts · Saves a separate
                  copy.
                </p>
                <pre className="rounded-sm bg-surface-muted p-3 text-sm whitespace-pre-wrap text-body">
                  {rosterText(panel.copy)}
                </pre>
                <Button disabled={busy} onClick={() => save(panel.copy, true)}>
                  {panel.title === 'Import army' ? 'Import as new army' : 'Save copy'}
                </Button>
              </>
            )}
            {army && (panel.title === 'Delete army' || panel.title === 'Remove unit') && (
              <>
                <p className="text-sm" data-puppy-original="">
                  {puppyConfirmation('Permanently remove')}{' '}
                  {panel.title === 'Delete army'
                    ? army.name + ' and all its units'
                    : panel.unit.name}
                  ?
                </p>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" disabled={busy} onClick={() => show()}>
                    Cancel
                  </Button>
                  <Button
                    variant="error"
                    disabled={busy}
                    onClick={() =>
                      panel.title === 'Delete army'
                        ? remove(army)
                        : save({ ...army, units: army.units.filter((u) => u.id !== panel.unit.id) })
                    }
                  >
                    {panel.title}
                  </Button>
                </div>
              </>
            )}
            {warning}
          </div>
        </Sheet>
      )}
    </AppLayout>
  );
}

export default function AgeOfSigmar() {
  const { armyId, collectionId } = useParams();
  const { pathname, search } = useLocation();
  const { profile, loading, refresh } = useProfileContext();
  if (pathname.replace(/\/$/, '') === home + '/reference') return <Reference key={search} />;
  if (!profile)
    return (
      <AppLayout title="Age of Sigmar" heading={{ title: 'Age of Sigmar' }}>
        {loading ? (
          <Loader />
        ) : (
          <Alert title="Connect to Depot to manage armies and collections" variant="warning">
            <Button onClick={() => void refresh()}>Retry</Button>
          </Alert>
        )}
      </AppLayout>
    );
  if (collectionId || pathname.replace(/\/$/, '') === collectionHome)
    return (
      <Collections
        key={profile.id + '/' + (collectionId ?? '')}
        profileId={profile.id}
        collectionId={collectionId}
      />
    );
  const params = new URLSearchParams(search);
  const faction = factions.find((f) => f.name === params.get('faction'));
  const preset = faction?.units.find((u) => u.name === params.get('unit'));
  return (
    <Armies
      key={profile.id + '/' + (armyId ?? '') + search}
      profileId={profile.id}
      armyId={armyId}
      faction={faction}
      preset={preset}
    />
  );
}
