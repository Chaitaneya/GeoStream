import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { SpaceScene } from './game/SpaceScene';
import { CRTOverlay } from './game/CRTOverlay';
import { GameHUD } from './game/GameHUD';

export function MainScreen() {
  const startGame = useGameStore((s) => s.startGame);
  const endGame = useGameStore((s) => s.endGame);

  const [showHelp, setShowHelp] = useState(false);

  // Automatically start the game session on screen mount and cleanup on unmount
  useEffect(() => {
    startGame();
    return () => {
      endGame();
    };
  }, [startGame, endGame]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050608]">
      {/* 3D WebGL Space Scene Background (Stars, Ambient Lights & Sphere) */}
      <SpaceScene />

      {/* Help Button - Top Right */}
      <div className="absolute top-6 right-6 z-40">
        <button
          onClick={() => setShowHelp(true)}
          className="cursor-pointer flex items-center justify-center w-9 h-9 rounded-full bg-black/60 border border-white/10 hover:border-brass hover:text-brass text-white shadow-lg backdrop-blur-md transition-all active:scale-95 font-mono text-sm"
          title="How to Play"
        >
          ?
        </button>
      </div>

      {/* Split-Panel Game Layout */}
      <div className="game-layout">
        {/* Left Panel — CRT TV + Score + Branding */}
        <div className="left-panel">
          {/* CRT TV with Video Stream */}
          <CRTOverlay />

          {/* Score & Branding Panel (rendered by GameHUD into this area) */}
          <GameHUD />
        </div>
      </div>

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="relative w-[440px] max-w-[90vw] p-6 rounded-xl bg-[#090b11]/92 border border-slate-800/80 shadow-[0_0_50px_rgba(0,0,0,0.85)] text-left font-mono">
            {/* Close button */}
            <button
              onClick={() => setShowHelp(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white cursor-pointer transition-colors text-sm"
            >
              ✕
            </button>

            {/* Header */}
            <h2 className="text-brass-light text-base font-bold uppercase tracking-wider mb-1" style={{ fontFamily: 'var(--font-display)' }}>
              GeoDeduction System
            </h2>
            <div className="text-[10px] text-text-muted uppercase tracking-widest mb-4 pb-2 border-b border-white/5">
              Instructional Guide v2.0
            </div>

            {/* Content */}
            <div className="space-y-4 text-xs text-text-secondary leading-relaxed">
              <p>
                Welcome to <strong className="text-white font-semibold">GeoStream</strong>. You are intercepting live public television broadcasts from various channels around the globe.
              </p>
              
              <div>
                <span className="text-brass-light font-bold uppercase tracking-wider block mb-1">Objective:</span>
                <p>Determine the geographic origin country of the active live stream.</p>
              </div>

              <div>
                <span className="text-brass-light font-bold uppercase tracking-wider block mb-1">How to Play:</span>
                <ol className="list-decimal list-inside space-y-1.5 pl-1">
                  <li>
                    <strong className="text-white">Analyze feed:</strong> Examine the video stream for text, language, logos, architecture, signs, license plates, or geographic landmarks.
                  </li>
                  <li>
                    <strong className="text-white">Locate on Globe:</strong> Navigate, rotate, and hover over the 3D political globe to trace country borders.
                  </li>
                  <li>
                    <strong className="text-white">Submit Guess:</strong> Click a country to lock it in, then click the <strong className="text-white">Lock Guess</strong> button.
                  </li>
                  <li>
                    <strong className="text-white">Calculate Signal:</strong> A trajectory arc will draw between your guess and the verified transmission origin. Points are awarded based on distance (up to 5,000 pts).
                  </li>
                </ol>
              </div>
            </div>

            {/* Close button at bottom */}
            <button
              onClick={() => setShowHelp(false)}
              className="cursor-pointer w-full py-2.5 mt-6 rounded-lg bg-brass/15 hover:bg-brass/25 border border-brass text-brass-light font-bold uppercase tracking-widest text-[10px] transition-all hover:shadow-[0_0_12px_rgba(197,160,89,0.15)] active:translate-y-0.5"
            >
              Acknowledge & Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export default MainScreen;
