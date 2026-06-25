/**
 * Main Application Component
 *
 * Handles initial data hydration and renders the main layout.
 * No login or auth — purely client-side game.
 */

import { useEffect } from 'react';
import { useIDKStreamStore } from './store/useIDKStreamStore';
import { loadChannels } from './services/dataService';
import { LoadingScreen } from './components/LoadingScreen';
import { MainScreen } from './components/MainScreen';
import { initTelemetry } from './services/telemetryService';
import { loadBlocklist } from './services/corsBlocklist';
import { startPreWarmingLoop, stopPreWarmingLoop } from './services/validationService';

export default function App() {
  const isDataLoaded = useIDKStreamStore((s) => s.isDataLoaded);
  const isDataLoading = useIDKStreamStore((s) => s.isDataLoading);
  const dataError = useIDKStreamStore((s) => s.dataError);
  const setChannels = useIDKStreamStore((s) => s.setChannels);
  const setDataLoading = useIDKStreamStore((s) => s.setDataLoading);
  const setDataError = useIDKStreamStore((s) => s.setDataError);

  // ── Data hydration & pre-warming ─────────────────────
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      setDataLoading(true);
      try {
        // Load CORS blocklist from IndexedDB
        await loadBlocklist();

        const channels = await loadChannels();
        if (!cancelled) {
          await initTelemetry();
          setChannels(channels);
          startPreWarmingLoop();
        }
      } catch (err) {
        console.error('[App] Data hydration failed:', err);
        if (!cancelled) {
          setDataError(
            err instanceof Error ? err.message : 'Failed to load channel data'
          );
        }
      }
    }

    hydrate();

    return () => {
      cancelled = true;
      stopPreWarmingLoop();
    };
  }, [setChannels, setDataLoading, setDataError]);

  // Error state
  if (dataError) {
    return <ErrorScreen error={dataError} onRetry={() => window.location.reload()} />;
  }

  // Loading state
  if (isDataLoading || !isDataLoaded) {
    return <LoadingScreen />;
  }

  // Main application
  return <MainScreen />;
}

// ── Error Screen ──────────────────────────────────────
function ErrorScreen({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8" style={{ background: 'var(--color-void)' }}>
      {/* Signal lost icon */}
      <div
        className="flex h-20 w-20 items-center justify-center rounded-2xl"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--color-signal-red)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 12C2 6.477 6.477 2 12 2s10 4.477 10 10" />
          <path d="M5 12a7 7 0 0 1 7-7 7 7 0 0 1 7 7" />
          <path d="M8 12a4 4 0 0 1 4-4 4 4 0 0 1 4 4" />
          <circle cx="12" cy="12" r="1" fill="var(--color-signal-red)" />
          <line x1="4" y1="4" x2="20" y2="20" stroke="var(--color-signal-red)" strokeWidth="2" />
        </svg>
      </div>
      <h1 className="text-2xl font-semibold" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-signal-red)' }}>
        Signal Lost
      </h1>
      <p className="max-w-md text-center text-sm" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-secondary)' }}>
        {error}
      </p>
      <button
        id="retry-button"
        onClick={onRetry}
        className="cursor-pointer px-6 py-3 text-sm transition-all"
        style={{
          fontFamily: 'var(--font-mono)',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          color: 'var(--color-brass-light)',
        }}
      >
        ↻ Retry Connection
      </button>
    </div>
  );
}
