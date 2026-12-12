import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildOsmTileTemplate,
  buildOsmTileUrl,
  normalizeMapLanguage,
  OSM_ATTRIBUTION,
  OSM_STANDARD_TILE_TEMPLATE,
  OSM_TILE_URL_PATTERN,
  SUPPORTED_MAP_LANGUAGES,
} from '../src/lib/mapLocalization';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Stage 5C-1: Standard zero-key OpenStreetMap tile helpers emit clean queryless URLs and supported languages normalize safely', () => {
  assert.deepEqual([...SUPPORTED_MAP_LANGUAGES], ['en', 'es', 'fr', 'ja', 'si', 'ta']);
  assert.equal(OSM_STANDARD_TILE_TEMPLATE, 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
  assert.equal(buildOsmTileTemplate(), 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
  assert.equal(OSM_ATTRIBUTION, '&copy; OpenStreetMap contributors');

  for (const lang of SUPPORTED_MAP_LANGUAGES) {
    assert.equal(normalizeMapLanguage(lang), lang);
  }
  assert.equal(normalizeMapLanguage(undefined), 'en');
  assert.equal(normalizeMapLanguage('invalid-code'), 'en');

  const tileUrl = buildOsmTileUrl(12, 3592, 1621);
  assert.equal(tileUrl, 'https://tile.openstreetmap.org/12/3592/1621.png');
  assert.equal(tileUrl.includes('?lang='), false);
  assert.equal(OSM_TILE_URL_PATTERN.test(tileUrl), true);
  assert.equal(
    OSM_TILE_URL_PATTERN.test('https://a.tile.openstreetmap.org/12/3592/1621.png'),
    true
  );
  assert.equal(
    OSM_TILE_URL_PATTERN.test('https://a.basemaps.cartocdn.com/rastertiles/voyager/12/3592/1621.png'),
    false
  );
});

test('Stage 5C-2: GlobalMapView, TripsView, App, and Workbox vite.config.ts wire zero-key OpenStreetMap tiles without ?lang= or CARTO', () => {
  const globalMapSrc = readSrc('src/components/GlobalMapView.tsx');
  assert.ok(globalMapSrc.includes('OSM_STANDARD_TILE_TEMPLATE'));
  assert.ok(globalMapSrc.includes('attribution: OSM_ATTRIBUTION'));
  assert.ok(globalMapSrc.includes('buildOsmTileUrl('));
  assert.equal(globalMapSrc.includes('basemaps.cartocdn.com'), false);
  assert.equal(globalMapSrc.includes('?lang='), false);

  const appSrc = readSrc('src/App.tsx');
  assert.ok(appSrc.includes('preferredLanguage={state.profile.preferredLanguage}'));

  const tripsSrc = readSrc('src/components/TripsView.tsx');
  assert.ok(tripsSrc.includes('OSM_STANDARD_TILE_TEMPLATE'));
  assert.ok(tripsSrc.includes('attribution: OSM_ATTRIBUTION'));
  assert.equal(tripsSrc.includes('basemaps.cartocdn.com'), false);
  assert.equal(tripsSrc.includes('?lang='), false);

  const viteSrc = readSrc('vite.config.ts');
  assert.ok(viteSrc.includes('voyexa-osm-tiles'));
  assert.ok(viteSrc.includes('tile\\.openstreetmap\\.org'));
  assert.equal(viteSrc.includes('basemaps\\.cartocdn\\.com'), false);
});

test('Stage 5C-3: Offline Maps onboarding tooltip educates new users on saving map sectors with Royal UI hygiene', () => {
  const tooltipSrc = readSrc('src/components/OfflineMapsTooltip.tsx');
  const globalMapSrc = readSrc('src/components/GlobalMapView.tsx');

  assert.ok(tooltipSrc.includes('voyexa_offline_maps_tooltip_dismissed'));
  assert.ok(tooltipSrc.includes('Offline Maps'));
  assert.ok(tooltipSrc.includes('Save Area for Offline'));
  assert.ok(tooltipSrc.includes('min-h-[44px]'));
  assert.ok(tooltipSrc.includes('active:scale-95'));
  assert.ok(tooltipSrc.includes('tabular-nums'));
  assert.equal(tooltipSrc.includes('animate-spin'), false);
  assert.equal(tooltipSrc.includes('border-l-4'), false);
  assert.equal(tooltipSrc.includes('window.open'), false);
  assert.equal(tooltipSrc.includes('dangerouslySetInnerHTML'), false);

  assert.ok(globalMapSrc.includes('OfflineMapsTooltip'));
  assert.ok(globalMapSrc.includes('hasDismissedOfflineMapsTooltip'));
  assert.ok(globalMapSrc.includes('How Offline Maps work'));
});
