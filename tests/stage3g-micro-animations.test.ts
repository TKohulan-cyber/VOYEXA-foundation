import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

describe('Stage 3G — Premium Micro-Animations, Accessibility & UI Polish', () => {
  it('wraps all custom micro-animations strictly inside prefers-reduced-motion: no-preference and disables them under reduce', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');

    const noPrefIdx = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    const reduceIdx = css.indexOf('@media (prefers-reduced-motion: reduce)');
    assert.ok(noPrefIdx > 0, 'Expected @media (prefers-reduced-motion: no-preference) guard in src/index.css');
    assert.ok(reduceIdx > noPrefIdx, 'Expected @media (prefers-reduced-motion: reduce) fallback after no-preference block');

    const noPrefBlock = css.slice(noPrefIdx, reduceIdx);
    const expectedClasses = [
      '.voyexa-page-enter',
      '.voyexa-modal-backdrop',
      '.voyexa-modal-panel',
      '.voyexa-drawer-panel',
      '.voyexa-pop',
      '.voyexa-check-box',
      '.voyexa-check-stroke',
      '.voyexa-tap',
    ];
    for (const cls of expectedClasses) {
      assert.ok(
        noPrefBlock.includes(cls),
        `Animation class ${cls} must be defined inside @media (prefers-reduced-motion: no-preference)`
      );
    }

    const reduceBlock = css.slice(reduceIdx);
    assert.ok(reduceBlock.includes('animation: none !important;'));
    assert.ok(reduceBlock.includes('transition-duration: 0.01ms !important;'));
  });

  it('applies subtle fade-in and slide-up tab transitions on main navigation view switches', () => {
    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.ok(
      appSource.includes('<div key={activeSection} className="voyexa-page-enter">'),
      'Expected keyed voyexa-page-enter wrapper around activeSection views in App.tsx'
    );

    const mobileNavSource = fs.readFileSync(
      path.join(ROOT, 'src/components/MobileBottomNav.tsx'),
      'utf8'
    );
    assert.ok(mobileNavSource.includes('voyexa-tap'));
    assert.ok(mobileNavSource.includes('min-h-[44px]'));
    assert.ok(mobileNavSource.includes('min-w-[44px]'));
  });

  it('applies backdrop blur and scale-up entry animations across all modals and drawers', () => {
    const modalFiles = [
      'src/components/VibeQuizModal.tsx',
      'src/components/ExploreView.tsx',
      'src/components/TripsView.tsx',
      'src/components/TripJournalPanel.tsx',
      'src/components/HealthSafetyView.tsx',
    ];
    for (const relPath of modalFiles) {
      const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
      assert.ok(
        src.includes('voyexa-modal-backdrop') && /backdrop-blur-(sm|md)/.test(src),
        `${relPath} modals must use voyexa-modal-backdrop and frosted backdrop-blur`
      );
      assert.ok(
        src.includes('voyexa-modal-panel'),
        `${relPath} modals must use voyexa-modal-panel scale-up animation`
      );
    }

    const drawerSource = fs.readFileSync(
      path.join(ROOT, 'src/components/AiConciergeDrawer.tsx'),
      'utf8'
    );
    assert.ok(drawerSource.includes('voyexa-modal-backdrop'));
    assert.ok(/backdrop-blur-(sm|md)/.test(drawerSource));
    assert.ok(drawerSource.includes('voyexa-drawer-panel'));
  });

  it('provides pop feedback on Save/Bookmark & Heart/Like buttons and checkmark stroke animation in AI Packing List', () => {
    const exploreSource = fs.readFileSync(path.join(ROOT, 'src/components/ExploreView.tsx'), 'utf8');
    assert.ok(exploreSource.includes('voyexa-pop'));

    const mapSource = fs.readFileSync(path.join(ROOT, 'src/components/GlobalMapView.tsx'), 'utf8');
    assert.ok(mapSource.includes('voyexa-pop'));

    const communitySource = fs.readFileSync(
      path.join(ROOT, 'src/components/CommunityView.tsx'),
      'utf8'
    );
    assert.ok(communitySource.includes('voyexa-pop'));

    const packingSource = fs.readFileSync(
      path.join(ROOT, 'src/components/TripPackingPanel.tsx'),
      'utf8'
    );
    assert.ok(packingSource.includes('voyexa-check-box'));
    assert.ok(packingSource.includes('voyexa-check-stroke'));
  });
});
