import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Globe2,
  HeartHandshake,
  HeartPulse,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  Map as MapIcon,
  MapPin,
  Mountain,
  Palmtree,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {
  DEMO_TRUSTED_LINK_CODE,
  FAMILY_NO_GPS_NOTICE,
  generateSimulatedEmailOtp,
  normalizeFamilyLinkCode,
  validateOtpCode,
  validateTrustedLinkCode,
} from '../lib/familyCircle';
import {
  DEFAULT_MISSION_PERSONA,
  MISSION_PERSONAS,
  VOYEXA_IDENTITY_TAGLINE,
} from '../lib/missionPersonas';
import {
  FamilyAccountRole,
  MissionPersonaId,
  OnboardingFamilySetup,
} from '../types/voyexa';

interface OnboardingModalProps {
  isOpen: boolean;
  initialStep?: 'welcome' | 'age-gate' | 'mission';
  currentPersona?: MissionPersonaId;
  currentFamilyRole?: FamilyAccountRole;
  isMinorLocked?: boolean;
  activeFamilyLinkCode?: string;
  onNotifyOtp?: (message: string) => void;
  onComplete: (
    selectedPersona: MissionPersonaId,
    familySetup?: OnboardingFamilySetup
  ) => void;
  onClose?: () => void;
}

interface OnboardingSlide {
  stepCode: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  highlights: Array<{ label: string; detail: string }>;
  icon: 'world' | 'ai' | 'family' | 'care';
}

const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    stepCode: '01 / 06',
    eyebrow: 'VOYEXA WORKSPACE',
    title: 'One World. One Platform. Endless Possibilities.',
    subtitle:
      'Step into the intelligent workspace for human mobility—crafted to bring destinations, offline maps, trip planning, and trusted care together in one calm place.',
    highlights: [
      {
        label: 'One Account, Every Journey',
        detail: 'Switch effortlessly between Traveller, Service Provider, and Care views with one profile.',
      },
      {
        label: 'Offline-Ready Global Map',
        detail: 'Explore neighborhoods, hidden gems, and historical timelines—even when signal drops.',
      },
    ],
    icon: 'world',
  },
  {
    stepCode: '02 / 06',
    eyebrow: 'ADAPTIVE TRAVEL OS',
    title: 'Your mission is unique. Our AI adapts to you.',
    subtitle:
      'Whether you are chasing quiet beaches, crossing mountain passes, working remotely, or researching history, VOYEXA shapes your dashboard and AI Companion around how you travel.',
    highlights: [
      {
        label: 'Actionable AI Co-Pilot',
        detail: 'Turn natural ideas into day-by-day plans in a tap—always clearly labeled AI Suggestion.',
      },
      {
        label: 'Smart Budgets & Packing',
        detail: 'Track multi-currency expenses, scan receipts, and adapt checklists to local weather.',
      },
    ],
    icon: 'ai',
  },
  {
    stepCode: '03 / 06',
    eyebrow: 'TRUSTED SAFETY NETWORK',
    title: 'A community safe for you and your family.',
    subtitle:
      'Share real stories, swap hidden gems, and stay connected with loved ones—spouses, elderly parents, solo travel companions, and children—with mutual-consent Safe Arrivals.',
    highlights: [
      {
        label: 'Always-Free Traveller Stories',
        detail: 'Post discoveries, follow inspiring routes, and strip GPS metadata from photos automatically.',
      },
      {
        label: 'Mutual-Consent Trusted Circle',
        detail: 'Zero continuous GPS tracking, mutual approval before linking, and built-in minor safeguards.',
      },
    ],
    icon: 'family',
  },
  {
    stepCode: '04 / 06',
    eyebrow: 'PERMANENT PROMISE',
    title: '$0.00 core care. Always.',
    subtitle:
      'Travel with peace of mind. Finding trusted clinics, requesting administrative appointments, checking honest emergency guidance, and sending “I’m Safe” check-ins will always be $0.00.',
    highlights: [
      {
        label: 'Zero Patient Platform Fees',
        detail: 'Healthcare discovery is strictly non-EHR and verification can never be bought.',
      },
      {
        label: 'Offline Emergency Readiness',
        detail: 'Carry an offline Emergency QR ID card, personal contacts, and private encrypted notes.',
      },
    ],
    icon: 'care',
  },
];

