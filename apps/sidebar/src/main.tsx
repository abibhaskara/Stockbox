import { SidebarFooter, SidebarHeader } from '@stockbox/ui';
import { render } from 'preact';
import { UiRoot } from './lib/ui';
import './styles.css';

// Placeholder shell until Step 14; proves @stockbox/ui runs on preact/compat inside the bundle budget.
function App() {
  return (
    <UiRoot locale="id">
      <div data-density="Compact" class="flex min-h-dvh flex-col">
        <SidebarHeader title="Stockbox" subtitle="Panel samping sedang disiapkan." />
        <main class="flex flex-1 flex-col gap-section-gap p-page-padding" />
        <SidebarFooter account="Stockbox" webHref="https://stockbox.id" />
      </div>
    </UiRoot>
  );
}

render(<App />, document.getElementById('app')!);
