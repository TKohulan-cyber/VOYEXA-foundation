import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Compass,
  Flashlight,
  FlashlightOff,
  RotateCcw,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import {
  celsiusToFahrenheit,
  DeviceOrientationPermissionAPI,
  extractCompassHeading,
  fahrenheitToCelsius,
  formatToolkitNumber,
  headingToCardinal,
  isDeviceOrientationSupported,
  kgToLbs,
  kmToMiles,
  lbsToKg,
  milesToKm,
  requiresIosOrientationPermission,
  TOOLKIT_PRIVACY_NOTICE,
} from '../lib/travelToolkit';
import { SupportedLanguage } from '../types/voyexa';
import { AiVisionLensWidget } from './AiVisionLensWidget';

interface OfflineTravelToolkitProps {
  isOnline?: boolean;
  preferredLanguage?: SupportedLanguage;
  onToast: (message: string) => void;
}

export const OfflineTravelToolkit: React.FC<OfflineTravelToolkitProps> = ({
  isOnline = true,
  preferredLanguage = 'en',
  onToast,
}) => {
  // 1. Flashlight (Camera Torch + Bright Screen Fallback)
  const streamRef = useRef<MediaStream | null>(null);
  const [torchActive, setTorchActive] = useState(false);
  const [torchBusy, setTorchBusy] = useState(false);
  const [screenLightOpen, setScreenLightOpen] = useState(false);

  // 2. Digital Compass (DeviceOrientationEvent)
  const [compassActive, setCompassActive] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);
  const [compassStatus, setCompassStatus] = useState<string>(
    'Tap Activate Compass to read your device heading locally.'
  );

  // 3. Offline Unit Converter (Temperature, Distance, Weight)
  const [celsius, setCelsius] = useState('22');
  const [fahrenheit, setFahrenheit] = useState(formatToolkitNumber(celsiusToFahrenheit(22), 1));
  const [km, setKm] = useState('10');
  const [miles, setMiles] = useState(formatToolkitNumber(kmToMiles(10), 2));
  const [kg, setKg] = useState('20');
  const [lbs, setLbs] = useState(formatToolkitNumber(kgToLbs(20), 2));

  const stopCameraStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      streamRef.current = null;
    }
    setTorchActive(false);
  }, []);

  // Ensure camera hardware stream is always released on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  // Escape-to-close bright screen overlay
  useEffect(() => {
    if (!screenLightOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setScreenLightOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [screenLightOpen]);

  const handleToggleFlashlight = async () => {
    if (torchActive) {
      stopCameraStream();
      onToast('Camera flashlight turned off.');
      return;
    }

    if (screenLightOpen) {
      setScreenLightOpen(false);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setScreenLightOpen(true);
      onToast(
        'Camera torch is not supported on this browser — activated bright white screen light instead.'
      );
      return;
    }

    setTorchBusy(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) {
        for (const t of stream.getTracks()) t.stop();
        setScreenLightOpen(true);
        onToast('No rear camera torch detected — switched to full-screen bright white light.');
        return;
      }

      const capabilities =
        typeof videoTrack.getCapabilities === 'function'
          ? (videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          : undefined;

      if (!capabilities?.torch) {
        for (const t of stream.getTracks()) t.stop();
        setScreenLightOpen(true);
        onToast('Hardware torch unavailable on this device — using bright white screen light.');
        return;
      }

      await videoTrack.applyConstraints({
        advanced: [{ torch: true } as MediaTrackConstraintSet],
      });
      streamRef.current = stream;
      setTorchActive(true);
      onToast('Camera torch enabled locally.');
    } catch {
      stopCameraStream();
      setScreenLightOpen(true);
      onToast(
        'Camera permission unavailable or torch unsupported — switched to bright white screen light.'
      );
    } finally {
      setTorchBusy(false);
    }
  };

  // Compass sensor subscription with clean unmount teardown
  useEffect(() => {
    if (!compassActive) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const nextHeading = extractCompassHeading(
        event as DeviceOrientationEvent & { webkitCompassHeading?: number }
      );
      if (nextHeading !== null) {
        setHeading(nextHeading);
        setCompassStatus('Live device orientation active · 100% local');
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [compassActive]);

  const handleToggleCompass = async () => {
    if (compassActive) {
      setCompassActive(false);
      setCompassStatus('Compass paused.');
      onToast('Compass sensor paused.');
      return;
    }

    if (!isDeviceOrientationSupported()) {
      setCompassStatus('Orientation sensors are not supported in this browser.');
      onToast('Compass orientation sensors are not supported on this browser or device.');
      return;
    }

    if (requiresIosOrientationPermission()) {
      try {
        const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationPermissionAPI;
        const result = await ctor.requestPermission?.();
        if (result !== 'granted') {
          setCompassStatus('Compass permission was denied in browser settings.');
          onToast('Compass permission was denied. Allow Motion & Orientation in Safari settings.');
          return;
        }
      } catch {
        setCompassStatus('Unable to request compass sensor permission on this device.');
        onToast('Unable to access compass sensors in this browser context.');
        return;
      }
    }

    setCompassActive(true);
    setCompassStatus('Listening to device orientation sensors locally...');
    onToast('Compass activated. Rotate your device flat to calibrate heading.');
  };

  // Bidirectional converter handlers
  const handleCelsiusChange = (raw: string) => {
    setCelsius(raw);
    const num = Number(raw);
    setFahrenheit(raw.trim() === '' || Number.isNaN(num) ? '' : formatToolkitNumber(celsiusToFahrenheit(num), 1));
  };

  const handleFahrenheitChange = (raw: string) => {
    setFahrenheit(raw);
    const num = Number(raw);
    setCelsius(raw.trim() === '' || Number.isNaN(num) ? '' : formatToolkitNumber(fahrenheitToCelsius(num), 1));
  };

  const handleKmChange = (raw: string) => {
    setKm(raw);
    const num = Number(raw);
    setMiles(raw.trim() === '' || Number.isNaN(num) ? '' : formatToolkitNumber(kmToMiles(num), 2));
  };

  const handleMilesChange = (raw: string) => {
    setMiles(raw);
    const num = Number(raw);
    setKm(raw.trim() === '' || Number.isNaN(num) ? '' : formatToolkitNumber(milesToKm(num), 2));
  };

  const handleKgChange = (raw: string) => {
    setKg(raw);
    const num = Number(raw);
    setLbs(raw.trim() === '' || Number.isNaN(num) ? '' : formatToolkitNumber(kgToLbs(num), 2));
  };

  const handleLbsChange = (raw: string) => {
    setLbs(raw);
    const num = Number(raw);
    setKg(raw.trim() === '' || Number.isNaN(num) ? '' : formatToolkitNumber(lbsToKg(num), 2));
  };

  const handleResetConverter = () => {
    handleCelsiusChange('22');
    handleKmChange('10');
    handleKgChange('20');
  };

  const displayHeading = heading ?? 0;
  const cardinal = heading !== null ? headingToCardinal(heading) : '—';

  return (
    <div className="space-y-6">
      {/* Privacy Notice Banner */}
      <div className="voyexa-royal-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
          <div>
            <p className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Offline Travel Toolkit · 100% On-Device ($0.00)
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {TOOLKIT_PRIVACY_NOTICE}
            </p>
          </div>
        </div>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
          Zero Network Required
        </span>
      </div>

      {/* 3-Column Glassmorphic Toolkit Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Widget 1: Flashlight */}
        <section
          aria-label="Offline Flashlight"
          className="voyexa-royal-hero-card flex flex-col justify-between rounded-2xl border border-[#00D4FF]/20 p-6 text-[#F5F7FA] shadow-lg lg:col-span-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                Utility 01 · Illumination
              </p>
              <span className="font-mono text-[11px] text-slate-300">
                {torchActive ? 'TORCH ON' : screenLightOpen ? 'SCREEN LIGHT' : 'STANDBY'}
              </span>
            </div>
            <h2 className="mt-2 font-display text-xl font-extrabold tracking-tight text-white">
              Flashlight &amp; Screen Light
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Activates your rear camera LED torch when supported, or switches seamlessly to a maximum-brightness white screen overlay.
            </p>

            <div className="my-6 flex items-center justify-center">
              <div
                className={`flex h-28 w-28 items-center justify-center rounded-full border-2 transition-all ${
                  torchActive
                    ? 'border-[#00D4FF] bg-[#00D4FF]/25 shadow-[0_0_32px_rgba(0,212,255,0.45)]'
                    : 'border-white/20 bg-white/5'
                }`}
              >
                {torchActive ? (
                  <Flashlight className="h-11 w-11 text-[#00D4FF]" />
                ) : (
                  <FlashlightOff className="h-11 w-11 text-slate-300" />
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={torchBusy}
              onClick={() => void handleToggleFlashlight()}
              className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95 disabled:opacity-60"
            >
              <Flashlight className="h-4 w-4" />
              {torchBusy
                ? 'Accessing Torch...'
                : torchActive
                ? 'Turn Off Flashlight'
                : 'Toggle Flashlight'}
            </button>

            <button
              type="button"
              onClick={() => setScreenLightOpen(true)}
              className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-white/20 active:scale-95"
            >
              <Sun className="h-4 w-4 text-[#00D4FF]" />
              Open Bright Screen Overlay
            </button>
          </div>
        </section>

        {/* Widget 2: Digital Compass */}
        <section
          aria-label="Offline Digital Compass"
          className="voyexa-royal-hero-card flex flex-col justify-between rounded-2xl border border-[#00D4FF]/20 p-6 text-[#F5F7FA] shadow-lg lg:col-span-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                Utility 02 · Orientation
              </p>
              <span className="font-mono text-[11px] text-slate-300">
                {compassActive ? 'LIVE SENSOR' : 'OFFLINE'}
              </span>
            </div>
            <h2 className="mt-2 font-display text-xl font-extrabold tracking-tight text-white">
              Cyan Travel Compass
            </h2>

            {/* SVG Compass Dial */}
            <div className="my-4 flex flex-col items-center justify-center">
              <div className="relative flex h-44 w-44 items-center justify-center">
                <svg
                  viewBox="0 0 200 200"
                  className="h-full w-full"
                  aria-label="Compass rose dial"
                >
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    fill="rgba(6, 18, 38, 0.72)"
                    stroke="rgba(0, 212, 255, 0.45)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="72"
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.14)"
                    strokeWidth="1.5"
                    strokeDasharray="4 6"
                  />
                  {/* Cardinal Labels */}
                  <text
                    x="100"
                    y="27"
                    textAnchor="middle"
                    fill="#00D4FF"
                    fontSize="14"
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    N
                  </text>
                  <text
                    x="176"
                    y="105"
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    E
                  </text>
                  <text
                    x="100"
                    y="184"
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    S
                  </text>
                  <text
                    x="24"
                    y="105"
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    W
                  </text>

                  {/* Rotating Cyan Needle */}
                  <g
                    style={{
                      transform: `rotate(${-displayHeading}deg)`,
                      transformOrigin: '100px 100px',
                    }}
                    className="transition-transform duration-150 motion-reduce:transition-none"
                  >
                    <polygon points="100,34 111,100 100,90 89,100" fill="#00D4FF" />
                    <polygon
                      points="100,166 111,100 100,110 89,100"
                      fill="rgba(245, 247, 250, 0.35)"
                    />
                    <circle cx="100" cy="100" r="7" fill="#0B1F3B" stroke="#00D4FF" strokeWidth="2.5" />
                  </g>
                </svg>
              </div>

              <div className="mt-2 text-center">
                <p className="font-mono text-3xl font-extrabold tracking-tight tabular-nums text-[#00D4FF]">
                  {heading !== null ? `${String(heading).padStart(3, '0')}°` : '---°'}{' '}
                  <span className="text-lg text-white">{cardinal}</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-300">{compassStatus}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleToggleCompass()}
            className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95"
          >
            <Compass className="h-4 w-4" />
            {compassActive ? 'Pause Compass' : 'Activate Compass'}
          </button>
        </section>

        {/* Widget 3: Offline Unit Converter */}
        <section
          aria-label="Offline Unit Converter"
          className="voyexa-royal-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-4"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0284C7] dark:text-[#00D4FF]">
                  Utility 03 · Instant Math
                </p>
                <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                  Travel Unit Converter
                </h2>
              </div>
              <button
                type="button"
                onClick={handleResetConverter}
                aria-label="Reset unit converter values"
                className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-[#F5F7FA] text-slate-600 transition-all hover:text-[#0B1F3B] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300 dark:hover:text-[#00D4FF]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Temperature: °C <-> °F */}
            <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Temperature
              </p>
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div>
                  <label className="sr-only" htmlFor="toolkit-celsius">
                    Celsius
                  </label>
                  <div className="relative">
                    <input
                      id="toolkit-celsius"
                      type="number"
                      step="any"
                      value={celsius}
                      onChange={(e) => handleCelsiusChange(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 pr-8 font-mono text-sm font-semibold tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                      °C
                    </span>
                  </div>
                </div>
                <ArrowLeftRight className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                <div>
                  <label className="sr-only" htmlFor="toolkit-fahrenheit">
                    Fahrenheit
                  </label>
                  <div className="relative">
                    <input
                      id="toolkit-fahrenheit"
                      type="number"
                      step="any"
                      value={fahrenheit}
                      onChange={(e) => handleFahrenheitChange(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 pr-8 font-mono text-sm font-semibold tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                      °F
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Distance: km <-> miles */}
            <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Distance
              </p>
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div>
                  <label className="sr-only" htmlFor="toolkit-km">
                    Kilometers
                  </label>
                  <div className="relative">
                    <input
                      id="toolkit-km"
                      type="number"
                      step="any"
                      value={km}
                      onChange={(e) => handleKmChange(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 pr-9 font-mono text-sm font-semibold tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                      km
                    </span>
                  </div>
                </div>
                <ArrowLeftRight className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                <div>
                  <label className="sr-only" htmlFor="toolkit-miles">
                    Miles
                  </label>
                  <div className="relative">
                    <input
                      id="toolkit-miles"
                      type="number"
                      step="any"
                      value={miles}
                      onChange={(e) => handleMilesChange(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 pr-9 font-mono text-sm font-semibold tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                      mi
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Weight: kg <-> lbs */}
            <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Luggage Weight
              </p>
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div>
                  <label className="sr-only" htmlFor="toolkit-kg">
                    Kilograms
                  </label>
                  <div className="relative">
                    <input
                      id="toolkit-kg"
                      type="number"
                      step="any"
                      value={kg}
                      onChange={(e) => handleKgChange(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 pr-9 font-mono text-sm font-semibold tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                      kg
                    </span>
                  </div>
                </div>
                <ArrowLeftRight className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                <div>
                  <label className="sr-only" htmlFor="toolkit-lbs">
                    Pounds
                  </label>
                  <div className="relative">
                    <input
                      id="toolkit-lbs"
                      type="number"
                      step="any"
                      value={lbs}
                      onChange={(e) => handleLbsChange(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 pr-10 font-mono text-sm font-semibold tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                      lbs
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Stage 3X: AI Vision Lens (Point & Translate) */}
      <AiVisionLensWidget
        isOnline={isOnline}
        preferredLanguage={preferredLanguage}
        onToast={onToast}
      />

      {/* Full-Screen Bright White Screen Light Fallback Overlay */}
      {screenLightOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bright screen flashlight overlay"
          className="fixed inset-0 z-[70] flex flex-col items-center justify-end bg-white p-8"
        >
          <button
            type="button"
            onClick={() => setScreenLightOpen(false)}
            className="voyexa-tap inline-flex min-h-[48px] touch-manipulation items-center gap-2 rounded-2xl bg-[#0B1F3B] px-6 py-3 text-sm font-bold text-white shadow-xl transition-all hover:bg-[#143058] active:scale-95"
          >
            <X className="h-5 w-5 text-[#00D4FF]" />
            Turn Off Screen Light
          </button>
        </div>
      )}
    </div>
  );
};
