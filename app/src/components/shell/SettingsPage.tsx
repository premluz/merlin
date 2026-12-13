import { Switch } from '@astryxdesign/core/Switch';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Text } from '@astryxdesign/core/Text';
import { useSettingsStore } from '../../engine/stores/settingsStore';
import { DataModeSection } from './DataModeSection';
import { PageShell } from './PageShell';
import { PageSection } from './PageSection';
import { ThemeControls } from './ThemeControls';
import { PageWidthControl } from './PageWidthControl';
import { DataSourcesView } from './DataSourcesView';
import { SynthesisSection } from './SynthesisSection';
import { StoredDataSection } from './StoredDataSection';

// Settings (2026-10-25, nav consolidation order): the one place for what
// used to be scattered — profile (display name), appearance (the same theme
// controls as Analyst → Theme), notifications, and Data Sources, relocated
// unchanged from its old nav entry. Profile, appearance and notifications are session-scoped, nothing persists
// after a reset — stated on the page, not in a modal. The one exception is
// Data (Phase 22), AI synthesis (Phase 26) and Stored data (conversations and
// holdings, 2026-12-01) persist on this device, labelled so.
export function SettingsPage() {
  const displayName = useSettingsStore((state) => state.displayName);
  const setDisplayName = useSettingsStore((state) => state.setDisplayName);
  const notificationsEnabled = useSettingsStore((state) => state.notificationsEnabled);
  const setNotificationsEnabled = useSettingsStore((state) => state.setNotificationsEnabled);
  const homeBackdrop = useSettingsStore((state) => state.homeBackdrop);
  const setHomeBackdrop = useSettingsStore((state) => state.setHomeBackdrop);

  return (
    <PageShell title="Settings" scrollRestoreKey="settings">
      <PageSection title="Profile" source="Session only">
        <TextInput label="Display name" description="Shown on your account chip in the sidebar." value={displayName} onChange={setDisplayName} />
      </PageSection>
      <PageSection title="Appearance" source="Session only">
        <ThemeControls />
        <PageWidthControl />
        <Switch
          label="Aurora and dot field on Home"
          description="A slow aurora under a grid of dots that traces a wave. Off shows the single accent wash."
          value={homeBackdrop === 'aurora'}
          onChange={(next) => setHomeBackdrop(next ? 'aurora' : 'wash')}
        />
      </PageSection>
      <PageSection title="Notifications" source="Session only">
        <Switch
          label="Show an unseen-alert badge on the bell"
          description="Alerts are always listed under Alerts — this only controls the badge."
          value={notificationsEnabled}
          onChange={setNotificationsEnabled}
        />
      </PageSection>
      <DataModeSection />
      <SynthesisSection />
      <StoredDataSection />
      <Text type="label">Data Sources</Text>
      <DataSourcesView />
    </PageShell>
  );
}
