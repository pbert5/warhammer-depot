import { useEffect, useState } from 'react';
import { Button, SectionHeader, ToggleSwitch } from '@/components/ui';

type AccessState = 'loading' | 'ready' | 'saving' | 'error' | 'unavailable';

const requestAccess = async (options: RequestInit): Promise<boolean | null> => {
  const response = await fetch('/api/depot-lan-access', { cache: 'no-store', ...options });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('LAN access request failed');
  if (!response.headers.get('Content-Type')?.startsWith('application/json')) return null;

  const body = (await response.json()) as { enabled?: unknown };
  if (typeof body.enabled !== 'boolean') throw new Error('Invalid LAN access response');
  return body.enabled;
};

const LanAccess = () => {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [state, setState] = useState<AccessState>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void requestAccess({ signal: controller.signal })
      .then((confirmed) => {
        setEnabled(confirmed);
        setState(confirmed === null ? 'unavailable' : 'ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setState('error');
      });
    return () => controller.abort();
  }, [attempt]);

  const handleChange = async (next: boolean) => {
    if (state !== 'ready') return;
    setState('saving');
    try {
      const confirmed = await requestAccess({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: next })
      });
      setEnabled(confirmed);
      setState(confirmed === null ? 'unavailable' : 'ready');
    } catch {
      setState('error');
    }
  };

  if (state === 'unavailable') return null;

  const status = {
    loading: 'Checking LAN access…',
    ready: enabled ? 'LAN access is on.' : 'LAN access is off.',
    saving: 'Applying change…',
    error: 'Could not confirm LAN access.'
  }[state];

  return (
    <section className="flex flex-col gap-2" data-testid="lan-access-section">
      <SectionHeader title="Network access" />
      <div className="surface-card flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-foreground">LAN access</p>
            <p className="text-xs text-subtle">Allow devices on this local network to open Depot.</p>
          </div>
          <fieldset className="shrink-0 disabled:opacity-60" disabled={state !== 'ready'}>
            <ToggleSwitch
              label=""
              ariaLabel="LAN access"
              testId="lan-access-toggle"
              enabled={enabled === true}
              onChange={handleChange}
              size="sm"
            />
          </fieldset>
        </div>
        <p className="text-xs text-subtle">Tailscale access stays on.</p>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-subtle" role="status">{status}</p>
          {state === 'error' && (
            <Button type="button" size="sm" onClick={() => {
              setState('loading');
              setAttempt((value) => value + 1);
            }}>Check again</Button>
          )}
        </div>
      </div>
    </section>
  );
};

export default LanAccess;