const AGE_GATE_STEP_INDEX = ONBOARDING_SLIDES.length; // 4
const MISSION_STEP_INDEX = ONBOARDING_SLIDES.length + 1; // 5
const TOTAL_STEPS = ONBOARDING_SLIDES.length + 2; // 4 slides + Age Gate + Mission Selection

function renderPersonaIcon(id: MissionPersonaId, active: boolean) {
  const cls = `h-5 w-5 ${active ? 'text-[#0B1F3B]' : 'text-[#00D4FF]'}`;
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

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  initialStep = 'welcome',
  currentPersona = DEFAULT_MISSION_PERSONA,
  currentFamilyRole,
  isMinorLocked = false,
  activeFamilyLinkCode = DEMO_TRUSTED_LINK_CODE,
  onNotifyOtp,
  onComplete,
  onClose,
}) => {
  const isMissionOnlyPicker = initialStep === 'mission';
  const isAgeGateOnlyPicker = initialStep === 'age-gate';
  const isStandalonePicker = isMissionOnlyPicker || isAgeGateOnlyPicker;

  const getInitialStepIndex = () => {
    if (initialStep === 'mission') return MISSION_STEP_INDEX;
    if (initialStep === 'age-gate') return AGE_GATE_STEP_INDEX;
    return 0;
  };

  const normalizeInitialRole = (role?: FamilyAccountRole): FamilyAccountRole | null => {
    if (isMinorLocked) return 'minor';
    if (!role) return null;
    if (role === 'parent') return 'guardian';
    if (role === 'self') return 'loved_one';
    return role;
  };

  const [stepIndex, setStepIndex] = useState<number>(getInitialStepIndex);
  const [slideDirection, setSlideDirection] = useState<'enter' | 'forward' | 'back'>('enter');
  const [selectedPersona, setSelectedPersona] = useState<MissionPersonaId>(currentPersona);

  // Strict Age Gate & Simulated Email OTP state
  const [selectedRole, setSelectedRole] = useState<FamilyAccountRole | null>(() =>
    normalizeInitialRole(currentFamilyRole)
  );
  const [parentEmail, setParentEmail] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [parentEmailVerified, setParentEmailVerified] = useState(false);
  const [trustedLinkCodeInput, setTrustedLinkCodeInput] = useState('');
  const [memberDisplayName, setMemberDisplayName] = useState('');
  const [relationshipLabel, setRelationshipLabel] = useState('Spouse / Partner');
  const [gateError, setGateError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStepIndex(getInitialStepIndex());
    setSelectedPersona(currentPersona);
    setSelectedRole(normalizeInitialRole(currentFamilyRole));
    setGateError(null);
    setOtpInput('');
    setGeneratedOtp(null);
    setParentEmailVerified(false);
    setTrustedLinkCodeInput('');
  }, [isOpen, initialStep, currentPersona, currentFamilyRole, isMinorLocked]);

  const isAdultVerificationRole =
    selectedRole === 'guardian' ||
    selectedRole === 'parent' ||
    selectedRole === 'loved_one' ||
    selectedRole === 'self';

  const buildTrustedSetup = (): OnboardingFamilySetup | undefined => {
    if (!selectedRole) return undefined;
    if (isMinorLocked || selectedRole === 'minor') {
      const normalizedCode = trustedLinkCodeInput.trim()
        ? normalizeFamilyLinkCode(trustedLinkCodeInput)
        : undefined;
      return {
        role: 'minor',
        isMinorAccount: true,
        isVerifiedAdult: false,
        parentEmailVerified: false,
        familyLinkCode: normalizedCode,
        childDisplayName: memberDisplayName.trim() || undefined,
        relationshipLabel: 'Child (<18)',
      };
    }
    if (selectedRole === 'guardian' || selectedRole === 'parent') {
      return {
        role: 'guardian',
        parentEmail: parentEmail.trim() || 'guardian@voyexa.offline',
        parentEmailVerified,
        isVerifiedAdult: parentEmailVerified,
        isMinorAccount: false,
      };
    }
    return {
      role: 'loved_one',
      parentEmail: parentEmail.trim() || 'adult@voyexa.offline',
      parentEmailVerified,
      isVerifiedAdult: parentEmailVerified,
      isMinorAccount: false,
      familyLinkCode: trustedLinkCodeInput.trim()
        ? normalizeFamilyLinkCode(trustedLinkCodeInput)
        : undefined,
      childDisplayName: memberDisplayName.trim() || undefined,
      relationshipLabel,
    };
  };

  const validateAgeGate = (): boolean => {
    if (!selectedRole) {
      setGateError('Please select Parent/Guardian, Trusted Adult, or Minor (<18) before continuing.');
      return false;
    }
    if (!isMinorLocked && isAdultVerificationRole) {
      if (!parentEmailVerified) {
        setGateError(
          'Adult accounts must enter an email, click "Send Verification Code", and verify the 6-digit OTP to set isVerifiedAdult: true.'
        );
        return false;
      }
      if (trustedLinkCodeInput.trim() && !validateTrustedLinkCode(trustedLinkCodeInput)) {
        setGateError(
          `Enter a valid Trusted Link Code (e.g., ${activeFamilyLinkCode || DEMO_TRUSTED_LINK_CODE}) or leave it blank.`
        );
        return false;
      }
    }
    if (selectedRole === 'minor' || isMinorLocked) {
      if (trustedLinkCodeInput.trim() && !validateTrustedLinkCode(trustedLinkCodeInput)) {
        setGateError(
          `Enter a valid Verified Adult Trusted Link Code (e.g., ${activeFamilyLinkCode || DEMO_TRUSTED_LINK_CODE}) or leave blank to link later.`
        );
        return false;
      }
    }
    setGateError(null);
    return true;
  };

  const handleSendOtp = () => {
    const trimmedEmail = parentEmail.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setGateError('Please enter a valid adult email address first.');
      return;
    }
    const code = generateSimulatedEmailOtp();
    setGeneratedOtp(code);
    setOtpInput('');
    setParentEmailVerified(false);
    setGateError(null);
    onNotifyOtp?.(`Simulated Verification Code sent to ${trimmedEmail}: ${code}`);
  };

  const handleVerifyOtp = () => {
    const cleanOtp = otpInput.trim();
    if (!validateOtpCode(cleanOtp)) {
      setGateError('Enter a 6-digit verification code sent to your email.');
      return;
    }
    // Sandbox OTP mode: accepts any valid 6-digit numeric code once "Send Verification Code" has been triggered
    if (!generatedOtp) {
      setGateError('Please click "Send Verification Code" first.');
      return;
    }
    setParentEmailVerified(true);
    setGateError(null);
  };

  const handleDismiss = () => {
    if (isStandalonePicker && onClose) {
      onClose();
      return;
    }
    if (stepIndex < AGE_GATE_STEP_INDEX) {
      setStepIndex(AGE_GATE_STEP_INDEX);
      return;
    }
    if (onClose && stepIndex === AGE_GATE_STEP_INDEX && !selectedRole) {
      onComplete(selectedPersona, {
        role: isMinorLocked ? 'minor' : 'self',
        isMinorAccount: isMinorLocked,
        isVerifiedAdult: false,
      });
      return;
    }
    if (stepIndex === AGE_GATE_STEP_INDEX && !validateAgeGate()) {
      return;
    }
    onComplete(selectedPersona, buildTrustedSetup());
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      } else if (!isStandalonePicker && stepIndex < AGE_GATE_STEP_INDEX && e.key === 'ArrowRight') {
        setStepIndex((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
      } else if (!isStandalonePicker && e.key === 'ArrowLeft') {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isOpen,
    isStandalonePicker,
    stepIndex,
    selectedPersona,
    selectedRole,
    parentEmailVerified,
    trustedLinkCodeInput,
    isMinorLocked,
  ]);

  if (!isOpen) return null;

  const isAgeGateStep = stepIndex === AGE_GATE_STEP_INDEX;
  const isMissionStep = stepIndex === MISSION_STEP_INDEX;
  const slide = !isAgeGateStep && !isMissionStep ? ONBOARDING_SLIDES[stepIndex] : null;
  const isFirst = stepIndex === 0;

  const goToStep = (nextIdx: number) => {
    setSlideDirection(nextIdx >= stepIndex ? 'forward' : 'back');
    setStepIndex(nextIdx);
  };

  const stepTransitionClass =
    slideDirection === 'forward'
      ? 'voyexa-slide-forward'
      : slideDirection === 'back'
      ? 'voyexa-slide-back'
      : 'voyexa-page-enter';

  const handlePrimaryAction = () => {
    if (isAgeGateStep) {
      if (!validateAgeGate()) return;
      if (isAgeGateOnlyPicker) {
        onComplete(selectedPersona, buildTrustedSetup());
      } else {
        goToStep(MISSION_STEP_INDEX);
      }
      return;
    }
    if (isMissionStep) {
      onComplete(selectedPersona, buildTrustedSetup());
      return;
    }
    goToStep(Math.min(TOTAL_STEPS - 1, stepIndex + 1));
  };

  const handleTabSelect = (idx: number) => {
    if (idx > AGE_GATE_STEP_INDEX && stepIndex <= AGE_GATE_STEP_INDEX) {
      if (!validateAgeGate()) {
        goToStep(AGE_GATE_STEP_INDEX);
        return;
      }
    }
    goToStep(idx);
  };

  return (
    <div
      className="voyexa-entrance-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md transition-opacity duration-300 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voyexa-onboarding-title"
    >
      <div className="voyexa-entrance-panel voyexa-royal-hero-card relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 text-[#F5F7FA] shadow-2xl transition-transform duration-300 ease-out">
        {/* Subtle ambient cyan radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#00D4FF]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-[#00D4FF]/10 blur-3xl"
        />

        {/* Top header bar: Brand + Step Counter + Skip/Close */}
        <div className="relative flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold tracking-wider text-white">VOYEXA</p>
              <p className="font-mono text-[11px] tabular-nums text-[#00D4FF]">
                {isMissionOnlyPicker
                  ? 'MISSION WORKSPACE'
                  : isAgeGateOnlyPicker
                  ? 'TRUSTED CIRCLE SETUP'
                  : isAgeGateStep
                  ? '05 / 06 · ACCOUNT & TRUSTED CIRCLE'
                  : isMissionStep
                  ? '06 / 06 · YOUR MISSION'
                  : slide?.stepCode}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label={isStandalonePicker ? 'Close modal' : 'Skip welcome onboarding'}
            className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white/80 transition-all hover:bg-white/10 hover:text-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF]"
          >
            <span>{isStandalonePicker ? 'Close' : 'Skip'}</span>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="relative flex-1 overflow-y-auto px-5 py-6 sm:px-7 sm:py-7">
          {slide ? (
            <div key={stepIndex} className={stepTransitionClass}>
              <div className="voyexa-entrance-item voyexa-entrance-delay-1 mb-5 flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#00D4FF]/30 bg-white/10 shadow-lg backdrop-blur-md transition-transform duration-300 ease-out">
                  {slide.icon === 'world' && <Globe2 className="h-8 w-8 text-[#00D4FF]" />}
                  {slide.icon === 'ai' && <Sparkles className="h-8 w-8 text-[#00D4FF]" />}
                  {slide.icon === 'family' && <Users className="h-8 w-8 text-[#00D4FF]" />}
                  {slide.icon === 'care' && <HeartPulse className="h-8 w-8 text-[#00D4FF]" />}
                </div>

                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                    {slide.eyebrow}
                  </p>
                  <h2
                    id="voyexa-onboarding-title"
                    className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                  >
                    {slide.title}
                  </h2>
                </div>
              </div>

              <p className="voyexa-entrance-item voyexa-entrance-delay-2 text-sm leading-relaxed text-[#F5F7FA]/85 sm:text-[15px]">
                {slide.subtitle}
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {slide.highlights.map((item, idx) => (
                  <div
                    key={item.label}
                    className={`voyexa-entrance-item ${
                      idx === 0 ? 'voyexa-entrance-delay-3' : 'voyexa-entrance-delay-4'
                    } rounded-2xl border border-white/12 bg-white/[0.06] p-4 backdrop-blur-sm transition-colors duration-200 hover:bg-white/[0.09]`}
                  >
                    <div className="mb-1.5 flex items-center gap-2">
                      {slide.icon === 'world' && idx === 0 && (
                        <Compass className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                      )}
                      {slide.icon === 'world' && idx === 1 && (
                        <MapIcon className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                      )}
                      {slide.icon === 'ai' && idx === 0 && (
                        <Sparkles className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                      )}
                      {slide.icon === 'ai' && idx === 1 && (
                        <Globe2 className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                      )}
                      {slide.icon === 'family' && idx === 0 && (
                        <Users className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                      )}
                      {slide.icon === 'family' && idx === 1 && (
                        <ShieldCheck className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                      )}
                      {slide.icon === 'care' && idx === 0 && (
                        <HeartPulse className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                      )}
                      {slide.icon === 'care' && idx === 1 && (
                        <WifiOff className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                      )}
                      <h3 className="font-display text-sm font-semibold text-white">{item.label}</h3>
                    </div>
                    <p className="text-xs leading-relaxed text-[#F5F7FA]/75">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : isAgeGateStep ? (
            <div key="age-gate-step" className={`${stepTransitionClass} space-y-5`}>
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                  AGE GATE &amp; TRUSTED CIRCLE
                </p>
                <h2
                  id="voyexa-onboarding-title"
                  className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  Who is this Trusted Circle account for?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#F5F7FA]/80">
                  Built for everyone who cares about someone—spouses, elderly parents, solo travelers, crisis travelers, and guardians. Both parties must always consent before any link activates.
                </p>
              </div>

              {/* 3 Strict Age-Gate Account Role Cards */}
              <div
                role="radiogroup"
                aria-label="Trusted Circle account role and strict age gate"
                className="grid gap-3 sm:grid-cols-3"
              >
                {[
                  {
                    id: 'guardian' as FamilyAccountRole,
                    title: 'Parent/Guardian',
                    subtitle: 'A Trusted Guardian (Parent) · 18+',
                    detail: 'Verify your adult email via 6-digit OTP to unlock Trusted Link Code generation.',
                    icon: ShieldCheck,
                    disabled: isMinorLocked,
                  },
                  {
                    id: 'loved_one' as FamilyAccountRole,
                    title: 'Trusted Adult',
                    subtitle: 'Myself · Spouse / Friend / Caregiver · 18+',
                    detail: 'Verify your adult email via 6-digit OTP to generate codes or link with loved ones.',
                    icon: HeartHandshake,
                    disabled: isMinorLocked,
                  },
                  {
                    id: 'minor' as FamilyAccountRole,
                    title: 'Minor (<18)',
                    subtitle: 'Protected Youth Account',
                    detail: 'No OTP required. Locked to isMinor: true & isVerifiedAdult: false; enter an adult link code only.',
                    icon: User,
                    disabled: false,
                  },
                ].map((option) => {
                  const Icon = option.icon;
                  const active = selectedRole === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={option.disabled}
                      onClick={() => {
                        if (option.disabled) return;
                        setSelectedRole(option.id);
                        setGateError(null);
                      }}
                      className={`voyexa-tap flex min-h-[44px] touch-manipulation flex-col rounded-2xl border p-4 text-left backdrop-blur-md transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                        option.disabled
                          ? 'cursor-not-allowed border-white/10 bg-white/[0.03] opacity-50'
                          : active
                          ? 'border-[#00D4FF] bg-[#00D4FF]/15 shadow-lg shadow-[#00D4FF]/15 active:scale-95'
                          : 'border-white/15 bg-white/[0.06] hover:border-[#00D4FF]/50 hover:bg-white/[0.11] active:scale-95'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                            active
                              ? 'bg-[#00D4FF] text-[#0B1F3B]'
                              : 'border border-[#00D4FF]/30 bg-[#0B1F3B]/70 text-[#00D4FF]'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        {option.disabled ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                            <Lock className="h-2.5 w-2.5" />
                            Locked
                          </span>
                        ) : active ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#00D4FF] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0B1F3B]">
                            <Check className="h-3 w-3" />
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-3 font-display text-sm font-bold text-white">
                        {option.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#00D4FF]">
                        {option.subtitle}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F5F7FA]/75">
                        {option.detail}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Strict Adult Email OTP Verification for Parent/Guardian & Trusted Adult */}
              {!isMinorLocked && isAdultVerificationRole && (
                <div className="space-y-3.5 rounded-2xl border border-[#00D4FF]/30 bg-white/[0.07] p-4 backdrop-blur-md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-[#00D4FF]" />
                      <h3 className="font-display text-sm font-bold text-white">
                        Adult Email OTP Verification (Simulated Offline Sandbox)
                      </h3>
                    </div>
                    {parentEmailVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        isVerifiedAdult: true
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-[#F5F7FA]/80">
                    Enter your adult email and click <strong className="text-white">Send Verification Code</strong> to unlock Trusted Link Code generation. In sandbox mode, any 6-digit code verifies after sending.
                  </p>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="email"
                      value={parentEmail}
                      onChange={(e) => {
                        setParentEmail(e.target.value);
                        setParentEmailVerified(false);
                      }}
                      placeholder="adult@example.com"
                      aria-label="Adult Email Address"
                      className="min-h-[44px] flex-1 rounded-xl border border-white/20 bg-[#07152A]/70 px-3.5 text-sm text-white placeholder:text-white/45 focus:border-[#00D4FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/15 px-4 text-xs font-bold text-[#00D4FF] transition-all hover:bg-[#00D4FF]/25 active:scale-95"
                    >
                      <Mail className="h-4 w-4" />
                      <span>{generatedOtp ? 'Resend Verification Code' : 'Send Verification Code'}</span>
                    </button>
                  </div>

                  {generatedOtp && (
                    <div className="space-y-2.5 rounded-xl border border-[#00D4FF]/25 bg-[#07152A]/75 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#F5F7FA]/90">
                          Simulated Offline Sandbox Code (or enter any 6 digits):
                        </p>
                        <span className="rounded-lg bg-[#00D4FF]/20 px-2.5 py-1 font-mono text-sm font-bold tracking-[0.2em] tabular-nums text-[#00D4FF]">
                          {generatedOtp}
                        </span>
                      </div>

                      <label className="block text-xs font-semibold text-white">
                        Enter the 6-digit code sent to your email
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpInput}
                          onChange={(e) =>
                            setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                          placeholder="000000"
                          aria-label="Enter the 6-digit code sent to your email"
                          className="min-h-[44px] flex-1 rounded-xl border border-white/20 bg-[#0B1F3B] px-3.5 font-mono text-base font-bold tracking-[0.25em] tabular-nums text-white placeholder:text-white/35 focus:border-[#00D4FF] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#33DFFF] active:scale-95"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Verify Code</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Optional Trusted Link Code for Trusted Adult joining another adult's circle */}
                  {selectedRole === 'loved_one' && (
                    <div className="grid gap-3 pt-1 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-white">
                          Enter Trusted Link Code (Optional)
                        </label>
                        <input
                          type="text"
                          value={trustedLinkCodeInput}
                          onChange={(e) =>
                            setTrustedLinkCodeInput(e.target.value.toUpperCase().slice(0, 8))
                          }
                          placeholder="TRU-1234"
                          aria-label="Enter Trusted Link Code"
                          className="min-h-[44px] w-full rounded-xl border border-white/20 bg-[#07152A]/70 px-3.5 font-mono text-sm font-bold uppercase tracking-widest tabular-nums text-white placeholder:text-white/40 focus:border-[#00D4FF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-white">
                          Relationship
                        </label>
                        <select
                          value={relationshipLabel}
                          onChange={(e) => setRelationshipLabel(e.target.value)}
                          aria-label="Relationship label"
                          className="min-h-[44px] w-full rounded-xl border border-white/20 bg-[#07152A]/85 px-3 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                        >
                          <option value="Spouse / Partner">Spouse / Partner</option>
                          <option value="Elderly Parent / Caregiver">Elderly Parent / Caregiver</option>
                          <option value="Solo Travel Buddy / Friend">Solo Travel Buddy / Friend</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Minor (<18) Locked Youth Account — NO OTP Required, Strictly Locked */}
              {(selectedRole === 'minor' || isMinorLocked) && (
                <div className="space-y-3.5 rounded-2xl border border-[#00D4FF]/30 bg-white/[0.07] p-4 backdrop-blur-md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#00D4FF]" />
                      <h3 className="font-display text-sm font-bold text-white">
                        Minor (&lt;18) Safety Lock — No OTP Required
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#00D4FF]/35 bg-[#00D4FF]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#00D4FF]">
                        <Lock className="h-3 w-3" />
                        isMinor: true
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                        isVerifiedAdult: false
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#F5F7FA]/80">
                    Your profile is strictly locked to <strong className="text-white">isMinor: true</strong> and <strong className="text-white">isVerifiedAdult: false</strong>. Minors cannot generate Trusted Link Codes and cannot link with other minors—you can only enter a Verified Adult&apos;s Trusted Link Code.
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-white">
                        Enter Trusted Link Code (From Verified Adult)
                      </label>
                      <input
                        type="text"
                        value={trustedLinkCodeInput}
                        onChange={(e) =>
                          setTrustedLinkCodeInput(e.target.value.toUpperCase().slice(0, 8))
                        }
                        placeholder="TRU-1234"
                        aria-label="Enter Trusted Link Code"
                        className="min-h-[44px] w-full rounded-xl border border-white/20 bg-[#07152A]/70 px-3.5 font-mono text-sm font-bold uppercase tracking-widest tabular-nums text-white placeholder:text-white/40 focus:border-[#00D4FF] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-white">
                        Your Name (Optional)
                      </label>
                      <input
                        type="text"
                        value={memberDisplayName}
                        onChange={(e) => setMemberDisplayName(e.target.value.slice(0, 40))}
                        placeholder="e.g., Aarav"
                        aria-label="Your Name"
                        className="min-h-[44px] w-full rounded-xl border border-white/20 bg-[#07152A]/70 px-3.5 text-sm text-white placeholder:text-white/40 focus:border-[#00D4FF] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#07152A]/60 px-3 py-2">
                    <span className="text-[11px] text-[#F5F7FA]/75">
                      Verified Adult Demo Trusted Link Code:{' '}
                      <strong className="font-mono tabular-nums text-[#00D4FF]">
                        {activeFamilyLinkCode || DEMO_TRUSTED_LINK_CODE}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTrustedLinkCodeInput(activeFamilyLinkCode || DEMO_TRUSTED_LINK_CODE);
                        setGateError(null);
                      }}
                      className="inline-flex min-h-[44px] touch-manipulation items-center rounded-lg px-3 text-xs font-semibold text-[#00D4FF] transition-all hover:bg-[#00D4FF]/15 active:scale-95"
                    >
                      Use Demo Code
                    </button>
                  </div>
                </div>
              )}

              {gateError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-100"
                >
                  {gateError}
                </div>
              )}

              {/* Mandatory Zero-GPS Governance Notice */}
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#00D4FF]/25 bg-[#07152A]/65 px-4 py-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4FF]" />
                <p className="text-xs leading-relaxed text-[#F5F7FA]/85">
                  {FAMILY_NO_GPS_NOTICE}
                </p>
              </div>
            </div>
          ) : (
            <div key="mission-step" className={`${stepTransitionClass} space-y-5`}>
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                  {VOYEXA_IDENTITY_TAGLINE}
                </p>
                <h2
                  id="voyexa-onboarding-title"
                  className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  What brings you to VOYEXA today?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#F5F7FA]/80">
                  Choose your travel mission so we can tailor your Home Dashboard. Saved securely offline and synced to your private account—switch anytime in Profile.
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label="Select your VOYEXA travel mission"
                className="grid gap-3 sm:grid-cols-2"
              >
                {MISSION_PERSONAS.map((persona) => {
                  const active = selectedPersona === persona.id;
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedPersona(persona.id)}
                      className={`voyexa-tap group flex min-h-[44px] touch-manipulation flex-col rounded-2xl border p-4 text-left backdrop-blur-md transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                        active
                          ? 'border-[#00D4FF] bg-[#00D4FF]/15 shadow-lg shadow-[#00D4FF]/15'
                          : 'border-white/15 bg-white/[0.06] hover:border-[#00D4FF]/50 hover:bg-white/[0.11]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            active
                              ? 'bg-[#00D4FF] text-[#0B1F3B] shadow-sm'
                              : 'border border-[#00D4FF]/30 bg-[#0B1F3B]/70 text-[#00D4FF]'
                          }`}
                        >
                          {renderPersonaIcon(persona.id, active)}
                        </div>
                        {active && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#00D4FF] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0B1F3B]">
                            <Check className="h-3 w-3" />
                            Selected
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 font-display text-sm font-bold text-white">
                        {persona.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-[#00D4FF]">
                        {persona.subtitle}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F5F7FA]/75">
                        {persona.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="relative flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#07152A]/60 px-5 py-4 backdrop-blur-md sm:px-7">
          {!isStandalonePicker ? (
            <div className="flex items-center gap-1" role="tablist" aria-label="Onboarding steps">
              {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
                const active = idx === stepIndex;
                const label =
                  idx < ONBOARDING_SLIDES.length
                    ? `Go to slide ${idx + 1}: ${ONBOARDING_SLIDES[idx].title}`
                    : idx === AGE_GATE_STEP_INDEX
                    ? 'Go to Trusted Circle Age Gate'
                    : 'Go to Mission Selection';
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={label}
                    onClick={() => handleTabSelect(idx)}
                    className="flex min-h-[44px] min-w-[26px] touch-manipulation items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF]"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-300 ease-out ${
                        active ? 'w-7 bg-[#00D4FF]' : 'w-2 bg-white/30 hover:bg-white/50'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#F5F7FA]/75">
              100% offline · Mutual consent required · Switch anytime in Profile
            </p>
          )}

          {/* Back + Next / Get Started */}
          <div className="flex items-center gap-2.5">
            {!isStandalonePicker && !isFirst && (
              <button
                type="button"
                onClick={() => {
                  setGateError(null);
                  goToStep(Math.max(0, stepIndex - 1));
                }}
                className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white transition-all duration-200 ease-out hover:bg-white/15 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#00D4FF] px-5 text-sm font-bold text-[#0B1F3B] shadow-lg shadow-[#00D4FF]/20 transition-all duration-200 ease-out hover:bg-[#33DFFF] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>
                {isMissionOnlyPicker
                  ? 'Save Mission'
                  : isAgeGateOnlyPicker
                  ? 'Save Trusted Circle'
                  : isMissionStep
                  ? 'Get Started'
                  : isAgeGateStep
                  ? 'Continue to Mission'
                  : stepIndex === ONBOARDING_SLIDES.length - 1
                  ? 'Trusted Circle Gate'
                  : 'Next'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
