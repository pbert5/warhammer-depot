import { useState } from 'react';
import { Bell, RotateCcw, X } from 'lucide-react';
import {
  ActionGroup,
  Alert,
  Button,
  Card,
  CollapsibleSection,
  Drawer,
  ErrorState,
  Field,
  Filters,
  Grid,
  IconButton,
  LinkCard,
  Loader,
  PageHeaderSkeleton,
  QuantityStepper,
  Search,
  SectionHeader,
  SelectField,
  SkeletonCard,
  StatCard,
  StatsRow,
  Tabs,
  Tag,
  TagSection,
  ToggleSwitch
} from '@/components/ui';
import { FieldSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/contexts/toast/context';
import UnitArt from '@/unit-art/unit-art';
import FilterPills from './FilterPills';
import { TestSections } from './TestSections';

const units = [
  { factionSlug: 'orks', slug: 'boyz', name: 'Boyz', state: 'ready' },
  { factionSlug: 'orks', slug: 'breaka-boyz', name: 'Breaka Boyz', state: 'draft' }
] as const;

const unitFilters = [
  { value: 'all', label: 'All', count: 2 },
  { value: 'ready', label: 'Ready', count: 1 },
  { value: 'draft', label: 'Draft', count: 1 }
] as const;
type UnitFilter = (typeof unitFilters)[number]['value'];

function CardPreview() {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<ReadonlySet<UnitFilter>>(new Set());
  const matches = units.filter(
    (unit) =>
      (!active.size || active.has(unit.state)) &&
      unit.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  function toggleFilter(value: UnitFilter) {
    const next = new Set(active);
    if (value === 'all') next.clear();
    else if (next.has(value)) next.delete(value);
    else next.add(value);
    setActive(next);
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Search label="Search sample units" value={query} onChange={setQuery} clearable />
      <Filters showClear={active.size > 0} onClear={() => setActive(new Set())}>
        <FilterPills
          tabs={[...unitFilters]}
          active={active}
          onChange={toggleFilter}
          ariaLabel="Sample unit statuses"
        />
      </Filters>
      <SectionHeader title="Sample units" count={matches.length} />
      <Grid cols={2}>
        {matches.map((unit) => (
          <Card key={unit.slug} className="test-example">
            <Card.Header>
              <div>
                <Card.Title>{unit.name}</Card.Title>
                <Card.Subtitle>Orks</Card.Subtitle>
              </div>
              <Card.Badge variant={unit.state === 'ready' ? 'success' : 'muted'}>
                {unit.state === 'ready' ? 'Ready' : 'Draft'}
              </Card.Badge>
            </Card.Header>
            <UnitArt sheet={unit} expandOnPhotoClick />
            <Card.Footer>
              <Tag variant="primary" size="sm">
                Infantry
              </Tag>
            </Card.Footer>
          </Card>
        ))}
      </Grid>
      {matches.length === 0 && (
        <p className="text-sm text-muted" role="status">
          No matching units.
        </p>
      )}
      <LinkCard to="/faction/orks/datasheet/boyz" showArrow>
        Open Boyz datasheet
      </LinkCard>
    </div>
  );
}

const buttonVariants = [
  ['default', 'Primary'],
  ['secondary', 'Secondary'],
  ['accent', 'Accent'],
  ['ghost', 'Ghost'],
  ['error', 'Danger']
] as const;

function ControlPreview() {
  const [quantity, setQuantity] = useState(1);
  const [enabled, setEnabled] = useState(true);
  const { showToast } = useToast();
  const notify = (label: string) => showToast({ type: 'info', title: `${label} preview` });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {buttonVariants.map(([variant, label]) => (
          <Button key={variant} type="button" variant={variant} onClick={() => notify(label)}>
            {label}
          </Button>
        ))}
        <Button type="button" disabled>
          Disabled
        </Button>
        <ActionGroup
          actions={[
            {
              icon: <Bell size={16} aria-hidden />,
              ariaLabel: 'Preview notification',
              variant: 'default',
              onClick: () => notify('Notification')
            },
            {
              icon: <RotateCcw size={16} aria-hidden />,
              ariaLabel: 'Reset quantity',
              onClick: () => setQuantity(1)
            }
          ]}
        />
      </div>
      <Grid cols={2}>
        <Field>
          <label className="model-detail-field flex flex-col gap-1">
            <span className="text-sm text-body">Sample model details</span>
            <input className="input-base" placeholder="Blue backpack" />
          </label>
        </Field>
        <SelectField
          label="Sample loadout"
          defaultValue="standard"
          options={[
            { value: 'standard', label: 'Standard' },
            { value: 'custom', label: 'Custom' }
          ]}
        />
      </Grid>
      <div className="flex flex-wrap items-center gap-4">
        <div className="quantity-stepper" role="group" aria-label="Sample quantity">
          <QuantityStepper
            min={1}
            max={5}
            value={quantity}
            onDecrease={() => setQuantity(quantity - 1)}
            onIncrease={() => setQuantity(quantity + 1)}
          />
        </div>
        <ToggleSwitch label="Sample switch" enabled={enabled} onChange={setEnabled} />
        <label className="inline-flex min-h-11 items-center gap-2 rounded-sm px-2 text-sm text-body">
          <input type="checkbox" defaultChecked /> Sample checkbox
        </label>
      </div>
      <fieldset className="theme-options min-w-0">
        <legend className="test-caption pb-2">Sample radio group</legend>
        <label>
          First option
          <input type="radio" name="test-preview-choice" defaultChecked />
        </label>
        <label>
          Second option
          <input type="radio" name="test-preview-choice" />
        </label>
      </fieldset>
    </div>
  );
}

const statuses = [
  ['info', 'Offline available', 'This sample is cached.'],
  ['success', 'Saved', 'The sample is up to date.'],
  ['warning', 'Needs review', 'Review the sample loadout.'],
  ['error', 'Sync failed', 'Try syncing the sample again.']
] as const;

function StatusPreview() {
  const { showToast } = useToast();
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <Grid cols={2}>
        {statuses.map(([variant, title, message]) => (
          <Alert key={variant} variant={variant} title={title}>
            <p className="text-sm">{message}</p>
          </Alert>
        ))}
      </Grid>
      <TagSection title="Status tags">
        <Tag>Default</Tag>
        <Tag variant="primary">Accent</Tag>
        <Tag variant="secondary">Info</Tag>
        <Tag variant="success">Ready</Tag>
        <Tag variant="warning">Review</Tag>
        <Tag variant="danger">Error</Tag>
      </TagSection>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => showToast({ type: 'success', title: 'Sample saved' })}>
          Show toast
        </Button>
        <Button type="button" variant="secondary" onClick={() => setFailed(!failed)}>
          {failed ? 'Show loading states' : 'Show error state'}
        </Button>
      </div>
      {failed ? (
        <ErrorState
          title="Sample unavailable"
          message="Retry to return to the loading preview."
          onRetry={() => setFailed(false)}
          showHome={false}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader /> Loading indicator
          </div>
          <div className="flex flex-col gap-4" aria-label="Skeleton previews" role="img">
            <PageHeaderSkeleton />
            <SkeletonCard />
            <FieldSkeleton />
          </div>
        </div>
      )}
    </div>
  );
}

