import { EditorialCollection, UserProfile } from '../types/voyexa';

export const EDITORIAL_COLLECTION_HERO_KEYS = {
  santorini: '/src/assets/images/dest_santorini_coast_1795292061434.jpg',
  kyoto: '/src/assets/images/dest_kyoto_autumn_1795292059027.jpg',
  ella: '/src/assets/images/dest_ella_srilanka_1795292061862.jpg',
  cusco: '/src/assets/images/dest_cusco_andes_1795292061946.jpg',
  maldives: '/src/assets/images/hero_maldives_lagoon_1795292061068.jpg',
} as const;

export const EDITORIAL_COLLECTIONS: EditorialCollection[] = [
  {
    id: 'worlds-most-beautiful-villages',
    title: "The World's Most Beautiful Villages",
    eyebrow: 'Editorial Collection · 01',
    subtitle: 'Alpine lakesides, cliff-carved Mediterranean alleys, and thatched mountain hamlets.',
    heroImage: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
    editorialIntro:
      'Step off the high-speed corridor into places where architecture bends to geography—timber chalets mirrored in glacial lakes, pastel stairways tumbling toward turquoise coves, and snow-silenced cedar roofs.',
    curatedTag: 'Slow Heritage',
    recommendedDays: 8,
    stops: [
      {
        id: 'village-hallstatt',
        name: 'Hallstatt',
        country: 'Austria',
        regionLabel: 'Salzkammergut Alps',
        bestSeason: 'May–Jun & Sep–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.ella,
        editorialCaption:
          'Sixteenth-century lakeside timber houses clinging between Dachstein limestone cliffs and glass-still alpine water.',
        signatureMoment: 'Early dawn walk along Gosaumühlstraße before day-trip ferries arrive.',
      },
      {
        id: 'village-positano',
        name: 'Positano',
        country: 'Italy',
        regionLabel: 'Amalfi Coast',
        bestSeason: 'May–Jun & Sep',
        image: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
        editorialCaption:
          'Terraced lemon groves and terracotta facades cascading down vertical limestone cliffs to Spiaggia Grande.',
        signatureMoment: 'Golden-hour cliffside descent along the Path of the Gods from Bomerano.',
      },
      {
        id: 'village-shirakawago',
        name: 'Shirakawa-go',
        country: 'Japan',
        regionLabel: 'Gifu Highlands',
        bestSeason: 'Oct–Nov & Jan–Feb',
        image: EDITORIAL_COLLECTION_HERO_KEYS.kyoto,
        editorialCaption:
          'UNESCO gassho-zukuri farmhouses built with steep thatched roofs shaped like hands in prayer to shed winter snow.',
        signatureMoment: 'Shiroyama viewpoint overlook as woodsmoke rises through the cedar valley.',
        destinationId: 'kyoto',
      },
      {
        id: 'village-pyrgos',
        name: 'Pyrgos Kallistis',
        country: 'Greece',
        regionLabel: 'Santorini Interior',
        bestSeason: 'Apr–Jun & Sep–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
        editorialCaption:
          'A fortified hillside labyrinth of whitewashed chapels, Venetian kasteli ruins, and quiet blue-domed courtyards.',
        signatureMoment: 'Twilight lantern stroll around the medieval hilltop castle walls.',
        destinationId: 'santorini',
      },
    ],
  },
  {
    id: 'wellness-retreats-worth-the-journey',
    title: '5 Wellness Retreats Worth the Journey',
    eyebrow: 'Editorial Collection · 02',
    subtitle: 'Cedar-scented onsen valleys, terraced jungle sanctuaries, and red-rock stillness.',
    heroImage: EDITORIAL_COLLECTION_HERO_KEYS.kyoto,
    editorialIntro:
      'True restoration is measured in quiet horizons, mineral waters, and unhurried mornings. Five sanctuaries chosen for natural acoustics, mindful architecture, and deeply restorative landscapes.',
    curatedTag: 'Restorative Luxury',
    recommendedDays: 7,
    stops: [
      {
        id: 'wellness-kyoto',
        name: 'Kyoto Zen & Onsen Valley',
        country: 'Japan',
        regionLabel: 'Arashiyama & Kurama',
        bestSeason: 'Mar–May & Oct–Nov',
        image: EDITORIAL_COLLECTION_HERO_KEYS.kyoto,
        editorialCaption:
          'Moss temple gardens, mountain cedar bathing rituals, and matcha stillness along the Katsura River.',
        signatureMoment: 'Dawn seated meditation followed by an open-air mountain mineral soak.',
        destinationId: 'kyoto',
      },
      {
        id: 'wellness-bali',
        name: 'Ubud River & Rice Sanctuaries',
        country: 'Indonesia',
        regionLabel: 'Central Bali Highlands',
        bestSeason: 'Apr–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.ella,
        editorialCaption:
          'Bamboo pavilions suspended over emerald Ayung River gorges with traditional Balinese botanical rituals.',
        signatureMoment: 'Sunrise breathwork overlooking mist-covered Subak rice terraces.',
        destinationId: 'bali',
      },
      {
        id: 'wellness-sedona',
        name: 'Sedona Red-Rock Canyons',
        country: 'United States',
        regionLabel: 'Northern Arizona',
        bestSeason: 'Mar–May & Sep–Nov',
        image: EDITORIAL_COLLECTION_HERO_KEYS.cusco,
        editorialCaption:
          'Crimson sandstone monoliths, high-desert juniper trails, and dark-sky stargazing silence.',
        signatureMoment: 'Late-afternoon canyon walk as Boynton Canyon glows deep copper.',
      },
      {
        id: 'wellness-ella',
        name: 'Ella Cloud-Forest Tea Estates',
        country: 'Sri Lanka',
        regionLabel: 'Uva Highlands',
        bestSeason: 'Jan–Apr',
        image: EDITORIAL_COLLECTION_HERO_KEYS.ella,
        editorialCaption:
          'Cool highland mist, Ceylon estate verandahs, and Ayurvedic herbal therapy surrounded by bird-filled valleys.',
        signatureMoment: 'Morning tea harvest walk through dew-soaked highland hills.',
        destinationId: 'ella',
      },
      {
        id: 'wellness-reykjavik',
        name: 'Reykjavík Geothermal Lagoons',
        country: 'Iceland',
        regionLabel: 'Reykjanes & Southwest',
        bestSeason: 'Sep–Mar & Jun–Aug',
        image: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
        editorialCaption:
          'Mineral-rich geothermal pools carved directly into black volcanic basalt facing the North Atlantic.',
        signatureMoment: 'Cold-plunge and steam ritual beneath crisp Arctic twilight skies.',
        destinationId: 'reykjavik',
      },
    ],
  },
  {
    id: 'europes-best-rail-journeys',
    title: "Europe's Best Rail Journeys",
    eyebrow: 'Editorial Collection · 03',
    subtitle: 'Panoramic Alpine glass coaches, art-deco dining cars, and terraced river lines.',
    heroImage: EDITORIAL_COLLECTION_HERO_KEYS.ella,
    editorialIntro:
      'Slow travel at its most refined: watch glaciers, stone viaducts, and vineyard valleys glide past from plush window seats with zero airport friction and a fraction of the carbon footprint.',
    curatedTag: 'Scenic Rail',
    recommendedDays: 9,
    stops: [
      {
        id: 'rail-glacier-express',
        name: 'Glacier Express',
        country: 'Switzerland',
        regionLabel: 'Zermatt to St. Moritz',
        bestSeason: 'Dec–Mar & Jun–Sep',
        image: EDITORIAL_COLLECTION_HERO_KEYS.ella,
        editorialCaption:
          'Known as the slowest express train in the world—crossing 291 bridges, 91 tunnels, and the 2,033m Oberalp Pass.',
        signatureMoment: 'Crossing the curved stone Landwasser Viaduct straight into a sheer rock face.',
      },
      {
        id: 'rail-orient-express',
        name: 'Venice Simplon-Orient-Express',
        country: 'France / Italy / Austria',
        regionLabel: 'Paris to Venice Corridor',
        bestSeason: 'Apr–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
        editorialCaption:
          'Restored 1920s marquetry carriages, white-linen dining salons, and evening piano lounges rolling across the Alps.',
        signatureMoment: 'Morning coffee served in-cabin as the train descends toward the Venetian Lagoon.',
        destinationId: 'paris',
      },
      {
        id: 'rail-bernina-express',
        name: 'Bernina Express',
        country: 'Switzerland / Italy',
        regionLabel: 'Chur to Tirano',
        bestSeason: 'May–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.cusco,
        editorialCaption:
          'A UNESCO World Heritage mountain railway descending from Morteratsch glaciers straight to palm-lined Lombardy.',
        signatureMoment: 'Spiraling down the open-air Brusio Circular Viaduct.',
      },
      {
        id: 'rail-douro-line',
        name: 'Linha do Douro',
        country: 'Portugal',
        regionLabel: 'Porto to Pocinho',
        bestSeason: 'Apr–Jun & Sep–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
        editorialCaption:
          'Hugging the emerald bends of the Douro River past whitewashed quintas and centuries-old schist terraces.',
        signatureMoment: 'Watching autumn harvest slopes reflect off the river from Régua to Pinhão.',
        destinationId: 'lisbon',
      },
    ],
  },
  {
    id: 'africas-greatest-safaris',
    title: "Africa's Greatest Safaris",
    eyebrow: 'Editorial Collection · 04',
    subtitle: 'Endless savannah horizons, conservation-first camps, and water-level delta channels.',
    heroImage: EDITORIAL_COLLECTION_HERO_KEYS.cusco,
    editorialIntro:
      'Designed around low-impact wilderness stewardship, expert local trackers, and unhurried golden-hour drives across East and Southern Africa’s most iconic ecosystems.',
    curatedTag: 'Wilderness Conservation',
    recommendedDays: 10,
    stops: [
      {
        id: 'safari-serengeti',
        name: 'Serengeti National Park',
        country: 'Tanzania',
        regionLabel: 'Northern Safari Circuit',
        bestSeason: 'Jun–Oct & Jan–Feb',
        image: EDITORIAL_COLLECTION_HERO_KEYS.cusco,
        editorialCaption:
          'Vast acacia plains hosting the Great Migration and granite kopjes glowing beneath equatorial sunrises.',
        signatureMoment: 'Dawn hot-air drift or quiet track along the Seronera River valley.',
      },
      {
        id: 'safari-masai-mara',
        name: 'Maasai Mara Reserve',
        country: 'Kenya',
        regionLabel: 'Great Rift Valley',
        bestSeason: 'Jul–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.ella,
        editorialCaption:
          'Rolling savannah grasslands bordering community conservancies where conservation directly funds Maasai villages.',
        signatureMoment: 'Late-afternoon golden light over the Mara River escarpment.',
      },
      {
        id: 'safari-okavango',
        name: 'Okavango Delta',
        country: 'Botswana',
        regionLabel: 'Northern Botswana',
        bestSeason: 'Jun–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.maldives,
        editorialCaption:
          'A labyrinth of seasonal reed lagoons explored silently by traditional mokoro dugout canoe.',
        signatureMoment: 'Gliding through water-lily channels as pied kingfishers skim the surface.',
      },
      {
        id: 'safari-cape-winelands-kruger',
        name: 'Greater Kruger & Cape Gateway',
        country: 'South Africa',
        regionLabel: 'Mpumalanga & Western Cape',
        bestSeason: 'May–Sep',
        image: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
        editorialCaption:
          'Pairing bushveld Big Five conservation reserves with Cape Town’s dramatic coastal mountains.',
        signatureMoment: 'Lantern-lit boma evening listening to the bushveld after dusk.',
        destinationId: 'cape-town',
      },
    ],
  },
  {
    id: 'ten-most-romantic-islands',
    title: 'The 10 Most Romantic Islands',
    eyebrow: 'Editorial Collection · 05',
    subtitle: 'Coral-ringed turquoise lagoons, cliffside caldera sunsets, and granite-boulder coves.',
    heroImage: EDITORIAL_COLLECTION_HERO_KEYS.maldives,
    editorialIntro:
      'From barefoot Indian Ocean sandbanks to Cycladic whitewashed horizons—our signature island edit curated for milestone anniversaries, honeymoons, and quiet oceanic escapes.',
    curatedTag: 'Island Romance',
    recommendedDays: 8,
    stops: [
      {
        id: 'island-maldives',
        name: 'Maldives Coral Atolls',
        country: 'Maldives',
        regionLabel: 'North & South Malé Atolls',
        bestSeason: 'Nov–Apr',
        image: EDITORIAL_COLLECTION_HERO_KEYS.maldives,
        editorialCaption:
          'Luminous lagoon sandbanks, bioluminescent shorelines, and house reefs pulsing with reef life steps from your jetty.',
        signatureMoment: 'Sunset dhoni sail beneath pastel Indian Ocean skies.',
        destinationId: 'maldives',
      },
      {
        id: 'island-santorini',
        name: 'Santorini Caldera',
        country: 'Greece',
        regionLabel: 'Cyclades Archipelago',
        bestSeason: 'May–Jun & Sep–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
        editorialCaption:
          'Volcanic cliffs crowned by cave suites, Assyrtiko cliffside vineyards, and uninterrupted Aegean sunsets.',
        signatureMoment: 'Quiet caldera rim walk between Imerovigli and Skaros Rock at twilight.',
        destinationId: 'santorini',
      },
      {
        id: 'island-seychelles',
        name: 'La Digue & Praslin, Seychelles',
        country: 'Seychelles',
        regionLabel: 'Inner Granitic Islands',
        bestSeason: 'Apr–May & Oct–Nov',
        image: EDITORIAL_COLLECTION_HERO_KEYS.maldives,
        editorialCaption:
          'Sculptural pink granite boulders framing Anse Source d’Argent, bicycle lanes, and rare Vallée de Mai palms.',
        signatureMoment: 'Low-tide barefoot walk along Anse Source d’Argent at sunrise.',
      },
      {
        id: 'island-bora-bora',
        name: 'Bora Bora Lagoon',
        country: 'French Polynesia',
        regionLabel: 'Society Islands',
        bestSeason: 'May–Oct',
        image: EDITORIAL_COLLECTION_HERO_KEYS.maldives,
        editorialCaption:
          'Mount Otemanu’s dramatic basalt spire rising above a jewel-box barrier reef of electric turquoise water.',
        signatureMoment: 'Outrigger paddle across the outer motu sandbar at first light.',
      },
      {
        id: 'island-capri',
        name: 'Capri',
        country: 'Italy',
        regionLabel: 'Bay of Naples',
        bestSeason: 'May–Jun & Sep',
        image: EDITORIAL_COLLECTION_HERO_KEYS.santorini,
        editorialCaption:
          'Limestone Faraglioni sea stacks, fragrant lemon-blossom lanes in Anacapri, and timeless cliffside gardens.',
        signatureMoment: 'Evening stroll along Via Tragara after day ferries depart.',
      },
    ],
  },
];

