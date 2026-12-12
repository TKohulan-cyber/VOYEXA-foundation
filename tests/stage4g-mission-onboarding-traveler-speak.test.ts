import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_MISSION_PERSONA,
  getMissionPersona,
  MISSION_PERSONA_IDS,
  MISSION_PERSONAS,
  normalizeMissionPersona,
  VOYEXA_IDENTITY_SUBTITLE,
  VOYEXA_IDENTITY_TAGLINE,
} from '../src/lib/missionPersonas';
import { buildSignedOutCleanState, createDefaultState } from '../src/lib/storage';

const ROOT = process.cwd();

describe('Stage 4G — Mission-Based Onboarding, Traveler Speak Copy & VOYEXA Identity Footer', () => {
  it('defines all 6 travel mission personas with tailored 3-card highlights and safe normalization', () => {
    assert.equal(MISSION_PERSONAS.length, 6);
    assert.deepEqual(
      MISSION_PERSONAS.map((p) => p.title),
      [
        'The Vacationer',
        'The Adventurer',
        'The Digital Nomad',
        'The Researcher',
        'The Local Explorer',
        'The Crisis Traveler',
      ]
    );

    const byId = Object.fromEntries(MISSION_PERSONAS.map((p) => [p.id, p]));
    assert.deepEqual(
      byId.vacationer.highlights.map((h) => h.id),
      ['vibe_quiz', 'currency_converter', 'community']
    );
    assert.deepEqual(
      byId.adventurer.highlights.map((h) => h.id),
      ['offline_toolkit', 'emergency_hub', 'weather_alerts']
    );
    assert.deepEqual(
      byId.digital_nomad.highlights.map((h) => h.id),
      ['budget_fx', 'vault', 'wifi_spots']
    );
    assert.deepEqual(
      byId.researcher.highlights.map((h) => h.id),
      ['heritage_layer', 'travel_journal', 'historical_map']
    );
    assert.deepEqual(
      byId.local_explorer.highlights.map((h) => h.id),
      ['hidden_gems', 'transit', 'community']
    );
    assert.deepEqual(
      byId.crisis_traveler.highlights.map((h) => h.id),
      ['healthcare_free', 'emergency_sos', 'safety_check_in']
    );

    // Normalization rejects untrusted input and falls back safely
    assert.equal(normalizeMissionPersona('researcher'), 'researcher');
    assert.equal(normalizeMissionPersona('crisis_traveler'), 'crisis_traveler');
    assert.equal(normalizeMissionPersona('unknown_persona'), undefined);
    assert.equal(normalizeMissionPersona(null), undefined);
    assert.equal(getMissionPersona(undefined).id, DEFAULT_MISSION_PERSONA);

    // Default IndexedDB state and sign-out preservation
    const defaults = createDefaultState();
    assert.equal(defaults.profile.missionPersona, DEFAULT_MISSION_PERSONA);
    const signedOut = buildSignedOutCleanState({
      profile: { ...defaults.profile, missionPersona: 'researcher' },
      hasCompletedOnboarding: true,
    });
    assert.equal(signedOut.profile.missionPersona, 'researcher');
  });

  it('implements the 4 Traveler Speak onboarding slides + 6-card Mission Selection flow and Change Mission in Profile', () => {
    const onboardingSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/OnboardingModal.tsx'),
      'utf8'
    );
    assert.ok(onboardingSrc.includes('One World. One Platform. Endless Possibilities.'));
    assert.ok(onboardingSrc.includes('Your mission is unique. Our AI adapts to you.'));
    assert.ok(onboardingSrc.includes('A community safe for you and your family.'));
    assert.ok(onboardingSrc.includes('$0.00 core care. Always.'));
    assert.ok(onboardingSrc.includes('What brings you to VOYEXA today?'));
    assert.ok(onboardingSrc.includes('MISSION_PERSONAS'));
    assert.ok(onboardingSrc.includes('min-h-[44px]'));
    assert.ok(onboardingSrc.includes('active:scale-95'));
    assert.ok(!onboardingSrc.includes('animate-spin'));
    assert.ok(!onboardingSrc.includes('border-l-4'));
    assert.ok(!onboardingSrc.includes('window.open('));

    const profileSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/ProfileBusinessView.tsx'),
      'utf8'
    );
    assert.ok(profileSrc.includes('Change Mission'));
    assert.ok(profileSrc.includes('VoyexaIdentityFooter'));
    assert.ok(profileSrc.includes('onChangeMission'));
  });

  it('dynamically personalizes Home Dashboard, includes honest Digital Nomad Wi-Fi Spots placeholder, Traveler Speak copy, and VOYEXA Identity Footer', () => {
    const spotlightSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/MissionDashboardSpotlight.tsx'),
      'utf8'
    );
    assert.ok(spotlightSrc.includes('Wi-Fi Spots Directory'));
    assert.ok(spotlightSrc.includes('Offline Placeholder'));
    assert.ok(spotlightSrc.includes('Zero fabricated live speeds'));
    assert.ok(spotlightSrc.includes('Change Mission'));
    assert.ok(spotlightSrc.includes('min-h-[44px]'));
    assert.ok(spotlightSrc.includes('active:scale-95'));
    assert.ok(!spotlightSrc.includes('animate-spin'));
    assert.ok(!spotlightSrc.includes('border-l-4'));

    const homeSrc = fs.readFileSync(path.join(ROOT, 'src/components/HomeView.tsx'), 'utf8');
    assert.ok(homeSrc.includes('<MissionDashboardSpotlight'));
    assert.ok(homeSrc.includes('A travel community safe for families'));

    const healthSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/HealthSafetyView.tsx'),
      'utf8'
    );
    assert.ok(healthSrc.includes('Travel safe, with $0.00 core care.'));

    const govSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/GovernanceModerationPanel.tsx'),
      'utf8'
    );
    assert.ok(govSrc.includes('A travel community safe for families') || govSrc.includes('a travel community safe for families'));

    const footerSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/VoyexaIdentityFooter.tsx'),
      'utf8'
    );
    assert.equal(VOYEXA_IDENTITY_TAGLINE, 'The Intelligent Workspace for Human Mobility.');
    assert.equal(
      VOYEXA_IDENTITY_SUBTITLE,
      'Built for every mission—from a weekend getaway to a mountain expedition to a remote research trip.'
    );
    assert.ok(footerSrc.includes('VOYEXA_IDENTITY_TAGLINE'));
    assert.ok(footerSrc.includes('VOYEXA_IDENTITY_SUBTITLE'));
    assert.ok(footerSrc.includes('min-h-[44px]'));
    assert.ok(footerSrc.includes('active:scale-95'));
    assert.ok(!footerSrc.includes('window.open('));
  });

  it('synchronizes missionPersona enum across firebase-blueprint.json, firestore.rules, and firestoreSync.ts', () => {
    const blueprint = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8')
    );
    const personaSchema = blueprint.entities.UserPrivateProfile.properties.missionPersona;
    assert.ok(personaSchema, 'UserPrivateProfile must define missionPersona in firebase-blueprint.json');
    assert.deepEqual(personaSchema.enum, [...MISSION_PERSONA_IDS]);

    const rulesSrc = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
    assert.ok(rulesSrc.includes("'missionPersona'"));
    assert.ok(
      rulesSrc.includes(
        "data.missionPersona in ['vacationer', 'adventurer', 'digital_nomad', 'researcher', 'local_explorer', 'crisis_traveler']"
      )
    );

    const syncSrc = fs.readFileSync(path.join(ROOT, 'src/lib/firestoreSync.ts'), 'utf8');
    assert.ok(syncSrc.includes('normalizeMissionPersona'));
    assert.ok(syncSrc.includes('basePrivatePayload.missionPersona = safeMissionPersona'));
  });
});
