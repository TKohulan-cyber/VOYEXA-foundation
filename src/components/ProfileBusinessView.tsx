import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Briefcase,
  CheckCircle2,
  Compass,
  Download,
  EyeOff,
  HeartPulse,
  IdCard,
  Info,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Plus,
  Radar,
  Share,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { FALLBACK_OFFLINE_FX, SUPPORTED_CURRENCIES } from '../data/catalog';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getDictionary, SUPPORTED_LANGUAGES } from '../lib/i18n';
import {
  GeolocationPermissionState,
  NEAR_ME_PRIVACY_NOTICE,
  NEAR_ME_RADIUS_METERS,
} from '../lib/nearMeAlerts';
import { getCachedOsmTileCount } from '../lib/pwa';
import { calculateAge } from '../lib/storage';
import {
  STEALTH_LOCATION_BLOCKED_NOTICE,
  STEALTH_MODE_DISCLAIMER,
} from '../lib/stealthMode';
import { ThemeMode } from '../lib/theme';
import {
  computeTripReminders,
  getNotificationPermissionState,
  NotificationPermissionState,
  persistTripRemindersEnabled,
  readTripRemindersEnabled,
  requestTripReminderPermission,
  sendTestTripReminderNotification,
  syncTripRemindersWithServiceWorker,
  TRIP_REMINDER_LEAD_DAYS,
} from '../lib/tripReminders';
import {
  AccountExperienceMode,
  AppointmentRequest,
  CommunityPost,
  CurrencyRateAlert,
  Destination,
  DestinationCategory,
  EmergencyContact,
  FamilyAccountRole,
  FamilyCircleState,
  FamilyRoomRecord,
  FxRatesSnapshot,
  GlobalMission,
  HealthcareProvider,
  InnerCircleMembership,
  JournalEntry,
  LegacyVaultEntry,
  ModerationAuditEntry,
  Place,
  PlaceCategory,
  RoyalFrameId,
  SandboxReservation,
  SupportedLanguage,
  Trip,
  UserProfile,
  VoyexaLoyaltyState,
} from '../types/voyexa';
import { TravelAchievement } from '../lib/achievements';
import { WeeklyDispatch } from '../lib/innerCircle';
import { getMissionPersona } from '../lib/missionPersonas';
import { createDefaultLoyaltyState } from '../lib/voyexaLoyalty';
import { FamilyCircleCard } from './FamilyCircleCard';
import { GlobalCitizenImpactCard } from './GlobalCitizenImpactCard';
import { GovernanceModerationPanel } from './GovernanceModerationPanel';
import { downloadFullTransparencyBlueprint } from '../lib/blueprintDownload';
import { InnerCircleCard } from './InnerCircleCard';
import { LegacyVaultCard } from './LegacyVaultCard';
import { ManageCurrencyAlertsCard } from './ManageCurrencyAlertsCard';
import { MemberJourneyMapCard } from './MemberJourneyMapCard';
import { ProviderDashboardCard } from './ProviderDashboardCard';
import { RoyalFramedAvatar } from './RoyalFramedAvatar';
import { CloudSyncSkeleton } from './SkeletonLoader';
import { TravelAchievementsSection } from './TravelAchievementsSection';
import { TravelDnaCard } from './TravelDnaCard';
import { TravelIdCardModal } from './TravelIdCardModal';
import { TravelMemoryTimelineCard } from './TravelMemoryTimelineCard';
import { TravelWallCard } from './TravelWallCard';
import { VirtualPassportSection } from './VirtualPassportSection';
import { VoyexaIdentityFooter } from './VoyexaIdentityFooter';
import { VoyexaLoyaltyCard } from './VoyexaLoyaltyCard';
import { VoyexaProCard } from './VoyexaProCard';

interface ProfileBusinessViewProps {
  profile: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  authEmail: string | null;
  authPhotoUrl: string | null;
  authBusy: boolean;
  isCloudSignedIn: boolean;
  isVerifiedAdmin: boolean;
  currentUserId?: string | null;
  destinations: Destination[];
  trips?: Trip[];
  journalEntries?: JournalEntry[];
  emergencyContacts?: EmergencyContact[];
  customPlaces: Place[];
  posts: CommunityPost[];
  healthcareProviders: HealthcareProvider[];
  adminAppointmentRequests: AppointmentRequest[];
  auditLog: ModerationAuditEntry[];
  achievements?: TravelAchievement[];
  innerCircle?: InnerCircleMembership | null;
  weeklyDispatch?: WeeklyDispatch;
  onSubscribeInnerCircle?: (memberName: string, memberHandle: string) => void;
  onUnsubscribeInnerCircle?: () => void;
  onOpenWeeklyDispatch?: () => void;
  savedCount: number;
  tripsCount: number;
  followingCount: number;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onAddBusinessListing: (place: Place) => void;
  onApproveBusinessListing: (placeId: string) => void;
  onRejectBusinessListing: (placeId: string, reason: string) => void;
  onDismissPostReport: (postId: string) => void;
  onRemoveReportedPost: (postId: string) => void;
  onAddHealthcareProvider: (provider: HealthcareProvider) => void;
  onReviewHealthcareProvider: (
    providerId: string,
    nextStatus: 'Verified' | 'Unverified',
    authority: string,
    notes: string
  ) => void;
  onToggleHealthcareAcceptsRequests: (providerId: string) => void;
  onDeleteHealthcareProvider: (providerId: string) => void;
  onAdminUpdateAppointmentStatus: (
    request: AppointmentRequest,
    nextStatus: AppointmentRequest['status'],
    statusNote?: string
  ) => void;
  nearMeEnabled?: boolean;
  nearMePermission?: GeolocationPermissionState;
  nearMeActive?: boolean;
  onToggleNearMe?: (nextEnabled: boolean) => void;
  loyalty?: VoyexaLoyaltyState;
  onPurchaseRoyalFrame?: (frameId: Exclude<RoyalFrameId, 'none'>) => void;
  onEquipRoyalFrame?: (frameId: RoyalFrameId) => void;
  currencyAlerts?: CurrencyRateAlert[];
  fxRates?: FxRatesSnapshot;
  onSaveCurrencyAlert?: (params: {
    fromCurrency: string;
    toCurrency: string;
    targetRate: number;
    existingId?: string;
    active?: boolean;
  }) => void;
  onToggleCurrencyAlertActive?: (alertId: string) => void;
  onDeleteCurrencyAlert?: (alertId: string) => void;
  onChangeMission?: () => void;
  stealthMode?: boolean;
  onToggleStealthMode?: (nextEnabled: boolean) => void;
  sandboxReservations?: SandboxReservation[];
  appointmentRequests?: AppointmentRequest[];
  missions?: GlobalMission[];
  legacyVaultEntries?: LegacyVaultEntry[];
  onAddLegacyVaultEntry?: (entry: LegacyVaultEntry) => void;
  onDeleteLegacyVaultEntry?: (entryId: string) => void;
  onUpdateBusinessListing?: (
    listingId: string,
    updates: { name: string; openingHours: string; description: string }
  ) => void;
  familyCircleState?: FamilyCircleState;
  onGenerateFamilyLinkCode?: () => void;
  onOpenSafeArrival?: (params?: {
    senderId?: string;
    senderName?: string;
    recipientId?: string;
    recipientName?: string;
    trustedLinkId?: string;
  }) => void;
  onOpenFamilyChat?: (room: FamilyRoomRecord) => void;
  onOpenFamilySetup?: () => void;
  onRequestTrustedLink?: (params: {
    requesterName: string;
    linkCode: string;
    relationshipLabel: string;
    targetIsMinor?: boolean;
  }) => void;
  onRespondToTrustedLink?: (linkId: string, decision: 'accepted' | 'declined') => void;
  onSwitchFamilyPreviewRole?: (nextRole: FamilyAccountRole) => void;
  onToast: (message: string) => void;
}

