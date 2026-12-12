import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS, FALLBACK_OFFLINE_FX } from '../src/data/catalog';
import { convertCurrencyAmount, formatCurrencyAmount } from '../src/lib/fx';
import { buildSignedOutCleanState, createDefaultState } from '../src/lib/storage';
import { matchDestinationsByVibe, VIBE_QUIZ_QUESTIONS } from '../src/lib/vibeQuiz';

const ROOT = process.cwd();

describe('VOYEXA Local Feature Expansion — Dark Mode, Vibe Quiz & Home Currency Widget', () => {
  it('configures Tailwind v4 @custom-variant dark, zero-FOUC boot script, and Top Bar + Profile dark mode toggles', () => {
    const indexCss = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const topNav = fs.readFileSync(path.join(ROOT, 'src/components/TopNav.tsx'), 'utf8');
    const profileView = fs.readFileSync(
      path.join(ROOT, 'src/components/ProfileBusinessView.tsx'),
      'utf8'
    );

    assert.ok(
      indexCss.includes('@custom-variant dark (&:where(.dark, .dark *));'),
      'src/index.css must declare Tailwind v4 @custom-variant dark'
    );
    assert.ok(
      indexCss.includes('html.dark') &&
        indexCss.includes('background-color: #0B1F3B') &&
        indexCss.includes('color: #F5F7FA'),
      'src/index.css must pair VOYEXA Navy #0B1F3B canvas and #F5F7FA text in dark mode'
    );
    assert.ok(
      !/\.dark\s+\.bg-white[\s\S]*!important/.test(indexCss),
      'src/index.css must not use brittle !important global inversion hacks'
    );
    assert.ok(
      indexHtml.includes("localStorage.getItem('voyexa_theme') === 'dark'"),
      'index.html must pre-apply persisted dark theme before paint'
    );
    assert.ok(
      topNav.includes('onToggleTheme') && topNav.includes('min-h-[44px] min-w-[44px]'),
      'TopNav must provide a >=44px desktop Dark Mode toggle'
    );
    assert.ok(
      profileView.includes('onToggleTheme') && profileView.includes('Interface Appearance'),
      'ProfileBusinessView must provide a Dark Mode toggle in the Profile menu'
    );

    // Theme preference is a non-personal device setting and survives Sign Out cleanly
    const state = createDefaultState();
    state.theme = 'dark';
    const cleaned = buildSignedOutCleanState(state);
    assert.equal(cleaned.theme, 'dark');
  });

  it('matches 1-2 curated editorial destinations offline across all 3 Find Your Vibe questions', () => {
    assert.equal(DESTINATIONS.length, 12, 'Editorial catalog must retain all 12 destinations');
    assert.equal(VIBE_QUIZ_QUESTIONS.length, 3, 'Vibe quiz must ask exactly 3 questions');

    const mountainAdventure = matchDestinationsByVibe(DESTINATIONS, {
      landscape: 'mountains',
      style: 'adventure',
      budget: 'budget',
    });
    assert.ok(mountainAdventure.length >= 1 && mountainAdventure.length <= 2);
    const mountainIds = mountainAdventure.map((r) => r.destination.id);
    assert.ok(
      mountainIds.includes('ella') || mountainIds.includes('cusco'),
      `Expected highland budget adventure match (ella/cusco), got ${mountainIds.join(', ')}`
    );

    const luxuryBeach = matchDestinationsByVibe(DESTINATIONS, {
      landscape: 'beaches',
      style: 'relaxed',
      budget: 'luxury',
    });
    assert.ok(luxuryBeach.length >= 1 && luxuryBeach.length <= 2);
    const beachIds = luxuryBeach.map((r) => r.destination.id);
    assert.ok(
      beachIds.includes('maldives') || beachIds.includes('santorini'),
      `Expected luxury beach match (maldives/santorini), got ${beachIds.join(', ')}`
    );

    const culturalCity = matchDestinationsByVibe(DESTINATIONS, {
      landscape: 'cities',
      style: 'culture',
      budget: 'moderate',
    });
    assert.ok(culturalCity.length >= 1 && culturalCity.length <= 2);
    assert.ok(culturalCity[0].matchSummary.length > 0);

    const exploreSrc = fs.readFileSync(path.join(ROOT, 'src/components/ExploreView.tsx'), 'utf8');
    const modalSrc = fs.readFileSync(path.join(ROOT, 'src/components/VibeQuizModal.tsx'), 'utf8');
    assert.ok(exploreSrc.includes('Find Your Vibe') && exploreSrc.includes('VibeQuizModal'));
    assert.ok(modalSrc.includes('DestinationVisual') && modalSrc.includes('min-h-[44px]'));
  });

  it('converts currencies accurately offline and renders JetBrains Mono tabular-nums widget on Home', () => {
    const same = convertCurrencyAmount(250, 'USD', 'USD', FALLBACK_OFFLINE_FX);
    assert.equal(same.converted, 250);
    assert.equal(same.unitRate, 1);

    const usdToJpy = convertCurrencyAmount(100, 'USD', 'JPY', FALLBACK_OFFLINE_FX);
    assert.equal(usdToJpy.converted, 15200);
    assert.equal(usdToJpy.unitRate, 152);

    const eurToUsd = convertCurrencyAmount(92, 'EUR', 'USD', FALLBACK_OFFLINE_FX);
    assert.ok(Math.abs(eurToUsd.converted - 100) < 0.01);

    const negativeGuard = convertCurrencyAmount(-50, 'USD', 'EUR', FALLBACK_OFFLINE_FX);
    assert.equal(negativeGuard.converted, 0);

    assert.equal(formatCurrencyAmount(15200.4, 'JPY'), '15,200');
    assert.equal(formatCurrencyAmount(92.5, 'EUR'), '92.50');

    const widgetSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/QuickCurrencyWidget.tsx'),
      'utf8'
    );
    const homeSrc = fs.readFileSync(path.join(ROOT, 'src/components/HomeView.tsx'), 'utf8');
    assert.ok(
      widgetSrc.includes('font-mono') && widgetSrc.includes('tabular-nums'),
      'QuickCurrencyWidget must format numbers with JetBrains Mono tabular-nums'
    );
    assert.ok(
      widgetSrc.includes('min-h-[44px]') && homeSrc.includes('QuickCurrencyWidget'),
      'HomeView must render QuickCurrencyWidget with >=44px touch targets'
    );
  });
});
