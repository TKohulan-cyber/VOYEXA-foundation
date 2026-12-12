import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

describe('Stage 3H — Royal Premium UI/UX Overhaul', () => {
  it('replaces all animate-spin loading spinners across src/components with shimmering Skeleton Loaders', () => {
    const componentsDir = path.join(ROOT, 'src/components');
    const files = fs.readdirSync(componentsDir).filter((f) => f.endsWith('.tsx'));

    for (const file of files) {
      const content = fs.readFileSync(path.join(componentsDir, file), 'utf8');
      assert.ok(
        !content.includes('animate-spin'),
        `Found legacy animate-spin spinner in src/components/${file}; all spinners must be replaced by Skeleton Loaders`
      );
    }

    const skeletonSrc = fs.readFileSync(path.join(componentsDir, 'SkeletonLoader.tsx'), 'utf8');
    for (const loader of [
      'AiChatSkeleton',
      'PackingListSkeleton',
      'ItinerarySkeleton',
      'WeatherSkeleton',
      'FxRateSkeleton',
      'CloudSyncSkeleton',
    ]) {
      assert.ok(
        skeletonSrc.includes(`export const ${loader}`),
        `Expected ${loader} export in SkeletonLoader.tsx`
      );
    }

    // Verify each skeleton is actively wired into its target view
    assert.ok(
      fs.readFileSync(path.join(componentsDir, 'AiConciergeDrawer.tsx'), 'utf8').includes('<AiChatSkeleton')
    );
    assert.ok(
      fs.readFileSync(path.join(componentsDir, 'TripPackingPanel.tsx'), 'utf8').includes('<PackingListSkeleton')
    );
    assert.ok(
      fs.readFileSync(path.join(componentsDir, 'TripsView.tsx'), 'utf8').includes('<ItinerarySkeleton')
    );
    assert.ok(
      fs.readFileSync(path.join(componentsDir, 'TripsView.tsx'), 'utf8').includes('<FxRateSkeleton')
    );
    assert.ok(
      fs.readFileSync(path.join(componentsDir, 'QuickCurrencyWidget.tsx'), 'utf8').includes('<FxRateSkeleton')
    );
    assert.ok(
      fs.readFileSync(path.join(componentsDir, 'ExploreView.tsx'), 'utf8').includes('<WeatherSkeleton')
    );
    assert.ok(
      fs.readFileSync(path.join(componentsDir, 'ProfileBusinessView.tsx'), 'utf8').includes('<CloudSyncSkeleton')
    );
  });

  it('applies iOS-native frosted glassmorphism to TopNav, MobileBottomNav, AI FAB, and modal backdrops', () => {
    const topNav = fs.readFileSync(path.join(ROOT, 'src/components/TopNav.tsx'), 'utf8');
    assert.ok(topNav.includes('backdrop-blur-md'));
    assert.ok(topNav.includes('bg-white/80'));
    assert.ok(topNav.includes('dark:bg-[#0B1F3B]/80'));

    const mobileNav = fs.readFileSync(path.join(ROOT, 'src/components/MobileBottomNav.tsx'), 'utf8');
    assert.ok(mobileNav.includes('backdrop-blur-md'));
    assert.ok(mobileNav.includes('bg-white/80'));
    assert.ok(mobileNav.includes('dark:bg-[#0B1F3B]/80'));

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.ok(
      appSrc.includes('bg-[#0B1F3B]/85') && appSrc.includes('backdrop-blur-md'),
      'Expected frosted glassmorphic VOYEXA AI Floating Action Button in App.tsx'
    );

    const modalFiles = [
      'src/components/AiConciergeDrawer.tsx',
      'src/components/VibeQuizModal.tsx',
      'src/components/ExploreView.tsx',
      'src/components/TripsView.tsx',
      'src/components/TripJournalPanel.tsx',
      'src/components/HealthSafetyView.tsx',
    ];
    for (const relPath of modalFiles) {
      const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
      assert.ok(
        src.includes('backdrop-blur-md'),
        `${relPath} must use frosted backdrop-blur-md glassmorphism`
      );
    }
  });

  it('upgrades Active Trip and Your Travel Footprint into executive Navy-to-Midnight-Navy hero cards with soft royal card shadows', () => {
    const homeSrc = fs.readFileSync(path.join(ROOT, 'src/components/HomeView.tsx'), 'utf8');
    assert.ok(homeSrc.includes('voyexa-royal-hero-card'), 'Active Trip card must use voyexa-royal-hero-card');
    assert.ok(homeSrc.includes('Boarding Pass'), 'Active Trip card should feature executive boarding-pass treatment');
    assert.ok(homeSrc.includes('voyexa-royal-card'), 'HomeView cards must use voyexa-royal-card soft shadows');

    const statsSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/TravelStatsMemoriesSection.tsx'),
      'utf8'
    );
    assert.ok(
      statsSrc.includes('voyexa-royal-hero-card'),
      'Your Travel Footprint card must use voyexa-royal-hero-card Navy-to-Midnight-Navy gradient'
    );
    assert.ok(statsSrc.includes('voyexa-royal-card'), 'Latest Memory widget must use voyexa-royal-card');
  });

  it('enforces tactile active:scale-95 micro-interactions, spring-physics AI drawer, and prefers-reduced-motion accessibility', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
    assert.ok(css.includes('@keyframes voyexaShimmer'), 'Expected shimmering skeleton keyframe in index.css');
    assert.ok(css.includes('@keyframes voyexaDrawerSpringIn'), 'Expected spring-physics drawer keyframe in index.css');
    assert.ok(css.includes('.voyexa-royal-card'), 'Expected soft ambient shadow class in index.css');
    assert.ok(css.includes('.voyexa-royal-hero-card'), 'Expected Navy-to-Midnight-Navy hero card class in index.css');
    assert.ok(css.includes('transform: scale(0.95)'), 'Expected tactile scale-down active physics in index.css');

    // Ensure shimmer and active scale are disabled under prefers-reduced-motion: reduce
    const reduceIdx = css.indexOf('@media (prefers-reduced-motion: reduce)');
    assert.ok(reduceIdx > 0, 'Expected prefers-reduced-motion: reduce block');
    const reduceBlock = css.slice(reduceIdx);
    assert.ok(reduceBlock.includes('animation: none !important;'));
    assert.ok(reduceBlock.includes('transform: none !important;'));

    // Verify tactile active:scale-95 across primary controls
    for (const relPath of [
      'src/components/TopNav.tsx',
      'src/components/MobileBottomNav.tsx',
      'src/components/HomeView.tsx',
      'src/components/TripsView.tsx',
      'src/components/ProfileBusinessView.tsx',
      'src/components/AiConciergeDrawer.tsx',
      'src/App.tsx',
    ]) {
      const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
      assert.ok(
        src.includes('active:scale-95'),
        `Expected tactile active:scale-95 feedback in ${relPath}`
      );
    }
  });
});
