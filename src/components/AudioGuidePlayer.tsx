import React from 'react';
import { Headphones, Pause, Play, Square, X } from 'lucide-react';
import { AudioGuideScript, AudioGuideStatus } from '../lib/audioGuide';

interface AudioGuidePlayerProps {
  script: AudioGuideScript | null;
  status: AudioGuideStatus;
  onPlayResume: () => void;
  onPause: () => void;
  onStop: () => void;
  onClose: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `~${mins}m ${secs}s` : `~${secs}s`;
}

export const AudioGuidePlayer: React.FC<AudioGuidePlayerProps> = ({
  script,
  status,
  onPlayResume,
  onPause,
  onStop,
  onClose,
}) => {
  if (!script) return null;

  const isSpeaking = status === 'speaking';
  const isPaused = status === 'paused';

  return (
    <aside
      role="region"
      aria-label="VOYEXA AI Audio Guide player"
      className="fixed bottom-20 left-4 right-4 z-40 mx-auto max-w-md rounded-2xl border border-[#00D4FF]/40 bg-[#0B1F3B]/92 p-3.5 text-white shadow-[0_20px_50px_-14px_rgba(6,19,38,0.75)] backdrop-blur-xl sm:left-auto sm:right-6 sm:w-[410px] md:bottom-6"
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left: Audio Icon with Subtle Cyan Pulse While Speaking */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF] ring-1 ring-[#00D4FF]/35">
            {isSpeaking && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-[#00D4FF]/70 animate-pulse motion-reduce:animate-none"
              />
            )}
            <Headphones className="relative h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold text-white">
              Day {script.dayNumber} Audio Guide · {script.destinationName}
            </p>
            <p className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-300">
              <span>
                {isSpeaking ? 'Speaking' : isPaused ? 'Paused' : 'Ready'}
              </span>
              <span aria-hidden="true"> · </span>
              <span>
                {script.stopCount} {script.stopCount === 1 ? 'stop' : 'stops'}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{formatDuration(script.estimatedSeconds)}</span>
            </p>
          </div>
        </div>

        {/* Right: Play / Pause / Stop / Close Controls (>= 44px Touch Targets) */}
        <div className="flex shrink-0 items-center gap-1">
          {isSpeaking ? (
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause audio guide"
              className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl bg-[#00D4FF] text-[#0B1F3B] transition-all hover:bg-[#33DDFF] active:scale-95"
            >
              <Pause className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onPlayResume}
              aria-label={isPaused ? 'Resume audio guide' : 'Play audio guide'}
              className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl bg-[#00D4FF] text-[#0B1F3B] transition-all hover:bg-[#33DDFF] active:scale-95"
            >
              <Play className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onStop}
            disabled={status === 'idle'}
            aria-label="Stop audio guide"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-all hover:bg-white/20 active:scale-95 disabled:opacity-40"
          >
            <Square className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close audio guide player"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Subtle Speaking Waveform Bar (Pure Opacity Pulse, Reduced-Motion Safe) */}
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5 text-[11px] text-slate-300">
        <span className="truncate">
          Offline browser narration · $0.00 cost
        </span>
        {isSpeaking && (
          <span
            aria-hidden="true"
            className="inline-flex items-end gap-0.5 h-3.5 shrink-0"
          >
            <span className="h-2 w-1 rounded-full bg-[#00D4FF] animate-pulse motion-reduce:animate-none" />
            <span className="h-3.5 w-1 rounded-full bg-[#00D4FF] animate-pulse motion-reduce:animate-none [animation-delay:120ms]" />
            <span className="h-2.5 w-1 rounded-full bg-[#00D4FF] animate-pulse motion-reduce:animate-none [animation-delay:240ms]" />
            <span className="h-3 w-1 rounded-full bg-[#00D4FF] animate-pulse motion-reduce:animate-none [animation-delay:360ms]" />
          </span>
        )}
      </div>
    </aside>
  );
};
