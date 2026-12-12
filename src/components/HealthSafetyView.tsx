import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  FlaskConical,
  HeartPulse,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { EMERGENCY_DIRECTORY_MATRIX } from '../data/catalog';
import { formatSafetyCheckInTimestamp } from '../lib/safetyCheckIn';
import { SAFE_CORRIDOR_PRIVACY_NOTE } from '../lib/safeCorridor';
import {
  AppointmentRequest,
  Destination,
  EmergencyContact,
  HealthcareProvider,
  SafetyCheckInRecord,
  UserProfile,
} from '../types/voyexa';
import { OfflineTravelToolkit } from './OfflineTravelToolkit';
import { SafetyCheckInModal } from './SafetyCheckInModal';

interface HealthSafetyViewProps {
  profile: UserProfile;
  isOnline?: boolean;
  destinations: Destination[];
  providers: HealthcareProvider[];
  appointmentRequests: AppointmentRequest[];
  emergencyContacts: EmergencyContact[];
  safetyCheckIns?: SafetyCheckInRecord[];
  stealthMode?: boolean;
  onToggleSandboxProviders: () => void;
  onSubmitAppointmentRequest: (req: AppointmentRequest) => void;
  onCancelAppointmentRequest: (reqId: string) => void;
  onAddEmergencyContact: (contact: EmergencyContact) => void;
  onDeleteEmergencyContact: (contactId: string) => void;
  onLogSafetyCheckIn?: (destinationLabel: string) => void;
  onDeleteSafetyCheckIn?: (checkInId: string) => void;
  onOpenSafeCorridorOnMap?: () => void;
  onToast: (message: string) => void;
}

