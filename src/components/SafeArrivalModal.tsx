import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Dumbbell,
  Edit3,
  GraduationCap,
  Home,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  FAMILY_NO_GPS_NOTICE,
  SAFE_ARRIVAL_PRESETS,
  sanitizeSafeArrivalDestination,
} from '../lib/familyCircle';
import { SafeArrivalPreset } from '../types/voyexa';

interface SafeArrivalModalProps {
  isOpen: boolean;
  senderName: string;
  recipientName: string;
  onClose: () => void;
  onSubmitCheckIn: (preset: SafeArrivalPreset, customDestination?: string) => void;
}

function renderPresetIcon(preset: SafeArrivalPreset, active: boolean) {
  const cls = `h-5 w-5 ${active ? 'text-[#0B1F3B]' : 'text-[#00D4FF]'}`;
  switch (preset) {
    case 'Hotel':
      return <Building2 className={cls} />;
    case 'School':
      return <GraduationCap className={cls} />;
    case 'Tuition':
      return <BookOpen className={cls} />;
    case 'Sports Practice':
      return <Dumbbell className={cls} />;
    case "Friend's House":
      return <Home className={cls} />;
    case 'Custom':
      return <Edit3 className={cls} />;
  }
}

export const SafeArrivalModal: React.FC<SafeArrivalModalProps> = ({
  isOpen,
  senderName,
  recipientName,
  onClose,
  onSubmitCheckIn,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<SafeArrivalPreset>('Hotel');
  const [customDestination, setCustomDestination] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedPreset('Hotel');
    setCustomDestination('');
    setError(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPreset === 'Custom') {
      const cleaned = sanitizeSafeArrivalDestination(customDestination);
      if (!cleaned) {
        setError('Enter a place label (e.g., Hotel, Airport, Home — no GPS needed).');
        return;
      }
      onSubmitCheckIn('Custom', cleaned);
      onClose();
      return;
    }
    onSubmitCheckIn(selectedPreset);
    onClose();
  };

  return (
    <div
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="safe-arrival-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="voyexa-modal-panel voyexa-royal-hero-card relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 text-[#F5F7FA] shadow-2xl"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-[#00D4FF]/15 blur-3xl"
        />

        {/* Header */}
        <div className="relative flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                TRUSTED CIRCLE · SAFE ARRIVAL
              </p>
              <h2
                id="safe-arrival-modal-title"
                className="font-display text-xl font-bold text-white"
              >
                Where are you?
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close safe arrival modal"
            className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl text-white/80 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="relative space-y-4 px-5 py-5 sm:px-6">
          <p className="text-xs leading-relaxed text-[#F5F7FA]/85">
            <strong className="text-white">
              Send a Safe Arrival to {recipientName}
            </strong>{' '}
            from <strong className="text-white">{senderName}</strong>. Only your chosen location label and check-in timestamp are shared.
          </p>

          <div
            role="radiogroup"
            aria-label="Select your safe arrival location label"
            className="grid grid-cols-2 gap-2.5"
          >
            {SAFE_ARRIVAL_PRESETS.map((preset) => {
              const active = selectedPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setSelectedPreset(preset);
                    setError(null);
                  }}
                  className={`voyexa-tap flex min-h-[48px] touch-manipulation items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition-all active:scale-95 ${
                    active
                      ? 'border-[#00D4FF] bg-[#00D4FF] text-[#0B1F3B] shadow-lg shadow-[#00D4FF]/20'
                      : 'border-white/15 bg-white/[0.06] text-white hover:border-[#00D4FF]/50 hover:bg-white/[0.12]'
                  }`}
                >
                  {renderPresetIcon(preset, active)}
                  <span className="font-display text-sm font-bold">{preset}</span>
                </button>
              );
            })}
          </div>

          {selectedPreset === 'Custom' && (
            <div className="space-y-1.5">
              <label
                htmlFor="safe-arrival-custom-input"
                className="block text-xs font-semibold text-white"
              >
                Custom Location Label
              </label>
              <input
                id="safe-arrival-custom-input"
                type="text"
                maxLength={80}
                value={customDestination}
                onChange={(e) => {
                  setCustomDestination(e.target.value);
                  setError(null);
                }}
                placeholder="e.g., Airport Terminal 2, Hotel Lobby, Home, Clinic"
                className="min-h-[44px] w-full rounded-xl border border-white/20 bg-[#07152A]/80 px-3.5 text-sm text-white placeholder:text-white/45 focus:border-[#00D4FF] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-xs font-medium text-rose-100"
            >
              {error}
            </div>
          )}

          {/* Mandatory Zero-GPS Governance Notice */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#00D4FF]/25 bg-[#07152A]/70 px-3.5 py-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4FF]" />
            <p className="text-xs leading-relaxed text-[#F5F7FA]/85">
              {FAMILY_NO_GPS_NOTICE}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="relative flex items-center justify-end gap-2.5 border-t border-white/10 bg-[#07152A]/60 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] touch-manipulation items-center rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white transition-all hover:bg-white/15 active:scale-95"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#00D4FF] px-5 text-sm font-bold text-[#0B1F3B] shadow-lg shadow-[#00D4FF]/20 transition-all hover:bg-[#33DFFF] active:scale-95"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Send a Safe Arrival to {recipientName}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
