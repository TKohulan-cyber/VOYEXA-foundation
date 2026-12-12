import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  Check,
  Clock,
  Edit3,
  HeartPulse,
  Lock,
  MessageSquare,
  ShieldCheck,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  computeEstimatedProviderPerformance,
  getProviderCommunityMentions,
  getProviderPendingReservations,
  getUpcomingHealthcareAppointments,
  PROVIDER_DASHBOARD_DISCLAIMER,
  validateListingEditInput,
} from '../lib/providerDashboard';
import { PartnerMonetizationPanel } from './PartnerMonetizationPanel';
import {
  AppointmentRequest,
  CommunityPost,
  Destination,
  HealthcareProvider,
  Place,
  SandboxReservation,
  UserProfile,
} from '../types/voyexa';

interface ProviderDashboardCardProps {
  profile: UserProfile;
  destinations: Destination[];
  customPlaces: Place[];
  sandboxReservations: SandboxReservation[];
  appointmentRequests: AppointmentRequest[];
  healthcareProviders: HealthcareProvider[];
  posts: CommunityPost[];
  onUpdateBusinessListing: (
    listingId: string,
    updates: { name: string; openingHours: string; description: string }
  ) => void;
  onToast: (message: string) => void;
}

export const ProviderDashboardCard: React.FC<ProviderDashboardCardProps> = ({
  profile,
  destinations,
  customPlaces,
  sandboxReservations,
  appointmentRequests,
  healthcareProviders,
  posts,
  onUpdateBusinessListing,
  onToast,
}) => {
  const [dashboardTab, setDashboardTab] = useState<'operations' | 'monetization'>('operations');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editHours, setEditHours] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const destinationMap = useMemo(
    () => new Map(destinations.map((d) => [d.id, d])),
    [destinations]
  );

  const pendingReservations = useMemo(
    () => getProviderPendingReservations(sandboxReservations, customPlaces),
    [sandboxReservations, customPlaces]
  );

  const upcomingHealthcare = useMemo(
    () => getUpcomingHealthcareAppointments(appointmentRequests, healthcareProviders),
    [appointmentRequests, healthcareProviders]
  );

  const communityMentions = useMemo(
    () =>
      getProviderCommunityMentions(
        posts,
        customPlaces,
        profile.displayName,
        profile.username
      ),
    [posts, customPlaces, profile.displayName, profile.username]
  );

  const performance = useMemo(
    () =>
      computeEstimatedProviderPerformance(
        customPlaces,
        pendingReservations.length,
        communityMentions.length
      ),
    [customPlaces, pendingReservations.length, communityMentions.length]
  );

  const startEditing = (listing: Place) => {
    setEditingId(listing.id);
    setEditName(listing.name);
    setEditHours(listing.openingHours || '');
    setEditDescription(listing.description || '');
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError(null);
  };

  const handleSaveEdit = (listing: Place) => {
    const check = validateListingEditInput({
      name: editName,
      openingHours: editHours,
      description: editDescription,
    });
    if (!check.valid || !check.cleaned) {
      setEditError(check.error || 'Please check your listing details.');
      return;
    }

    onUpdateBusinessListing(listing.id, check.cleaned);
    setEditingId(null);
    setEditError(null);
    onToast(`Updated "${check.cleaned.name}" in your Provider Dashboard (saved offline).`);
  };

  return (
    <section
      aria-label="VOYEXA B2B Provider Dashboard"
      className="space-y-6 rounded-2xl border border-[#00D4FF]/30 bg-white/85 p-6 shadow-lg shadow-[#0B1F3B]/10 backdrop-blur-md dark:border-[#00D4FF]/25 dark:bg-[#112A4D]/85"
    >
      {/* Header + Strict DEC-17 Sandbox Disclaimer */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-[#1E3A63] md:flex-row md:items-start">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            Travel Concierge Marketplace · Business &amp; Service Provider Mode
          </p>
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <Briefcase className="h-5 w-5 text-[#0284C7] dark:text-[#00D4FF]" />
            Provider Dashboard
          </h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Unified workspace for managing sandbox reservation requests, verified $0.00 healthcare
            coordination, traveller community mentions, and your service listings offline.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-300">
          <span>{customPlaces.length} listings</span>
          <span aria-hidden="true">·</span>
          <span>DEC-17: 0% commission</span>
          <span aria-hidden="true">·</span>
          <span>Offline Ready</span>
        </div>
      </div>

      {/* Sub-Tabs: Operations & Listings vs Monetization */}
      <div
        role="tablist"
        aria-label="Provider Dashboard sections"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={dashboardTab === 'operations'}
          onClick={() => setDashboardTab('operations')}
          className={`voyexa-tap min-h-[44px] touch-manipulation rounded-xl px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
            dashboardTab === 'operations'
              ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-slate-200'
          }`}
        >
          Operations &amp; Listings
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={dashboardTab === 'monetization'}
          onClick={() => setDashboardTab('monetization')}
          className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
            dashboardTab === 'monetization'
              ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-slate-200'
          }`}
        >
          <TrendingUp className="h-3.5 w-3.5" />
          Monetization
        </button>
      </div>

      {dashboardTab === 'monetization' ? (
        <PartnerMonetizationPanel
          customPlaces={customPlaces}
          sandboxReservations={sandboxReservations}
          onToast={onToast}
        />
      ) : (
        <>
      {/* Verbatim DEC-17 Sandbox Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-amber-300/80 bg-amber-50/90 p-4 text-xs text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/35 dark:text-amber-100"
      >
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <p className="leading-relaxed">
          <strong>Sandbox Governance Notice:</strong> {PROVIDER_DASHBOARD_DISCLAIMER}
        </p>
      </div>

      {/* 1. Provider Performance Card (Strictly Labeled "Estimated") */}
      <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 p-5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <TrendingUp className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Provider Performance
          </h3>
          <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-[#00D4FF]">
            {performance.label} · Prototype Preview Metrics
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Response Rate ({performance.label})
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {performance.responseRatePercent}%
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Typical reply: {performance.averageReplyWindow}
            </p>
          </div>

          <div className="border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Average Rating ({performance.label})
            </p>
            <p className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              <span>{performance.averageRating.toFixed(1)}</span>
              <Star className="h-4 w-4 text-amber-500" />
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Sandbox benchmark · Non-commercial
            </p>
          </div>

          <div className="border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Pending Requests</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {pendingReservations.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              0% platform fee · Payments locked
            </p>
          </div>

          <div className="border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Community Mentions</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {communityMentions.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Organic traveller stories
            </p>
          </div>
        </div>
      </div>

      {/* 2. Three Operational Queues: Sandbox Reservations, Healthcare Appointments, Community Mentions */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Pending Reservation Requests */}
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <CalendarClock className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Pending Reservation Requests
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {pendingReservations.length}
            </span>
          </div>

          {pendingReservations.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              No pending sandbox reservation requests yet. Requests created from Explore appear here
              for partner review (no payment is collected).
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingReservations.slice(0, 5).map((req) => (
                <div
                  key={req.id}
                  className="border-t border-slate-200/80 pt-2.5 text-xs dark:border-[#1E3A63]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {req.placeName}
                    </p>
                    <span className="font-mono text-[11px] tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                      {req.referenceCode}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                    {req.requestedDate} · {req.requestedTime} · Party of {req.partySize}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {req.status} · 0% commission sandbox
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Healthcare Appointments ($0.00 Free Non-EHR) */}
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <HeartPulse className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Upcoming Healthcare Appointments
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {upcomingHealthcare.length}
            </span>
          </div>

          {upcomingHealthcare.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              No upcoming administrative healthcare appointment requests. All patient requests remain
              $0.00 free and strictly non-EHR.
            </p>
          ) : (
            <div className="space-y-2.5">
              {upcomingHealthcare.slice(0, 5).map((appt) => (
                <div
                  key={appt.id}
                  className="border-t border-slate-200/80 pt-2.5 text-xs dark:border-[#1E3A63]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {appt.providerName}
                    </p>
                    <span className="font-mono text-[11px] tabular-nums text-emerald-700 dark:text-emerald-300">
                      $0.00 Free
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                    {appt.preferredDate} · {appt.preferredTime} · {appt.visitType}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {appt.status}
                    {appt.isProviderVerified ? ' · Verified Provider' : ' · Non-EHR Admin Queue'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Community Mentions */}
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <MessageSquare className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Recent Community Mentions
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {communityMentions.length}
            </span>
          </div>

          {communityMentions.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              No community posts tagging your listings or handle ({profile.username}) yet. When
              travellers tag one of your listings in Community, it will appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {communityMentions.slice(0, 5).map(({ post, matchedReason }) => (
                <div
                  key={post.id}
                  className="border-t border-slate-200/80 pt-2.5 text-xs dark:border-[#1E3A63]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {post.authorName}{' '}
                      <span className="font-mono text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        {post.authorHandle}
                      </span>
                    </p>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {post.likes} likes
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-slate-600 dark:text-slate-300">
                    “{post.caption}”
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#0284C7] dark:text-[#00D4FF]">
                    {matchedReason}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Manage Listings (Direct Inline Editing for Name, Opening Hours & Description) */}
      <div className="space-y-3 border-t border-slate-200/80 pt-5 dark:border-[#1E3A63]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Manage Listings
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edit your service name, opening hours, or description directly. Verified badges remain
              independently moderated.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {customPlaces.length} {customPlaces.length === 1 ? 'listing' : 'listings'}
          </span>
        </div>

        {customPlaces.length === 0 ? (
          <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 text-xs text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-slate-300">
            You have not submitted a business or service listing yet. Use the{' '}
            <strong>Business &amp; Tourism Service Provider Portal</strong> below to create your
            first listing, then edit it directly here anytime.
          </div>
        ) : (
          <div className="space-y-3">
            {customPlaces.map((listing) => {
              const isEditing = editingId === listing.id;
              const dest = destinationMap.get(listing.destinationId);

              return (
                <div
                  key={listing.id}
                  className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#00D4FF]">
                          Editing Listing Details
                        </p>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {listing.category} · {dest ? `${dest.name}, ${dest.country}` : listing.destinationId}
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                            Listing Name
                          </label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            maxLength={120}
                            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                            Opening Hours
                          </label>
                          <input
                            type="text"
                            value={editHours}
                            onChange={(e) => setEditHours(e.target.value)}
                            maxLength={100}
                            placeholder="e.g. 08:30–19:30 Daily"
                            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          maxLength={1000}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                        />
                      </div>

                      {editError && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                          {editError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(listing)}
                          className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                        >
                          <Check className="h-4 w-4" />
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:bg-[#183864]"
                        >
                          <X className="h-4 w-4" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {listing.name}
                          </p>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {listing.listingStatus}
                          </span>
                        </div>
                        <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{listing.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{dest ? `${dest.name}, ${dest.country}` : listing.destinationId}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="h-3 w-3" />
                            {listing.openingHours || 'Hours not set'}
                          </span>
                        </p>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {listing.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => startEditing(listing)}
                        aria-label={`Edit ${listing.name}`}
                        className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        Edit Listing
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
        </>
      )}
    </section>
  );
};
