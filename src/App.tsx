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
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8">
      <div className="text-6xl">📡</div>
      <h1 className="text-2xl font-semibold text-signal-red" style={{ fontFamily: 'var(--font-display)' }}>
        Signal Lost
      </h1>
      <p className="max-w-md text-center text-sm text-text-secondary" style={{ fontFamily: 'var(--font-mono)' }}>
        {error}
      </p>
      <button
        id="retry-button"
        onClick={onRetry}
        className="glass-sm cursor-pointer px-6 py-3 text-sm text-signal-cyan transition-all hover:border-signal-cyan"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        ↻ Retry Connection
      </button>
    </div>
  );
}
