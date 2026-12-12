import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CloudSun,
  Coffee,
  Compass,
  Coins,
  HeartPulse,
  Landmark,
  Laptop,
  Lock,
  Map as MapIcon,
  MapPin,
  Mountain,
  Palmtree,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Train,
  Users,
  Wifi,
  Wrench,
} from 'lucide-react';
import { getMissionPersona, MissionActionId } from '../lib/missionPersonas';
import { MissionPersonaId } from '../types/voyexa';

interface MissionDashboardSpotlightProps {
  missionPersona?: MissionPersonaId;
  onAction: (actionId: MissionActionId) => void;
  onChangeMission: () => void;
}

type WifiSpotFilter = 'all' | 'cafe' | 'library' | 'coworking';

const WIFI_SPOT_CATEGORIES: Array<{
  id: WifiSpotFilter;
  label: string;
  note: string;
}> = [
  {
    id: 'all',
    label: 'All Workspaces',
    note: 'Curated quiet cafés, civic libraries, and independent co-working hubs.',
  },
  {
    id: 'cafe',
    label: 'Work-Friendly Cafés',
    note: 'Editorial shortlist of power-outlet cafés (no unverified live speed claims).',
  },
  {
    id: 'library',
    label: 'Public Libraries',
    note: 'Zero-cost quiet reading rooms and municipal study spaces worldwide.',
  },
  {
    id: 'coworking',
    label: 'Co-Working Hubs',
    note: 'Day-pass desk directories—verify opening hours and fees directly with venues.',
  },
];

function renderPersonaBadgeIcon(id: MissionPersonaId) {
  const cls = 'h-5 w-5 text-[#00D4FF]';
  switch (id) {
    case 'vacationer':
      return <Palmtree className={cls} />;
    case 'adventurer':
      return <Mountain className={cls} />;
    case 'digital_nomad':
      return <Laptop className={cls} />;
    case 'researcher':
      return <BookOpen className={cls} />;
    case 'local_explorer':
      return <MapPin className={cls} />;
    case 'crisis_traveler':
      return <ShieldAlert className={cls} />;
  }
}

function renderActionIcon(actionId: MissionActionId) {
  const cls = 'h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]';
  switch (actionId) {
    case 'vibe_quiz':
      return <Sparkles className={cls} />;
    case 'currency_converter':
    case 'budget_fx':
      return <Coins className={cls} />;
    case 'community':
      return <Users className={cls} />;
    case 'offline_toolkit':
      return <Wrench className={cls} />;
    case 'emergency_hub':
    case 'emergency_sos':
      return <ShieldAlert className={cls} />;
    case 'weather_alerts':
      return <CloudSun className={cls} />;
    case 'vault':
      return <Lock className={cls} />;
    case 'wifi_spots':
      return <Wifi className={cls} />;
    case 'heritage_layer':
      return <Landmark className={cls} />;
    case 'travel_journal':
      return <BookOpen className={cls} />;
    case 'historical_map':
      return <MapIcon className={cls} />;
    case 'hidden_gems':
      return <Compass className={cls} />;
    case 'transit':
      return <Train className={cls} />;
    case 'healthcare_free':
      return <HeartPulse className={cls} />;
    case 'safety_check_in':
      return <ShieldCheck className={cls} />;
  }
}

export const MissionDashboardSpotlight: React.FC<MissionDashboardSpotlightProps> = ({
  missionPersona,
  onAction,
  onChangeMission,
}) => {
  const persona = getMissionPersona(missionPersona);
  const [wifiFilter, setWifiFilter] = useState<WifiSpotFilter>('all');
  const [showWifiPanel, setShowWifiPanel] = useState<boolean>(true);

  const activeWifiCategory =
    WIFI_SPOT_CATEGORIES.find((c) => c.id === wifiFilter) ?? WIFI_SPOT_CATEGORIES[0];

  return (
    <section
      aria-label={`Mission Workspace: ${persona.title}`}
      className="voyexa-royal-card overflow-hidden rounded-2xl p-6 sm:p-7"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3B] shadow-md ring-1 ring-[#00D4FF]/30">
            {renderPersonaBadgeIcon(persona.id)}
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
              {persona.dashboardEyebrow} · {persona.title}
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-2xl">
              {persona.dashboardHeadline}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {persona.dashboardSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onChangeMission}
          className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-[#F5F7FA] px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF]/60 hover:bg-white active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#143058]"
        >
          <Compass className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
          Change Mission
        </button>
      </div>

      {/* 3 Persona-Tailored Action Cards */}
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {persona.highlights.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (item.id === 'wifi_spots') {
                setShowWifiPanel(true);
              }
              onAction(item.id);
            }}
            className="voyexa-tap group flex min-h-[44px] touch-manipulation flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-5 text-left backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#00D4FF]/70 hover:bg-white hover:shadow-md active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80 dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#112A4D]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-[#1E3A63] dark:bg-[#112A4D]">
                  {renderActionIcon(item.id)}
                </div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                  {item.badge}
                </span>
              </div>
              <h3 className="mt-3 font-display text-base font-bold text-[#0B1F3B] group-hover:text-[#0284C7] dark:text-[#F5F7FA] dark:group-hover:text-[#00D4FF]">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.description}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1F3B] group-hover:text-[#0284C7] dark:text-[#00D4FF]">
              {item.ctaLabel}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        ))}
      </div>

      {/* Digital Nomad Dedicated "Wi-Fi Spots" Widget Placeholder (100% Offline, Honest Non-Fabrication) */}
      {persona.id === 'digital_nomad' && showWifiPanel && (
        <div
          id="voyexa-wifi-spots-widget"
          aria-label="Wi-Fi Spots Nomad Workspace Placeholder"
          className="mt-5 rounded-2xl border border-[#00D4FF]/35 bg-[#0B1F3B]/95 p-5 text-[#F5F7FA] shadow-lg backdrop-blur-md"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
                <Wifi className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                  Digital Nomad Workspace · Offline Placeholder
                </p>
                <h3 className="font-display text-base font-bold text-white">
                  Wi-Fi Spots Directory (Preview)
                </h3>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-300">
              <Coffee className="h-3.5 w-3.5 text-[#00D4FF]" />
              Zero fabricated live speeds
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {WIFI_SPOT_CATEGORIES.map((cat) => {
              const active = wifiFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setWifiFilter(cat.id)}
                  className={`voyexa-tap min-h-[44px] touch-manipulation rounded-xl px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                    active
                      ? 'bg-[#00D4FF] text-[#0B1F3B] shadow-sm'
                      : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <p className="mt-3.5 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs leading-relaxed text-slate-200">
            <strong className="text-white">{activeWifiCategory.label}:</strong>{' '}
            {activeWifiCategory.note} Save your favorite local cafés and work hubs in your private
            Encrypted Vault or Explore bookmarks—VOYEXA never invents live Mbps readings or Wi-Fi
            passwords.
          </p>
        </div>
      )}
    </section>
  );
};