export const BESPOKE_ENQUIRY_EXAMPLE_PROMPTS: string[] = [
  'I want a 10-day honeymoon in Italy with a $5,000 budget.',
  'Design a 7-day cultural and culinary escape in Kyoto and Tokyo for two.',
  'Plan a 6-day scenic rail & wellness retreat through the Swiss Alps.',
  'Suggest an 8-day romantic island getaway in Santorini and Crete.',
];

export const BESPOKE_ENQUIRY_NON_FABRICATION_NOTICE =
  'AI Suggestion only · Draft itinerary inspiration. VOYEXA AI never fabricates live hotel/flight prices, confirmed bookings, or unverified venues.';

/**
 * Builds a clean, governance-compliant prompt sent to the VOYEXA AI Companion
 * when the user clicks "Generate This Trip" inside an Editorial Collection.
 */
export function buildCollectionTripPrompt(collection: EditorialCollection): string {
  const stopNames = collection.stops.map((s) => `${s.name} (${s.country})`).join(', ');
  return (
    `Build a ${collection.recommendedDays}-day bespoke multi-stop itinerary inspired by the VOYEXA Editorial Collection "${collection.title}" covering ${stopNames}. ` +
    `Structure the itinerary clearly with "Day 1:", "Day 2:", ... headings and concise bullet stops with ideal timing, scenic pacing, and budget guidance. ` +
    `Label as an AI Suggestion and do not fabricate live hotel/flight prices, guaranteed reservations, or unverified venues.`
  );
}

/**
 * Builds the non-fabricating screenContext passed to /api/ai/chat for the
 * Home Dashboard "Tell Us Where to Begin" Bespoke Enquiry AI Concierge.
 */
export function buildBespokeEnquiryContext(profile: Pick<UserProfile, 'displayName' | 'baseCurrency' | 'preferredLanguage' | 'missionPersona'>): string {
  return [
    'BESPOKE ENQUIRY MODE (Home Dashboard — Tell Us Where to Begin)',
    `Traveller: ${profile.displayName || 'Guest Traveller'} | Base Currency: ${profile.baseCurrency || 'USD'} | Language: ${profile.preferredLanguage || 'en'} | Mission Persona: ${profile.missionPersona || 'vacationer'}`,
    'Format Requirement: When building a bespoke itinerary, always organize the response with clear "Day 1:", "Day 2:", etc. headings and 2–3 concise bullet stops per day so the traveller can save it directly into VOYEXA My Trips.',
    'Strict Non-Fabrication: Label output as AI Suggestion only. Never invent live flight/hotel prices, confirmed availability, reservation codes, or unverified venue names. Offer realistic indicative budget ranges only when requested and clearly mark them as rough estimates.',
  ].join('\n');
}
