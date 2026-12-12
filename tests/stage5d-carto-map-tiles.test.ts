import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildOsmTileTemplate,
  buildOsmTileUrl,
  CURATED_DISTRICT_LABELS,
  DISTRICT_LABEL_MIN_ZOOM,
  getVisibleDistrictLabels,
  OSM_ATTRIBUTION,
  OSM_STANDARD_TILE_TEMPLATE,
  OSM_TILE_URL_PATTERN,
  resolveEffectiveMapTheme,
  shouldShowDistrictLabels,
} from '../src/lib/mapLocalization';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Stage 5D-1: Free OpenStreetMap standard tiles require zero API keys, omit ?lang=, and resolve light/dark map themes', () => {
  assert.equal(
    OSM_STANDARD_TILE_TEMPLATE,
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
  );
  assert.equal(buildOsmTileTemplate(), OSM_STANDARD_TILE_TEMPLATE);
  assert.equal(OSM_ATTRIBUTION, '&copy; OpenStreetMap contributors');

  assert.equal(resolveEffectiveMapTheme('light', false), 'light');
  assert.equal(resolveEffectiveMapTheme('dark', false), 'dark');
  assert.equal(resolveEffectiveMapTheme('light', true), 'dark');

  const sampleTile = buildOsmTileUrl(12, 3592, 1621);
  assert.equal(sampleTile, 'https://tile.openstreetmap.org/12/3592/1621.png');
  assert.equal(OSM_TILE_URL_PATTERN.test(sampleTile), true);
});

test('Stage 5D-2: GlobalMapView, TripsView, index.css dark filter, and Workbox vite.config.ts wire OpenStreetMap tiles and offline caching', () => {
  const globalMapSrc = readSrc('src/components/GlobalMapView.tsx');
  assert.ok(globalMapSrc.includes('theme?: ThemeMode'));
  assert.ok(globalMapSrc.includes('resolveEffectiveMapTheme(theme, stealthMode)'));
  assert.ok(globalMapSrc.includes('L.tileLayer(OSM_STANDARD_TILE_TEMPLATE'));
  assert.ok(globalMapSrc.includes('attribution: OSM_ATTRIBUTION'));
  assert.ok(globalMapSrc.includes('buildOsmTileUrl('));
  assert.ok(globalMapSrc.includes('voyexa-map-dark'));
  assert.equal(globalMapSrc.includes('basemaps.cartocdn.com'), false);

  const tripsSrc = readSrc('src/components/TripsView.tsx');
  assert.ok(tripsSrc.includes('L.tileLayer(OSM_STANDARD_TILE_TEMPLATE'));
  assert.ok(tripsSrc.includes('attribution: OSM_ATTRIBUTION'));
  assert.ok(tripsSrc.includes('resolveEffectiveMapTheme(theme, stealthMode)'));
  assert.ok(tripsSrc.includes('voyexa-map-dark'));
  assert.equal(tripsSrc.includes('basemaps.cartocdn.com'), false);

  const cssSrc = readSrc('src/index.css');
  assert.ok(cssSrc.includes('.voyexa-map-dark .leaflet-tile-pane'));
  assert.ok(cssSrc.includes('invert(1) hue-rotate(180deg)'));

  const appSrc = readSrc('src/App.tsx');
  assert.ok(appSrc.includes('theme={state.theme}'));

  const viteSrc = readSrc('vite.config.ts');
  assert.ok(viteSrc.includes('tile\\.openstreetmap\\.org'));
  assert.equal(viteSrc.includes('basemaps\\.cartocdn\\.com'), false);
});

test('Stage 5D-3: Dynamic district labels remain hidden below zoom 14 and appear cleanly at zoom 14+ within viewport bounds', () => {
  assert.equal(DISTRICT_LABEL_MIN_ZOOM, 14);
  assert.ok(CURATED_DISTRICT_LABELS.length >= 25);

  // Hidden at global, regional, and city-level zooms (< 14)
  assert.equal(shouldShowDistrictLabels(2.5), false);
  assert.equal(shouldShowDistrictLabels(12), false);
  assert.equal(shouldShowDistrictLabels(13.9), false);
  assert.deepEqual(getVisibleDistrictLabels(2.5), []);
  assert.deepEqual(getVisibleDistrictLabels(13), []);

  // Visible at zoom 14+
  assert.equal(shouldShowDistrictLabels(14), true);
  assert.equal(shouldShowDistrictLabels(16), true);
  assert.equal(getVisibleDistrictLabels(14).length, CURATED_DISTRICT_LABELS.length);

  // Scoped cleanly to Kyoto viewport bounds at zoom 14
  const kyotoVisible = getVisibleDistrictLabels(14, {
    north: 35.03,
    south: 34.98,
    east: 135.80,
    west: 135.65,
  });
  const kyotoNames = kyotoVisible.map((l) => l.name);
  assert.ok(kyotoNames.includes('Gion'));
  assert.ok(kyotoNames.includes('Higashiyama'));
  assert.equal(kyotoNames.includes('Le Marais'), false);

  // Wired to Leaflet zoomend listener with non-interactive district markers in GlobalMapView
  const globalMapSrc = readSrc('src/components/GlobalMapView.tsx');
  assert.ok(globalMapSrc.includes('districtLabelLayerRef'));
  assert.ok(globalMapSrc.includes("map.on('zoomend'"));
  assert.ok(globalMapSrc.includes('shouldShowDistrictLabels(mapZoom)'));
  assert.ok(globalMapSrc.includes('getVisibleDistrictLabels(mapZoom'));
  assert.ok(globalMapSrc.includes('interactive: false'));
});