const INTEREST_CHOICES: DestinationCategory[] = [
  'Beaches & Islands',
  'Mountains & Nature',
  'History & Culture',
  'Food',
  'Adventure',
  'Family',
];

const PROVIDER_CATEGORIES: PlaceCategory[] = [
  'Hotel',
  'Restaurant',
  'Food Delivery',
  'Gear Rental',
  'Transport',
  'Local Guide',
];

export const ProfileBusinessView: React.FC<ProfileBusinessViewProps> = ({
  profile,
  theme,
  onToggleTheme,
  authEmail,
  authPhotoUrl,
  authBusy,
  isCloudSignedIn,
  isVerifiedAdmin,
  currentUserId = null,
  destinations,
  trips = [],
  journalEntries = [],
  emergencyContacts = [],
  customPlaces,
  posts,
  healthcareProviders,
  adminAppointmentRequests,
  auditLog,
  achievements = [],
  innerCircle = null,
  weeklyDispatch,
  onSubscribeInnerCircle,
  onUnsubscribeInnerCircle,
  onOpenWeeklyDispatch,
  savedCount,
  tripsCount,
  followingCount,
  onGoogleSignIn,
  onGoogleSignOut,
  onUpdateProfile,
  onAddBusinessListing,
  onApproveBusinessListing,
  onRejectBusinessListing,
  onDismissPostReport,
  onRemoveReportedPost,
  onAddHealthcareProvider,
  onReviewHealthcareProvider,
  onToggleHealthcareAcceptsRequests,
  onDeleteHealthcareProvider,
  onAdminUpdateAppointmentStatus,
  nearMeEnabled = false,
  nearMePermission = 'prompt',
  nearMeActive = false,
  onToggleNearMe,
  loyalty,
  onPurchaseRoyalFrame,
  onEquipRoyalFrame,
  currencyAlerts = [],
  fxRates = FALLBACK_OFFLINE_FX,
  onSaveCurrencyAlert,
  onToggleCurrencyAlertActive,
  onDeleteCurrencyAlert,
  onChangeMission,
  stealthMode = false,
  onToggleStealthMode,
  sandboxReservations = [],
  appointmentRequests = [],
  missions = [],
  legacyVaultEntries = [],
  onAddLegacyVaultEntry,
  onDeleteLegacyVaultEntry,
  onUpdateBusinessListing,
  familyCircleState,
  onGenerateFamilyLinkCode,
  onOpenSafeArrival,
  onOpenFamilyChat,
  onOpenFamilySetup,
  onRequestTrustedLink,
  onRespondToTrustedLink,
  onSwitchFamilyPreviewRole,
  onToast,
}) => {
  const activeLoyalty = loyalty ?? createDefaultLoyaltyState();
  const activeMission = getMissionPersona(profile.missionPersona);
  const dict = getDictionary(profile.preferredLanguage);
  const { isInstallable, isInstalled, isIOS, swActive, offlineReady, installApp } = usePWAInstall();
  const [portalTab, setPortalTab] = useState<'account' | 'vault' | 'governance'>('account');
  const [travelIdOpen, setTravelIdOpen] = useState(false);
  const [cachedTileCount, setCachedTileCount] = useState<number>(0);
  const pendingReviewCount =
    customPlaces.filter((p) => p.listingStatus === 'Pending review').length +
    posts.filter((p) => p.reported).length +
    adminAppointmentRequests.filter((r) => r.status === 'Requested').length;

  // Business listing form
  const [bizName, setBizName] = useState('');
  const [bizCategory, setBizCategory] = useState<PlaceCategory>('Local Guide');
  const [bizDestId, setBizDestId] = useState('kyoto');
  const [bizAddress, setBizAddress] = useState('');
  const [bizWebsite, setBizWebsite] = useState('https://');
  const [bizHours, setBizHours] = useState('09:00–18:00');
  const [bizDesc, setBizDesc] = useState('');
  const [showIosGuide, setShowIosGuide] = useState<boolean>(isIOS);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>(() => getNotificationPermissionState());
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(() =>
    readTripRemindersEnabled()
  );
  const [reminderBusy, setReminderBusy] = useState(false);

  const upcomingReminders = useMemo(
    () => computeTripReminders(trips, destinations),
    [trips, destinations]
  );

  const handleEnableTripReminders = async () => {
    setReminderBusy(true);
    try {
      const outcome = await requestTripReminderPermission();
      setNotificationPermission(outcome.permission);
      if (outcome.unsupported) {
        setRemindersEnabled(false);
        onToast('Local notifications are not supported in this browser or context.');
        return;
      }
      if (outcome.denied) {
        setRemindersEnabled(false);
        onToast(
          'Notification permission was denied. You can re-enable notifications in your browser site settings.'
        );
        return;
      }
      if (outcome.granted) {
        setRemindersEnabled(true);
        const synced = await syncTripRemindersWithServiceWorker(trips, destinations, {
          enabled: true,
          forceCheck: true,
        });
        onToast(
          synced.reminders.length > 0
            ? `Trip Reminders enabled! Tracking ${synced.reminders.length} upcoming ${
                synced.reminders.length === 1 ? 'trip' : 'trips'
              } (${TRIP_REMINDER_LEAD_DAYS}-day departure alerts).`
            : 'Trip Reminders enabled! VOYEXA will remind you 3 days before upcoming departures.'
        );
      } else {
        onToast('Notification prompt dismissed. You can enable Trip Reminders anytime.');
      }
    } finally {
      setReminderBusy(false);
    }
  };

  const handleToggleMuteReminders = async () => {
    const nextEnabled = !remindersEnabled;
    setRemindersEnabled(nextEnabled);
    persistTripRemindersEnabled(nextEnabled);
    await syncTripRemindersWithServiceWorker(trips, destinations, {
      enabled: nextEnabled,
      forceCheck: nextEnabled,
    });
    onToast(
      nextEnabled
        ? 'Local Trip Reminders resumed.'
        : 'Local Trip Reminders paused on this device.'
    );
  };

  const handleSendTestReminder = async () => {
    setReminderBusy(true);
    try {
      const sent = await sendTestTripReminderNotification(trips, destinations);
      if (sent) {
        onToast('Sent a local VOYEXA Trip Reminder notification via your Service Worker.');
      } else {
        onToast('Unable to trigger notification in this browser context.');
      }
    } finally {
      setReminderBusy(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    void getCachedOsmTileCount().then((count) => {
      if (mounted) setCachedTileCount(count);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const age = calculateAge(profile.dob);
  const isMinor = age !== null && age < 18;

  const handleDobChange = (newDob: string) => {
    const computedAge = calculateAge(newDob);
    const minor = computedAge !== null && computedAge < 18;
    onUpdateProfile({
      dob: newDob,
      profileVisibility: minor ? 'Private' : profile.profileVisibility,
    });
    if (minor) {
      onToast('Account detected as under 18 — profile visibility automatically locked to Private.');
    }
  };

  const handleModeSwitch = (mode: AccountExperienceMode) => {
    onUpdateProfile({ activeMode: mode });
    const label =
      mode === 'audience_traveller'
        ? 'Audience / Traveller'
        : mode === 'business_provider'
        ? 'Business & Service Provider'
        : 'Healthcare Requester';
    onToast(`Switched unified account experience to ${label}.`);
  };

  const handleCreateBusinessListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bizName.trim() || !bizDesc.trim()) return;
    const dest = destinations.find((d) => d.id === bizDestId);
    const newListing: Place = {
      id: `biz-${Date.now()}`,
      destinationId: bizDestId,
      name: bizName.trim(),
      category: bizCategory,
      description: bizDesc.trim(),
      address: bizAddress.trim() || `${dest?.name ?? ''}, ${dest?.country ?? ''}`,
      latitude: (dest?.latitude ?? 35.0116) + 0.005,
      longitude: (dest?.longitude ?? 135.7681) + 0.005,
      website: bizWebsite.startsWith('http') ? bizWebsite : `https://${bizWebsite}`,
      openingHours: bizHours.trim() || 'By schedule',
      // Governance: Provider submissions are Partner-provided and MUST start Pending review (never self-verified)
      infoSource: 'Partner-provided',
      listingStatus: 'Pending review',
      ownerId: profile.id,
    };
    onAddBusinessListing(newListing);
    setBizName('');
    setBizAddress('');
    setBizWebsite('https://');
    setBizDesc('');
    onToast('Listing submitted with status "Pending review". Verification is independent of payment.');
  };

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIosGuide((s) => !s);
      return;
    }
    const outcome = await installApp();
    if (outcome === 'accepted') {
      onToast('VOYEXA PWA installed to your device.');
    } else if (outcome === 'unavailable') {
      onToast('Use your browser menu → “Install App” or “Add to Home Screen” to install VOYEXA.');
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
            Permanent Rule #9 · One Unified Account
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
            {dict.profile.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{dict.profile.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onChangeMission && (
            <button
              type="button"
              onClick={onChangeMission}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/10 px-4 py-2 text-xs font-semibold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#00D4FF]/20 active:scale-95 dark:border-[#00D4FF]/50 dark:bg-[#112A4D] dark:text-[#00D4FF] dark:hover:bg-[#183864]"
            >
              <Compass className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Change Mission
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3B] shadow-sm transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#183864]"
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4 text-[#00D4FF]" />
                Light Mode
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#0284C7]" />
                Dark Mode
              </>
            )}
          </button>

          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3B] shadow-sm transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
            >
              {isInstallable ? (
                <Download className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              ) : (
                <Smartphone className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              )}
              {isInstallable ? 'Install App' : 'Install VOYEXA App (PWA)'}
            </button>
          )}
          {isInstalled && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Installed as Standalone App
            </span>
          )}
          <button
            type="button"
            disabled={authBusy}
            onClick={() => {
              if (isCloudSignedIn) {
                onGoogleSignOut();
              } else {
                onGoogleSignIn();
              }
            }}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-60 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
          >
            {isCloudSignedIn ? (
              <>
                <LogOut className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                {authBusy ? 'Signing Out...' : 'Sign Out'}
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                {authBusy ? 'Connecting Google...' : 'Sign In with Google'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Authenticated Google Cloud Sync & Account Identity Summary */}
      {authBusy ? (
        <CloudSyncSkeleton label="Syncing Google account with Firestore..." />
      ) : (
        <div className="voyexa-royal-card flex flex-col justify-between gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-3.5">
            <RoyalFramedAvatar
              name={profile.displayName}
              photoUrl={isCloudSignedIn ? authPhotoUrl : null}
              frameId={activeLoyalty.equippedFrameId}
              size="md"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {isCloudSignedIn ? profile.displayName : 'Local Offline Guest Workspace'}
                </p>
                {isCloudSignedIn && isVerifiedAdmin && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Admin
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-300">
                {isCloudSignedIn
                  ? `${authEmail ?? 'Google Account'} · Mission: ${activeMission.title} · Cross-device cloud sync active (offline cache preserved)`
                  : `Mission: ${activeMission.title} · Sign in with Google to synchronize your mission, trips, expenses, and stories across devices.`}
              </p>
            </div>
          </div>
          {onChangeMission && (
            <button
              type="button"
              onClick={onChangeMission}
              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-[#F5F7FA] px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF]/60 hover:bg-white active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60"
            >
              <Compass className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Change Mission
            </button>
          )}
        </div>
      )}

      {/* Installable PWA & Offline Readiness Panel (Android/Chrome + iOS Safari) */}
      <section
        aria-label="Install App and Offline PWA"
        className="voyexa-royal-card rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <Smartphone className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Install VOYEXA App &amp; Offline Access
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              App Shell: {swActive || offlineReady ? 'Active offline cache' : 'Initializing cache'} · Cached OpenStreetMap tiles:{' '}
              <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-[#00D4FF]">
                {cachedTileCount}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
              >
                <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                Install App (Android / Chrome)
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowIosGuide((s) => !s)}
              aria-expanded={showIosGuide}
              className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] hover:bg-slate-100 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
            >
              <Share className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              {showIosGuide ? 'Hide iOS Safari Steps' : 'iOS Safari: Add to Home Screen'}
            </button>
          </div>
        </div>

        {showIosGuide && (
          <div className="mt-3.5 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 text-xs leading-relaxed text-slate-700 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-200">
            <p className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Install VOYEXA on iPhone or iPad (Safari)
            </p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4">
              <li>
                Open VOYEXA in <strong>Safari</strong> on your iPhone or iPad.
              </li>
              <li>
                Tap the <strong>Share</strong> button (square with an upward arrow) in Safari’s toolbar.
              </li>
              <li>
                Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong> to launch VOYEXA full-screen with offline trips and cached OpenStreetMap tiles.
              </li>
            </ol>
          </div>
        )}
      </section>

      {/* Stage 3O: Local PWA Push Notifications (Trip Reminders — $0.00 Offline Service Worker) */}
      <section
        aria-label="Local Trip Reminders and Push Notifications"
        className="voyexa-royal-card rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {notificationPermission === 'granted' && remindersEnabled ? (
                <BellRing className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              ) : notificationPermission === 'denied' ? (
                <BellOff className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              ) : (
                <Bell className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              )}
              Trip Reminders (Local PWA Notifications)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Receive gentle native reminders {TRIP_REMINDER_LEAD_DAYS} days before departure—100%
              local via your VOYEXA Service Worker ($0.00, zero external push servers). Tapping a
              notification opens that exact trip.
            </p>
            {notificationPermission === 'granted' && remindersEnabled && (
              <p className="mt-1.5 font-mono text-xs tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                {upcomingReminders.length > 0
                  ? `Active · Tracking ${upcomingReminders.length} upcoming ${
                      upcomingReminders.length === 1 ? 'trip' : 'trips'
                    } (Next: ${upcomingReminders[0].tripName} in ${
                      upcomingReminders[0].daysUntilDeparture
                    } ${upcomingReminders[0].daysUntilDeparture === 1 ? 'day' : 'days'})`
                  : 'Active · Create a trip to schedule automatic 3-day departure reminders'}
              </p>
            )}
            {notificationPermission === 'denied' && (
              <p className="mt-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                Notifications are currently blocked by your browser. To enable Trip Reminders, open
                your browser’s site permissions for VOYEXA and switch Notifications to Allow.
              </p>
            )}
            {notificationPermission === 'unsupported' && (
              <p className="mt-2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300">
                Native web notifications are not supported in this browser environment. Install
                VOYEXA as a standalone PWA on Chrome, Edge, or iOS Safari 16.4+ to enable reminders.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notificationPermission === 'granted' ? (
              <>
                <button
                  type="button"
                  disabled={reminderBusy || !remindersEnabled}
                  onClick={() => void handleSendTestReminder()}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                >
                  <BellRing className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  {reminderBusy ? 'Sending...' : 'Send Preview Reminder'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleMuteReminders()}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
                >
                  {remindersEnabled ? (
                    <>
                      <BellOff className="h-3.5 w-3.5 text-slate-500 dark:text-slate-300" />
                      Pause Reminders
                    </>
                  ) : (
                    <>
                      <Bell className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                      Enable Trip Reminders
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={
                  reminderBusy ||
                  notificationPermission === 'denied' ||
                  notificationPermission === 'unsupported'
                }
                onClick={() => void handleEnableTripReminders()}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
              >
                <Bell className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                {notificationPermission === 'denied'
                  ? 'Notifications Blocked'
                  : notificationPermission === 'unsupported'
                  ? 'Unsupported Browser'
                  : reminderBusy
                  ? 'Requesting Permission...'
                  : 'Enable Trip Reminders'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Trusted Circle & Safe Arrival System (Mutual Consent · Dual-Role · Zero Continuous GPS) */}
      {familyCircleState &&
        onGenerateFamilyLinkCode &&
        onOpenSafeArrival &&
        onOpenFamilyChat &&
        onOpenFamilySetup && (
          <FamilyCircleCard
            familyState={familyCircleState}
            profileDisplayName={profile.displayName}
            currentUserId={currentUserId ?? profile.id}
            onGenerateNewLinkCode={onGenerateFamilyLinkCode}
            onOpenSafeArrival={onOpenSafeArrival}
            onOpenFamilyChat={onOpenFamilyChat}
            onOpenFamilySetup={onOpenFamilySetup}
            onRequestTrustedLink={onRequestTrustedLink}
            onRespondToTrustedLink={onRespondToTrustedLink}
            onSwitchPreviewRole={onSwitchFamilyPreviewRole}
          />
        )}

      {/* Stage 4A: Manage Smart Currency Rate Alerts (Offline IndexedDB + Private Cloud Sync) */}
      {onSaveCurrencyAlert && onToggleCurrencyAlertActive && onDeleteCurrencyAlert && (
        <ManageCurrencyAlertsCard
          alerts={currencyAlerts}
          fxRates={fxRates}
          defaultFromCurrency={profile.baseCurrency}
          isCloudSignedIn={isCloudSignedIn}
          onSaveAlert={onSaveCurrencyAlert}
          onToggleAlertActive={onToggleCurrencyAlertActive}
          onDeleteAlert={onDeleteCurrencyAlert}
        />
      )}

      {/* Top Portal Sub-Tabs: Account/Business, Legacy Vault, Local Governance Sandbox */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-[#1E3A63]">
        <button
          type="button"
          onClick={() => setPortalTab('account')}
          className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors active:scale-95 ${
            portalTab === 'account'
              ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:bg-[#183864]'
          }`}
        >
          {dict.profile.accountTab}
        </button>
        <button
          type="button"
          onClick={() => setPortalTab('vault')}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors active:scale-95 ${
            portalTab === 'vault'
              ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:bg-[#183864]'
          }`}
        >
          <Lock
            className={`h-4 w-4 ${
              portalTab === 'vault' ? 'text-[#00D4FF] dark:text-[#0B1F3B]' : 'text-[#0284C7] dark:text-[#00D4FF]'
            }`}
          />
          Vault
          {legacyVaultEntries.length > 0 && (
            <span
              className={`font-mono text-xs tabular-nums ${
                portalTab === 'vault' ? 'text-[#00D4FF] dark:text-[#0B1F3B]' : 'text-[#0284C7] dark:text-[#00D4FF]'
              }`}
            >
              ({legacyVaultEntries.length})
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setPortalTab('governance')}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors active:scale-95 ${
            portalTab === 'governance'
              ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:bg-[#183864]'
          }`}
        >
          <ShieldCheck
            className={`h-4 w-4 ${
              portalTab === 'governance' ? 'text-[#00D4FF] dark:text-[#0B1F3B]' : 'text-[#0284C7] dark:text-[#00D4FF]'
            }`}
          />
          {dict.profile.moderationTab}
          {pendingReviewCount > 0 && (
            <span
              className={`font-mono text-xs tabular-nums ${
                portalTab === 'governance' ? 'text-[#00D4FF] dark:text-[#0B1F3B]' : 'text-[#0284C7] dark:text-[#00D4FF]'
              }`}
            >
              ({pendingReviewCount})
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            void downloadFullTransparencyBlueprint();
          }}
          className="ml-auto inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#00D4FF]/40 bg-[#0B1F3B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#143058] active:scale-95 dark:bg-[#112A4D] dark:text-[#00D4FF] dark:hover:bg-[#183864]"
        >
          <Download className="h-4 w-4 text-[#00D4FF]" />
          Download Blueprint (.md)
        </button>
      </div>

      {portalTab === 'governance' ? (
        <GovernanceModerationPanel
          destinations={destinations}
          customPlaces={customPlaces}
          posts={posts}
          healthcareProviders={healthcareProviders}
          appointmentRequests={adminAppointmentRequests}
          auditLog={auditLog}
          isCloudSignedIn={isCloudSignedIn}
          isVerifiedAdmin={isVerifiedAdmin}
          onApproveBusinessListing={onApproveBusinessListing}
          onRejectBusinessListing={onRejectBusinessListing}
          onDismissPostReport={onDismissPostReport}
          onRemoveReportedPost={onRemoveReportedPost}
          onAddHealthcareProvider={onAddHealthcareProvider}
          onReviewHealthcareProvider={onReviewHealthcareProvider}
          onToggleHealthcareAcceptsRequests={onToggleHealthcareAcceptsRequests}
          onDeleteHealthcareProvider={onDeleteHealthcareProvider}
          onAdminUpdateAppointmentStatus={onAdminUpdateAppointmentStatus}
          onToast={onToast}
        />
      ) : portalTab === 'vault' ? (
        <LegacyVaultCard
          entries={legacyVaultEntries}
          onAddEntry={(entry) => onAddLegacyVaultEntry?.(entry)}
          onDeleteEntry={(entryId) => onDeleteLegacyVaultEntry?.(entryId)}
          onToast={onToast}
        />
      ) : (
        <>
      {/* Stage 3P: Your Travel DNA Profile Card (1080x1080 Offline Canvas) */}
      <TravelDnaCard
        profile={profile}
        trips={trips}
        destinations={destinations}
        onToast={onToast}
      />

      {/* Stage 4M: Global Citizen Impact Dashboard (100% Offline Client Scorecard + 1080x1350 PNG) */}
      <GlobalCitizenImpactCard
        profile={profile}
        currentUserId={currentUserId}
        trips={trips}
        destinations={destinations}
        sandboxReservations={sandboxReservations}
        appointmentRequests={appointmentRequests}
        posts={posts}
        journalEntries={journalEntries}
        missions={missions}
        onToast={onToast}
      />

      {/* Stage 4O: Member's Journey Map (100% Offline Stats, Continent Breakdown & Next Challenge) */}
      <MemberJourneyMapCard
        trips={trips}
        destinations={destinations}
        achievements={achievements}
      />

      {/* Stage 3V: Premium Digital Travel ID Card (1080x600 Offline Canvas · Non-EHR) */}
      <section className="voyexa-royal-card rounded-2xl p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-md">
              <IdCard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                Offline Lock-Screen Ready · 1080×600 PNG
              </p>
              <h3 className="mt-0.5 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Premium Digital Travel ID Card
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Generates a sleek glassmorphic ID card with your Avatar, Display Name, Travel DNA Badge, and offline Emergency Contact ({emergencyContacts.length > 0 ? emergencyContacts[0].name : 'Add one in Health & Safety'}). Strictly excludes DOB, email, and medical records · Emergency Information - Non-EHR.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTravelIdOpen(true)}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E0FF]"
          >
            <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
            Download Travel ID
          </button>
        </div>
      </section>

      <TravelIdCardModal
        isOpen={travelIdOpen}
        profile={profile}
        authPhotoUrl={authPhotoUrl}
        trips={trips}
        destinations={destinations}
        emergencyContacts={emergencyContacts}
        onClose={() => setTravelIdOpen(false)}
        onToast={onToast}
      />

      {/* Stage 3R: Virtual Passport & Stamps (1200x1500 Offline Canvas) */}
      <VirtualPassportSection
        profile={profile}
        trips={trips}
        destinations={destinations}
        onToast={onToast}
      />

      {/* Stage 4B: Your Travel Wall Photo Heatmap (1200x900 Offline Canvas) */}
      <TravelWallCard
        profile={profile}
        trips={trips}
        destinations={destinations}
        currentUserId={currentUserId}
        onToast={onToast}
      />

      {/* Stage 4J: Travel Memory Timeline (Personal Archive + 1080x4000 rAF Poster) */}
      <TravelMemoryTimelineCard
        profile={profile}
        trips={trips}
        journalEntries={journalEntries}
        destinations={destinations}
        currentUserId={currentUserId}
        onToast={onToast}
      />

      {/* Stage 3X: Voyexa Coin Loyalty & Royal Frames Shop */}
      {onPurchaseRoyalFrame && onEquipRoyalFrame && (
        <VoyexaLoyaltyCard
          profile={profile}
          authPhotoUrl={isCloudSignedIn ? authPhotoUrl : null}
          loyalty={activeLoyalty}
          onPurchaseFrame={onPurchaseRoyalFrame}
          onEquipFrame={onEquipRoyalFrame}
        />
      )}

      {/* Stage 3K: Travel Achievements (Client-Side Gamification) */}
      <TravelAchievementsSection achievements={achievements} onToast={onToast} />

      {/* Stage 3L: VOYEXA Inner Circle Exclusive Dispatch */}
      {weeklyDispatch &&
        onSubscribeInnerCircle &&
        onUnsubscribeInnerCircle &&
        onOpenWeeklyDispatch && (
          <InnerCircleCard
            profile={profile}
            membership={innerCircle}
            issueNumber={weeklyDispatch.issueNumber}
            weekLabel={weeklyDispatch.weekLabel}
            onSubscribe={onSubscribeInnerCircle}
            onUnsubscribe={onUnsubscribeInnerCircle}
            onOpenDispatch={onOpenWeeklyDispatch}
          />
        )}

      {/* Stage 6A: VOYEXA Pro Subscription Preview (DEC-17 Simulation) */}
      <VoyexaProCard onToast={onToast} />

      {/* Unified Account Experience Switcher (Role-Isolated Modes under ONE Account) */}
      <section className="voyexa-royal-card rounded-2xl p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Switch Active Experience (Same VOYEXA Account)
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {(
            [
              {
                id: 'audience_traveller',
                title: 'Audience & Traveller',
                desc: 'Default mode: follow travellers, like/comment/share stories, plan trips, and track budgets.',
                icon: Users,
              },
              {
                id: 'business_provider',
                title: 'Business & Service Provider',
                desc: 'Manage local guide, hotel, restaurant, food delivery, gear rental, or transport listings.',
                icon: Briefcase,
              },
              {
                id: 'healthcare_requester',
                title: 'Healthcare Requester ($0.00)',
                desc: 'Access non-EHR verified healthcare discovery and free administrative appointment requests.',
                icon: HeartPulse,
              },
            ] as Array<{
              id: AccountExperienceMode;
              title: string;
              desc: string;
              icon: React.ComponentType<{ className?: string }>;
            }>
          ).map((mode) => {
            const Icon = mode.icon;
            const active = profile.activeMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => handleModeSwitch(mode.id)}
                className={`voyexa-tap flex flex-col rounded-xl border p-5 text-left transition-all active:scale-[0.98] ${
                  active
                    ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white shadow-md dark:border-[#00D4FF] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]'
                    : 'border-slate-200/80 bg-[#F5F7FA] text-[#0B1F3B] hover:border-[#0B1F3B]/40 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon
                    className={`h-5 w-5 ${
                      active ? 'text-[#00D4FF]' : 'text-[#0284C7] dark:text-[#00D4FF]'
                    }`}
                  />
                  {active && <span className="font-mono text-[11px] text-[#00D4FF]">ACTIVE</span>}
                </div>
                <p className="mt-2.5 font-display text-sm font-bold">{mode.title}</p>
                <p
                  className={`mt-1 text-xs leading-relaxed ${
                    active ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {profile.activeMode === 'business_provider' && (
        <ProviderDashboardCard
          profile={profile}
          destinations={destinations}
          customPlaces={customPlaces}
          sandboxReservations={sandboxReservations}
          appointmentRequests={
            appointmentRequests.length > 0 ? appointmentRequests : adminAppointmentRequests
          }
          healthcareProviders={healthcareProviders}
          posts={posts}
          onUpdateBusinessListing={
            onUpdateBusinessListing ??
            (() => {
              onToast('Listing changes saved locally.');
            })
          }
          onToast={onToast}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Profile Settings & Minor Safety Enforcement */}
        <section className="voyexa-royal-card space-y-5 rounded-2xl p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <User className="h-5 w-5 text-[#0284C7] dark:text-[#00D4FF]" />
              Personal Profile &amp; Privacy
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {tripsCount} trips · {savedCount} saved · {followingCount} following
            </span>
          </div>

          {isMinor && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <p>
                <strong>Family Safety Protection Active (&lt;18):</strong> Keeping a travel community
                safe for families—profile visibility stays <strong>Private</strong>, precise live
                location is never shared, and adult-to-minor direct messages stay blocked server-side
                with no bypass.
              </p>
            </div>
          )}

          {/* Theme Appearance Row inside Profile */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Interface Appearance
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isDark
                  ? 'Deep VOYEXA Navy (#0B1F3B) dark theme active · Saved offline'
                  : 'Crisp Off-White (#F5F7FA) light theme active · Saved offline'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={isDark}
              className="inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-lg bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-[#00D4FF]" />}
              {isDark ? 'Use Light' : 'Use Dark'}
            </button>
          </div>

          {/* Stage 4H: Stealth Mode (Reversible Crisis / Researcher Privacy Control — 100% Offline) */}
          <div
            aria-label="Stealth Mode Privacy Control"
            className={`space-y-3 rounded-xl border p-4 transition-colors ${
              stealthMode
                ? 'border-[#00D4FF]/55 bg-[#050E1D] text-[#F5F7FA] shadow-md'
                : 'border-slate-200 bg-[#F5F7FA] dark:border-[#1E3A63] dark:bg-[#0B1F3B]'
            }`}
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className={`flex items-center gap-1.5 text-xs font-bold ${
                      stealthMode ? 'text-[#F5F7FA]' : 'text-[#0B1F3B] dark:text-[#F5F7FA]'
                    }`}
                  >
                    <EyeOff className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                    Stealth Mode
                  </p>
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      stealthMode
                        ? 'text-[#00D4FF]'
                        : 'text-[#0284C7] dark:text-[#00D4FF]'
                    }`}
                  >
                    Crisis &amp; Researcher Privacy · Reversible
                  </span>
                </div>
                <p
                  className={`mt-1 text-xs leading-relaxed ${
                    stealthMode ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Hides the Community tab, disables location &amp; GPS alerts, and shifts VOYEXA
                  into a discreet Dark Navy minimalist palette. Toggle off anytime to restore.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={stealthMode}
                aria-label={stealthMode ? 'Turn off Stealth Mode' : 'Turn on Stealth Mode'}
                disabled={!onToggleStealthMode}
                onClick={() => onToggleStealthMode?.(!stealthMode)}
                className={`voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                  stealthMode
                    ? 'bg-[#00D4FF] text-[#050E1D] hover:bg-[#38E1FF]'
                    : 'bg-[#0B1F3B] text-white hover:bg-[#143058] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]'
                }`}
              >
                <EyeOff
                  className={`h-3.5 w-3.5 ${
                    stealthMode ? 'text-[#050E1D]' : 'text-[#00D4FF]'
                  }`}
                />
                {stealthMode ? 'Stealth Mode On' : 'Enable Stealth Mode'}
              </button>
            </div>

            {stealthMode && (
              <div className="grid gap-1.5 rounded-lg border border-[#00D4FF]/25 bg-[#09182E]/90 px-3 py-2 text-[11px] text-slate-200 sm:grid-cols-3">
                <span>• Community tab hidden</span>
                <span>• GPS &amp; Near Me disabled</span>
                <span>• Minimalist Dark Navy active</span>
              </div>
            )}

            <p
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                stealthMode
                  ? 'border-amber-400/35 bg-amber-950/35 text-amber-100'
                  : 'border-amber-200/80 bg-amber-50/80 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-200'
              }`}
            >
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
              <span>{STEALTH_MODE_DISCLAIMER}</span>
            </p>
          </div>

          {/* Stage 3T: Geofenced "Near Me" Location Alerts (100% On-Device, $0.00 Offline) */}
          <div
            aria-label="Geofenced Near Me Location Alerts"
            className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  <Radar className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                  Geofenced “Near Me” Alerts
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Receive a gentle toast when you pass within {NEAR_ME_RADIUS_METERS}m of any saved place (checked every 60s to preserve battery).
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={stealthMode ? false : nearMeEnabled}
                disabled={stealthMode || nearMePermission === 'unsupported' || !onToggleNearMe}
                onClick={() => onToggleNearMe?.(!nearMeEnabled)}
                className={`voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                  !stealthMode && nearMeEnabled
                    ? 'bg-[#00D4FF] text-[#0B1F3B] hover:bg-[#38E1FF]'
                    : 'bg-[#0B1F3B] text-white hover:bg-[#143058] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]'
                }`}
              >
                <MapPin
                  className={`h-3.5 w-3.5 ${
                    !stealthMode && nearMeEnabled ? 'text-[#0B1F3B]' : 'text-[#00D4FF]'
                  }`}
                />
                {stealthMode
                  ? 'Disabled (Stealth)'
                  : nearMePermission === 'unsupported'
                  ? 'Location Unsupported'
                  : nearMeEnabled
                  ? 'Location Alerts On'
                  : 'Enable Location Alerts'}
              </button>
            </div>

            {stealthMode ? (
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                <EyeOff className="h-3.5 w-3.5 shrink-0" />
                <span>{STEALTH_LOCATION_BLOCKED_NOTICE}</span>
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#0284C7] dark:text-[#00D4FF]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>{NEAR_ME_PRIVACY_NOTICE}</span>
              </p>
            )}

            {!stealthMode && nearMeEnabled && nearMeActive && (
              <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                On-device geofence active · Watching {savedCount} saved{' '}
                {savedCount === 1 ? 'place' : 'places'} · 60s battery throttle
              </p>
            )}

            {!stealthMode && nearMePermission === 'denied' && (
              <p className="rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                Location permission is currently blocked in your browser. To enable Near Me alerts, allow Location access for VOYEXA in your browser site settings and tap Enable Location Alerts again.
              </p>
            )}

            {!stealthMode && nearMePermission === 'unsupported' && (
              <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300">
                Geolocation is not supported in this browser environment.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Display Name
              </label>
              <input
                type="text"
                value={profile.displayName}
                onChange={(e) => onUpdateProfile({ displayName: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Traveller Handle
              </label>
              <input
                type="text"
                value={profile.username}
                onChange={(e) => onUpdateProfile({ username: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Date of Birth (Private · Safety Only)
              </label>
              <input
                type="date"
                value={profile.dob}
                onChange={(e) => handleDobChange(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Profile Visibility
              </label>
              <div className="mt-1 flex items-center gap-2">
                <select
                  value={isMinor ? 'Private' : profile.profileVisibility}
                  disabled={isMinor}
                  onChange={(e) =>
                    onUpdateProfile({ profileVisibility: e.target.value as 'Public' | 'Private' })
                  }
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] disabled:bg-slate-100 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:disabled:bg-[#0E2444]"
                >
                  <option value="Public">Public</option>
                  <option value="Private">Private</option>
                </select>
                {isMinor && <Lock className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Home Country
              </label>
              <input
                type="text"
                value={profile.homeCountry}
                onChange={(e) => onUpdateProfile({ homeCountry: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Default Currency
              </label>
              <select
                value={profile.baseCurrency}
                onChange={(e) => onUpdateProfile({ baseCurrency: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                {dict.profile.languageLabel}
              </label>
              <select
                value={profile.preferredLanguage}
                onChange={(e) => {
                  const lang = e.target.value as SupportedLanguage;
                  onUpdateProfile({ preferredLanguage: lang });
                  onToast('Interface language updated.');
                }}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel} ({l.englishName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Bio
            </label>
            <textarea
              rows={2}
              value={profile.bio}
              onChange={(e) => onUpdateProfile({ bio: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Travel Interests
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {INTEREST_CHOICES.map((interest) => {
                const active = profile.interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() =>
                      onUpdateProfile({
                        interests: active
                          ? profile.interests.filter((i) => i !== interest)
                          : [...profile.interests, interest],
                      })
                    }
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0284C7] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#183864]'
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Business & Service Provider Submission Portal */}
        <section className="voyexa-royal-card space-y-5 rounded-2xl p-6 lg:col-span-6">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <Briefcase className="h-5 w-5 text-[#0284C7] dark:text-[#00D4FF]" />
              Business &amp; Tourism Service Provider Portal
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Submit local guides, food delivery services, gear rentals, transport operators, hotels, or restaurants under your unified account.
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 text-xs text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
            <p>
              <strong>Transparent Commercial &amp; Review Policy (DEC-17):</strong> No marketplace commission percentage is currently approved (`0%` active in Foundation phase). All submitted listings start as{' '}
              <strong>Pending review</strong> — providers cannot self-approve a Verified badge.
            </p>
          </div>

          <form onSubmit={handleCreateBusinessListing} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                placeholder="Business or Service Name"
                className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:placeholder:text-slate-400"
              />
              <select
                value={bizCategory}
                onChange={(e) => setBizCategory(e.target.value as PlaceCategory)}
                className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              >
                {PROVIDER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={bizDestId}
                onChange={(e) => setBizDestId(e.target.value)}
                className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}, {d.country}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={bizHours}
                onChange={(e) => setBizHours(e.target.value)}
                placeholder="Opening hours (e.g., 08:00–20:00)"
                className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:placeholder:text-slate-400"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={bizAddress}
                onChange={(e) => setBizAddress(e.target.value)}
                placeholder="Street address or meeting point"
                className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:placeholder:text-slate-400"
              />
              <input
                type="url"
                value={bizWebsite}
                onChange={(e) => setBizWebsite(e.target.value)}
                placeholder="Official website URL"
                className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:placeholder:text-slate-400"
              />
            </div>

            <textarea
              rows={2}
              required
              value={bizDesc}
              onChange={(e) => setBizDesc(e.target.value)}
              placeholder="Honest description of your service, local expertise, or equipment..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:placeholder:text-slate-400"
            />

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
            >
              <Plus className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Submit Listing for Review
            </button>
          </form>

          {/* Owner's Submitted Listings */}
          <div className="border-t border-slate-100 pt-4 dark:border-[#1E3A63]">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Your Submitted Listings ({customPlaces.length})
            </h3>
            {customPlaces.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No business listings submitted under this account yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {customPlaces.map((listing) => (
                  <div
                    key={listing.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {listing.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {listing.category} · Source: {listing.infoSource}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-700 dark:text-amber-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {listing.listingStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
        </>
      )}

      {/* Stage 4G: VOYEXA Identity & About Footer */}
      <VoyexaIdentityFooter
        missionPersona={profile.missionPersona}
        onChangeMission={onChangeMission}
      />
    </div>
  );
};
