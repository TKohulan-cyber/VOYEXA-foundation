import { SupportedLanguage } from '../types/voyexa';

export const SUPPORTED_MAP_LANGUAGES: readonly SupportedLanguage[] = [
  'en',
  'es',
  'fr',
  'ja',
  'si',
  'ta',
] as const;

export type MapTileTheme = 'light' | 'dark';

/**
 * Free, zero-key OpenStreetMap standard raster tiles (DEC-17 $0.00 architecture).
 * Local place labels are rendered natively by OSM without any ?lang= parameter.
 */
export const OSM_STANDARD_TILE_TEMPLATE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION = '&copy; OpenStreetMap contributors';

/**
 * Matches standard OpenStreetMap raster tile URLs (without query parameters)
 * for Workbox offline caching.
 */
export const OSM_TILE_URL_PATTERN =
  /^https:\/\/([a-c]\.)?tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/i;

export function normalizeMapLanguage(language?: SupportedLanguage | string | null): SupportedLanguage {
  const normalized = (language ?? '').trim().toLowerCase() as SupportedLanguage;
  if (SUPPORTED_MAP_LANGUAGES.includes(normalized)) {
    return normalized;
  }
  return 'en';
}

export function resolveEffectiveMapTheme(
  theme?: 'light' | 'dark' | null,
  stealthMode?: boolean
): MapTileTheme {
  return theme === 'dark' || stealthMode ? 'dark' : 'light';
}

export function buildOsmTileTemplate(): string {
  return OSM_STANDARD_TILE_TEMPLATE;
}

