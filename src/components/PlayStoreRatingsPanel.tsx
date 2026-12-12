import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  Webhook,
} from 'lucide-react';
import {
  buildPlayStoreRating,
  calculatePlayStoreRatingsSummary,
  PLAY_STORE_CURRENT_APP_VERSION,
  PLAY_STORE_LISTING_URL,
  PLAY_STORE_RATING_LIMITS,
  PLAY_STORE_SYNC_NOTICE,
} from '../lib/playStoreRatings';
import { PlayStoreRating, UserProfile } from '../types/voyexa';

interface PlayStoreRatingsPanelProps {
  profile: UserProfile;
  isCloudSignedIn: boolean;
  ratings: PlayStoreRating[];
  onSubmitRating: (rating: PlayStoreRating, shareToFeed: boolean) => void;
  onToggleHelpful: (ratingId: string) => void;
  onShareToFeed: (rating: PlayStoreRating) => void;
  onReportRating: (ratingId: string) => void;
  onDeleteRating: (ratingId: string) => void;
  onIngestSyncedRatings: (synced: PlayStoreRating[]) => void;
  onToast: (message: string) => void;
}

interface BridgeStatus {
  packageName: string;
  bridgeMode: 'sandbox_bridge' | 'configured_webhook';
  livePlayApiConnected: boolean;
  lastSyncedAt: string | null;
}

const STAR_VALUES = [1, 2, 3, 4, 5] as const;

function verificationToneClasses(source: PlayStoreRating['verificationSource']): string {
  if (source === 'Verified Google Play API') {
    return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-300';
  }
  if (source === 'Sandbox Play Webhook') {
    return 'border-violet-500/35 bg-violet-500/12 text-violet-700 dark:border-violet-400/40 dark:bg-violet-400/15 dark:text-violet-300';
  }
  return 'border-[#0284C7]/35 bg-[#00D4FF]/12 text-[#0284C7] dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF]';
}