function SheetPreview() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button
          type="button"
          variant="secondary"
          aria-haspopup="dialog"
          onClick={() => setDrawerOpen(true)}
        >
          Open drawer
        </Button>
      </div>
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        aria-label="Sample drawer"
        className="flex flex-col gap-4 bg-surface-elevated p-4 shadow-e3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-foreground">Sample drawer</h3>
          <IconButton
            type="button"
            variant="ghost"
            aria-label="Close sample drawer"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={18} aria-hidden />
          </IconButton>
        </div>
        <p className="text-sm text-body">
          Wargear and unit rules can be opened without leaving the page.
        </p>
      </Drawer>
      <StatsRow title="Sample unit profile">
        <StatCard label="M" value={'6″'} />
        <StatCard label="T" value="5" />
        <StatCard label="Sv" value="5+" />
        <StatCard label="W" value="1" />
        <StatCard label="Ld" value="7+" />
        <StatCard label="OC" value="2" />
      </StatsRow>
      <TestSections hasGear>
        <div className="flex flex-col gap-2" data-datasheet-body>
          <div data-section="gear">
            <CollapsibleSection title="Sample wargear" defaultExpanded>
              <p className="text-sm text-body">Slugga and choppa</p>
            </CollapsibleSection>
          </div>
          <div data-section="rules">
            <CollapsibleSection title="Sample unit rules" defaultExpanded>
              <p className="text-sm text-body">Core · Faction · Unit abilities</p>
            </CollapsibleSection>
          </div>
        </div>
      </TestSections>
    </div>
  );
}

export function TestComponentPreview({ depth }: { depth: string }) {
  const [open, setOpen] = useState(false);

  return (
    <details
      className="test-group"
      data-testid="test-component-preview"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>Browse UI components</summary>
      {open && (
        <div className="test-preview mb-4 min-w-0" data-test-depth={depth}>
          <Tabs tabs={['Cards', 'Controls', 'Status', 'Sheets']}>
            <CardPreview />
            <ControlPreview />
            <StatusPreview />
            <SheetPreview />
          </Tabs>
        </div>
      )}
    </details>
  );
}
