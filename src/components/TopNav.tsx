import React, { useEffect, useState } from 'react';
import {
  Coins,
  Compass,
  EyeOff,
  Globe2,
  HeartPulse,
  Home,
  Map as MapIcon,
  Moon,
  Plane,
  Sun,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { FALLBACK_OFFLINE_FX } from '../data/catalog';
import { getDictionary } from '../lib/i18n';
import { ThemeMode } from '../lib/theme';
import {
  CurrencyRateAlert,
  FxRatesSnapshot,
  NavSection,
  UserProfile,
} from '../types/voyexa';
import { QuickCurrencyWidget } from './QuickCurrencyWidget';

interface TopNavProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  profile: UserProfile;
  isOnline: boolean;
  authPhotoUrl?: string | null;
  theme: ThemeMode;
  stealthMode?: boolean;
  onToggleTheme: () => void;
  fxRates?: FxRatesSnapshot;
  onRefreshFx?: () => Promise<void> | void;
  currencyAlerts?: CurrencyRateAlert[];
  onSaveCurrencyAlert?: (params: {
    fromCurrency: string;
    toCurrency: string;
    targetRate: number;
    existingId?: string;
    active?: boolean;
  }) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  onNavigate,
  profile,
  isOnline,
  authPhotoUrl,
  theme,
  stealthMode = false,
  onToggleTheme,
  fxRates = FALLBACK_OFFLINE_FX,
  onRefreshFx,
  currencyAlerts = [],
  onSaveCurrencyAlert,
}) => {
  const dict = getDictionary(profile.preferredLanguage);
  const isDark = theme === 'dark';
  const [currencyPopoverOpen, setCurrencyPopoverOpen] = useState(false);

  useEffect(() => {
    if (!currencyPopoverOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCurrencyPopoverOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currencyPopoverOpen]);

  const allDesktopLinks: Array<{
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: dict.nav.home, icon: Home },
    { id: 'explore', label: dict.nav.explore, icon: Compass },
    { id: 'map', label: dict.nav.map, icon: MapIcon },
    { id: 'trips', label: dict.nav.trips, icon: Plane },
    { id: 'community', label: dict.nav.community, icon: Users },
    { id: 'health', label: dict.nav.health, icon: HeartPulse },
  ];

  const desktopLinks = stealthMode
    ? allDesktopLinks.filter((link) => link.id !== 'community')
    : allDesktopLinks;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 shadow-[0_4px_20px_-6px_rgba(11,31,59,0.08)] backdrop-blur-md transition-colors dark:border-[#1E3A63]/80 dark:bg-[#0B1F3B]/80 dark:shadow-[0_6px_24px_-6px_rgba(2,8,23,0.6)]">
      {!isOnline && (
        <div
          role="status"
          aria-live="assertive"
          className="flex items-center justify-center gap-2 border-b border-amber-500/40 bg-amber-400 px-3 py-1.5 text-center text-xs font-semibold text-[#0B1F3B]"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#0B1F3B]" />
          <span className="truncate">
            <strong>Offline Mode:</strong> {dict.nav.offlineBanner}
          </span>
        </div>
      )}
      <div className="relative mx-auto flex h-12 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 md:h-16 lg:px-8">
        {/* Zone 1: Clean Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center gap-2 rounded-lg text-left transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
          aria-label="VOYEXA Home"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3B] text-[#00D4FF] dark:bg-[#112A4D] dark:ring-1 dark:ring-[#00D4FF]/35 md:h-9 md:w-9 md:rounded-xl">
            <Globe2 className="h-4 w-4 md:h-5 md:w-5" />
          </span>
          <span className="font-display text-base font-extrabold tracking-[0.12em] text-[#0B1F3B] dark:text-[#F5F7FA] md:text-lg">
            VOYEXA
          </span>
        </button>

        {/* Zone 2: Single-line Primary Navigation (Dedicated Global Map Entry) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {desktopLinks.map((link) => {
            const Icon = link.icon;
            const isActive = activeSection === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-all active:scale-95 ${
                  isActive
                    ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:font-semibold'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:bg-[#112A4D]/80 dark:hover:text-[#F5F7FA]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive
                      ? 'text-[#00D4FF] dark:text-[#0B1F3B]'
                      : 'text-slate-400 dark:text-slate-400'
                  }`}
                />
                <span>{link.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Stealth Indicator + Quick Currency Converter + Desktop Dark Mode Toggle + Profile / Sign-In Action */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {stealthMode && (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Stealth Mode active — manage in Profile"
              title="Stealth Mode active — click to manage in Profile"
              className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#0B1F3B] px-3 py-1.5 font-mono text-[11px] font-bold text-[#00D4FF] shadow-xs transition-all hover:bg-[#112A4D] active:scale-95"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Stealth</span>
            </button>
          )}

          {/* Stage 6D: Compact Quick Currency Converter Button (Desktop & Mobile Header) */}
          <button
            type="button"
            onClick={() => setCurrencyPopoverOpen((prev) => !prev)}
            aria-label="Quick Currency Converter"
            aria-haspopup="dialog"
            aria-expanded={currencyPopoverOpen}
            title={`Quick Currency Converter (${profile.baseCurrency})`}
            className={`voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold shadow-xs transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
              currencyPopoverOpen
                ? 'border-[#0B1F3B] bg-[#0B1F3B] text-[#00D4FF] dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                : 'border-slate-200/80 bg-white/80 text-[#0B1F3B] hover:border-[#0284C7]/45 hover:bg-white dark:border-[#1E3A63] dark:bg-[#112A4D]/80 dark:text-[#00D4FF] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#183864]'
            }`}
          >
            <Coins className="h-4 w-4 shrink-0" />
            <span className="hidden font-mono text-[11px] font-bold tracking-wider lg:inline">
              {profile.baseCurrency}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="hidden min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-[#0B1F3B] shadow-xs transition-all hover:border-[#0B1F3B]/35 hover:bg-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] dark:border-[#1E3A63] dark:bg-[#112A4D]/80 dark:text-[#00D4FF] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#183864] md:inline-flex"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label={profile.signedIn ? `${profile.displayName} Profile` : dict.nav.signIn}
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-sm font-semibold shadow-xs transition-all active:scale-95 sm:px-3.5 sm:py-2 ${
              activeSection === 'profile'
                ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                : 'border-slate-200/80 bg-white/80 text-[#0B1F3B] hover:border-[#0B1F3B]/35 hover:bg-white dark:border-[#1E3A63] dark:bg-[#112A4D]/80 dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#183864]'
            }`}
          >
            {profile.signedIn && authPhotoUrl ? (
              <img
                src={authPhotoUrl}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="h-5 w-5 rounded-full object-cover"
              />
            ) : (
              <User
                className={`h-4 w-4 ${
                  activeSection === 'profile'
                    ? 'text-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'text-[#0284C7] dark:text-[#00D4FF]'
                }`}
              />
            )}
            <span className="hidden sm:inline">
              {profile.signedIn ? profile.displayName.split(' ')[0] : dict.nav.signIn}
            </span>
          </button>
        </div>

        {/* Stage 6D: Glassmorphic Quick Currency Converter Floating Popover */}
        {currencyPopoverOpen && (
          <>
            <div
              aria-hidden="true"
              onClick={() => setCurrencyPopoverOpen(false)}
              className="fixed inset-0 z-40 bg-[#0B1F3B]/25 backdrop-blur-[2px]"
            />
            <div
              role="dialog"
              aria-label="Quick Currency Converter"
              className="fixed inset-x-3 top-14 z-50 mx-auto max-w-md rounded-3xl border border-[#00D4FF]/40 bg-white/92 p-3 shadow-[0_24px_60px_-14px_rgba(11,31,59,0.45)] backdrop-blur-xl dark:border-[#00D4FF]/35 dark:bg-[#0B1F3B]/92 dark:shadow-[0_24px_64px_-14px_rgba(0,0,0,0.85)] sm:absolute sm:inset-x-auto sm:right-6 sm:top-[calc(100%+0.5rem)] sm:mx-0 sm:w-[390px] lg:right-8"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                  Base Currency · {profile.baseCurrency}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrencyPopoverOpen(false)}
                  aria-label="Close currency converter"
                  className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-600 transition-all hover:bg-slate-100 hover:text-[#0B1F3B] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D]/90 dark:text-slate-300 dark:hover:text-[#00D4FF]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <QuickCurrencyWidget
                idPrefix="topnav-fx"
                fxRates={fxRates}
                defaultFromCurrency={profile.baseCurrency}
                isOnline={isOnline}
                onRefreshFx={onRefreshFx ?? (() => {})}
                currencyAlerts={currencyAlerts}
                onSaveCurrencyAlert={onSaveCurrencyAlert}
              />
            </div>
          </>
        )}
      </div>
    </header>
  );
};

