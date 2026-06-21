import { useState, useRef, useCallback } from 'react';
import { useIDKStreamStore } from '../../store/useIDKStreamStore';
import { HlsPlayer } from '../HlsPlayer';

export function CRTOverlay() {
  const currentStream = useIDKStreamStore((state) => state.currentStream);
  const isMuted = useIDKStreamStore((state) => state.isMuted);
  const setIsMuted = useIDKStreamStore((state) => state.setIsMuted);
  const playNextRandomStream = useIDKStreamStore((state) => state.playNextRandomStream);

  const [hovered, setHovered] = useState(false);

  // ── Resizable TV State ──
  const [tvWidth, setTvWidth] = useState(420);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startWidth = useRef(420);

  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDragging.current = true;
    startX.current = e.clientX;
    startWidth.current = tvWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDragging.current) return;
      const deltaX = moveEvent.clientX - startX.current;
      const newWidth = Math.max(250, Math.min(700, startWidth.current + deltaX));
      setTvWidth(newWidth);
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'se-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [tvWidth]);

  const tvHeight = tvWidth * 0.74;

  if (!currentStream) {
    return (
      <div
        ref={wrapperRef}
        className="crt-tv-wrapper"
        style={{ width: tvWidth, height: tvHeight }}
      >
        {/* PNG Frame */}
        <div className="crt-tv-frame" />
        {/* Empty screen */}
        <div className="crt-tv-screen flex items-center justify-center">
          <span
            className="text-[10px] text-slate-500 uppercase tracking-widest font-bold"
            style={{ fontFamily: 'var(--font-crt)' }}
          >
            📡 Waiting for Signal...
          </span>
        </div>
        {/* Resize grip */}
        <div
          className="crt-resize-handle"
          onMouseDown={handleResizeStart}
        />
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className="crt-tv-wrapper"
      style={{ width: tvWidth, height: tvHeight }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* PNG TV Frame (transparent cutout for screen) */}
      <div className="crt-tv-frame" />

      {/* Video viewport — positioned to match the screen cutout */}
      <div className="crt-tv-screen">
        {/* CRT shader effects */}
        <div className="crt-glass" />
        <div className="crt-scanlines" />
        <div className="crt-vignette" />

        {/* Live streaming element */}
        <HlsPlayer stream={currentStream} />

        {/* ── Bottom Controls Overlay — always-visible mute + skip ── */}
        <div
          className="absolute bottom-3 left-0 right-0 z-18 flex justify-center transition-opacity duration-300"
          style={{ opacity: hovered ? 1.0 : 0.65 }}
        >
          {/* Glassy pill container for buttons — always visible, floating and glowing */}
          <div className="relative flex items-center gap-4 bg-black/60 border border-white/10 px-5 py-2.5 rounded-full shadow-2xl backdrop-blur-md">
            {/* Mute toggle — large and prominent */}
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="cursor-pointer flex items-center justify-center w-10 h-10 rounded-full bg-black/40 border border-white/20 text-white hover:border-white/50 hover:bg-black/80 active:scale-90 transition-all shadow-md"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M3.88 3.88L2.8 4.95 9.85 12H7v5h4l5 5v-4.88l4.03 4.03 1.07-1.07L3.88 3.88zM12 4L9.91 6.09 12 8.18V4zm4.5 8c0-.73-.17-1.42-.48-2.03l1.8-1.8c.43.83.68 1.77.68 2.77s-.25 1.94-.68 2.77l-1.8-1.8c.31-.61.48-1.3.48-1.97zm1.66 4.63l1.8 1.8C20.62 16.63 21 14.37 21 12s-.38-4.63-1.04-6.43l-1.8 1.8C18.62 8.37 19 10.13 19 12c0 1.87-.38 3.63-1.84 5.37z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                </svg>
              )}
            </button>

            {/* Skip feed */}
            <button
              onClick={playNextRandomStream}
              className="cursor-pointer flex items-center justify-center w-10 h-10 rounded-full bg-black/40 border border-white/20 text-white hover:border-white/50 hover:bg-black/80 active:scale-90 transition-all shadow-md"
              title="Next Channel"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* ── Drag-to-Resize Handle ── */}
      <div
        className="crt-resize-handle"
        onMouseDown={handleResizeStart}
      />
    </div>
  );
}
export default CRTOverlay;
