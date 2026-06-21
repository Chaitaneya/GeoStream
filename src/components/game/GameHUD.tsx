import { useGameStore } from '../../store/useGameStore';
import { getCountryCentroid } from '../../services/gameService';
import { ScoreReveal } from './ScoreReveal';

export function GameHUD() {
  const gameActive = useGameStore((state) => state.gameActive);
  const session = useGameStore((state) => state.session);
  const currentRound = useGameStore((state) => state.currentRound);
  const hoveredCountry = useGameStore((state) => state.hoveredCountry);
  const selectedCountry = useGameStore((state) => state.selectedCountry);
  const isRevealing = useGameStore((state) => state.isRevealing);

  const submitGuess = useGameStore((state) => state.submitGuess);
  const resetGame = useGameStore((state) => state.resetGame);

  if (!gameActive || !currentRound) return null;

  // Retrieve names for UI display
  const hoveredCentroid = hoveredCountry ? getCountryCentroid(hoveredCountry) : null;
  const hoveredName = hoveredCentroid ? hoveredCentroid.name : hoveredCountry;

  const selectedCentroid = selectedCountry ? getCountryCentroid(selectedCountry) : null;
  const selectedName = selectedCentroid ? selectedCentroid.name : selectedCountry;

  const isRevealed = currentRound.isRevealed;

  return (
    <>
      {/* Score & Branding Panel — sits in left panel below TV */}
      <div className="score-panel">
        {/* Branding */}
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-brass-light text-base font-semibold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            GEO
          </span>
          <span className="text-white text-base font-semibold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            STREAM
          </span>
          <span className="text-[8px] text-text-muted uppercase tracking-widest ml-auto" style={{ fontFamily: 'var(--font-mono)' }}>
            Geographic Decoder
          </span>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2 mb-2">
          <div className="flex flex-col items-center p-1.5 py-2 rounded-lg bg-white/[0.02] border border-white/[0.05]">
            <span className="text-[8px] text-text-secondary uppercase tracking-wider font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>Round</span>
            <span className="text-white font-bold text-sm" style={{ fontFamily: 'var(--font-display)' }}>{currentRound.roundNumber}</span>
          </div>
          <div className="flex flex-col items-center p-1.5 py-2 rounded-lg bg-white/[0.02] border border-white/[0.05]">
            <span className="text-[8px] text-text-secondary uppercase tracking-wider font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>Score</span>
            <span className="text-brass-light font-bold text-sm" style={{ fontFamily: 'var(--font-display)' }}>{session.totalScore.toLocaleString()}</span>
          </div>
          <div className="flex flex-col items-center p-1.5 py-2 rounded-lg bg-white/[0.02] border border-white/[0.05]">
            <span className="text-[8px] text-text-secondary uppercase tracking-wider font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>Best</span>
            <span className="text-slate-400 font-bold text-sm" style={{ fontFamily: 'var(--font-display)' }}>{session.highScore.toLocaleString()}</span>
          </div>
        </div>

        {/* Country Status */}
        <div className="mb-2">
          {hoveredCountry ? (
            <div className="px-2.5 py-1.5 rounded-lg bg-brass-dark/10 border border-brass/20 text-[9px] uppercase tracking-wider font-semibold animate-fade-in text-text-secondary" style={{ fontFamily: 'var(--font-mono)' }}>
              Scanning: <span className="text-brass-light font-bold">{hoveredName}</span>
            </div>
          ) : selectedCountry && !isRevealed ? (
            <div className="px-2.5 py-1.5 rounded-lg bg-brass-dark/20 border border-brass/35 text-[9px] uppercase tracking-wider font-semibold text-text-secondary" style={{ fontFamily: 'var(--font-mono)' }}>
              Target Locked: <span className="text-brass-light font-bold">{selectedName}</span>
            </div>
          ) : (
            <div className="px-2.5 py-1.5 rounded-lg bg-white/[0.01] text-text-muted text-[8px] uppercase tracking-widest border border-white/[0.03]" style={{ fontFamily: 'var(--font-mono)' }}>
              Hover & Click Globe to Pick Origin
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {!isRevealed && (
            <button
              disabled={!selectedCountry || isRevealing}
              onClick={submitGuess}
              className={`cursor-pointer flex-1 py-1.5 rounded-lg border font-bold uppercase tracking-wider text-[9px] transition-all active:translate-y-0.5 ${
                selectedCountry && !isRevealing
                  ? 'border-brass bg-brass/15 text-brass-light hover:bg-brass/25 hover:shadow-[0_0_12px_rgba(197,160,89,0.15)]'
                  : 'border-slate-800 bg-slate-900/10 text-slate-600 cursor-not-allowed'
              }`}
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {isRevealing
                ? 'Transmitting...'
                : selectedCountry
                ? `Lock: ${selectedName}`
                : 'Select Country'}
            </button>
          )}
          <button
            onClick={resetGame}
            className="cursor-pointer px-2.5 py-1.5 text-[8px] uppercase tracking-wider font-bold border border-slate-800 rounded-lg bg-slate-950/40 hover:bg-slate-900 hover:border-slate-700 text-slate-500 hover:text-slate-300 transition-all active:scale-95"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            Reset
          </button>
        </div>
      </div>

      {/* Score Reveal Overlay — floats above everything when round is revealed */}
      {isRevealed && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-end justify-center pb-8">
          <div className="pointer-events-auto">
            <ScoreReveal />
          </div>
        </div>
      )}
    </>
  );
}
export default GameHUD;
