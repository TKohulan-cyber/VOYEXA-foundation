import React from 'react';
import {
  Compass,
  HeartPulse,
  Home,
  Map as MapIcon,
  Plane,
  Users,
} from 'lucide-react';
import { getDictionary } from '../lib/i18n';
import { NavSection, SupportedLanguage } from '../types/voyexa';

interface MobileBottomNavProps {
  activeSection: NavSection;
  preferredLanguage: SupportedLanguage;
  stealthMode?: boolean;
  onNavigate: (section: NavSection) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  preferredLanguage,
  stealthMode = false,
  onNavigate,
}) => {
  const dict = getDictionary(preferredLanguage);
  const allMobileItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: dict.nav.home, icon: Home },
    { id: 'explore', label: dict.nav.explore, icon: Compass },
    { id: 'map', label: dict.nav.map.split(' ')[0], icon: MapIcon },
    { id: 'trips', label: dict.nav.trips.split(' ').slice(-1)[0], icon: Plane },
    { id: 'community', label: dict.nav.community, icon: Users },
    { id: 'health', label: dict.nav.health.split(' ')[0], icon: HeartPulse },
  ];

  const mobileItems = stealthMode
    ? allMobileItems.filter((item) => item.id !== 'community')
    : allMobileItems;

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/70 bg-white/80 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-6px_rgba(11,31,59,0.08)] backdrop-blur-md transition-colors dark:border-[#1E3A63]/80 dark:bg-[#0B1F3B]/80 dark:shadow-[0_-6px_24px_-6px_rgba(2,8,23,0.65)] md:hidden"
    >
      <div className={`grid h-[50px] ${stealthMode ? 'grid-cols-5' : 'grid-cols-6'}`}>
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`voyexa-tap relative flex h-full min-h-[44px] min-w-[44px] touch-manipulation flex-col items-center justify-center gap-0.5 text-[10px] leading-none font-medium transition-all duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#00D4FF] ${
                isActive
                  ? 'text-[#0B1F3B] dark:text-[#F5F7FA]'
                  : 'text-slate-500 active:bg-slate-100/70 dark:text-slate-400 dark:active:bg-[#112A4D]/70'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="voyexa-pop absolute inset-x-3 top-0 h-[2px] rounded-b-full bg-[#00D4FF]"
                />
              )}
              <Icon
                className={`h-[19px] w-[19px] shrink-0 transition-transform duration-200 ${
                  isActive
                    ? 'scale-105 text-[#0284C7] dark:text-[#00D4FF]'
                    : 'text-slate-400 dark:text-slate-400'
                }`}
              />
              <span className={`max-w-[56px] truncate ${isActive ? 'font-semibold' : ''}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
