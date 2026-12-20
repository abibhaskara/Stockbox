import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-section-gap p-page-padding">
      <h1 className="text-h1">Stockbox Kasir</h1>
      <p className="text-body-lg text-muted-foreground">Aplikasi kasir sedang disiapkan.</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
