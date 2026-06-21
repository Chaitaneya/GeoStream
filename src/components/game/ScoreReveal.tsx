import { useState, useEffect } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { getCountryCentroid } from '../../services/gameService';

export function ScoreReveal() {
  const currentRound = useGameStore((state) => state.currentRound);
  const nextRound = useGameStore((state) => state.nextRound);
  const isRevealing = useGameStore((state) => state.isRevealing);

  const [scoreDisplay, setScoreDisplay] = useState(0);

  const score = currentRound?.score ?? 0;
  const distance = currentRound?.distanceKm ?? null;
  const guessCode = currentRound?.guessedCountryCode ?? '';
  const targetCode = currentRound?.targetCountryCode ?? '';

  const guessName = getCountryCentroid(guessCode)?.name ?? guessCode;
  const targetName = getCountryCentroid(targetCode)?.name ?? targetCode;

  // Animate points counting up dynamically for feedback feel
  useEffect(() => {
    if (isRevealing) {
      return;
    }

    let start = 0;
    const end = score;

    // Defer display reset to the next frame to avoid synchronous rendering in effect body
    const frameId = requestAnimationFrame(() => {
      setScoreDisplay(0);
    });

    if (end === 0) {
      return () => cancelAnimationFrame(frameId);
    }

    const duration = 1000; // Animation duration in milliseconds
    const frames = 40;
    const increment = Math.ceil(end / frames);
    const stepTime = duration / frames;

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        clearInterval(timer);
        setScoreDisplay(end);
      } else {
        setScoreDisplay(start);
      }
    }, stepTime);

    return () => {
      cancelAnimationFrame(frameId);
      clearInterval(timer);
    };
  }, [score, isRevealing]);

  // Loading state while trajectory arc is being drawn
  if (isRevealing) {
    return (
      <div className="flex flex-col items-center gap-2 p-5 rounded-xl bg-[#090b11]/90 border border-amber-950/40 shadow-2xl backdrop-blur-md animate-pulse">
        <div className="text-amber-500 text-xs font-bold uppercase tracking-widest" style={{ fontFamily: 'var(--font-mono)' }}>
          Intercepting Coordinate Wave...
        </div>
        <div className="text-[10px] text-slate-500 uppercase tracking-widest" style={{ fontFamily: 'var(--font-mono)' }}>
          Calculating distance and signal path
        </div>
      </div>
    );
  }

  const isPerfect = score === 5000;
  const isGood = score >= 3000;
  const isOk = score > 0;

  return (
    <div className="flex flex-col items-center gap-3.5 p-6 rounded-xl bg-[#090b11]/92 border border-slate-800/80 shadow-[0_0_40px_rgba(0,0,0,0.9)] backdrop-blur-md min-w-[310px] max-w-[420px] animate-fade-in-up text-center">
      {/* Title */}
      <h3
        className={`text-[13px] font-bold uppercase tracking-widest ${
          isPerfect ? 'text-amber-500' : isGood ? 'text-emerald-500' : isOk ? 'text-slate-300' : 'text-rose-500'
        }`}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {isPerfect
          ? 'Direct Signal Lock'
          : isGood
          ? 'Strong Proximity Match'
          : isOk
          ? 'Base Signal Located'
          : 'Out of Range'}
      </h3>

      {/* Score and Distance */}
      <div className="flex flex-col gap-0.5 my-1">
        <span className="text-4xl font-black text-white tracking-tighter" style={{ fontFamily: 'var(--font-display)' }}>
          {scoreDisplay.toLocaleString()}{' '}
          <span className="text-xs text-slate-400 font-semibold uppercase">pts</span>
        </span>
        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold" style={{ fontFamily: 'var(--font-mono)' }}>
          {distance !== null ? `Offset: ${Math.round(distance).toLocaleString()} km` : 'Centroid error'}
        </span>
      </div>

      {/* Guess vs Actual */}
      <div className="grid grid-cols-2 gap-4 w-full border-t border-b border-slate-800/60 py-3 text-[11px] uppercase tracking-wide">
        <div className="text-left border-r border-slate-800/60 pr-2">
          <span className="text-slate-500 block mb-0.5 text-[9px] font-bold" style={{ fontFamily: 'var(--font-mono)' }}>Your Guess:</span>
          <span className="text-slate-300 font-bold truncate block" style={{ fontFamily: 'var(--font-display)' }}>{guessName || 'None'}</span>
        </div>
        <div className="text-left pl-2">
          <span className="text-slate-500 block mb-0.5 text-[9px] font-bold" style={{ fontFamily: 'var(--font-mono)' }}>Actual Origin:</span>
          <span className="text-emerald-500 font-bold truncate block" style={{ fontFamily: 'var(--font-display)' }}>{targetName || 'Global'}</span>
        </div>
      </div>

      {/* Continue button */}
      <button
        onClick={nextRound}
        className="cursor-pointer w-full py-2.5 mt-1 rounded-lg bg-amber-700 hover:bg-amber-600 border border-amber-600/80 text-white font-bold uppercase tracking-widest text-[11px] transition-all hover:shadow-[0_0_15px_rgba(193,108,61,0.25)] active:translate-y-0.5"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        Tune Next Channel
      </button>
    </div>
  );
}
export default ScoreReveal;