export const HealthSafetyView: React.FC<HealthSafetyViewProps> = ({
  profile,
  isOnline = true,
  destinations,
  providers,
  appointmentRequests,
  emergencyContacts,
  safetyCheckIns = [],
  stealthMode = false,
  onToggleSandboxProviders,
  onSubmitAppointmentRequest,
  onCancelAppointmentRequest,
  onAddEmergencyContact,
  onDeleteEmergencyContact,
  onLogSafetyCheckIn,
  onDeleteSafetyCheckIn,
  onOpenSafeCorridorOnMap,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'healthcare' | 'emergency' | 'toolkit'>('healthcare');
  const [checkInModalOpen, setCheckInModalOpen] = useState<boolean>(false);
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'name' | 'type'>('name');
  const [requestProvider, setRequestProvider] = useState<HealthcareProvider | null>(null);

  // Non-EHR Administrative Appointment Request Form
  const [requesterName, setRequesterName] = useState(profile.displayName);
  const [contactPhone, setContactPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-10');
  const [preferredTime, setPreferredTime] = useState<AppointmentRequest['preferredTime']>('Morning');
  const [visitType, setVisitType] = useState<AppointmentRequest['visitType']>('General Consultation');

  // Personal Emergency Contact Form & SOS Composer
  const [ecName, setEcName] = useState('');
  const [ecRelation, setEcRelation] = useState('');
  const [ecPhone, setEcPhone] = useState('');
  const [ecEmail, setEcEmail] = useState('');
  const [sosDestination, setSosDestination] = useState('kyoto');
  const [sosNote, setSosNote] = useState(
    'Experiencing a travel disruption and need assistance checking in.'
  );

  const hasSandboxProviders = providers.some((p) => p.isSandboxEntry);

  const filteredProviders = useMemo(() => {
    const list = providers.filter((p) => (typeFilter === 'All' ? true : p.providerType === typeFilter));
    if (sortBy === 'type') {
      return [...list].sort(
        (a, b) => a.providerType.localeCompare(b.providerType) || a.name.localeCompare(b.name)
      );
    }
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [providers, typeFilter, sortBy]);

  const handleConfirmAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestProvider || !requesterName.trim() || !contactPhone.trim()) return;

    onSubmitAppointmentRequest({
      id: `appt-${Date.now()}`,
      providerId: requestProvider.id,
      providerName: requestProvider.name,
      requesterName: requesterName.trim(),
      contactPhone: contactPhone.trim(),
      preferredDate,
      preferredTime,
      visitType,
      status: 'Requested',
      feeUsd: 0,
      requestedAt: new Date().toISOString(),
    });
    setRequestProvider(null);
    setContactPhone('');
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ecName.trim() || !ecPhone.trim()) return;
    onAddEmergencyContact({
      id: `ec-${Date.now()}`,
      name: ecName.trim(),
      relationship: ecRelation.trim() || 'Emergency Contact',
      phone: ecPhone.trim(),
      email: ecEmail.trim(),
    });
    setEcName('');
    setEcRelation('');
    setEcPhone('');
    setEcEmail('');
  };

  const handleCopySosAlert = async () => {
    const dest = destinations.find((d) => d.id === sosDestination);
    const contactsList = emergencyContacts.map((c) => `${c.name} (${c.phone})`).join(', ');
    const alertText = [
      `VOYEXA TRAVEL DISRUPTION / SAFETY CHECK-IN`,
      `Traveller: ${profile.displayName} (${profile.username})`,
      `Current Destination Reference: ${dest ? `${dest.name}, ${dest.country}` : sosDestination}`,
      `Message: ${sosNote}`,
      `Notifying Personal Contacts: ${contactsList || 'None configured'}`,
      `Timestamp: ${new Date().toISOString()}`,
    ].join('\n');

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(alertText);
      }
      onToast('Safety check-in alert copied — paste into SMS, WhatsApp, or email immediately.');
    } catch {
      onToast('Safety alert prepared for your personal emergency contacts.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            $0.00 Core Care · Always · Strictly Non-EHR · Zero Paid Rankings
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
            Travel safe, with $0.00 core care.
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Find trusted local clinics with zero patient fees, check honest country emergency status, and send peace-of-mind check-ins to the people who matter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('healthcare')}
            className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
              subTab === 'healthcare'
                ? 'bg-[#0B1F3B] text-white'
                : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#183864]'
            }`}
          >
            <HeartPulse className="h-4 w-4 text-[#00D4FF]" />
            Healthcare Discovery
          </button>
          <button
            type="button"
            onClick={() => setSubTab('emergency')}
            className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
              subTab === 'emergency'
                ? 'bg-[#0B1F3B] text-white'
                : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#183864]'
            }`}
          >
            <ShieldAlert className="h-4 w-4 text-[#00D4FF]" />
            Emergency & SOS Hub
          </button>
          <button
            type="button"
            onClick={() => setSubTab('toolkit')}
            className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold backdrop-blur-md transition-all active:scale-95 ${
              subTab === 'toolkit'
                ? 'bg-[#0B1F3B] text-white shadow-sm'
                : 'border border-[#00D4FF]/35 bg-white/80 dark:border-[#1E3A63] dark:bg-[#112A4D]/80 text-[#0B1F3B] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#183864]'
            }`}
          >
            <Compass className="h-4 w-4 text-[#00D4FF]" />
            Toolkit
          </button>
        </div>
      </div>

      {subTab === 'healthcare' ? (
        <div className="space-y-6">
          {/* Governance Guarantee Banner */}
          <div className="grid gap-4 rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-5 md:grid-cols-3">
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <div>
                <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">$0.00 Patient Platform Fee</p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  VOYEXA never charges patients platform, booking, or convenience fees. Provider medical charges are strictly separate.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <div>
                <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">Independent Verification Only</p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Providers cannot purchase verified badges or boosted clinical rankings. Ordering is strictly alphabetical or by facility type.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">Strictly Non-EHR Administrative Scope</p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Do not enter medical symptoms, diagnoses, prescriptions, or clinical records into administrative appointment requests.
                </p>
              </div>
            </div>
          </div>

          {/* Filter Bar + Honest Sandbox Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4">
            <div className="flex flex-wrap items-center gap-2">
              {['All', 'Hospital', 'Clinic', 'Pharmacy', 'Urgent Care'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    typeFilter === type
                      ? 'bg-[#0B1F3B] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                  }`}
                >
                  {type}
                </button>
              ))}
              <select
                aria-label="Fair provider ordering"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'type')}
                className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]"
              >
                <option value="name">Order: Alphabetical (Fair)</option>
                <option value="type">Order: Facility Type (Fair)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onToggleSandboxProviders}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-100 dark:hover:bg-[#183864]"
            >
              <FlaskConical className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              {hasSandboxProviders
                ? 'Clear Owner Sandbox Test Clinics'
                : 'Owner Verification Sandbox: Load Sample Test Clinic'}
            </button>
          </div>

          {/* Providers Directory */}
          {filteredProviders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-10 text-center">
              <HeartPulse className="mx-auto h-10 w-10 text-slate-300" />
              <h2 className="mt-3 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                No Independently Verified Healthcare Providers Published Yet
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Per VOYEXA governance, real hospitals and clinics are only listed after independent licence verification is completed for each pilot jurisdiction. We never invent placeholder hospitals or fabricate live emergency availability.
              </p>
              <p className="mx-auto mt-3 max-w-lg text-xs text-slate-500 dark:text-slate-400">
                To evaluate the $0.00 administrative appointment request workflow right now, use the explicitly marked “Owner Verification Sandbox” button above.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredProviders.map((provider) => {
                const dest = destinations.find((d) => d.id === provider.destinationId);
                return (
                  <div
                    key={provider.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                            {provider.providerType} · {dest?.name ?? provider.destinationId}
                            {provider.isSandboxEntry ? ' · SANDBOX TEST ENTRY' : ''}
                          </p>
                          <h3 className="mt-1 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {provider.name}
                          </h3>
                        </div>
                        {provider.verificationStatus === 'Verified' ? (
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Unverified
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{provider.address}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Departments: {provider.specialties.join(' · ')}
                      </p>
                      <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                        Direct line: {provider.phone} · VOYEXA fee: $0.00
                      </p>
                      {provider.verificationAuthority && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          Verified via: <span className="font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">{provider.verificationAuthority}</span>
                          {provider.verifiedAt ? ` (${new Date(provider.verifiedAt).toLocaleDateString()})` : ''}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-[#1E3A63] pt-3">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Non-EHR administrative request only
                      </span>
                      {provider.acceptsRequests && provider.verificationStatus === 'Verified' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRequesterName(profile.displayName || 'VOYEXA Traveller');
                            setRequestProvider(provider);
                          }}
                          className="rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058]"
                        >
                          Request Appointment ($0.00)
                        </button>
                      ) : (
                        <span className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-slate-100 dark:bg-[#0E2444] px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {provider.verificationStatus !== 'Verified'
                            ? 'Verification Pending'
                            : 'Requests Currently Paused'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Administrative Appointment Request Tracker */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <CalendarClock className="h-5 w-5 text-[#0284C7] dark:text-[#00D4FF]" />
              My Administrative Appointment Requests ({appointmentRequests.length})
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Administrative scheduling states update in real time when reviewed. Scheduling status is strictly separate from clinical attendance or medical care.
            </p>
            {appointmentRequests.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                No appointment requests submitted yet. Submitted requests track administrative state separately from clinical attendance or care.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E3A63]">
                {appointmentRequests.map((req) => {
                  const statusClasses =
                    req.status === 'Confirmed by provider'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : req.status === 'Declined'
                      ? 'bg-red-100 text-red-700 border-red-200'
                      : req.status === 'Cancelled'
                      ? 'bg-slate-200 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#274878]'
                      : 'bg-amber-100 text-amber-800 border-amber-200';

                  return (
                    <div
                      key={req.id}
                      className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-start"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{req.providerName}</p>
                          <span
                            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${statusClasses}`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {req.visitType} · Preferred{' '}
                          <span className="font-mono">
                            {req.preferredDate} ({req.preferredTime})
                          </span>{' '}
                          · Patient Platform Fee:{' '}
                          <span className="font-mono font-semibold text-emerald-700">$0.00</span>
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Contact: {req.requesterName} ({req.contactPhone})
                          {req.reviewedAt && (
                            <span className="ml-2 font-mono text-[11px] text-slate-400">
                              · Updated {new Date(req.reviewedAt).toLocaleString()}
                            </span>
                          )}
                        </p>
                        {req.statusNote && (
                          <p className="mt-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                            <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                              Administrative Update:
                            </span>{' '}
                            {req.statusNote}
                          </p>
                        )}
                      </div>
                      {req.status === 'Requested' && (
                        <button
                          type="button"
                          onClick={() => onCancelAppointmentRequest(req.id)}
                          className="shrink-0 rounded-lg border border-red-200 dark:border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50"
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : subTab === 'emergency' ? (
        /* EMERGENCY & SOS HUB (BLUEPRINT SECTION 12.2 HONESTY MATRIX) */
        <div className="space-y-6">
          {/* Critical Honesty Disclosure */}
          <div className="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 p-5 text-amber-950 dark:text-amber-200">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" />
              Public Emergency Directory Status: NOT VERIFIED (Blueprint Section 12.2)
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed">
              Do <strong>not</strong> assume <span className="font-mono font-semibold">112</span> or{' '}
              <span className="font-mono font-semibold">911</span> operates in every destination. Official
              national police, ambulance, fire, and coastguard numbers are marked{' '}
              <span className="font-mono font-semibold">NOT VERIFIED</span> until quarterly government-source
              verification is completed for each country. Embassies and consulates provide consular support
              only and are <strong>not</strong> emergency dispatch services.
            </p>
          </div>

          {/* Stage 4B: Real-Time Safety Check-In System (Zero-GPS Persistence · $0.00 Offline) */}
          <section
            aria-label="Real-Time Safety Check-In System"
            className="voyexa-royal-card rounded-2xl border border-[#0284C7]/30 bg-white/95 p-6 backdrop-blur-md dark:border-[#00D4FF]/35 dark:bg-[#112A4D]/95"
          >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF] shadow-[0_0_20px_rgba(0,212,255,0.45)]">
                  <ShieldCheck className="h-6 w-6 drop-shadow-[0_0_8px_rgba(0,212,255,0.85)]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                    Real-Time Safety Check-In · Zero GPS Stored
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                    Let loved ones know you arrived safely
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Generate a live-timestamped safety message for your saved emergency contacts and
                    share via WhatsApp, SMS, or clipboard. Your check-in history logs only timestamp
                    and destination—never GPS coordinates.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {onOpenSafeCorridorOnMap && (
                  <button
                    type="button"
                    onClick={onOpenSafeCorridorOnMap}
                    className="voyexa-tap inline-flex min-h-[48px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl border border-[#0284C7]/45 bg-[#00D4FF]/14 px-5 py-3 text-sm font-bold text-[#0B1F3B] shadow-sm backdrop-blur-md transition-all hover:bg-[#00D4FF]/24 active:scale-95 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                  >
                    <MapPin className="h-5 w-5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Safe Corridor
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCheckInModalOpen(true)}
                  className="voyexa-tap inline-flex min-h-[48px] shrink-0 touch-manipulation items-center justify-center gap-2.5 rounded-xl bg-[#0B1F3B] px-5 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(0,212,255,0.28)] transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                >
                  <ShieldCheck className="h-5 w-5 text-[#00D4FF] drop-shadow-[0_0_8px_rgba(0,212,255,0.8)] dark:text-[#0B1F3B]" />
                  I&apos;m Safe - Send Check-In
                </button>
              </div>
            </div>

            {onOpenSafeCorridorOnMap && (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-[#0B1F3B] dark:text-[#F5F7FA]">Safe Corridor:</strong>{' '}
                Find the nearest verified hospital, embassy, or police station on the Global Map.{' '}
                {SAFE_CORRIDOR_PRIVACY_NOTE}
              </p>
            )}

            {/* Check-in History (Last 5 — Timestamp + Destination only, zero GPS) */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-[#1E3A63]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  <Clock className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  Check-in History (Last {safetyCheckIns.length} of 5)
                </h3>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Timestamp + Destination only · No GPS saved
                </span>
              </div>

              {safetyCheckIns.length === 0 ? (
                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  No safety check-ins logged yet. Tap &ldquo;I&apos;m Safe - Send Check-In&rdquo; above to share your arrival status.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200/75 bg-[#F5F7FA]/80 dark:divide-[#1E3A63] dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
                  {safetyCheckIns.slice(0, 5).map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {entry.destinationLabel}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {formatSafetyCheckInTimestamp(new Date(entry.checkedInAt))} · Safe arrival logged
                        </p>
                      </div>
                      {onDeleteSafetyCheckIn && (
                        <button
                          type="button"
                          onClick={() => onDeleteSafetyCheckIn(entry.id)}
                          aria-label="Delete check-in history entry"
                          className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 active:scale-95 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <SafetyCheckInModal
            isOpen={checkInModalOpen}
            profile={profile}
            destinations={destinations}
            emergencyContacts={emergencyContacts}
            stealthMode={stealthMode}
            defaultDestination={
              destinations.find((d) => d.id === sosDestination)
                ? `${destinations.find((d) => d.id === sosDestination)!.name}, ${destinations.find((d) => d.id === sosDestination)!.country}`
                : ''
            }
            onLogCheckIn={(destLabel) => onLogSafetyCheckIn?.(destLabel)}
            onClose={() => setCheckInModalOpen(false)}
            onToast={onToast}
          />

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Country Emergency Verification Matrix */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6 lg:col-span-7">
              <h3 className="font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Country Emergency Number Verification Matrix
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Emergency access is never monetized ($0.00). Entries remain honestly marked until authoritative verification.
              </p>

              <div className="mt-4 space-y-3">
                {EMERGENCY_DIRECTORY_MATRIX.map((entry) => (
                  <div
                    key={entry.country}
                    className="rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{entry.country}</p>
                      <span className="font-mono text-xs font-bold text-amber-700">
                        {entry.verificationStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Authoritative Source Required: {entry.authority}
                    </p>
                    <div className="mt-2 grid gap-1 text-xs text-slate-700 dark:text-slate-200 sm:grid-cols-2">
                      <p>Police: {entry.police}</p>
                      <p>Ambulance: {entry.ambulance}</p>
                      <p>Fire: {entry.fire}</p>
                      <p>Coastguard: {entry.coastguard}</p>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">{entry.notes}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Personal Emergency Contacts & Travel Disruption SOS Alert */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  <ShieldAlert className="h-4 w-4 text-red-600" />
                  Personal Emergency Alert Composer
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Quickly prepare a structured travel-disruption or safety check-in alert to share with your trusted personal emergency contacts.
                </p>

                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Destination Reference
                    </label>
                    <select
                      value={sosDestination}
                      onChange={(e) => setSosDestination(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                    >
                      {destinations.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}, {d.country}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Alert Message
                    </label>
                    <textarea
                      rows={3}
                      value={sosNote}
                      onChange={(e) => setSosNote(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySosAlert}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    <Copy className="h-4 w-4" />
                    Generate & Copy Safety Check-In Alert
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-6">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  <Phone className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  My Personal Emergency Contacts ({emergencyContacts.length})
                </h3>

                <div className="mt-3 space-y-2">
                  {emergencyContacts.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {c.name}{' '}
                          <span className="font-normal text-xs text-slate-500 dark:text-slate-400">({c.relationship})</span>
                        </p>
                        <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                          {c.phone} {c.email ? `· ${c.email}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteEmergencyContact(c.id)}
                        aria-label="Remove emergency contact"
                        className="rounded p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddContact} className="mt-4 space-y-2.5 border-t border-slate-100 dark:border-[#1E3A63] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Add Personal Contact
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={ecName}
                      onChange={(e) => setEcName(e.target.value)}
                      placeholder="Full name"
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                    <input
                      type="text"
                      value={ecRelation}
                      onChange={(e) => setEcRelation(e.target.value)}
                      placeholder="Relationship (e.g., Sister)"
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                    <input
                      type="tel"
                      required
                      value={ecPhone}
                      onChange={(e) => setEcPhone(e.target.value)}
                      placeholder="International phone"
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 font-mono text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                    <input
                      type="email"
                      value={ecEmail}
                      onChange={(e) => setEcEmail(e.target.value)}
                      placeholder="Email (optional)"
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143058]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#00D4FF]" />
                    Save Contact Offline
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <OfflineTravelToolkit
          isOnline={isOnline}
          preferredLanguage={profile.preferredLanguage}
          onToast={onToast}
        />
      )}

      {/* Non-EHR Administrative Appointment Request Modal */}
      {requestProvider && (
        <div className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/65 p-4 backdrop-blur-md">
          <div className="voyexa-modal-panel w-full max-w-md rounded-2xl border border-slate-200/80 dark:border-[#1E3A63] bg-white/95 dark:bg-[#112A4D]/95 p-6 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                  $0.00 Administrative Request · Non-EHR
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {requestProvider.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRequestProvider(null)}
                aria-label="Close appointment modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200">
              <strong>Privacy Notice:</strong> Do not enter medical symptoms, diagnoses, or clinical history. VOYEXA transmits administrative scheduling preferences only.
            </div>

            <form onSubmit={handleConfirmAppointment} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Requester Name
                </label>
                <input
                  type="text"
                  required
                  minLength={1}
                  maxLength={100}
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  required
                  minLength={3}
                  maxLength={40}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Preferred Time
                  </label>
                  <select
                    value={preferredTime}
                    onChange={(e) =>
                      setPreferredTime(e.target.value as AppointmentRequest['preferredTime'])
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                  >
                    <option value="Morning">Morning</option>
                    <option value="Afternoon">Afternoon</option>
                    <option value="Evening">Evening</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Administrative Visit Type
                </label>
                <select
                  value={visitType}
                  onChange={(e) =>
                    setVisitType(e.target.value as AppointmentRequest['visitType'])
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  <option value="General Consultation">General Consultation</option>
                  <option value="Follow-up">Follow-up</option>
                  <option value="Travel Vaccination">Travel Vaccination</option>
                  <option value="Administrative Inquiry">Administrative Inquiry</option>
                </select>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 dark:border-[#1E3A63] pt-3">
                <span className="font-mono text-xs font-bold text-emerald-700">
                  VOYEXA Fee: $0.00
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRequestProvider(null)}
                    className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058]"
                  >
                    Submit Request
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
