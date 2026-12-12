import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flag,
  HeartPulse,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { EMERGENCY_DIRECTORY_MATRIX } from '../data/catalog';
import {
  AppointmentRequest,
  CommunityPost,
  Destination,
  HealthcareProvider,
  ModerationAuditEntry,
  Place,
} from '../types/voyexa';
import { ConnectedServicesDashboard } from './ConnectedServicesDashboard';

interface GovernanceModerationPanelProps {
  destinations: Destination[];
  customPlaces: Place[];
  posts: CommunityPost[];
  healthcareProviders: HealthcareProvider[];
  appointmentRequests: AppointmentRequest[];
  auditLog: ModerationAuditEntry[];
  isCloudSignedIn: boolean;
  isVerifiedAdmin: boolean;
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
  onToast?: (message: string) => void;
}

const APPOINTMENT_STATUS_BADGE: Record<AppointmentRequest['status'], string> = {
  Requested: 'bg-amber-100 text-amber-800 border-amber-200',
  'Confirmed by provider': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Declined: 'bg-red-100 text-red-700 border-red-200',
  Cancelled: 'bg-slate-200 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#274878]',
};

export const GovernanceModerationPanel: React.FC<GovernanceModerationPanelProps> = ({
  destinations,
  customPlaces,
  posts,
  healthcareProviders,
  appointmentRequests,
  auditLog,
  isCloudSignedIn,
  isVerifiedAdmin,
  onApproveBusinessListing,
  onRejectBusinessListing,
  onDismissPostReport,
  onRemoveReportedPost,
  onAddHealthcareProvider,
  onReviewHealthcareProvider,
  onToggleHealthcareAcceptsRequests,
  onDeleteHealthcareProvider,
  onAdminUpdateAppointmentStatus,
  onToast,
}) => {
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<string, string>>({});

  // Stage 3C: Healthcare verification review state
  const [showAddProviderForm, setShowAddProviderForm] = useState(false);
  const [newProvName, setNewProvName] = useState('');
  const [newProvType, setNewProvType] = useState<HealthcareProvider['providerType']>('Clinic');
  const [newProvDestId, setNewProvDestId] = useState(destinations[0]?.id ?? 'kyoto');
  const [newProvAddress, setNewProvAddress] = useState('');
  const [newProvPhone, setNewProvPhone] = useState('');
  const [newProvWebsite, setNewProvWebsite] = useState('');
  const [newProvSpecialties, setNewProvSpecialties] = useState('General Administrative Care, Travel Vaccination');
  const [newProvAuthority, setNewProvAuthority] = useState('');
  const [newProvSandbox, setNewProvSandbox] = useState(true);

  const [authorityDraftMap, setAuthorityDraftMap] = useState<Record<string, string>>({});
  const [verifyNoteDraftMap, setVerifyNoteDraftMap] = useState<Record<string, string>>({});

  // Stage 3C: Administrative appointment request queue state
  const [apptFilter, setApptFilter] = useState<'All' | AppointmentRequest['status']>('All');
  const [apptNoteMap, setApptNoteMap] = useState<Record<string, string>>({});

  // Stage 3C: Audit trail category filter
  const [auditFilter, setAuditFilter] = useState<'all' | ModerationAuditEntry['category']>('all');

  const pendingBusiness = customPlaces.filter((p) => p.listingStatus === 'Pending review');
  const reviewedBusiness = customPlaces.filter((p) => p.listingStatus !== 'Pending review');
  const reportedPosts = posts.filter((p) => p.reported);
  const openAppointments = appointmentRequests.filter((r) => r.status === 'Requested');
  const verifiedProvidersCount = healthcareProviders.filter(
    (p) => p.verificationStatus === 'Verified'
  ).length;
  const canModerate = !isCloudSignedIn || isVerifiedAdmin;

  const filteredAppointments = useMemo(() => {
    if (apptFilter === 'All') return appointmentRequests;
    return appointmentRequests.filter((r) => r.status === apptFilter);
  }, [appointmentRequests, apptFilter]);

  const filteredAuditLog = useMemo(() => {
    if (auditFilter === 'all') return auditLog;
    return auditLog.filter((entry) => entry.category === auditFilter);
  }, [auditLog, auditFilter]);

  const handleRegisterProviderCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModerate || !newProvName.trim()) return;
    const dest = destinations.find((d) => d.id === newProvDestId);
    const specialties = newProvSpecialties
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

    const candidate: HealthcareProvider = {
      id: `hc-${Date.now()}`,
      name: newProvName.trim(),
      providerType: newProvType,
      destinationId: newProvDestId,
      address: newProvAddress.trim() || `${dest?.name ?? newProvDestId} (Address pending review)`,
      phone: newProvPhone.trim() || 'Pending licence verification',
      website: newProvWebsite.trim(),
      specialties: specialties.length > 0 ? specialties : ['General Administrative Care'],
      latitude: dest?.latitude ?? 35.0116,
      longitude: dest?.longitude ?? 135.7681,
      // Always starts Unverified — admin must explicitly complete independent verification step
      verificationStatus: 'Unverified',
      verificationAuthority: newProvAuthority.trim() || undefined,
      verificationNotes: 'Queued for independent non-paid licence verification.',
      acceptsRequests: false,
      isSandboxEntry: newProvSandbox,
    };

    onAddHealthcareProvider(candidate);
    setNewProvName('');
    setNewProvAddress('');
    setNewProvPhone('');
    setNewProvWebsite('');
    setNewProvAuthority('');
    setShowAddProviderForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Mandatory Governance Transparency & Family Safety Status Banner */}
      {isCloudSignedIn && isVerifiedAdmin ? (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-5 text-emerald-950 dark:text-emerald-100">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            Community Care &amp; Safety Controls Active (Verified Steward)
          </h2>
          <p className="mt-1 text-xs leading-relaxed">
            You are signed in as a verified VOYEXA steward. Every listing review, family-safety check,
            independent $0.00 care verification, and activity record is protected server-side so
            travellers can rely on honest information.
          </p>
        </div>
      ) : isCloudSignedIn && !isVerifiedAdmin ? (
        <div className="rounded-2xl border border-slate-300 dark:border-[#274878] bg-slate-50 dark:bg-[#0E2444] p-5 text-slate-900 dark:text-[#F5F7FA]">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#0B1F3B] dark:text-[#00D4FF]" />
            Transparency Preview (Steward Access Required to Edit)
          </h2>
          <p className="mt-1 text-xs leading-relaxed">
            This view shows how VOYEXA keeps a travel community safe for families and keeps $0.00
            healthcare verification independent of payments. Only verified VOYEXA stewards can
            approve public listings or update verification badges.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 p-5 text-amber-950 dark:text-amber-200">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
            Local Trust &amp; Safety Sandbox (Offline Preview)
          </h2>
          <p className="mt-1 text-xs leading-relaxed">
            Explore how VOYEXA maintains a travel community safe for families and keeps $0.00 care
            listings honest—all locally on your device. Sign in with Google as a verified steward to
            sync changes to the cloud.
          </p>
        </div>
      )}

      {/* Queue Metrics Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Open Appt Requests
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            {openAppointments.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {appointmentRequests.length} total ($0.00 fee)
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Healthcare Directory
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            {verifiedProvidersCount}/{healthcareProviders.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Verified / Total entries</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Pending Listings
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            {pendingBusiness.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Partner-provided queue</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Reported Posts
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            {reportedPosts.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Community safety queue</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Immutable Audit Log
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{auditLog.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Append-only events</p>
        </div>
      </div>

      {/* Stage 6B & 6C: Admin-Only Connected Services & Live Latency Ping Simulator */}
      <ConnectedServicesDashboard canModerate={canModerate} onToast={onToast} />

      {/* Stage 3C Primary Section: Non-EHR Administrative Appointment Request Lifecycle Queue */}
      <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <CalendarClock className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Non-EHR Administrative Appointment Request Queue ($0.00 Patient Fee)
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Update administrative scheduling outcomes (Confirmed by provider / Declined /
              Cancelled). Administrative status is tracked strictly separately from clinical
              attendance or medical treatment (VOYEXA Rule #10).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Requested', 'Confirmed by provider', 'Declined', 'Cancelled'] as const).map(
              (statusOption) => (
                <button
                  key={statusOption}
                  type="button"
                  onClick={() => setApptFilter(statusOption)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    apptFilter === statusOption
                      ? 'bg-[#0B1F3B] text-white'
                      : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#183864]'
                  }`}
                >
                  {statusOption}
                </button>
              )
            )}
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <p className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4 text-xs text-slate-500 dark:text-slate-400">
            No administrative appointment requests match this filter. Submit a $0.00 request from
            the Health &amp; Safety tab to test live status updates and audit logging here.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredAppointments.map((req) => {
              const noteDraft = apptNoteMap[req.id] ?? req.statusNote ?? '';
              return (
                <div
                  key={req.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{req.providerName}</p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {req.visitType} · Preferred{' '}
                        <span className="font-mono font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {req.preferredDate} ({req.preferredTime})
                        </span>{' '}
                        · VOYEXA Fee:{' '}
                        <span className="font-mono font-semibold text-emerald-700">$0.00</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Requester: <span className="font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">{req.requesterName}</span>{' '}
                        · Phone: <span className="font-mono">{req.contactPhone}</span> · Submitted{' '}
                        <span className="font-mono">
                          {new Date(req.requestedAt).toLocaleString()}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                        APPOINTMENT_STATUS_BADGE[req.status]
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>

                  {req.statusNote && (
                    <p className="mt-2 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                      <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">Admin Note:</span>{' '}
                      {req.statusNote}
                      {req.reviewedAt && (
                        <span className="ml-2 font-mono text-[10px] text-slate-400">
                          ({new Date(req.reviewedAt).toLocaleString()})
                        </span>
                      )}
                    </p>
                  )}

                  <div className="mt-3 flex flex-col gap-2 lg:flex-row lg:items-center">
                    <input
                      type="text"
                      maxLength={300}
                      value={noteDraft}
                      disabled={!canModerate}
                      onChange={(e) =>
                        setApptNoteMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Optional non-EHR administrative note (e.g., desk confirmed slot; no medical data)..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA] disabled:opacity-50"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={!canModerate || req.status === 'Confirmed by provider'}
                        onClick={() =>
                          onAdminUpdateAppointmentStatus(
                            req,
                            'Confirmed by provider',
                            noteDraft.trim() || undefined
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm by Provider
                      </button>
                      <button
                        type="button"
                        disabled={!canModerate || req.status === 'Declined'}
                        onClick={() =>
                          onAdminUpdateAppointmentStatus(
                            req,
                            'Declined',
                            noteDraft.trim() || 'Provider could not accommodate preferred time slot.'
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-500/40 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={!canModerate || req.status === 'Cancelled'}
                        onClick={() =>
                          onAdminUpdateAppointmentStatus(
                            req,
                            'Cancelled',
                            noteDraft.trim() || 'Administratively cancelled.'
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-[#274878] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#183864] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 1. Independent Non-EHR Healthcare Provider Verification Queue (Expanded in Stage 3C) */}
        <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                <HeartPulse className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                Independent Healthcare Provider Verification
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Verification is strictly independent of provider payment. Unverified entries are
                hidden from non-admin discovery via Firestore Security Rules.
              </p>
            </div>
            <button
              type="button"
              disabled={!canModerate}
              onClick={() => setShowAddProviderForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#143058] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5 text-[#00D4FF]" />
              {showAddProviderForm ? 'Close Form' : 'Add Provider Candidate'}
            </button>
          </div>

          {showAddProviderForm && (
            <form
              onSubmit={handleRegisterProviderCandidate}
              className="space-y-3 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4"
            >
              <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Register Healthcare Provider Candidate (Starts Unverified)
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={newProvName}
                  onChange={(e) => setNewProvName(e.target.value)}
                  placeholder="Facility name (e.g., Kyoto Traveller Clinic)"
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
                <select
                  value={newProvType}
                  onChange={(e) =>
                    setNewProvType(e.target.value as HealthcareProvider['providerType'])
                  }
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  <option value="Hospital">Hospital</option>
                  <option value="Clinic">Clinic</option>
                  <option value="Pharmacy">Pharmacy</option>
                  <option value="Urgent Care">Urgent Care</option>
                </select>
                <select
                  value={newProvDestId}
                  onChange={(e) => setNewProvDestId(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}, {d.country}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={80}
                  value={newProvPhone}
                  onChange={(e) => setNewProvPhone(e.target.value)}
                  placeholder="Direct administrative phone"
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 font-mono text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>
              <input
                type="text"
                maxLength={200}
                value={newProvAddress}
                onChange={(e) => setNewProvAddress(e.target.value)}
                placeholder="Street address"
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
              />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="url"
                  maxLength={300}
                  value={newProvWebsite}
                  onChange={(e) => setNewProvWebsite(e.target.value)}
                  placeholder="https://example.org (optional)"
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
                <input
                  type="text"
                  maxLength={160}
                  value={newProvAuthority}
                  onChange={(e) => setNewProvAuthority(e.target.value)}
                  placeholder="Licensing authority reference"
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>
              <input
                type="text"
                value={newProvSpecialties}
                onChange={(e) => setNewProvSpecialties(e.target.value)}
                placeholder="Comma-separated departments (e.g., Travel Vaccination, General Care)"
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
              />
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={newProvSandbox}
                  onChange={(e) => setNewProvSandbox(e.target.checked)}
                />
                Mark explicitly as <strong>Sandbox Test Entry</strong> (keep checked unless
                officially licensed &amp; verified)
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddProviderForm(false)}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B1F3B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#143058]"
                >
                  Save Candidate (Unverified)
                </button>
              </div>
            </form>
          )}

          {healthcareProviders.length === 0 ? (
            <p className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4 text-xs text-slate-500 dark:text-slate-400">
              No healthcare entries loaded. Add a provider candidate above or load the Owner
              Verification Sandbox in Health &amp; Safety to test independent licence verification.
            </p>
          ) : (
            <div className="space-y-3">
              {healthcareProviders.map((prov) => {
                const dest = destinations.find((d) => d.id === prov.destinationId);
                const authorityVal =
                  authorityDraftMap[prov.id] ?? prov.verificationAuthority ?? '';
                const notesVal = verifyNoteDraftMap[prov.id] ?? prov.verificationNotes ?? '';
                const isVerified = prov.verificationStatus === 'Verified';
                return (
                  <div
                    key={prov.id}
                    className="space-y-2.5 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{prov.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {prov.providerType} · {dest?.name ?? prov.destinationId}
                          {prov.isSandboxEntry ? ' · SANDBOX TEST ENTRY' : ''}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            isVerified
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {prov.verificationStatus}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {prov.acceptsRequests ? 'Accepting $0.00 requests' : 'Requests paused'}
                        </span>
                      </div>
                    </div>

                    {prov.verifiedAt && (
                      <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        Last verified: {new Date(prov.verifiedAt).toLocaleString()}
                      </p>
                    )}

                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        maxLength={160}
                        disabled={!canModerate}
                        value={authorityVal}
                        onChange={(e) =>
                          setAuthorityDraftMap((prev) => ({
                            ...prev,
                            [prov.id]: e.target.value,
                          }))
                        }
                        placeholder="Licensing / verification authority..."
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA] disabled:opacity-50"
                      />
                      <input
                        type="text"
                        maxLength={500}
                        disabled={!canModerate}
                        value={notesVal}
                        onChange={(e) =>
                          setVerifyNoteDraftMap((prev) => ({
                            ...prev,
                            [prov.id]: e.target.value,
                          }))
                        }
                        placeholder="Verification or revocation audit note..."
                        className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA] disabled:opacity-50"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canModerate}
                        onClick={() =>
                          onReviewHealthcareProvider(
                            prov.id,
                            isVerified ? 'Unverified' : 'Verified',
                            authorityVal.trim() ||
                              (prov.isSandboxEntry
                                ? 'VOYEXA Owner Sandbox Verification'
                                : 'Independent Licensing Registry Check'),
                            notesVal.trim() ||
                              (isVerified
                                ? 'Verification badge revoked during admin review.'
                                : 'Independently verified (non-paid).')
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          isVerified
                            ? 'border border-amber-300 dark:border-amber-500/40 bg-white text-amber-800 dark:text-amber-300 hover:bg-amber-50'
                            : 'bg-emerald-700 text-white hover:bg-emerald-800'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {isVerified ? 'Revoke Badge' : 'Verify Provider'}
                      </button>

                      <button
                        type="button"
                        disabled={!canModerate}
                        onClick={() => onToggleHealthcareAcceptsRequests(prov.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {prov.acceptsRequests ? (
                          <>
                            <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                            Pause Requests
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3.5 w-3.5 text-emerald-700" />
                            Resume Requests
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={!canModerate}
                        onClick={() => onDeleteHealthcareProvider(prov.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-500/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-3.5 text-xs text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Emergency Directory Verification (Blueprint Sec 12.2):
            </p>
            <p className="mt-1">
              <span className="font-mono font-bold text-amber-700">
                0 / {EMERGENCY_DIRECTORY_MATRIX.length}
              </span>{' '}
              jurisdictions verified. All entries remain honestly marked `NOT VERIFIED` until
              authoritative government sign-off.
            </p>
          </div>
        </section>

        {/* 2. Immutable Governance, Healthcare & Child-Safety Audit Log (Filterable in Stage 3C) */}
        <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6 lg:col-span-6">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <ShieldAlert className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Family Safety &amp; Trust Activity Log
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              A tamper-proof record of every clinic check, listing review, and protection that keeps
              a travel community safe for families—saved permanently with zero silent edits.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Events' },
                { id: 'healthcare_verification', label: 'Healthcare' },
                { id: 'child_safety', label: 'Child Safety' },
                { id: 'business_review', label: 'Business' },
                { id: 'community_moderation', label: 'Community' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAuditFilter(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  auditFilter === tab.id
                    ? 'bg-[#0B1F3B] text-white'
                    : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#183864]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredAuditLog.length === 0 ? (
            <p className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4 text-xs text-slate-500 dark:text-slate-400">
              No governance audit events in this category yet. Verify a provider, update an
              appointment status, review a listing, or moderate a post to record immutable events
              here.
            </p>
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {filteredAuditLog.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold uppercase text-[#0284C7] dark:text-[#00D4FF]">
                      {entry.category.replace('_', ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {entry.action} — {entry.targetLabel}
                  </p>
                  {entry.notes && <p className="mt-0.5 text-slate-600 dark:text-slate-300">{entry.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Business & Service Provider Review Queue */}
        <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6 lg:col-span-6">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <Briefcase className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Business &amp; Service Provider Review Queue
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Approved listings publish to Explore &amp; Global Map as `Partner-provided` (`0%`
              commission active).
            </p>
          </div>

          {pendingBusiness.length === 0 ? (
            <p className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4 text-xs text-slate-500 dark:text-slate-400">
              No pending provider submissions. Submit a new listing in the Business Portal tab to
              test this review queue.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingBusiness.map((listing) => {
                const dest = destinations.find((d) => d.id === listing.destinationId);
                const rejectNote = rejectReasonMap[listing.id] ?? '';
                return (
                  <div
                    key={listing.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{listing.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {listing.category} · {dest?.name ?? listing.destinationId} ·{' '}
                          {listing.website}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-amber-700">
                        Pending review
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-700 dark:text-slate-200">{listing.description}</p>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={rejectNote}
                        onChange={(e) =>
                          setRejectReasonMap((prev) => ({
                            ...prev,
                            [listing.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional rejection reason..."
                        className="flex-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                      />
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={!canModerate}
                          onClick={() => onApproveBusinessListing(listing.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Publish
                        </button>
                        <button
                          type="button"
                          disabled={!canModerate}
                          onClick={() =>
                            onRejectBusinessListing(
                              listing.id,
                              rejectNote.trim() || 'Additional business documentation required.'
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-500/40 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {reviewedBusiness.length > 0 && (
            <div className="border-t border-slate-100 dark:border-[#1E3A63] pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Previously Reviewed ({reviewedBusiness.length})
              </p>
              <div className="mt-2 space-y-1.5">
                {reviewedBusiness.map((b) => (
                  <div key={b.id} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">{b.name}</span>
                    <span
                      className={`font-mono font-semibold ${
                        b.listingStatus === 'Published' ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {b.listingStatus}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 4. Community Safety & Reported Posts Moderation Queue */}
        <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6 lg:col-span-6">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <Flag className="h-4 w-4 text-red-600" />
              Family-Safe Community Care Queue
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Keeping a travel community safe for families: review stories flagged by travellers,
              clear false reports, or remove anything disrespectful.
            </p>
          </div>

          {reportedPosts.length === 0 ? (
            <p className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4 text-xs text-slate-500 dark:text-slate-400">
              Zero reported posts in queue. Click “Report” on any story in the Community tab to test
              moderation here.
            </p>
          ) : (
            <div className="space-y-3">
              {reportedPosts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-xl border border-red-200 dark:border-red-500/40 bg-red-50/40 p-4"
                >
                  <p className="text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {post.authorName} ({post.authorHandle}) · {post.authorLocation}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">{post.caption}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!canModerate}
                      onClick={() => onDismissPostReport(post.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                      Dismiss Report
                    </button>
                    <button
                      type="button"
                      disabled={!canModerate}
                      onClick={() => onRemoveReportedPost(post.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Post
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