export function buildOsmTileUrl(zoom: number, x: number, y: number): string {
  return `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
}

export const DISTRICT_LABEL_MIN_ZOOM = 14;

export interface MapDistrictLabel {
  id: string;
  destinationId: string;
  name: string;
  subtitle: string;
  latitude: number;
  longitude: number;
}

export interface MapViewportBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/**
 * Curated offline neighbourhood & district labels for the Global Map.
 * Strictly hidden below zoom level 14 to prevent clutter at global & regional views.
 */
export const CURATED_DISTRICT_LABELS: readonly MapDistrictLabel[] = [
  // Kyoto
  { id: 'dist-kyoto-gion', destinationId: 'kyoto', name: 'Gion', subtitle: 'Historic Teahouse District', latitude: 35.0037, longitude: 135.7756 },
  { id: 'dist-kyoto-higashiyama', destinationId: 'kyoto', name: 'Higashiyama', subtitle: 'Temple Lanes & Pagodas', latitude: 34.9982, longitude: 135.7810 },
  { id: 'dist-kyoto-nakagyo', destinationId: 'kyoto', name: 'Nakagyo Ward', subtitle: 'Nishiki Market & Crafts', latitude: 35.0112, longitude: 135.7625 },
  { id: 'dist-kyoto-arashiyama', destinationId: 'kyoto', name: 'Arashiyama', subtitle: 'Bamboo Grove & River', latitude: 35.0155, longitude: 135.6762 },
  // Paris
  { id: 'dist-paris-marais', destinationId: 'paris', name: 'Le Marais', subtitle: 'Galleries & Courtyards', latitude: 48.8575, longitude: 2.3584 },
  { id: 'dist-paris-saint-germain', destinationId: 'paris', name: 'Saint-Germain-des-Prés', subtitle: 'Literary Cafés & Art', latitude: 48.8540, longitude: 2.3335 },
  { id: 'dist-paris-montmartre', destinationId: 'paris', name: 'Montmartre', subtitle: 'Hilltop Studios & Views', latitude: 48.8867, longitude: 2.3431 },
  // Santorini
  { id: 'dist-santorini-oia', destinationId: 'santorini', name: 'Oia', subtitle: 'Caldera Rim & Sunsets', latitude: 36.4618, longitude: 25.3753 },
  { id: 'dist-santorini-imerovigli', destinationId: 'santorini', name: 'Imerovigli', subtitle: 'Quiet Cliffside Suites', latitude: 36.4326, longitude: 25.4234 },
  { id: 'dist-santorini-fira', destinationId: 'santorini', name: 'Fira', subtitle: 'Capital Promenade', latitude: 36.4166, longitude: 25.4324 },
  { id: 'dist-santorini-pyrgos', destinationId: 'santorini', name: 'Pyrgos Kallistis', subtitle: 'Medieval Hilltop Village', latitude: 36.3832, longitude: 25.4487 },
  // Lisbon
  { id: 'dist-lisbon-alfama', destinationId: 'lisbon', name: 'Alfama', subtitle: 'Fado Lanes & Miradouros', latitude: 38.7117, longitude: -9.1303 },
  { id: 'dist-lisbon-chiado', destinationId: 'lisbon', name: 'Chiado', subtitle: 'Bookshops & Tasting Tables', latitude: 38.7107, longitude: -9.1422 },
  { id: 'dist-lisbon-baixa', destinationId: 'lisbon', name: 'Baixa Pombalina', subtitle: 'Riverfront Plazas', latitude: 38.7096, longitude: -9.1370 },
  // Cusco
  { id: 'dist-cusco-san-blas', destinationId: 'cusco', name: 'San Blas', subtitle: 'Artisan Workshops', latitude: -13.5142, longitude: -71.9746 },
  { id: 'dist-cusco-plaza-armas', destinationId: 'cusco', name: 'Historic Center', subtitle: 'Plaza de Armas & Stonework', latitude: -13.5167, longitude: -71.9788 },
  { id: 'dist-cusco-san-pedro', destinationId: 'cusco', name: 'San Pedro', subtitle: 'Highland Market Quarter', latitude: -13.5210, longitude: -71.9838 },
  // Bali
  { id: 'dist-bali-ubud-center', destinationId: 'bali', name: 'Ubud Center', subtitle: 'Palace & Artisan Markets', latitude: -8.5069, longitude: 115.2625 },
  { id: 'dist-bali-campuhan', destinationId: 'bali', name: 'Campuhan Ridge', subtitle: 'Valley Sanctuary Trails', latitude: -8.5030, longitude: 115.2546 },
  { id: 'dist-bali-tegallalang', destinationId: 'bali', name: 'Tegallalang', subtitle: 'Subak Rice Terraces', latitude: -8.4312, longitude: 115.2793 },
  // Ella
  { id: 'dist-ella-town', destinationId: 'ella', name: 'Ella Town', subtitle: 'Highland Station & Cafés', latitude: 6.8667, longitude: 81.0466 },
  { id: 'dist-ella-nine-arches', destinationId: 'ella', name: 'Demodara Valley', subtitle: 'Nine Arches & Tea Hills', latitude: 6.8768, longitude: 81.0608 },
  // Maldives
  { id: 'dist-maldives-male', destinationId: 'maldives', name: 'Malé Historic Quarter', subtitle: 'Harbour & Coral Mosques', latitude: 4.1755, longitude: 73.5093 },
  { id: 'dist-maldives-hulhumale', destinationId: 'maldives', name: 'Hulhumalé Lagoon', subtitle: 'Beachfront Promenade', latitude: 4.2117, longitude: 73.5401 },
  // Cape Town
  { id: 'dist-capetown-bokaap', destinationId: 'cape-town', name: 'Bo-Kaap', subtitle: 'Heritage Cape Malay Quarter', latitude: -33.9212, longitude: 18.4146 },
  { id: 'dist-capetown-waterfront', destinationId: 'cape-town', name: 'V&A Waterfront', subtitle: 'Harbour & Design District', latitude: -33.9036, longitude: 18.4205 },
  { id: 'dist-capetown-constantia', destinationId: 'cape-town', name: 'Constantia Valley', subtitle: 'Historic Wine Estates', latitude: -34.0265, longitude: 18.4250 },
  // Singapore
  { id: 'dist-singapore-marina-bay', destinationId: 'singapore', name: 'Marina Bay', subtitle: 'Waterfront Gardens & Skyline', latitude: 1.2834, longitude: 103.8607 },
  { id: 'dist-singapore-chinatown', destinationId: 'singapore', name: 'Chinatown & Maxwell', subtitle: 'Shophouses & Hawker Stalls', latitude: 1.2804, longitude: 103.8448 },
  { id: 'dist-singapore-tiong-bahru', destinationId: 'singapore', name: 'Tiong Bahru', subtitle: 'Art Deco Cafés & Indie Shops', latitude: 1.2856, longitude: 103.8323 },
  // Reykjavik
  { id: 'dist-reykjavik-101', destinationId: 'reykjavik', name: '101 Old Harbour', subtitle: 'Maritime Galleries & Cafés', latitude: 64.1504, longitude: -21.9426 },
  { id: 'dist-reykjavik-skolavordustigur', destinationId: 'reykjavik', name: 'Skólavörðustígur', subtitle: 'Rainbow Street & Hallgrímskirkja', latitude: 64.1444, longitude: -21.9293 },
  // Queenstown
  { id: 'dist-queenstown-lakefront', destinationId: 'queenstown', name: 'Lakefront Central', subtitle: 'Lake Whakatipu Promenade', latitude: -45.0322, longitude: 168.6615 },
  { id: 'dist-queenstown-gardens', destinationId: 'queenstown', name: 'Queenstown Peninsula', subtitle: 'Botanical Gardens & Trails', latitude: -45.0365, longitude: 168.6658 },
];

export function shouldShowDistrictLabels(zoom: number): boolean {
  return Number.isFinite(zoom) && zoom >= DISTRICT_LABEL_MIN_ZOOM;
}

export function getVisibleDistrictLabels(
  zoom: number,
  bounds?: MapViewportBounds | null
): MapDistrictLabel[] {
  if (!shouldShowDistrictLabels(zoom)) {
    return [];
  }
  if (!bounds) {
    return [...CURATED_DISTRICT_LABELS];
  }
  return CURATED_DISTRICT_LABELS.filter(
    (label) =>
      label.latitude >= bounds.south &&
      label.latitude <= bounds.north &&
      label.longitude >= bounds.west &&
      label.longitude <= bounds.east
  );
}
