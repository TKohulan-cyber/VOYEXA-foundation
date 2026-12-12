import { NomadCheckInRecord, NomadSpot } from '../types/voyexa';

export const NOMAD_CHECKIN_OFFLINE_LABEL = 'Crowdsourced (Offline)' as const;
export const NOMAD_HUB_STORAGE_KEY = 'voyexa_nomad_checkins_v1';

/**
 * Curated offline sample Nomad Spots (3 per destination across all 12 destinations = 36 spaces).
 * Includes co-working spaces, quiet cafés, and libraries with power outlet indicators.
 * All check-ins are stored strictly locally/offline and labeled "Crowdsourced (Offline)".
 */
export const NOMAD_SPOTS: NomadSpot[] = [
  // 1. Kyoto, Japan (35.0116, 135.7681)
  {
    id: 'nomad-kyoto-kamo-loft',
    destinationId: 'kyoto',
    name: 'Kamo River Study Loft',
    spotType: 'Co-working Space',
    address: 'Nakagyo Ward, Kiyamachi-dori, Kyoto',
    latitude: 35.0148,
    longitude: 135.7709,
    wifiRating: 4.9,
    wifiLabel: '4.9★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Day-pass desk rows overlooking the Kamo River with dedicated booth seating and reliable fiber.',
  },
  {
    id: 'nomad-kyoto-karasuma-roast',
    destinationId: 'kyoto',
    name: 'Karasuma Quiet Brew Café',
    spotType: 'Quiet Cafe',
    address: 'Shijo-Karasuma Arcade, Kyoto',
    latitude: 35.0042,
    longitude: 135.7595,
    wifiRating: 4.6,
    wifiLabel: '4.6★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Limited',
    description: 'Laptop-friendly counter seats along the window with pour-over coffee and mid-day calm.',
  },
  {
    id: 'nomad-kyoto-prefectural-lib',
    destinationId: 'kyoto',
    name: 'Okazaki Public Reading Hall',
    spotType: 'Library',
    address: 'Okazaki Park Cultural Quarter, Kyoto',
    latitude: 35.0139,
    longitude: 135.7834,
    wifiRating: 4.7,
    wifiLabel: '4.7★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Silent sunlit reading tables with personal desk lamps and accessible power strips.',
  },

  // 2. Ella, Sri Lanka (6.8667, 81.0466)
  {
    id: 'nomad-ella-ridge-desk',
    destinationId: 'ella',
    name: 'Highland Tea Ridge Co-Work',
    spotType: 'Co-working Space',
    address: 'Wellawaya Road Terrace, Ella',
    latitude: 6.8691,
    longitude: 81.0492,
    wifiRating: 4.7,
    wifiLabel: '4.7★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Open-veranda work tables with backup battery inverters and clear valley views.',
  },
  {
    id: 'nomad-ella-station-cafe',
    destinationId: 'ella',
    name: 'Nine Arches Roast & Work',
    spotType: 'Quiet Cafe',
    address: 'Passara Lane, Ella Town',
    latitude: 6.8722,
    longitude: 81.0531,
    wifiRating: 4.4,
    wifiLabel: '4.4★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Limited',
    description: 'Calm morning espresso veranda favored by remote writers and solo travellers.',
  },
  {
    id: 'nomad-ella-community-lib',
    destinationId: 'ella',
    name: 'Ella Hill Country Reading Room',
    spotType: 'Library',
    address: 'Station Approach Road, Ella',
    latitude: 6.8648,
    longitude: 81.0439,
    wifiRating: 4.2,
    wifiLabel: '4.2★ Steady Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Limited',
    description: 'Shaded timber study nook with quiet reading benches near the hill station.',
  },

  // 3. Santorini, Greece (36.3932, 25.4615)
  {
    id: 'nomad-santorini-fira-hub',
    destinationId: 'santorini',
    name: 'Caldera Desk Collective',
    spotType: 'Co-working Space',
    address: '25is Martiou Avenue, Fira, Santorini',
    latitude: 36.4168,
    longitude: 25.4324,
    wifiRating: 4.8,
    wifiLabel: '4.8★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Air-conditioned vaulted work studio with call booths and high-upload fiber.',
  },
  {
    id: 'nomad-santorini-pyrgos-cafe',
    destinationId: 'santorini',
    name: 'Pyrgos Courtyard Espresso',
    spotType: 'Quiet Cafe',
    address: 'Upper Square, Pyrgos Kallistis',
    latitude: 36.3834,
    longitude: 25.4496,
    wifiRating: 4.5,
    wifiLabel: '4.5★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Limited',
    description: 'Breezy stone courtyard away from cruise crowds with shaded laptop tables.',
  },
  {
    id: 'nomad-santorini-bellonio-lib',
    destinationId: 'santorini',
    name: 'Bellonio Cultural Library Hall',
    spotType: 'Library',
    address: 'Fira Cultural Center, Santorini',
    latitude: 36.4135,
    longitude: 25.4352,
    wifiRating: 4.6,
    wifiLabel: '4.6★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Dedicated Cycladic reference library with calm study carrels and wall outlets.',
  },

  // 4. Cusco, Peru (-13.5319, -71.9675)
  {
    id: 'nomad-cusco-sanblas-work',
    destinationId: 'cusco',
    name: 'San Blas Altitude Co-Work',
    spotType: 'Co-working Space',
    address: 'Calle Carmen Alto, San Blas, Cusco',
    latitude: -13.5142,
    longitude: -71.9738,
    wifiRating: 4.8,
    wifiLabel: '4.8★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Restored adobe courtyard workspace with ergonomic chairs and coca-tea bar.',
  },
  {
    id: 'nomad-cusco-plaza-roastery',
    destinationId: 'cusco',
    name: 'Andean Origin Quiet Café',
    spotType: 'Quiet Cafe',
    address: 'Calle Procuradores, Historic Center, Cusco',
    latitude: -13.5169,
    longitude: -71.9794,
    wifiRating: 4.6,
    wifiLabel: '4.6★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Yes',
    description: 'Second-floor wooden balcony tables with single-origin Peruvian coffee and outlets.',
  },
  {
    id: 'nomad-cusco-municipal-lib',
    destinationId: 'cusco',
    name: 'Cusco Municipal Study Archive',
    spotType: 'Library',
    address: 'Plaza Regocijo Wing, Cusco',
    latitude: -13.5178,
    longitude: -71.9812,
    wifiRating: 4.3,
    wifiLabel: '4.3★ Steady Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Limited',
    description: 'Quiet stone reading room suitable for focused offline writing and research.',
  },

  // 5. Malé Atolls, Maldives (4.1755, 73.5093)
  {
    id: 'nomad-maldives-hulhumale-desk',
    destinationId: 'maldives',
    name: 'Coral Breeze Co-Work Studio',
    spotType: 'Co-working Space',
    address: 'Nirolhu Magu, Hulhumalé',
    latitude: 4.2121,
    longitude: 73.5404,
    wifiRating: 4.8,
    wifiLabel: '4.8★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Modern air-conditioned desks with dual-ISP failover and private Zoom rooms.',
  },
  {
    id: 'nomad-maldives-harbor-cafe',
    destinationId: 'maldives',
    name: 'Lagoon Terrace Coffee House',
    spotType: 'Quiet Cafe',
    address: 'Boduthakurufaanu Magu, Malé',
    latitude: 4.1782,
    longitude: 73.5125,
    wifiRating: 4.5,
    wifiLabel: '4.5★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Limited',
    description: 'Bright waterfront booth seating with cold brew and reliable morning bandwidth.',
  },
  {
    id: 'nomad-maldives-national-lib',
    destinationId: 'maldives',
    name: 'Malé National Reference Hall',
    spotType: 'Library',
    address: 'Medhuziyaaraiy Magu, Malé',
    latitude: 4.1761,
    longitude: 73.5141,
    wifiRating: 4.4,
    wifiLabel: '4.4★ Steady Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Calm, cool study floor ideal for deep reading and uninterrupted documentation.',
  },

  // 6. Cape Town, South Africa (-33.9249, 18.4241)
  {
    id: 'nomad-capetown-kloof-hub',
    destinationId: 'cape-town',
    name: 'Table View Nomad Collective',
    spotType: 'Co-working Space',
    address: 'Kloof Street, Gardens, Cape Town',
    latitude: -33.9308,
    longitude: 18.4114,
    wifiRating: 4.9,
    wifiLabel: '4.9★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Solar-backed co-working floor with uninterrupted power, fiber lines, and mountain light.',
  },
  {
    id: 'nomad-capetown-seapoint-cafe',
    destinationId: 'cape-town',
    name: 'Atlantic Promenade Espresso Lab',
    spotType: 'Quiet Cafe',
    address: 'Main Road, Sea Point, Cape Town',
    latitude: -33.9165,
    longitude: 18.3892,
    wifiRating: 4.7,
    wifiLabel: '4.7★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Yes',
    description: 'Long communal timber work bench equipped with under-desk power strips.',
  },
  {
    id: 'nomad-capetown-central-lib',
    destinationId: 'cape-town',
    name: 'Company’s Garden Reading Room',
    spotType: 'Library',
    address: 'Queen Victoria Street, Cape Town',
    latitude: -33.9267,
    longitude: 18.4184,
    wifiRating: 4.5,
    wifiLabel: '4.5★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Limited',
    description: 'Historic quiet reading desks bordered by botanical gardens.',
  },

  // 7. Ubud & Bali, Indonesia (-8.5069, 115.2625)
  {
    id: 'nomad-bali-ubud-garden-hub',
    destinationId: 'bali',
    name: 'Penestanan Ricefield Hub',
    spotType: 'Co-working Space',
    address: 'Jalan Penestanan Kelod, Ubud, Bali',
    latitude: -8.5024,
    longitude: 115.2528,
    wifiRating: 4.9,
    wifiLabel: '4.9★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Dedicated silent focus room plus breezy bamboo terrace with dual fiber lines.',
  },
  {
    id: 'nomad-bali-monkeyforest-cafe',
    destinationId: 'bali',
    name: 'Sayan Ridge Roast & Desk',
    spotType: 'Quiet Cafe',
    address: 'Jalan Raya Sayan, Ubud, Bali',
    latitude: -8.5098,
    longitude: 115.2491,
    wifiRating: 4.7,
    wifiLabel: '4.7★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Yes',
    description: 'Laptop-friendly café overlooking tropical palms with plentiful wall plugs.',
  },
  {
    id: 'nomad-bali-pondok-lib',
    destinationId: 'bali',
    name: 'Ubud Community Reading Sanctuary',
    spotType: 'Library',
    address: 'Jalan Hanoman Side Lane, Ubud',
    latitude: -8.5141,
    longitude: 115.2649,
    wifiRating: 4.5,
    wifiLabel: '4.5★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Limited',
    description: 'Peaceful shaded library pavilion favored by writers and researchers.',
  },

  // 8. Paris, France (48.8566, 2.3522)
  {
    id: 'nomad-paris-marais-atelier',
    destinationId: 'paris',
    name: 'Le Marais Quiet Desk Atelier',
    spotType: 'Co-working Space',
    address: 'Rue de Turenne, 3e Arrondissement, Paris',
    latitude: 48.8609,
    longitude: 2.3651,
    wifiRating: 4.9,
    wifiLabel: '4.9★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Courtyard glass-roofed studio with phone booths, monitors, and gigabit Wi-Fi.',
  },
  {
    id: 'nomad-paris-canal-cafe',
    destinationId: 'paris',
    name: 'Canal Saint-Martin Work Café',
    spotType: 'Quiet Cafe',
    address: 'Quai de Valmy, 10e Arrondissement, Paris',
    latitude: 48.8712,
    longitude: 2.3654,
    wifiRating: 4.6,
    wifiLabel: '4.6★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Yes',
    description: 'Hourly café workspace with unlimited filter coffee and individual USB-C outlets.',
  },
  {
    id: 'nomad-paris-richelieu-lib',
    destinationId: 'paris',
    name: 'Salle Ovale Public Library',
    spotType: 'Library',
    address: 'Rue de Richelieu, 2e Arrondissement, Paris',
    latitude: 48.8679,
    longitude: 2.3383,
    wifiRating: 4.8,
    wifiLabel: '4.8★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Iconic free public reading room with quiet timber desks and built-in desk sockets.',
  },

  // 9. Singapore (1.3521, 103.8198)
  {
    id: 'nomad-sg-tiongbahru-hub',
    destinationId: 'singapore',
    name: 'Tiong Bahru Civic Co-Work',
    spotType: 'Co-working Space',
    address: 'Yong Siak Street, Tiong Bahru, Singapore',
    latitude: 1.2836,
    longitude: 103.8304,
    wifiRating: 4.9,
    wifiLabel: '4.9★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Art Deco shophouse studio with acoustic pods and symmetric 1 Gbps fiber.',
  },
  {
    id: 'nomad-sg-bugis-cafe',
    destinationId: 'singapore',
    name: 'Arab Quarter Filter & Focus',
    spotType: 'Quiet Cafe',
    address: 'Haji Lane North, Singapore',
    latitude: 1.3008,
    longitude: 103.8588,
    wifiRating: 4.7,
    wifiLabel: '4.7★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Limited',
    description: 'Bright upstairs loft seating designed for laptop sessions between meetings.',
  },
  {
    id: 'nomad-sg-national-lib',
    destinationId: 'singapore',
    name: 'Victoria Street Study Floor',
    spotType: 'Library',
    address: '100 Victoria Street, Singapore',
    latitude: 1.2974,
    longitude: 103.8542,
    wifiRating: 4.9,
    wifiLabel: '4.9★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Multi-level public reference library with panoramic city views and desk power.',
  },

  // 10. Lisbon, Portugal (38.7223, -9.1393)
  {
    id: 'nomad-lisbon-santos-loft',
    destinationId: 'lisbon',
    name: 'Santos Riverfront Nomad Loft',
    spotType: 'Co-working Space',
    address: 'Rua da Boavista, Santos, Lisbon',
    latitude: 38.7082,
    longitude: -9.1516,
    wifiRating: 4.9,
    wifiLabel: '4.9★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Sunlit industrial warehouse loft with ergonomic desks and Tagus river breezes.',
  },
  {
    id: 'nomad-lisbon-principe-cafe',
    destinationId: 'lisbon',
    name: 'Príncipe Real Roastery Desk',
    spotType: 'Quiet Cafe',
    address: 'Rua Dom Pedro V, Lisbon',
    latitude: 38.7164,
    longitude: -9.1489,
    wifiRating: 4.7,
    wifiLabel: '4.7★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Yes',
    description: 'Dedicated laptop back-room with specialty espresso and abundant wall sockets.',
  },
  {
    id: 'nomad-lisbon-palacio-lib',
    destinationId: 'lisbon',
    name: 'Galveias Garden Public Library',
    spotType: 'Library',
    address: 'Campo Pequeno, Lisbon',
    latitude: 38.7419,
    longitude: -9.1462,
    wifiRating: 4.7,
    wifiLabel: '4.7★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Restored palace library with serene reading halls and outdoor garden tables.',
  },

  // 11. Reykjavík, Iceland (64.1466, -21.9426)
  {
    id: 'nomad-reykjavik-harbor-hub',
    destinationId: 'reykjavik',
    name: 'Grandi Harbour Nordic Co-Work',
    spotType: 'Co-working Space',
    address: 'Fiskislóð, Grandi District, Reykjavík',
    latitude: 64.1552,
    longitude: -21.9502,
    wifiRating: 4.9,
    wifiLabel: '4.9★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Warm timber maritime loft with geothermal heating, silent pods, and blazing fiber.',
  },
  {
    id: 'nomad-reykjavik-laugavegur-cafe',
    destinationId: 'reykjavik',
    name: 'Skólavörðustígur Study Roasters',
    spotType: 'Quiet Cafe',
    address: 'Skólavörðustígur, Miðborg, Reykjavík',
    latitude: 64.1444,
    longitude: -21.9301,
    wifiRating: 4.6,
    wifiLabel: '4.6★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Limited',
    description: 'Cozy upstairs window bar ideal for writing through crisp North Atlantic afternoons.',
  },
  {
    id: 'nomad-reykjavik-city-lib',
    destinationId: 'reykjavik',
    name: 'Grófin City Library Study Deck',
    spotType: 'Library',
    address: 'Tryggvagata 15, Reykjavík',
    latitude: 64.1489,
    longitude: -21.9432,
    wifiRating: 4.8,
    wifiLabel: '4.8★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Harbor-side public library with quiet study tables and free power access.',
  },

  // 12. Queenstown, New Zealand (-45.0312, 168.6626)
  {
    id: 'nomad-queenstown-lakefront-hub',
    destinationId: 'queenstown',
    name: 'Wakatipu Alpine Co-Work',
    spotType: 'Co-working Space',
    address: 'Shotover Street, Queenstown',
    latitude: -45.0319,
    longitude: 168.6594,
    wifiRating: 4.8,
    wifiLabel: '4.8★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Bright alpine workspace with Remarkables views, standing desks, and fiber Wi-Fi.',
  },
  {
    id: 'nomad-queenstown-frankton-cafe',
    destinationId: 'queenstown',
    name: 'Kelvin Heights Quiet Espresso',
    spotType: 'Quiet Cafe',
    address: 'Beach Street Promenade, Queenstown',
    latitude: -45.0332,
    longitude: 168.6562,
    wifiRating: 4.5,
    wifiLabel: '4.5★ Fast Wi-Fi',
    noiseLevel: 'Moderate',
    powerOutlets: 'Limited',
    description: 'Warm lakefront flat-white bar with calm morning booths before ski traffic.',
  },
  {
    id: 'nomad-queenstown-public-lib',
    destinationId: 'queenstown',
    name: 'Queenstown Gorge Reading Hall',
    spotType: 'Library',
    address: 'Gorge Road, Queenstown',
    latitude: -45.0286,
    longitude: 168.6622,
    wifiRating: 4.7,
    wifiLabel: '4.7★ Fast Wi-Fi',
    noiseLevel: 'Quiet',
    powerOutlets: 'Yes',
    description: 'Spacious community library with dedicated quiet study bays and power plugs.',
  },
];

