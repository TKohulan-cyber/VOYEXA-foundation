import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HeartHandshake,
  KeyRound,
  Lock,
  MessageSquareHeart,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  DEMO_SPOUSE_NAME,
  FAMILY_NO_GPS_NOTICE,
  formatSafeArrivalTime,
} from '../lib/familyCircle';
import {
  FamilyAccountRole,
  FamilyCircleState,
  FamilyRoomRecord,
} from '../types/voyexa';

interface FamilyCircleCardProps {
  familyState: FamilyCircleState;
  profileDisplayName: string;
  currentUserId?: string;
  compact?: boolean;
  onGenerateNewLinkCode: () => void;
  onOpenSafeArrival: (params?: {
    senderId?: string;
    senderName?: string;
    recipientId?: string;
    recipientName?: string;
    trustedLinkId?: string;
  }) => void;
  onOpenFamilyChat: (room: FamilyRoomRecord) => void;
  onOpenFamilySetup: () => void;
  onRequestTrustedLink?: (params: {
    requesterName: string;
    linkCode: string;
    relationshipLabel: string;
    targetIsMinor?: boolean;
  }) => void;
  onRespondToTrustedLink?: (linkId: string, decision: 'accepted' | 'declined') => void;
  onSwitchPreviewRole?: (nextRole: FamilyAccountRole) => void;
}