export const PlayStoreRatingsPanel: React.FC<PlayStoreRatingsPanelProps> = ({
  profile,
  isCloudSignedIn,
  ratings,
  onSubmitRating,
  onToggleHelpful,
  onShareToFeed,
  onReportRating,
  onDeleteRating,
  onIngestSyncedRatings,
  onToast,
}) => {
  const [starRating, setStarRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [hoverStar, setHoverStar] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [appVersion, setAppVersion] = useState(PLAY_STORE_CURRENT_APP_VERSION);
  const [deviceLabel, setDeviceLabel] = useState('Android · Pixel 9');
  const [shareToFeed, setShareToFeed] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const [starFilter, setStarFilter] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'helpful'>('newest');

  const [bridgeStatus, setBridgeStatus] = useState<BridgeStatus>({
    packageName: 'com.voyexa.app',
    bridgeMode: 'sandbox_bridge',
    livePlayApiConnected: false,
    lastSyncedAt: null,
  });
  const [syncingBridge, setSyncingBridge] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);

  const summary = useMemo(() => calculatePlayStoreRatingsSummary(ratings), [ratings]);

  const filteredRatings = useMemo(() => {
    const base =
      starFilter === 'all'
        ? [...ratings]
        : ratings.filter((r) => r.starRating === starFilter);

    if (sortBy === 'highest') {
      return base.sort((a, b) =>
        b.starRating !== a.starRating
          ? b.starRating - a.starRating
          : b.createdAt.localeCompare(a.createdAt)
      );
    }
    if (sortBy === 'helpful') {
      return base.sort((a, b) =>
        b.helpfulCount !== a.helpfulCount
          ? b.helpfulCount - a.helpfulCount
          : b.createdAt.localeCompare(a.createdAt)
      );
    }
    return base.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [ratings, starFilter, sortBy]);

  const pullPlayStoreBridge = async (notifyUser: boolean) => {
    setSyncingBridge(true);
    try {
      const resp = await fetch('/api/play-store/reviews', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) throw new Error('Unable to reach Play Store review bridge.');
      const data = (await resp.json()) as {
        packageName?: string;
        bridgeMode?: 'sandbox_bridge' | 'configured_webhook';
        livePlayApiConnected?: boolean;
        reviews?: PlayStoreRating[];
        syncedAt?: string;
      };
      setBridgeStatus({
        packageName: data.packageName || 'com.voyexa.app',
        bridgeMode: data.bridgeMode || 'sandbox_bridge',
        livePlayApiConnected: Boolean(data.livePlayApiConnected),
        lastSyncedAt: data.syncedAt || new Date().toISOString(),
      });
      const incoming = Array.isArray(data.reviews) ? data.reviews : [];
      if (incoming.length > 0) {
        onIngestSyncedRatings(incoming);
      }
      if (notifyUser) {
        onToast(
          incoming.length > 0
            ? `Synced ${incoming.length} Play Store ${incoming.length === 1 ? 'review' : 'reviews'} into the VOYEXA community.`
            : 'Play Store review bridge checked — community is up to date.'
        );
      }
    } catch {
      if (notifyUser) {
        onToast('Play Store review bridge is offline right now; showing cached community ratings.');
      }
    } finally {
      setSyncingBridge(false);
    }
  };

  useEffect(() => {
    void pullPlayStoreBridge(false);
    // Run once on mount to inspect bridge status and pull any webhook-buffered reviews
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSimulateWebhookSync = async () => {
    setTestingWebhook(true);
    try {
      const sampleIndex = ratings.length % 3;
      const samples = [
        {
          authorName: 'Sora Takahashi',
          authorHandle: '@sora_android',
          starRating: 5,
          title: 'Seamless Play Store review sync & offline .ics rail tickets',
          comment:
            'Downloaded my train tickets directly into my calendar for offline viewing and checked emergency info before landing. Fast, clean, and reliable.',
          deviceLabel: 'Android · Pixel 9',
        },
        {
          authorName: 'Elena Costa',
          authorHandle: '@elena_wanders',
          starRating: 5,
          title: 'Everything from flights to local trains in one place',
          comment:
            'Switched from four separate travel apps to VOYEXA. The map pins for airports, railway stations, and bus terminals made navigating Lisbon super smooth.',
          deviceLabel: 'Android · Galaxy S25',
        },
        {
          authorName: 'Kofi Mensah',
          authorHandle: '@kofi_explorer',
          starRating: 4,
          title: 'Transparent privacy controls and zero hidden fees',
          comment:
            'Really appreciate how clearly VOYEXA labels sandbox simulations versus verified data, and keeps healthcare discovery completely free.',
          deviceLabel: 'Android · Nothing Phone 3',
        },
      ];
      const chosen = samples[sampleIndex];

      const resp = await fetch('/api/play-store/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...chosen,
          appVersion: PLAY_STORE_CURRENT_APP_VERSION,
          mode: 'sandbox_test',
        }),
      });
      const payload = (await resp.json()) as {
        synced?: boolean;
        review?: PlayStoreRating;
        error?: string;
      };
      if (!resp.ok || !payload.review) {
        onToast(payload.error || 'Could not simulate Play Store webhook event.');
        return;
      }
      onIngestSyncedRatings([payload.review]);
      onToast(
        `Incoming Play Store review (${payload.review.starRating}★) reflected in VOYEXA Community.`
      );
    } catch {
      onToast('Could not reach the Play Store webhook bridge right now.');
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedComment = comment.trim();

    if (trimmedTitle.length < 2) {
      setFormError('Please add a brief headline for your Play Store rating.');
      return;
    }
    if (trimmedComment.length < PLAY_STORE_RATING_LIMITS.commentMin) {
      setFormError('Please share at least 5 characters so fellow travellers find your review helpful.');
      return;
    }

    setFormError(null);
    const created = buildPlayStoreRating({
      authorId: profile.id,
      authorName: profile.displayName,
      authorHandle: profile.username,
      starRating,
      title: trimmedTitle,
      comment: trimmedComment,
      appVersion,
      deviceLabel,
      verificationSource: 'Play Store Community Share',
      sharedToFeed: shareToFeed,
    });

    onSubmitRating(created, shareToFeed);
    setTitle('');
    setComment('');
    setStarRating(5);
  };

  const displayedStar = hoverStar ?? starRating;

  return (
    <div className="space-y-6" aria-label="Google Play Store Ratings in VOYEXA Community">
      {/* Executive Rating Summary + Distribution + Bridge Controls */}
      <section className="relative overflow-hidden rounded-3xl border border-[#00D4FF]/35 bg-[#0B1F3B] p-6 text-[#F5F7FA] shadow-[0_18px_46px_-18px_rgba(11,31,59,0.55)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#00D4FF] via-amber-400 to-[#00D4FF]"
        />

        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          {/* Aggregate Score */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#00D4FF]">
              <Smartphone className="h-3.5 w-3.5" />
              Google Play Store · {bridgeStatus.packageName}
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white">
              Play Store Ratings Reflected in Community
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {PLAY_STORE_SYNC_NOTICE}
            </p>

            <div className="mt-5 flex flex-wrap items-end gap-4">
              <div className="flex items-baseline gap-2">
                <span
                  data-testid="play-store-average-rating"
                  className="font-display text-5xl font-extrabold tracking-tight tabular-nums text-white"
                >
                  {summary.totalRatings > 0 ? summary.averageRating.toFixed(1) : '—'}
                </span>
                <span className="font-mono text-sm text-slate-400">/ 5.0</span>
              </div>
              <div>
                <div className="flex items-center gap-1" aria-label={`${summary.averageRating} out of 5 stars`}>
                  {STAR_VALUES.map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= Math.round(summary.averageRating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 font-mono text-xs tabular-nums text-slate-300">
                  {summary.totalRatings}{' '}
                  {summary.totalRatings === 1 ? 'community rating' : 'community ratings'}
                </p>
              </div>
            </div>
          </div>

          {/* 5-Star Breakdown Bars */}
          <div className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 lg:col-span-4">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = summary.distribution[stars as 1 | 2 | 3 | 4 | 5];
              const pct =
                summary.totalRatings > 0 ? Math.round((count / summary.totalRatings) * 100) : 0;
              return (
                <button
                  key={stars}
                  type="button"
                  onClick={() => setStarFilter((prev) => (prev === stars ? 'all' : stars))}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left transition-colors ${
                    starFilter === stars ? 'bg-white/15' : 'hover:bg-white/10'
                  }`}
                >
                  <span className="flex w-9 shrink-0 items-center gap-1 font-mono text-xs font-bold tabular-nums text-amber-300">
                    {stars}
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#00D4FF] to-amber-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right font-mono text-[11px] tabular-nums text-slate-300">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bridge Actions & Play Store Link */}
          <div className="flex flex-col gap-2.5 lg:col-span-3">
            <div className="rounded-xl border border-[#00D4FF]/30 bg-[#112A4D]/80 px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#00D4FF]">
                Sync Bridge Mode
              </p>
              <p className="mt-0.5 text-xs font-semibold text-white">
                {bridgeStatus.livePlayApiConnected
                  ? 'Live Google Play Webhook Connected'
                  : 'Sandbox Play Bridge Active'}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-slate-300">
                {isCloudSignedIn ? 'Firestore Sync Active' : 'Local Offline Mode'}
              </p>
            </div>

            <a
              href={PLAY_STORE_LISTING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 py-2 text-xs font-extrabold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95"
            >
              Open VOYEXA on Play Store
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={syncingBridge}
                onClick={() => void pullPlayStoreBridge(true)}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-white/15 active:scale-95 disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#00D4FF]" />
                {syncingBridge ? 'Syncing...' : 'Sync Bridge'}
              </button>

              <button
                type="button"
                disabled={testingWebhook}
                onClick={() => void handleSimulateWebhookSync()}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-2 text-xs font-semibold text-amber-200 transition-all hover:bg-amber-400/25 active:scale-95 disabled:opacity-60"
              >
                <Webhook className="h-3.5 w-3.5 text-amber-300" />
                {testingWebhook ? 'Testing...' : 'Test Webhook'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Submit / Mirror Your Play Store Rating */}
        <form
          onSubmit={handleFormSubmit}
          className="voyexa-royal-card h-fit rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#1E3A63] dark:bg-[#112A4D] lg:col-span-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
                Rate &amp; Reflect
              </p>
              <h3 className="mt-0.5 font-display text-lg font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Share Your Play Store Rating
              </h3>
            </div>
            <Sparkles className="h-5 w-5 shrink-0 text-amber-500" />
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Rated VOYEXA on Google Play? Mirror your rating here so it updates the community score and inspires fellow travellers.
          </p>

          {/* Interactive Star Picker */}
          <div className="mt-4">
            <label className="block text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Your Play Store Star Rating
            </label>
            <div
              role="radiogroup"
              aria-label="Select Play Store star rating"
              className="mt-2 flex items-center gap-1.5"
              onMouseLeave={() => setHoverStar(null)}
            >
              {STAR_VALUES.map((star) => {
                const active = star <= displayedStar;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={starRating === star}
                    aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    onMouseEnter={() => setHoverStar(star)}
                    onClick={() => setStarRating(star)}
                    className={`voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border transition-all active:scale-95 ${
                      active
                        ? 'border-amber-400/60 bg-amber-400/15 text-amber-500 dark:border-amber-400/50 dark:bg-amber-400/20 dark:text-amber-300'
                        : 'border-slate-200 bg-[#F5F7FA] text-slate-400 dark:border-[#1E3A63] dark:bg-[#0B1F3B]'
                    }`}
                  >
                    <Star className={`h-5 w-5 ${active ? 'fill-current' : ''}`} />
                  </button>
                );
              })}
              <span className="ml-2 font-mono text-sm font-bold tabular-nums text-[#0B1F3B] dark:text-[#00D4FF]">
                {displayedStar}.0 / 5.0
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="play-rating-title"
                className="block text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]"
              >
                Review Headline
              </label>
              <input
                id="play-rating-title"
                type="text"
                maxLength={PLAY_STORE_RATING_LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Best all-in-one rail & offline travel companion"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm text-[#0B1F3B] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>

            <div>
              <label
                htmlFor="play-rating-comment"
                className="block text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]"
              >
                Your Play Store Review Details
              </label>
              <textarea
                id="play-rating-comment"
                rows={4}
                maxLength={PLAY_STORE_RATING_LIMITS.commentMax}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what worked best on your trip — maps, rail tickets, offline .ics calendar, safety tools, or ideas to improve..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] p-3 text-sm text-[#0B1F3B] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="play-rating-version"
                  className="block text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  App Version
                </label>
                <input
                  id="play-rating-version"
                  type="text"
                  maxLength={PLAY_STORE_RATING_LIMITS.appVersionMax}
                  value={appVersion}
                  onChange={(e) => setAppVersion(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 font-mono text-xs text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>

              <div>
                <label
                  htmlFor="play-rating-device"
                  className="block text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  Android Device
                </label>
                <input
                  id="play-rating-device"
                  type="text"
                  maxLength={PLAY_STORE_RATING_LIMITS.deviceLabelMax}
                  value={deviceLabel}
                  onChange={(e) => setDeviceLabel(e.target.value)}
                  placeholder="Android · Pixel 9"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 px-3 py-2 text-xs font-medium text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80 dark:text-slate-200">
              <input
                type="checkbox"
                checked={shareToFeed}
                onChange={(e) => setShareToFeed(e.target.checked)}
                className="h-4 w-4 accent-[#0B1F3B]"
              />
              <span>Also publish a rating highlight post in the main Traveller Feed</span>
            </label>

            {formError && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <Send className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Reflect Play Store Rating in Community
            </button>

            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <span>
                Permanently $0.00 free community feature. Zero private account PII (email or GPS) is stored on rating cards.
              </span>
            </p>
          </div>
        </form>

        {/* Right Column: Community-Reflected Play Store Reviews Feed */}
        <div className="space-y-4 lg:col-span-7">
          {/* Filter & Sort Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-[#1E3A63] dark:bg-[#112A4D]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStarFilter('all')}
                className={`voyexa-tap min-h-[44px] touch-manipulation rounded-xl px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                  starFilter === 'all'
                    ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'bg-[#F5F7FA] text-slate-600 hover:bg-slate-200/70 dark:bg-[#0B1F3B] dark:text-slate-300'
                }`}
              >
                All ({ratings.length})
              </button>
              {[5, 4, 3, 2, 1].map((stars) => (
                <button
                  key={stars}
                  type="button"
                  onClick={() => setStarFilter(stars)}
                  className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1 rounded-xl px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums transition-all active:scale-95 ${
                    starFilter === stars
                      ? 'bg-[#0B1F3B] text-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                      : 'bg-[#F5F7FA] text-slate-600 hover:bg-slate-200/70 dark:bg-[#0B1F3B] dark:text-slate-300'
                  }`}
                >
                  {stars}★
                </button>
              ))}
            </div>

            <select
              aria-label="Sort Play Store ratings"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'highest' | 'helpful')}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
            >
              <option value="newest">Newest First</option>
              <option value="highest">Highest Rated</option>
              <option value="helpful">Most Helpful</option>
            </select>
          </div>

          {filteredRatings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-[#1E3A63] dark:bg-[#112A4D]">
              <Star className="mx-auto h-8 w-8 text-amber-400" />
              <p className="mt-3 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                No Play Store ratings match this star filter yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try switching back to All ratings, submit your own review, or tap Test Webhook above.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRatings.map((rating) => {
                const isMine = rating.authorId === profile.id;
                return (
                  <article
                    key={rating.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-[#1E3A63] dark:bg-[#112A4D]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {rating.authorName}
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {rating.authorHandle}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-slate-400">
                            · {new Date(rating.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <div
                            className="flex items-center gap-0.5"
                            aria-label={`${rating.starRating} out of 5 stars`}
                          >
                            {STAR_VALUES.map((star) => (
                              <Star
                                key={star}
                                className={`h-3.5 w-3.5 ${
                                  star <= rating.starRating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-mono text-xs font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {rating.starRating}.0
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            v{rating.appVersion} · {rating.deviceLabel}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 font-mono text-[10px] font-bold ${verificationToneClasses(
                          rating.verificationSource
                        )}`}
                      >
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        {rating.verificationSource}
                      </span>
                    </div>

                    <h4 className="mt-3 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {rating.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {rating.comment}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-[#1E3A63]">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleHelpful(rating.id)}
                          aria-pressed={Boolean(rating.helpfulByMe)}
                          className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                            rating.helpfulByMe
                              ? 'border-[#0284C7] bg-[#00D4FF]/15 text-[#0B1F3B] dark:border-[#00D4FF] dark:text-[#00D4FF]'
                              : 'border-slate-200 bg-[#F5F7FA] text-slate-600 hover:border-[#0284C7]/50 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300'
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          Helpful (<span className="font-mono tabular-nums">{rating.helpfulCount}</span>)
                        </button>

                        {!rating.sharedToFeed ? (
                          <button
                            type="button"
                            onClick={() => onShareToFeed(rating)}
                            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
                          >
                            <Share2 className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                            Share to Feed
                          </button>
                        ) : (
                          <span className="inline-flex min-h-[44px] items-center gap-1 px-2 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Shared in Feed
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isMine && (
                          <button
                            type="button"
                            onClick={() => onDeleteRating(rating.id)}
                            aria-label="Delete rating"
                            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:border-red-500/40 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={rating.reported}
                          onClick={() => onReportRating(rating.id)}
                          className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-400 transition-all hover:bg-slate-100 hover:text-amber-700 active:scale-95 disabled:opacity-60 dark:hover:bg-[#183864] dark:hover:text-amber-300"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          {rating.reported ? 'Flagged' : 'Report'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