export function getNomadSpotsByDestination(destinationId: string): NomadSpot[] {
  return NOMAD_SPOTS.filter((spot) => spot.destinationId === destinationId);
}

export function readNomadCheckIns(): Record<string, NomadCheckInRecord> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(NOMAD_HUB_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, NomadCheckInRecord> = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (
        val &&
        typeof val === 'object' &&
        typeof (val as NomadCheckInRecord).spotId === 'string' &&
        typeof (val as NomadCheckInRecord).checkedInAt === 'string'
      ) {
        result[key] = val as NomadCheckInRecord;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function persistNomadCheckIns(records: Record<string, NomadCheckInRecord>): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(NOMAD_HUB_STORAGE_KEY, JSON.stringify(records));
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function toggleNomadCheckInRecord(
  current: Record<string, NomadCheckInRecord>,
  spot: NomadSpot,
  nowIso: string = new Date().toISOString()
): { next: Record<string, NomadCheckInRecord>; checkedIn: boolean } {
  const next = { ...current };
  if (next[spot.id]) {
    delete next[spot.id];
    return { next, checkedIn: false };
  }
  next[spot.id] = {
    spotId: spot.id,
    destinationId: spot.destinationId,
    checkedInAt: nowIso,
    statusMessage: "I'm working here",
  };
  return { next, checkedIn: true };
}
