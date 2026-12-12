import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Compass,
  Flag,
  Lock,
  MapPin,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  filterGlobalMissions,
  isMinorDob,
  MISSION_CHILD_SAFETY_NOTICE,
  MISSION_PERSONA_TYPES,
  MISSION_VISIBILITIES,
  validateMissionCreateOnServer,
  validateMissionFormInput,
  validateMissionJoinOnServer,
} from '../lib/globalMissions';
import {
  Destination,
  GlobalMission,
  MissionAudienceScope,
  MissionPersonaType,
  MissionVisibility,
  UserProfile,
} from '../types/voyexa';

interface GlobalMissionsBoardProps {
  profile: UserProfile;
  destinations: Destination[];
  missions: GlobalMission[];
  followingIds: string[];
  onCreateMission: (mission: GlobalMission) => void;
  onRequestJoinMission: (mission: GlobalMission) => void;
  onReportMission: (missionId: string) => void;
  onRecordSafetyBlock: (contextLabel: string, code: string) => void;
  onToast: (message: string) => void;
}

export const GlobalMissionsBoard: React.FC<GlobalMissionsBoardProps> = ({
  profile,
  destinations,
  missions,
  followingIds,
  onCreateMission,
  onRequestJoinMission,
  onReportMission,
  onRecordSafetyBlock,
  onToast,
}) => {
  const userIsMinor = isMinorDob(profile.dob) === true;
  const lockedAudienceScope: MissionAudienceScope = userIsMinor ? 'minor_only' : 'adult_only';

  // Filters
  const [destFilter, setDestFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [personaFilter, setPersonaFilter] = useState<'All' | MissionPersonaType>('All');

  // Create Mission Form
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [destinationId, setDestinationId] = useState(destinations[0]?.id ?? 'kyoto');
  const [date, setDate] = useState('2026-12-20');
  const [personaType, setPersonaType] = useState<MissionPersonaType>('Coffee chat');
  const [visibility, setVisibility] = useState<MissionVisibility>('Public');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [joiningMissionId, setJoiningMissionId] = useState<string | null>(null);

  const destMap = useMemo(
    () => new Map(destinations.map((d) => [d.id, d])),
    [destinations]
  );

  const visibleMissions = useMemo(
    () =>
      filterGlobalMissions(
        missions,
        {
          destinationId: destFilter,
          date: dateFilter,
          personaType,
        },
        {
          userId: profile.id,
          dob: profile.dob,
          followingIds,
        }
      ),
    [missions, destFilter, dateFilter, personaType, profile.id, profile.dob, followingIds]
  );

  const handleSubmitMission = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateMissionFormInput({
      title,
      description,
      destinationId,
      date,
      personaType,
      visibility,
    });
    if (!validation.valid || !validation.cleaned) {
      setFormError(validation.error || 'Please check the mission form fields.');
      return;
    }

    setSubmitting(true);
    try {
      const safetyResult = await validateMissionCreateOnServer({
        ...validation.cleaned,
        audienceScope: lockedAudienceScope,
        creatorDob: profile.dob,
      });

      if (!safetyResult.allowed) {
        if (safetyResult.statusCode === 403) {
          onRecordSafetyBlock(
            `Mission Creation Blocked -> ${validation.cleaned.title}`,
            `HTTP 403 ${safetyResult.code}`
          );
        }
        setFormError(safetyResult.message);
        onToast(safetyResult.message);
        return;
      }

      const newMission: GlobalMission = {
        id: `mission-${Date.now()}`,
        title: validation.cleaned.title,
        description: validation.cleaned.description,
        destinationId: validation.cleaned.destinationId,
        date: validation.cleaned.date,
        personaType: validation.cleaned.personaType,
        visibility: validation.cleaned.visibility,
        audienceScope: lockedAudienceScope,
        creatorId: profile.id,
        creatorName: profile.displayName,
        creatorHandle: profile.username,
        creatorDob: profile.dob,
        reported: false,
        reportCount: 0,
        createdAt: new Date().toISOString(),
      };

      onCreateMission(newMission);
      setTitle('');
      setDescription('');
      setComposerOpen(false);
      onToast('Mission posted to the Global Missions Board.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestJoin = async (mission: GlobalMission) => {
    setJoiningMissionId(mission.id);
    try {
      const safetyResult = await validateMissionJoinOnServer({
        missionId: mission.id,
        creatorDob: mission.creatorDob,
        requesterDob: profile.dob,
        audienceScope: mission.audienceScope,
      });

      if (!safetyResult.allowed) {
        if (safetyResult.statusCode === 403) {
          onRecordSafetyBlock(
            `Mission Join Blocked -> ${mission.title}`,
            `HTTP 403 ${safetyResult.code}`
          );
        }
        onToast(safetyResult.message);
        return;
      }

      onRequestJoinMission(mission);
    } finally {
      setJoiningMissionId(null);
    }
  };

  const hasActiveFilters = destFilter !== 'all' || dateFilter !== '' || personaFilter !== 'All';

  return (
    <div className="space-y-6">
      {/* Header & Action Strip */}
      <section className="voyexa-royal-card rounded-2xl border border-slate-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/85">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="font-mono text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
              Free Traveller Coordination · E2EE Verified · {userIsMinor ? 'Minor-Only Cohort' : 'Adult Cohort (18+)'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
              Global Missions Board
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Find a hiking buddy, coffee chat, translation partner, or cultural walk at your next stop. Join requests open an end-to-end encrypted messaging room.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setComposerOpen((prev) => !prev);
            }}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#14305A] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
          >
            {composerOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />}
            {composerOpen ? 'Close Composer' : 'Post a Mission'}
          </button>
        </div>

        {/* Child-Safety Notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-3.5 text-xs text-slate-700 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-slate-200">
          {userIsMinor ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
          )}
          <p className="leading-relaxed">{MISSION_CHILD_SAFETY_NOTICE}</p>
        </div>

        {/* Collapsible Mission Creation Form */}
        {composerOpen && (
          <form
            onSubmit={handleSubmitMission}
            className="mt-5 space-y-4 border-t border-slate-200/80 pt-5 dark:border-[#1E3A63]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Create a Traveller Mission
              </h3>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-300">
                Locked Cohort: {userIsMinor ? 'Minor-Only (<18)' : 'Adult-Only (18+)'}
              </span>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
              >
                {formError}
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Mission Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  placeholder="e.g., Morning Matcha & Kamo River Walk"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Destination
                </label>
                <select
                  value={destinationId}
                  onChange={(e) => setDestinationId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}, {d.country}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Persona Type
                  </label>
                  <select
                    value={personaType}
                    onChange={(e) => setPersonaType(e.target.value as MissionPersonaType)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
                  >
                    {MISSION_PERSONA_TYPES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Visibility
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as MissionVisibility)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
                  >
                    {MISSION_VISIBILITIES.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                placeholder="Share what you plan to do, pace, meeting area (public landmark only), and preferred languages..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="voyexa-tap min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#183864]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="voyexa-tap min-h-[44px] rounded-xl bg-[#0B1F3B] px-5 py-2 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#14305A] active:scale-95 disabled:opacity-60 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
              >
                {submitting ? 'Validating Safety...' : 'Publish Mission'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Filter Bar */}
      <section className="voyexa-royal-card rounded-2xl border border-slate-200/80 bg-white/85 p-4 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/85">
        <div className="grid gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Destination
            </label>
            <select
              value={destFilter}
              onChange={(e) => setDestFilter(e.target.value)}
              aria-label="Filter missions by destination"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
            >
              <option value="all">All Destinations</option>
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}, {d.country}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              On or After Date
            </label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter missions by date"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Persona Type
            </label>
            <select
              value={personaFilter}
              onChange={(e) => setPersonaFilter(e.target.value as 'All' | MissionPersonaType)}
              aria-label="Filter missions by persona"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
            >
              <option value="All">All Personas</option>
              {MISSION_PERSONA_TYPES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 md:col-span-2 md:justify-end">
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {visibleMissions.length} open
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setDestFilter('all');
                  setDateFilter('');
                  setPersonaFilter('All');
                }}
                className="voyexa-tap min-h-[44px] rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#183864]"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Glassmorphic Missions Grid */}
      {visibleMissions.length === 0 ? (
        <div className="voyexa-royal-card rounded-2xl border border-dashed border-slate-300 bg-white/75 p-10 text-center backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/75">
          <Compass className="mx-auto h-8 w-8 text-[#0284C7] dark:text-[#00D4FF]" />
          <h3 className="mt-3 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            No matching missions right now
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Adjust your filters or post a new mission for your upcoming destination.
          </p>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="voyexa-tap mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-[#14305A] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
          >
            <Plus className="h-4 w-4" />
            Post First Mission
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleMissions.map((mission) => {
            const dest = destMap.get(mission.destinationId);
            const isOwnMission = mission.creatorId === profile.id;
            const isBusy = joiningMissionId === mission.id;

            return (
              <article
                key={mission.id}
                className="voyexa-royal-card flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-md transition-colors hover:border-[#00D4FF]/50 dark:border-[#1E3A63] dark:bg-[#112A4D]/85 dark:hover:border-[#00D4FF]/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                      {mission.personaType}
                    </span>
                    <span className="font-mono tabular-nums">
                      {mission.visibility} · {mission.audienceScope === 'minor_only' ? 'Minor-Only' : '18+'}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {mission.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                      {dest ? `${dest.name}, ${dest.country}` : mission.destinationId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {mission.date}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {mission.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-[#1E3A63]">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">
                      <Users className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                      {mission.creatorName}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        {mission.creatorHandle}
                      </span>
                    </span>
                    {mission.reported && (
                      <span className="font-semibold text-amber-700 dark:text-amber-300">
                        Reported
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRequestJoin(mission)}
                      className="voyexa-tap inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-3.5 py-2 text-xs font-bold text-white transition-all hover:bg-[#14305A] active:scale-95 disabled:opacity-60 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                    >
                      <Lock className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                      {isBusy
                        ? 'Checking Safety...'
                        : isOwnMission
                          ? 'Open Mission E2EE Room'
                          : 'Request to Join'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onReportMission(mission.id)}
                      aria-label={`Report mission ${mission.title}`}
                      className="voyexa-tap inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
