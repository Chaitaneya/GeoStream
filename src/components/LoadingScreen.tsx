/**
 * Loading Screen
 *
 * Full-viewport loading state displayed during initial data hydration.
 * Matches the app's dark void + brass/gold theme with a subtle globe wireframe.
 */

export function LoadingScreen() {
  return (
    <div
      className="relative flex min-h-dvh flex-col items-center justify-center gap-8 overflow-hidden"
      style={{ background: 'var(--color-void)' }}
    >
      {/* Background gradient — dark brass ambient */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse at 50% 30%, 
              rgba(197, 160, 89, 0.06) 0%, 
              transparent 60%),
            radial-gradient(ellipse at 80% 80%, 
              rgba(197, 160, 89, 0.03) 0%, 
              transparent 50%)
          `,
        }}
      />

      {/* Scanline sweep — brass tone */}
      <div
        className="animate-scanline pointer-events-none absolute left-0 right-0 h-[2px] opacity-20"
        style={{
          background: `linear-gradient(90deg, transparent, var(--color-brass), transparent)`,
        }}
      />

      {/* Logo & Text */}
      <div className="animate-fade-in-up relative z-10 flex flex-col items-center gap-6">
        {/* Globe wireframe icon */}
        <div
          className="animate-pulse-glow flex h-20 w-20 items-center justify-center rounded-2xl"
          style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--color-brass)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            <path d="M2 12h20" />
          </svg>
        </div>

        {/* Brand name */}
        <h1
          className="animate-flicker text-4xl font-bold tracking-tight"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span style={{ color: 'var(--color-brass-light)' }}>GEO</span>
          <span style={{ color: 'var(--color-text-primary)' }}>STREAM</span>
        </h1>

        {/* Tagline */}
        <p
          className="text-sm tracking-widest font-semibold uppercase"
          style={{
            fontFamily: 'var(--font-mono)',
            color: 'var(--color-text-muted)',
          }}
        >
          Decoding the world, one stream at a time
        </p>
      </div>

      {/* Loading indicator */}
      <div className="relative z-10 flex flex-col items-center gap-4">
        <div className="loader-ring" />
        <p
          className="text-sm tracking-wider"
          style={{
            fontFamily: 'var(--font-mono)',
            color: 'var(--color-text-secondary)',
          }}
        >
          Loading global channel database...
        </p>
      </div>

      {/* Bottom decorative bar — brass gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-[1px]" style={{
        background: `linear-gradient(90deg, transparent, var(--color-brass-dark), transparent)`,
        opacity: 0.4,
      }} />
    </div>
  );
}
