import { render } from 'preact';
import './styles.css';

function App() {
  return (
    <main class="flex flex-col gap-section-gap p-page-padding">
      <h1 class="text-compact-title">Stockbox</h1>
      <p class="text-compact-body text-muted-foreground">Panel samping sedang disiapkan.</p>
    </main>
  );
}

render(<App />, document.getElementById('app')!);
