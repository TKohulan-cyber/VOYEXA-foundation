import { MissionPersonaId } from '../types/voyexa';

export type MissionActionId =
  | 'vibe_quiz'
  | 'currency_converter'
  | 'community'
  | 'offline_toolkit'
  | 'emergency_hub'
  | 'weather_alerts'
  | 'budget_fx'
  | 'vault'
  | 'wifi_spots'
  | 'heritage_layer'
  | 'travel_journal'
  | 'historical_map'
  | 'hidden_gems'
  | 'transit'
  | 'healthcare_free'
  | 'emergency_sos'
  | 'safety_check_in';

export interface MissionHighlightAction {
  id: MissionActionId;
  title: string;
  description: string;
  badge: string;
  ctaLabel: string;
}

export interface MissionPersonaDefinition {
  id: MissionPersonaId;
  title: string;
  shortTitle: string;
  subtitle: string;
  summary: string;
  dashboardEyebrow: string;
  dashboardHeadline: string;
  dashboardSubtitle: string;
  highlights: [MissionHighlightAction, MissionHighlightAction, MissionHighlightAction];
}

export const VOYEXA_IDENTITY_TAGLINE = 'The Intelligent Workspace for Human Mobility.';
export const VOYEXA_IDENTITY_SUBTITLE =
  'Built for every mission—from a weekend getaway to a mountain expedition to a remote research trip.';

export const MISSION_PERSONA_IDS: readonly MissionPersonaId[] = [
  'vacationer',
  'adventurer',
  'digital_nomad',
  'researcher',
  'local_explorer',
  'crisis_traveler',
] as const;

export const DEFAULT_MISSION_PERSONA: MissionPersonaId = 'vacationer';

