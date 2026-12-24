import { ToggleSwitch } from '@/components/ui';
import { useSettingsContext } from '@/contexts/settings/context';

export default function LegendsToggle() {
  const { settings, updateSettings } = useSettingsContext();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <ToggleSwitch
        label="Include Legends"
        enabled={settings.showLegends ?? false}
        onChange={(showLegends) => void updateSettings({ ...settings, showLegends })}
      />
      <span className="text-xs text-muted">Show legacy units across Depot</span>
    </div>
  );
}