export const FamilyCircleCard: React.FC<FamilyCircleCardProps> = ({
  familyState,
  profileDisplayName,
  currentUserId,
  compact = false,
  onGenerateNewLinkCode,
  onOpenSafeArrival,
  onOpenFamilyChat,
  onOpenFamilySetup,
  onRequestTrustedLink,
  onRespondToTrustedLink,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [joinName, setJoinName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinRelation, setJoinRelation] = useState('Spouse / Partner');
  const [targetAccountType, setTargetAccountType] = useState<'adult' | 'minor'>('adult');
  const [showJoinForm, setShowJoinForm] = useState(false);

  const isMinorAccount = Boolean(familyState.isMinorLocked || familyState.role === 'minor');
  const isVerifiedAdult = Boolean(!isMinorAccount && familyState.isVerifiedAdult);

  const handleCopyCode = async () => {
    if (!isVerifiedAdult || !familyState.activeLinkCode) return;
    try {
      await navigator.clipboard.writeText(familyState.activeLinkCode);
    } catch {
      // Clipboard may be unavailable offline/sandboxed
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const acceptedLinks = familyState.trustedLinks.filter((l) => l.status === 'accepted');
  const pendingLinks = familyState.trustedLinks.filter((l) => l.status === 'pending');
  const primaryRoom = familyState.familyRooms[0] ?? null;

  const getCounterpart = (link: (typeof acceptedLinks)[number]) => {
    const isMeSender = currentUserId && link.senderId === currentUserId;
    return {
      id: isMeSender ? link.receiverId : link.senderId,
      name: isMeSender ? link.receiverName : link.senderName,
    };
  };

  const primaryAccepted = acceptedLinks[0] ?? null;
  const primaryRecipientName = primaryAccepted
    ? getCounterpart(primaryAccepted).name
    : DEMO_SPOUSE_NAME;
  const primaryRecipientId = primaryAccepted
    ? getCounterpart(primaryAccepted).id
    : undefined;

  const handleSubmitJoinRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRequestTrustedLink) return;
    onRequestTrustedLink({
      requesterName: joinName.trim() || (isMinorAccount ? profileDisplayName : 'Priya (Mom)'),
      linkCode: joinCode.trim() || (isVerifiedAdult ? familyState.activeLinkCode : 'TRU-1234'),
      relationshipLabel: isMinorAccount ? 'Child (<18)' : joinRelation,
      targetIsMinor: targetAccountType === 'minor',
    });
    setJoinName('');
    setJoinCode('');
    setShowJoinForm(false);
  };

  const recentCheckIns = familyState.safeCheckIns.slice(0, compact ? 3 : 6);

  return (
    <section
      aria-label="Trusted Circle Dashboard"
      className="relative overflow-hidden rounded-3xl border border-[#0B1F3B]/12 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-[#00D4FF]/20 dark:bg-[#0B1F3B]/90 sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#00D4FF]/15 blur-3xl"
      />

      {/* Header Row */}
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF] shadow-md dark:border dark:border-[#00D4FF]/35 dark:bg-[#00D4FF]/15">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0088A8] dark:text-[#00D4FF]">
                TRUSTED SAFETY CIRCLE · MUTUAL CONSENT
              </p>
              {isVerifiedAdult && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified Adult
                </span>
              )}
              {isMinorAccount && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#00D4FF]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#007D99] dark:text-[#00D4FF]">
                  <Lock className="h-2.5 w-2.5" />
                  isMinor: true · isVerifiedAdult: false
                </span>
              )}
            </div>
            <h2 className="font-display mt-0.5 text-xl font-bold text-[#0B1F3B] dark:text-white">
              Trusted Circle
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              For spouses, elderly parents, solo travelers, caregivers, and guardians—anyone can send a Safe Arrival.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenFamilySetup}
            className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#0B1F3B]/15 bg-[#F5F7FA] px-3 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-[#0B1F3B]/10 active:scale-95 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#0088A8] dark:text-[#00D4FF]" />
            <span>Role &amp; Consent Setup</span>
          </button>
          {primaryRoom && (
            <button
              type="button"
              onClick={() => onOpenFamilyChat(primaryRoom)}
              className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 text-xs font-bold text-[#00D4FF] shadow-md transition-all hover:bg-[#132E54] active:scale-95 dark:border dark:border-[#00D4FF]/35 dark:bg-white/10 dark:text-white"
            >
              <MessageSquareHeart className="h-4 w-4 text-[#00D4FF]" />
              <span>Trusted Chat</span>
            </button>
          )}
        </div>
      </div>

      {/* Dual-Role Primary "I'm Safe" Action Bar — Neutral for EVERY user */}
      <div className="relative mt-5 flex flex-col gap-3 rounded-2xl border border-[#00D4FF]/35 bg-[#0B1F3B] p-4 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#00D4FF]">
            DUAL-ROLE SAFE ARRIVAL CHECK-IN
          </p>
          <p className="mt-0.5 text-sm font-bold text-white">
            Send a Safe Arrival to {primaryRecipientName}
          </p>
          <p className="mt-0.5 text-xs text-[#F5F7FA]/75">
            One tap shares only your chosen location label (e.g., Hotel) and time.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenSafeArrival({
              senderId: currentUserId,
              senderName: profileDisplayName,
              recipientId: primaryRecipientId,
              recipientName: primaryRecipientName,
              trustedLinkId: primaryAccepted?.id,
            })
          }
          className="inline-flex min-h-[50px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-[#00D4FF] px-6 font-display text-sm font-extrabold text-[#0B1F3B] shadow-lg shadow-[#00D4FF]/25 transition-all hover:bg-[#33DFFF] active:scale-95"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>I&apos;m Safe</span>
        </button>
      </div>

      {/* Pending Mutual Consent Requests Banner */}
      {pendingLinks.length > 0 && onRespondToTrustedLink && (
        <div className="relative mt-4 space-y-2.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            PENDING MUTUAL CONSENT REQUESTS ({pendingLinks.length})
          </p>
          {pendingLinks.map((req) => (
            <div
              key={req.id}
              className="flex flex-col gap-3 rounded-2xl border border-amber-400/40 bg-amber-50/90 p-4 dark:border-amber-300/35 dark:bg-amber-500/10 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                  {req.senderName} wants to join your Trusted Circle. Accept or Decline?
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {req.relationshipLabel} · Code{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#0088A8] dark:text-[#00D4FF]">
                    {req.linkCode}
                  </span>{' '}
                  · Inactive until you accept.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRespondToTrustedLink(req.id, 'declined')}
                  className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 text-xs font-bold text-rose-700 transition-all hover:bg-rose-500/20 active:scale-95 dark:text-rose-200"
                >
                  <X className="h-4 w-4" />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRespondToTrustedLink(req.id, 'accepted')}
                  className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 text-xs font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#33DFFF] active:scale-95"
                >
                  <Check className="h-4 w-4" />
                  <span>Accept</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Grid: Active Mutually Consented Members + Trusted Link Code Generator */}
      <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
        {/* Active Trusted Circle Connections */}
        <div className="space-y-3">
          {acceptedLinks.length === 0 ? (
            <div className="rounded-2xl border border-[#0B1F3B]/10 bg-[#F5F7FA]/90 p-4 text-xs text-slate-600 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300">
              No active Trusted Circle links yet. Share your Trusted Link Code and accept the mutual consent request to connect.
            </div>
          ) : (
            acceptedLinks.map((link) => {
              const peer = getCounterpart(link);
              const latestCheckIn = familyState.safeCheckIns.find(
                (c) =>
                  c.trustedLinkId === link.id ||
                  c.minorId === peer.id ||
                  c.parentId === peer.id
              );
              const peerRoom =
                familyState.familyRooms.find(
                  (r) => r.minorId === peer.id || r.parentId === peer.id
                ) ?? primaryRoom;

              return (
                <div
                  key={link.id}
                  className="rounded-2xl border border-[#0B1F3B]/10 bg-[#F5F7FA]/90 p-4 backdrop-blur-sm dark:border-white/12 dark:bg-white/[0.06]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-white">
                          {peer.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Mutual Consent
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                        {link.relationshipLabel} · Code{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {link.linkCode}
                        </span>
                      </p>
                    </div>

                    {peerRoom && (
                      <button
                        type="button"
                        onClick={() => onOpenFamilyChat(peerRoom)}
                        aria-label={`Open Trusted Chat with ${peer.name}`}
                        className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-[#0B1F3B]/12 bg-white text-[#0B1F3B] transition-all hover:border-[#00D4FF] hover:text-[#0088A8] active:scale-95 dark:border-white/15 dark:bg-[#0B1F3B] dark:text-[#00D4FF]"
                      >
                        <MessageSquareHeart className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Latest Safe Arrival */}
                  <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      LAST SAFE ARRIVAL
                    </p>
                    {latestCheckIn ? (
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                          {latestCheckIn.minorName} · {latestCheckIn.destinationName}
                        </p>
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                          <Clock className="h-3.5 w-3.5" />
                          {formatSafeArrivalTime(latestCheckIn.checkedInAt)}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Ready for mutual Safe Arrival check-ins.
                      </p>
                    )}
                  </div>

                  {/* Neutral Dual-Role Check-In Button */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenSafeArrival({
                          senderId: currentUserId,
                          senderName: profileDisplayName,
                          recipientId: peer.id,
                          recipientName: peer.name,
                          trustedLinkId: link.id,
                        })
                      }
                      className="inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/15 px-3 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/25 active:scale-95 dark:text-[#00D4FF]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Send a Safe Arrival to {peer.name}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Trusted Link Code Panel — Strictly Gated by isVerifiedAdult */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#00D4FF]/30 bg-[#0B1F3B] p-4 text-[#F5F7FA] shadow-md">
          {isVerifiedAdult ? (
            <>
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#00D4FF]" />
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#00D4FF]">
                    VERIFIED ADULT · TRUSTED LINK CODE
                  </p>
                </div>
                <p className="mt-1 text-xs text-[#F5F7FA]/80">
                  Share this code with a spouse, friend, caregiver, or minor child. When they enter it, you receive an <strong className="text-white">Accept or Decline</strong> prompt first.
                </p>

                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#00D4FF]/35 bg-[#07152A]/85 px-4 py-3">
                  <span className="font-mono text-xl font-extrabold tracking-[0.22em] tabular-nums text-[#00D4FF]">
                    {familyState.activeLinkCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-semibold text-white transition-all hover:bg-white/20 active:scale-95"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#00D4FF]" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {onRequestTrustedLink && showJoinForm && (
                  <form
                    onSubmit={handleSubmitJoinRequest}
                    className="mt-3 space-y-2 rounded-xl border border-white/15 bg-[#07152A]/80 p-3"
                  >
                    <p className="text-[11px] font-semibold text-[#00D4FF]">
                      Enter Trusted Link Code (Adult ↔ Adult or Adult ↔ Minor)
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={joinName}
                        onChange={(e) => setJoinName(e.target.value.slice(0, 40))}
                        placeholder="Contact Name (e.g., Priya)"
                        aria-label="Contact Name"
                        className="min-h-[44px] rounded-lg border border-white/20 bg-[#0B1F3B] px-3 text-xs text-white placeholder:text-white/45 focus:border-[#00D4FF] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 8))}
                        placeholder={familyState.activeLinkCode}
                        aria-label="Enter Trusted Link Code"
                        className="min-h-[44px] rounded-lg border border-white/20 bg-[#0B1F3B] px-3 font-mono text-xs font-bold uppercase tracking-widest tabular-nums text-white placeholder:text-white/45 focus:border-[#00D4FF] focus:outline-none"
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        value={joinRelation}
                        onChange={(e) => setJoinRelation(e.target.value)}
                        aria-label="Trusted Contact Relationship"
                        className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#0B1F3B] px-3 text-xs text-white focus:border-[#00D4FF] focus:outline-none"
                      >
                        <option value="Spouse / Partner">Spouse / Partner</option>
                        <option value="Elderly Parent / Caregiver">Elderly Parent / Caregiver</option>
                        <option value="Solo Travel Buddy / Friend">Solo Travel Buddy / Friend</option>
                        <option value="Child (<18)">Child (&lt;18)</option>
                      </select>
                      <select
                        value={targetAccountType}
                        onChange={(e) => setTargetAccountType(e.target.value as 'adult' | 'minor')}
                        aria-label="Target Account Age Role"
                        className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#0B1F3B] px-3 text-xs text-white focus:border-[#00D4FF] focus:outline-none"
                      >
                        <option value="adult">Linking with Verified Adult (18+)</option>
                        <option value="minor">Linking with Minor (&lt;18) Child</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowJoinForm(false)}
                        className="min-h-[44px] rounded-lg px-3 text-xs font-semibold text-white/75 hover:bg-white/10"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3.5 text-xs font-bold text-[#0B1F3B] hover:bg-[#33DFFF]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Send Consent Request</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={onGenerateNewLinkCode}
                  className="inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-3.5 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#33DFFF] active:scale-95"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Generate Trusted Link Code</span>
                </button>
                {onRequestTrustedLink && (
                  <button
                    type="button"
                    onClick={() => setShowJoinForm((prev) => !prev)}
                    className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-white/10 px-3.5 text-xs font-bold text-white transition-all hover:bg-white/20 active:scale-95"
                  >
                    <UserPlus className="h-4 w-4 text-[#00D4FF]" />
                    <span>Enter Trusted Link Code</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            /* Minors (<18) & Unverified Accounts: Strictly NO "Generate Trusted Link Code" button — ONLY "Enter Trusted Link Code" */
            <div className="flex h-full flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#00D4FF]" />
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#00D4FF]">
                    {isMinorAccount
                      ? 'MINOR SAFETY LOCK · ENTER ADULT LINK CODE ONLY'
                      : 'ADULT EMAIL OTP REQUIRED TO GENERATE CODES'}
                  </p>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#F5F7FA]/80">
                  {isMinorAccount
                    ? 'Accounts locked to isMinor: true cannot generate link codes or link with other minors. Enter a Verified Adult’s Trusted Link Code below to connect safely.'
                    : 'Only verified adults (isVerifiedAdult: true) can generate Trusted Link Codes. Verify your adult email via OTP or enter a code below.'}
                </p>

                {onRequestTrustedLink && (
                  <form
                    onSubmit={handleSubmitJoinRequest}
                    className="mt-3 space-y-2.5 rounded-xl border border-white/15 bg-[#07152A]/80 p-3"
                  >
                    <label className="block text-[11px] font-semibold text-[#00D4FF]">
                      Enter Trusted Link Code
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 8))}
                        placeholder="TRU-1234"
                        aria-label="Enter Trusted Link Code"
                        className="min-h-[44px] rounded-lg border border-white/20 bg-[#0B1F3B] px-3 font-mono text-xs font-bold uppercase tracking-widest tabular-nums text-white placeholder:text-white/45 focus:border-[#00D4FF] focus:outline-none"
                      />
                      <select
                        value={targetAccountType}
                        onChange={(e) => setTargetAccountType(e.target.value as 'adult' | 'minor')}
                        aria-label="Target Account Age Role"
                        className="min-h-[44px] rounded-lg border border-white/20 bg-[#0B1F3B] px-3 text-xs text-white focus:border-[#00D4FF] focus:outline-none"
                      >
                        <option value="adult">Verified Adult (Parent/Guardian)</option>
                        <option value="minor">Another Minor (&lt;18) Account</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#33DFFF] active:scale-95"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Submit Trusted Link Code</span>
                    </button>
                  </form>
                )}
              </div>

              {!isMinorAccount && (
                <button
                  type="button"
                  onClick={onOpenFamilySetup}
                  className="inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-white/10 px-4 text-xs font-bold text-[#00D4FF] transition-all hover:bg-white/20 active:scale-95"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify Adult Email (OTP) to Unlock Link Codes</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recent Safe Arrivals Log */}
      {recentCheckIns.length > 0 && (
        <div className="relative mt-4 space-y-2">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0088A8] dark:text-[#00D4FF]">
            RECENT TRUSTED SAFE ARRIVALS
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {recentCheckIns.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#0B1F3B]/10 bg-[#F5F7FA] px-3.5 py-2.5 text-xs dark:border-white/12 dark:bg-white/[0.06]"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#0B1F3B] dark:text-white">
                    {item.minorName} · {item.destinationName}
                  </p>
                  {item.recipientName && (
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      Sent to {item.recipientName}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-mono font-semibold tabular-nums text-[#0088A8] dark:text-[#00D4FF]">
                  {formatSafeArrivalTime(item.checkedInAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mandatory Zero-GPS Governance Notice */}
      <div className="relative mt-4 flex items-start gap-2.5 rounded-2xl border border-[#0B1F3B]/10 bg-[#F5F7FA] px-4 py-3 dark:border-[#00D4FF]/20 dark:bg-[#07152A]/70">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0088A8] dark:text-[#00D4FF]" />
        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          {FAMILY_NO_GPS_NOTICE}
        </p>
      </div>
    </section>
  );
};