export const MISSION_PERSONAS: MissionPersonaDefinition[] = [
  {
    id: 'vacationer',
    title: 'The Vacationer',
    shortTitle: 'Vacationer',
    subtitle: 'Relaxation, family, food',
    summary: 'Unwind effortlessly with handpicked escapes, live currency clarity, and family-friendly stories.',
    dashboardEyebrow: 'Mission Mode · Relaxation & Family',
    dashboardHeadline: 'Your effortless getaway starts here.',
    dashboardSubtitle:
      'Match your mood with the Vibe Quiz, check currency rates in seconds, and gather real tips from fellow travellers.',
    highlights: [
      {
        id: 'vibe_quiz',
        title: 'Vibe Quiz',
        description: 'Match your ideal pace, scenery, and cuisine to handpicked destinations.',
        badge: 'Explore',
        ctaLabel: 'Explore Vibes',
      },
      {
        id: 'currency_converter',
        title: 'Currency Converter',
        description: 'Check quick local prices offline and set smart rate alerts before you spend.',
        badge: 'Offline FX',
        ctaLabel: 'Jump to Converter',
      },
      {
        id: 'community',
        title: 'Community',
        description: 'A travel community safe for families—discover authentic food spots and stories.',
        badge: 'Free Network',
        ctaLabel: 'Open Community',
      },
    ],
  },
  {
    id: 'adventurer',
    title: 'The Adventurer',
    shortTitle: 'Adventurer',
    subtitle: 'Offline trails, weather alerts, healthcare',
    summary: 'Stay ready off the grid with offline utility tools, weather shifts, and $0.00 care.',
    dashboardEyebrow: 'Mission Mode · Field & Trail Ready',
    dashboardHeadline: 'Built for trails, ridges, and off-grid routes.',
    dashboardSubtitle:
      'Keep offline essentials, emergency contacts, and smart weather shifts one tap away wherever signal fades.',
    highlights: [
      {
        id: 'offline_toolkit',
        title: 'Offline Toolkit',
        description: 'Access offline phrasebooks, unit converters, and field tools with zero signal.',
        badge: '100% Offline',
        ctaLabel: 'Open Toolkit',
      },
      {
        id: 'emergency_hub',
        title: 'Emergency Hub',
        description: 'Keep personal emergency contacts, SOS messages, and $0.00 care discovery ready.',
        badge: '$0.00 Core Care',
        ctaLabel: 'Open Safety Hub',
      },
      {
        id: 'weather_alerts',
        title: 'Weather Alerts',
        description: 'Review destination forecasts and smart weather rescheduling before heading out.',
        badge: 'Forecasts',
        ctaLabel: 'Check Weather',
      },
    ],
  },
  {
    id: 'digital_nomad',
    title: 'The Digital Nomad',
    shortTitle: 'Digital Nomad',
    subtitle: 'Long-term budgeting, Wi-Fi spots, encrypted notes',
    summary: 'Run your work-from-anywhere life with multi-currency budgets, private vault notes, and workspace picks.',
    dashboardEyebrow: 'Mission Mode · Work From Anywhere',
    dashboardHeadline: 'Your mobile headquarters, organized offline.',
    dashboardSubtitle:
      'Track long-term living costs across currencies, lock sensitive keys in your encrypted vault, and plan work-friendly stops.',
    highlights: [
      {
        id: 'budget_fx',
        title: 'Budget & FX',
        description: 'Track multi-currency stays, scan receipts, and keep monthly burn clear.',
        badge: 'Multi-Currency',
        ctaLabel: 'Open Budget',
      },
      {
        id: 'vault',
        title: 'Encrypted Vault',
        description: 'Protect passport copies, insurance numbers, and private notes with AES-GCM encryption.',
        badge: 'Zero-Knowledge',
        ctaLabel: 'Open Vault',
      },
      {
        id: 'wifi_spots',
        title: 'Wi-Fi Spots',
        description: 'Plan work-friendly cafés, libraries, and quiet hubs with transparent offline placeholders.',
        badge: 'Workspace Preview',
        ctaLabel: 'View Wi-Fi Panel',
      },
    ],
  },
  {
    id: 'researcher',
    title: 'The Researcher',
    shortTitle: 'Researcher',
    subtitle: 'Verified data, historical maps, secure notes',
    summary: 'Explore deep regional heritage, layered historical timelines, and private field journals.',
    dashboardEyebrow: 'Mission Mode · Heritage & Field Notes',
    dashboardHeadline: 'Context, provenance, and timelines at your fingertips.',
    dashboardSubtitle:
      'Every source is transparently labeled—dive into historical eras, document observations offline, and inspect timeline maps.',
    highlights: [
      {
        id: 'heritage_layer',
        title: 'Heritage Layer',
        description: 'Read curated historical snapshots and era scores across every destination.',
        badge: 'Editorial Data',
        ctaLabel: 'Explore Heritage',
      },
      {
        id: 'travel_journal',
        title: 'Travel Journal',
        description: 'Capture structured field observations, voice notes, and offline memories.',
        badge: 'Private Notes',
        ctaLabel: 'Open Journal',
      },
      {
        id: 'historical_map',
        title: 'Historical Map',
        description: 'Inspect historical timeline overlays directly on the Global Interactive Map.',
        badge: 'Timeline Layer',
        ctaLabel: 'Open Timeline Map',
      },
    ],
  },
  {
    id: 'local_explorer',
    title: 'The Local Explorer',
    shortTitle: 'Local Explorer',
    subtitle: 'Hidden gems, offline subway maps',
    summary: 'Skip tourist traps with community-loved alleys, neighborhood transit views, and local voices.',
    dashboardEyebrow: 'Mission Mode · Neighborhood Discovery',
    dashboardHeadline: 'See every city like someone who lives there.',
    dashboardSubtitle:
      'Uncover tucked-away spots, navigate offline-ready transit layers, and share stories with travellers nearby.',
    highlights: [
      {
        id: 'hidden_gems',
        title: 'Hidden Gems',
        description: 'Filter curated alleyways, artisan workshops, and quieter neighborhood favorites.',
        badge: 'Curated',
        ctaLabel: 'Find Hidden Gems',
      },
      {
        id: 'transit',
        title: 'Transit & Offline Maps',
        description: 'Save neighborhood map sectors offline for walking and local transit routes.',
        badge: 'Offline Map',
        ctaLabel: 'Open Global Map',
      },
      {
        id: 'community',
        title: 'Community',
        description: 'Swap local discoveries in a respectful, family-safe traveller network.',
        badge: 'Local Stories',
        ctaLabel: 'Open Community',
      },
    ],
  },
  {
    id: 'crisis_traveler',
    title: 'The Crisis Traveler',
    shortTitle: 'Crisis Traveler',
    subtitle: 'Immediate $0.00 healthcare, safety routing',
    summary: 'Calm, reliable access to $0.00 healthcare discovery, honest emergency guidance, and instant check-ins.',
    dashboardEyebrow: 'Mission Mode · Immediate Safety & Care',
    dashboardHeadline: 'Travel safe, with $0.00 core care.',
    dashboardSubtitle:
      'Reach transparent healthcare discovery, emergency guidance, and one-tap safety check-ins with zero platform fees.',
    highlights: [
      {
        id: 'healthcare_free',
        title: '$0.00 Healthcare',
        description: 'Find verified clinics and request administrative appointments with $0.00 VOYEXA fees.',
        badge: 'Always $0.00',
        ctaLabel: 'Find Care',
      },
      {
        id: 'emergency_sos',
        title: 'Emergency SOS',
        description: 'View honest country emergency status and access offline contacts immediately.',
        badge: 'Rapid Access',
        ctaLabel: 'Open Emergency SOS',
      },
      {
        id: 'safety_check_in',
        title: 'Safety Check-In',
        description: 'Send a timestamped “I’m Safe” message to your loved ones without storing GPS history.',
        badge: 'Privacy-First',
        ctaLabel: 'Send Check-In',
      },
    ],
  },
];

export function normalizeMissionPersona(value: unknown): MissionPersonaId | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim() as MissionPersonaId;
  return (MISSION_PERSONA_IDS as readonly string[]).includes(trimmed) ? trimmed : undefined;
}

export function getMissionPersona(id?: MissionPersonaId): MissionPersonaDefinition {
  const safeId = normalizeMissionPersona(id) ?? DEFAULT_MISSION_PERSONA;
  return MISSION_PERSONAS.find((p) => p.id === safeId) ?? MISSION_PERSONAS[0];
}
