import {
  Destination,
  DestinationDossier,
  ExploreMood,
  Place,
} from '../types/voyexa';

export const EXPLORE_MOODS: ExploreMood[] = [
  'A Celebration',
  'Rainy Afternoon',
  'Romantic Evening',
  'Hidden Escape',
  'Sunday Morning',
];

export const MOOD_SUBTITLES: Record<ExploreMood, string> = {
  'A Celebration': 'Milestone tables, grand stays & toast-worthy views',
  'Rainy Afternoon': 'Sanctuaries, museums, markets & unhurried salons',
  'Romantic Evening': 'Lantern-lit lanes, twilight vistas & intimate dining',
  'Hidden Escape': 'Quiet trails, artisan quarters & uncrowded retreats',
  'Sunday Morning': 'Slow walks, botanical light & local morning rituals',
};

export const LOCAL_EYES_NON_FABRICATION_DISCLAIMER =
  'AI Suggestion: Local Eyes tips are ephemeral and based on general destination rhythms — never saved, and never a substitute for verifying opening hours, reservations, or prices directly with official providers.';

/**
 * Curated offline mapping of VOYEXA catalog places to signature moods.
 * Zero external APIs · $0.00 cost.
 */
export const PLACE_MOOD_MAP: Record<string, ExploreMood[]> = {
  // Kyoto
  'kinkaku-ji': ['Sunday Morning', 'Rainy Afternoon'],
  'fushimi-inari': ['Sunday Morning', 'Hidden Escape'],
  'arashiyama-bamboo': ['Sunday Morning', 'Hidden Escape'],
  'nishiki-market': ['Rainy Afternoon', 'Sunday Morning'],
  'philosophers-path-gem': ['Hidden Escape', 'Rainy Afternoon', 'Sunday Morning'],
  'kyoto-ryokan-yachiyo': ['A Celebration', 'Romantic Evening', 'Rainy Afternoon'],
  'kyoto-kaiseki-gion': ['A Celebration', 'Romantic Evening'],
  'kyoto-bike-rental': ['Sunday Morning', 'Hidden Escape'],
  'kyoto-local-guide': ['Hidden Escape', 'Rainy Afternoon'],

  // Ella
  'nine-arches-bridge': ['Sunday Morning', 'Romantic Evening'],
  'little-adams-peak': ['Sunday Morning', 'Romantic Evening'],
  'ella-spice-kitchen': ['Rainy Afternoon', 'A Celebration'],
  'ella-demodara-loop': ['Hidden Escape', 'Rainy Afternoon'],
  'ella-tuk-transport': ['Sunday Morning', 'Hidden Escape'],
  'ella-food-delivery': ['Rainy Afternoon', 'Hidden Escape'],
  'ella-tea-bungalow-retreat': ['A Celebration', 'Romantic Evening', 'Hidden Escape'],

  // Santorini
  'oia-caldera-walk': ['Sunday Morning', 'Romantic Evening'],
  'akrotiri-archaeology': ['Rainy Afternoon', 'Sunday Morning'],
  'pyrgos-village-gem': ['Hidden Escape', 'Romantic Evening'],
  'ammoudi-taverna': ['A Celebration', 'Romantic Evening'],
  'santorini-imerovigli-suites': ['A Celebration', 'Romantic Evening', 'Hidden Escape'],

  // Cusco
  sacsayhuaman: ['Sunday Morning', 'Hidden Escape'],
  'san-pedro-market': ['Rainy Afternoon', 'Sunday Morning'],
  'san-blas-artisans': ['Hidden Escape', 'Rainy Afternoon', 'Romantic Evening'],
  'cusco-trek-gear': ['Sunday Morning', 'Hidden Escape'],
  'cusco-monasterio-heritage-stay': ['A Celebration', 'Romantic Evening', 'Rainy Afternoon'],

  // Maldives
  'hulhumale-reef': ['Sunday Morning', 'Hidden Escape'],
  'male-fish-market': ['Sunday Morning', 'Rainy Afternoon'],
  'maldives-atoll-overwater-villas': ['A Celebration', 'Romantic Evening', 'Hidden Escape'],

  // Cape Town
  'table-mountain': ['Sunday Morning', 'Romantic Evening'],
  kirstenbosch: ['Sunday Morning', 'Hidden Escape', 'Rainy Afternoon'],
  'cape-town-constantia-dining': ['A Celebration', 'Romantic Evening', 'Rainy Afternoon'],

  // Bali
  tegallalang: ['Sunday Morning', 'Hidden Escape'],
  'campuhan-ridge': ['Sunday Morning', 'Hidden Escape', 'Romantic Evening'],
  'bali-ayung-valley-sanctuary': ['A Celebration', 'Romantic Evening', 'Rainy Afternoon'],

  // Paris
  'musee-dorsay': ['Rainy Afternoon', 'Sunday Morning'],
  'canal-saint-martin': ['Hidden Escape', 'Sunday Morning', 'Romantic Evening'],
  'paris-saint-germain-tasting': ['A Celebration', 'Romantic Evening', 'Rainy Afternoon'],
  'paris-private-art-guide': ['A Celebration', 'Rainy Afternoon', 'Hidden Escape'],

  // Singapore
  'gardens-by-the-bay': ['Romantic Evening', 'Rainy Afternoon', 'A Celebration'],
  'maxwell-food-centre': ['Rainy Afternoon', 'Sunday Morning'],
  'singapore-marina-heritage-suites': ['A Celebration', 'Romantic Evening', 'Rainy Afternoon'],

  // Lisbon
  'alfama-miradouro': ['Romantic Evening', 'Sunday Morning', 'Hidden Escape'],
  'lisbon-chiado-tasting-table': ['A Celebration', 'Romantic Evening', 'Rainy Afternoon'],

  // Reykjavik
  hallgrimskirkja: ['Sunday Morning', 'Rainy Afternoon'],
  'reykjavik-geothermal-private-guide': ['A Celebration', 'Hidden Escape', 'Romantic Evening'],

  // Queenstown
  'ben-lomond-track': ['Sunday Morning', 'Hidden Escape'],
  'queenstown-whakatipu-lodge': ['A Celebration', 'Romantic Evening', 'Rainy Afternoon'],
};

/**
 * Returns curated moods for any catalog or custom user-submitted place.
 */
export function getMoodsForPlace(place: Place): ExploreMood[] {
  if (Array.isArray(place.moods) && place.moods.length > 0) {
    return place.moods;
  }
  const mapped = PLACE_MOOD_MAP[place.id];
  if (mapped && mapped.length > 0) {
    return mapped;
  }
  // Deterministic editorial fallback by category for user-created places
  switch (place.category) {
    case 'Hotel':
      return place.luxuryTier === 'premium'
        ? ['A Celebration', 'Romantic Evening']
        : ['Rainy Afternoon', 'Hidden Escape'];
    case 'Restaurant':
      return place.luxuryTier === 'premium'
        ? ['A Celebration', 'Romantic Evening']
        : ['Rainy Afternoon', 'Sunday Morning'];
    case 'Hidden Gem':
      return ['Hidden Escape', 'Sunday Morning'];
    case 'Local Guide':
      return ['Hidden Escape', 'A Celebration'];
    case 'Food Delivery':
      return ['Rainy Afternoon'];
    case 'Attraction':
      return ['Sunday Morning', 'Romantic Evening'];
    default:
      return ['Sunday Morning'];
  }
}

export function filterPlacesByMood(places: Place[], mood: 'All' | ExploreMood): Place[] {
  if (mood === 'All') return places;
  return places.filter((place) => getMoodsForPlace(place).includes(mood));
}

export function destinationMatchesMood(
  destinationId: string,
  places: Place[],
  mood: 'All' | ExploreMood
): boolean {
  if (mood === 'All') return true;
  return places.some(
    (p) =>
      p.destinationId === destinationId &&
      p.listingStatus === 'Published' &&
      getMoodsForPlace(p).includes(mood)
  );
}

/**
 * Complete curated offline editorial dossiers for all 12 VOYEXA destinations.
 * Editorial inspiration only · 0% commission · zero external API calls.
 */
export const BESPOKE_DOSSIERS: Record<string, DestinationDossier> = {
  kyoto: {
    destinationId: 'kyoto',
    welcomeHeadline: 'Welcome to Kyoto',
    welcomeIntro:
      'Kyoto rewards travellers who slow their cadence to match temple bells, cedar rain, and the quiet choreography of seasonal craft. Beyond its celebrated vermilion gates lies a deeply intimate city of moss courtyards, lantern-lit canals, and multi-generational kitchens where every detail carries centuries of intention.',
    bestFor: [
      'Architectural heritage & Zen gardens',
      'Seasonal kaiseki & tea ceremonies',
      'Unhurried dawn temple walks',
      'Artisan ceramics & textile studios',
    ],
    bestTimeHeadline: 'Late March–May & Late October–November',
    bestTimeDetail:
      'Spring brings cherry blossoms along the Philosopher’s Path, while autumn sets cedar hillsides ablaze with crimson maples. Winter offers crisp light and serene, uncrowded temple courtyards.',
    neighbourhoods: [
      {
        name: 'Gion & Shirakawa',
        vibe: 'Lantern-lit, refined, quietly ceremonial',
        highlight: 'Wooden machiya facades tracing willow-draped canals best walked at dusk.',
      },
      {
        name: 'Higashiyama & Nanzen-ji',
        vibe: 'Contemplative, historic, pine-scented',
        highlight: 'Stone lanes linking ancient pagoda silhouettes with tranquil temple sub-gardens.',
      },
      {
        name: 'Arashiyama',
        vibe: 'Misty, pastoral, river-framed',
        highlight: 'Bamboo groves and mossy hillside sanctuaries above the Katsura River.',
      },
      {
        name: 'Nakagyo & Nishiki',
        vibe: 'Culinary, bustling, craft-driven',
        highlight: 'Covered food arcades, kissaten coffee bars, and centuries-old knife and spice merchants.',
      },
      {
        name: 'Kurama & Northern Hills',
        vibe: 'Secluded, forested, restorative',
        highlight: 'Cedar mountain trails and crisp highland air thirty minutes north of central streets.',
      },
    ],
    signatureExperiences: [
      {
        title: 'First Light Beneath Vermilion Torii',
        timing: '06:00 – 07:30',
        description:
          'Ascend the quieter upper trails of Mount Inari before tour buses arrive, when morning mist lingers between cedar trunks and wooden shrines.',
      },
      {
        title: 'Moss Gardens After a Soft Shower',
        timing: 'Late Afternoon',
        description:
          'Pause at Honen-in’s thatched gate and raked sand mounds along the Philosopher’s Path when damp stone intensifies every shade of emerald.',
      },
      {
        title: 'Twilight Stroll Along Shirakawa Canal',
        timing: 'Blue Hour',
        description:
          'Follow the narrow stone pavement beside weeping willows as warm paper lanterns reflect across shallow water in the heart of Gion.',
      },
      {
        title: 'Kamogawa Riverbank Cycling & Tea',
        timing: 'Sunday Morning',
        description:
          'Pedal north beside herons and local joggers toward Demachiyanagi, pausing for roasted hojicha tea overlooking the river stepping stones.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Gion Shirakawa Seasonal Kaiseki Quarter',
        placeId: 'kyoto-kaiseki-gion',
        editorialNote: 'Multi-course seasonal progression celebrating Kyoto vegetables, dashi, and ceramics.',
      },
      {
        mood: 'Romantic Evening',
        label: 'For a Romantic Evening',
        venueName: 'Nanzenji Garden Ryokan Area',
        placeId: 'kyoto-ryokan-yachiyo',
        editorialNote: 'Tatami suites overlooking lantern-lit koi ponds and quiet maple gardens.',
      },
      {
        mood: 'Hidden Escape',
        label: 'For a Hidden Escape',
        venueName: 'Honen-in Moss Temple Gate',
        placeId: 'philosophers-path-gem',
        editorialNote: 'A hushed mossy sanctuary steps off the Philosopher’s Path with meditative calm.',
      },
      {
        mood: 'Rainy Afternoon',
        label: 'For a Rainy Afternoon',
        venueName: 'Kenji — Kyoto Architecture Walks',
        placeId: 'kyoto-local-guide',
        editorialNote: 'Curated study of traditional joinery, covered arcades, and serene machiya interiors.',
      },
    ],
  },

  ella: {
    destinationId: 'ella',
    welcomeHeadline: 'Welcome to Ella',
    welcomeIntro:
      'Suspended along Sri Lanka’s misty Uva ridge, Ella unfolds in ribbons of emerald tea estates, whistling highland trains, and cool mountain air scented with cardamom and woodsmoke. It is a hill-country retreat designed for unhurried veranda mornings and golden-hour ridge walks.',
    bestFor: [
      'Highland rail journeys & viaduct views',
      'Sunrise ridge hikes through tea estates',
      'Clay-pot spice cuisine & fresh Ceylon tea',
      'Misty veranda escapes above Ella Gap',
    ],
    bestTimeHeadline: 'January–May',
    bestTimeDetail:
      'Clear dry-season mornings offer sweeping views down to the southern plains, while brief afternoon mountain mists lend atmospheric drama to the tea ridges.',
    neighbourhoods: [
      {
        name: 'Nine Arch Ridge',
        vibe: 'Lush, cinematic, quietly elevated',
        highlight: 'Hillside tea terraces overlooking the stone railway viaduct and eucalyptus canopy.',
      },
      {
        name: 'Ella Town Promenade',
        vibe: 'Lively, welcoming, café-lined',
        highlight: 'Compact mountain high street of family curry kitchens and fresh highland produce.',
      },
      {
        name: 'Demodara',
        vibe: 'Nostalgic, rural, rail-heritage',
        highlight: 'Home to the ingenious spiral railway loop where trains pass beneath their own station.',
      },
      {
        name: 'Passara & Little Adam’s Slope',
        vibe: 'Breezy, scenic, restorative',
        highlight: 'Gentle manicured tea paths leading to panoramic viewpoints across Ella Rock.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Morning Mist at Nine Arches Bridge',
        timing: '06:30 – 08:30',
        description:
          'Walk the forest footpath through bamboo groves to watch the highland blue train curve smoothly across nine mossy stone arches.',
      },
      {
        title: 'Golden Hour on Little Adam’s Peak',
        timing: 'Late Afternoon',
        description:
          'Follow gentle tea-estate steps to the twin ridge summits as soft amber sunlight washes across Ella Gap.',
      },
      {
        title: 'Single-Estate Ceylon Tea Tasting',
        timing: 'Mid-Morning',
        description:
          'Sample hand-plucked silver tips and crisp Uva highland brews overlooking the slopes where the leaves were harvested.',
      },
      {
        title: 'Clay-Pot Curries After a Mountain Shower',
        timing: 'Evening',
        description:
          'Gather around warm wood-fired jackfruit, dhal, and toasted coconut sambol while cool cloud-forest air settles outside.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Nine Arch Ridge Tea Planter Bungalows',
        placeId: 'ella-tea-bungalow-retreat',
        editorialNote: 'Private hillside verandas and heritage hospitality high above the valley.',
      },
      {
        mood: 'Rainy Afternoon',
        label: 'For a Rainy Afternoon',
        venueName: 'Highland Clay-Pot Rice & Curry House',
        placeId: 'ella-spice-kitchen',
        editorialNote: 'Warm aromatic highland cooking ideal when afternoon mountain clouds roll in.',
      },
      {
        mood: 'Hidden Escape',
        label: 'For a Hidden Escape',
        venueName: 'Demodara Spiral Railway Loop',
        placeId: 'ella-demodara-loop',
        editorialNote: 'A tranquil railway-engineering marvel far quieter than central viewpoints.',
      },
      {
        mood: 'Sunday Morning',
        label: 'For a Sunday Morning',
        venueName: 'Little Adam’s Peak Trail',
        placeId: 'little-adams-peak',
        editorialNote: 'Accessible dawn ridge stroll wrapped in crisp tea-country air.',
      },
    ],
  },

  santorini: {
    destinationId: 'santorini',
    welcomeHeadline: 'Welcome to Santorini',
    welcomeIntro:
      'Carved by an ancient volcanic amphitheatre above the luminous Aegean, Santorini balances drama with stillness when experienced beyond midday crowds. Whitewashed staircases, dry-stone Assyrtiko vineyards, and cliffside terraces reveal their truest magic at sunrise and after dusk.',
    bestFor: [
      'Caldera cliffside architecture & views',
      'Volcanic Assyrtiko vineyards & seafood',
      'Bronze Age archaeology at Akrotiri',
      'Quiet Cycladic hilltop villages',
    ],
    bestTimeHeadline: 'May–June & September–October',
    bestTimeDetail:
      'Shoulder months deliver warm swimming water, luminous golden light, and tranquil cliffside footpaths without peak July–August heat.',
    neighbourhoods: [
      {
        name: 'Imerovigli',
        vibe: 'Elevated, serene, endlessly panoramic',
        highlight: 'The caldera’s highest balcony — hushed white suites overlooking Skaros Rock.',
      },
      {
        name: 'Pyrgos Kallistis',
        vibe: 'Medieval, unhurried, authentic',
        highlight: 'Labyrinthine Venetian alleys spiraling up to a hilltop kasteli with 360-degree island views.',
      },
      {
        name: 'Oia & Ammoudi',
        vibe: 'Iconic, maritime, luminous',
        highlight: 'Captains’ mansions perched above red volcanic cliffs and a tiny waterfront harbour.',
      },
      {
        name: 'Megalochori',
        vibe: 'Vinicultural, traditional, shaded',
        highlight: 'Bell towers, vaulted cave cellars, and basket-trained vineyards away from the rim.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Dawn Walk Along the Fira–Oia Rim',
        timing: '07:00 – 09:30',
        description:
          'Trace the cobbled volcanic footpath past blue-domed chapels while the Aegean sparkles in cool morning clarity.',
      },
      {
        title: 'Step Inside Minoan Akrotiri',
        timing: 'Midday Shade',
        description:
          'Wander shaded walkways over a 3,600-year-old Bronze Age port preserved beneath volcanic pumice.',
      },
      {
        title: 'Twilight Over Pyrgos Rooftops',
        timing: 'Sunset',
        description:
          'Watch the island glow rose and cobalt from a tranquil inland hill village far from crowded viewpoints.',
      },
      {
        title: 'Waterfront Seafood at Ammoudi Bay',
        timing: 'Evening',
        description:
          'Descend the stone steps to dine beside gently bobbing wooden fishing boats below Oia’s crimson cliff.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Imerovigli Caldera Cliffside Suites Quarter',
        placeId: 'santorini-imerovigli-suites',
        editorialNote: 'Private caldera terraces poised high above the Aegean horizon.',
      },
      {
        mood: 'Romantic Evening',
        label: 'For a Romantic Evening',
        venueName: 'Ammoudi Bay Waterfront Taverna Row',
        placeId: 'ammoudi-taverna',
        editorialNote: 'Candlelit waterside tables framed by volcanic cliffs and salt breeze.',
      },
      {
        mood: 'Hidden Escape',
        label: 'For a Hidden Escape',
        venueName: 'Pyrgos Kallistis Hilltop Lanes',
        placeId: 'pyrgos-village-gem',
        editorialNote: 'Quiet medieval staircases, blue-trimmed courtyards, and local kafeneia.',
      },
      {
        mood: 'Rainy Afternoon',
        label: 'For a Rainy Afternoon',
        venueName: 'Akrotiri Archaeological Site',
        placeId: 'akrotiri-archaeology',
        editorialNote: 'Bioclimatic sheltered excavation showcasing millennia-old Aegean urbanism.',
      },
    ],
  },

  cusco: {
    destinationId: 'cusco',
    welcomeHeadline: 'Welcome to Cusco',
    welcomeIntro:
      'At 3,400 metres in the Peruvian Andes, Cusco layers mortarless Inca stonework beneath terracotta colonial balconies and bright highland skies. Every cobbled alley hums with textile ateliers, aromatic cacao roasters, and living Quechua heritage.',
    bestFor: [
      'Inca masonry & Sacred Valley gateways',
      'Artisan weaving & courtyard galleries',
      'Contemporary Andean gastronomy',
      'High-altitude mountain panoramas',
    ],
    bestTimeHeadline: 'May–September',
    bestTimeDetail:
      'Andean dry season brings crisp cobalt skies ideal for valley walks and citadel visits, with cool nights suited to cozy fireplace dining.',
    neighbourhoods: [
      {
        name: 'San Blas',
        vibe: 'Bohemian, artisanal, hillside-steep',
        highlight: 'Narrow cobbled lanes of woodcarvers, ceramicists, and sunlit café balconies.',
      },
      {
        name: 'Plaza de las Nazarenas',
        vibe: 'Hushed, aristocratic, cloistered',
        highlight: 'Leafy stone square framed by restored colonial monasteries and museums.',
      },
      {
        name: 'Centro Histórico & Qorikancha',
        vibe: 'Monumental, layered, vibrant',
        highlight: 'Grand plazas where imperial Inca foundations meet Baroque arches.',
      },
      {
        name: 'San Pedro Quarter',
        vibe: 'Energetic, colourful, culinary',
        highlight: 'Highland produce halls filled with purple corn, quinoa varieties, and fresh juices.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Golden Light Across Sacsayhuamán',
        timing: 'Early Morning',
        description:
          'Stand before colossal zigzagging Inca monoliths overlooking the terracotta rooftops of the entire valley.',
      },
      {
        title: 'San Blas Courtyard Atelier Walk',
        timing: 'Late Morning',
        description:
          'Duck through carved wooden doors into quiet stone patios where multi-generational families weave alpaca textiles.',
      },
      {
        title: 'Highland Market Flavours at San Pedro',
        timing: 'Lunchtime',
        description:
          'Taste fresh highland fruit blends, warm empanadas, and Andean cheeses beneath Eiffel-designed ironwork.',
      },
      {
        title: 'Evening Muña Tea in a Colonial Cloister',
        timing: 'Dusk',
        description:
          'Acclimatize gently beside stone arches and flickering lanterns as crisp mountain air settles over the plaza.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Plaza Nazarenas Heritage Cloister Suites',
        placeId: 'cusco-monasterio-heritage-stay',
        editorialNote: 'Restored historic cloisters blending Inca foundations with quiet luxury.',
      },
      {
        mood: 'Hidden Escape',
        label: 'For a Hidden Escape',
        venueName: 'San Blas Artisan Courtyards',
        placeId: 'san-blas-artisans',
        editorialNote: 'Hillside studios, tucked-away viewpoints, and unhurried coffee terraces.',
      },
      {
        mood: 'Rainy Afternoon',
        label: 'For a Rainy Afternoon',
        venueName: 'Mercado Central de San Pedro',
        placeId: 'san-pedro-market',
        editorialNote: 'Covered highland market bursting with warm broths, cacao, and woven wool.',
      },
      {
        mood: 'Sunday Morning',
        label: 'For a Sunday Morning',
        venueName: 'Sacsayhuamán Citadel',
        placeId: 'sacsayhuaman',
        editorialNote: 'Crisp mountain air and extraordinary panoramic stonework above town.',
      },
    ],
  },

  maldives: {
    destinationId: 'maldives',
    welcomeHeadline: 'Welcome to the Malé Atolls',
    welcomeIntro:
      'Scattered like turquoise ink across the Indian Ocean, the Malé Atolls invite a rare sensory hush where the horizon dissolves into glass-calm lagoons and coral reefs. Beyond overwater serenity lies a proud maritime nation of coral-stone mosques, dhoni boatbuilders, and lively island harbours.',
    bestFor: [
      'Translucent lagoon & coral reef retreats',
      'Barefoot sunset dining over open water',
      'Local island cultural & harbour walks',
      'Unhurried wellness & stargazing',
    ],
    bestTimeHeadline: 'November–April',
    bestTimeDetail:
      'The northeast dry monsoon delivers crystalline underwater visibility, gentle breezes, and calm inter-atoll crossings.',
    neighbourhoods: [
      {
        name: 'North Malé Lagoon Atolls',
        vibe: 'Luminous, secluded, barefoot-refined',
        highlight: 'Sandbanks, house reefs, and timber decks suspended over glassy aquamarine shallows.',
      },
      {
        name: 'Historic Malé Quarter',
        vibe: 'Maritime, storied, compact',
        highlight: '17th-century carved coral-stone architecture and shaded banyan squares.',
      },
      {
        name: 'Hulhumalé East Shoreline',
        vibe: 'Breezy, local, family-friendly',
        highlight: 'Palm-lined oceanfront promenade ideal for sunrise walks and cafés.',
      },
      {
        name: 'South Malé Channel Islands',
        vibe: 'Wild, reef-rich, adventurous',
        highlight: 'Deep azure channels celebrated for drifting snorkels and tranquil local guesthouses.',
      },
    ],
    signatureExperiences: [
      {
        title: 'First-Light Reef Drift',
        timing: '07:00 – 08:30',
        description:
          'Slip into warm, still water as angled morning sunbeams illuminate parrotfish and branching coral gardens.',
      },
      {
        title: 'Dhoni Sail Toward the Horizon',
        timing: 'Golden Hour',
        description:
          'Glide across smooth atoll channels aboard a traditional curved-prow wooden vessel as the sky turns amber and violet.',
      },
      {
        title: 'Harbour Walk & Short Eats in Malé',
        timing: 'Mid-Morning',
        description:
          'Stroll the vibrant waterfront market and sample spiced tuna mas huni with freshly pressed island coconut.',
      },
      {
        title: 'Zero-Light-Pollution Stargazing',
        timing: 'After Dark',
        description:
          'Stretch out on a quiet jetty listening only to gentle reef swell beneath an uninterrupted equatorial sky.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'North Malé Overwater Lagoon Retreats',
        placeId: 'maldives-atoll-overwater-villas',
        editorialNote: 'Private decks poised above crystalline shallows for milestone escapes.',
      },
      {
        mood: 'Sunday Morning',
        label: 'For a Sunday Morning',
        venueName: 'North Malé Coral Lagoon Point',
        placeId: 'hulhumale-reef',
        editorialNote: 'Peaceful coastal sunrise light and calm reef-edge waters.',
      },
      {
        mood: 'Rainy Afternoon',
        label: 'For a Rainy Afternoon',
        venueName: 'Malé Local Produce & Harbour Market',
        placeId: 'male-fish-market',
        editorialNote: 'Covered harbourside stalls showcasing tropical fruit, smoked fish, and island life.',
      },
    ],
  },

  'cape-town': {
    destinationId: 'cape-town',
    welcomeHeadline: 'Welcome to Cape Town',
    welcomeIntro:
      'Few cities on earth stage geography with Cape Town’s theatrical grace: sandstone cliffs plunging toward two oceans, fynbos botanical slopes, and centuries-old Cape Dutch wine estates tucked minutes from contemporary design studios.',
    bestFor: [
      'Dramatic coastal & mountain scenery',
      'Constantia vineyard gastronomy',
      'Botanical gardens & fynbos trails',
      'Contemporary African art & design',
    ],
    bestTimeHeadline: 'November–April',
    bestTimeDetail:
      'Warm summer and golden autumn months bring clear Table Mountain mornings, long Atlantic sunsets, and vineyard harvest energy.',
    neighbourhoods: [
      {
        name: 'Constantia Valley',
        vibe: 'Leafy, historic, epicurean',
        highlight: 'Oak-lined estates and sunlit wine-farm verandas nestled against Table Mountain’s back slopes.',
      },
      {
        name: 'Bo-Kaap & De Waterkant',
        vibe: 'Vibrant, storied, design-forward',
        highlight: 'Jewel-toned heritage facades, spice aromas, and boutique cafés.',
      },
      {
        name: 'Camps Bay & Clifton',
        vibe: 'Sun-drenched, glamorous, ocean-carved',
        highlight: 'Granite boulders framing sheltered white coves beneath the Twelve Apostles peaks.',
      },
      {
        name: 'Kalk Bay',
        vibe: 'Bohemian, salty, unhurried',
        highlight: 'Working fishing harbour, independent bookshops, and tidal ocean pools.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Sunrise Above the Clouds on Table Mountain',
        timing: 'Early Morning',
        description:
          'Catch the first clear weather window to look out across Robben Island, Lion’s Head, and the sweeping Cape Peninsula.',
      },
      {
        title: 'Canopy Walkway Through Kirstenbosch',
        timing: 'Sunday Morning',
        description:
          'Float above indigenous silver trees and proteas on the curved timber Boomslang walkway backed by sheer mountain buttresses.',
      },
      {
        title: 'Long Lunch Among Constantia Vines',
        timing: 'Afternoon',
        description:
          'Savour seasonal Cape produce and crisp cool-climate vintages beneath centuries-old oaks.',
      },
      {
        title: 'Atlantic Sundowner Promenade',
        timing: 'Sunset',
        description:
          'Watch the sky shift tangerine over the Atlantic swell from the Sea Point boardwalk or Signal Hill.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Constantia Valley Vineyard Fine Dining Tables',
        placeId: 'cape-town-constantia-dining',
        editorialNote: 'Estate gastronomy surrounded by sunlit vines and mountain shadows.',
      },
      {
        mood: 'Sunday Morning',
        label: 'For a Sunday Morning',
        venueName: 'Kirstenbosch National Botanical Garden',
        placeId: 'kirstenbosch',
        editorialNote: 'World-renowned fynbos lawns and elevated forest canopy trails.',
      },
      {
        mood: 'Romantic Evening',
        label: 'For a Romantic Evening',
        venueName: 'Table Mountain National Park',
        placeId: 'table-mountain',
        editorialNote: 'Dramatic twilight ridges glowing above both oceans.',
      },
    ],
  },

  bali: {
    destinationId: 'bali',
    welcomeHeadline: 'Welcome to Ubud & Bali',
    welcomeIntro:
      'In Bali’s emerald uplands around Ubud, daily life moves to the gentle rhythm of incense offerings, gamelan rehearsals, and spring water cascading through centuries-old subak rice terraces. Step past busy main roads and you discover serene river gorges and open-air pavilions.',
    bestFor: [
      'Jungle river sanctuaries & restorative wellness',
      'UNESCO-recognized subak rice landscapes',
      'Woodcarving, silverwork & temple ceremonies',
      'Farm-to-table Balinese spice kitchens',
    ],
    bestTimeHeadline: 'May–September',
    bestTimeDetail:
      'Dry-season days offer bright mornings across the ridges and cool tropical evenings ideal for open-air dining.',
    neighbourhoods: [
      {
        name: 'Sayan & Ayung River Valley',
        vibe: 'Secluded, lush, deeply restorative',
        highlight: 'Canopy-level sanctuaries hovering above misty tropical ravines.',
      },
      {
        name: 'Penestanan',
        vibe: 'Artistic, tranquil, footpath-only',
        highlight: 'Quiet rice-field lanes dotted with painters’ studios and organic cafés.',
      },
      {
        name: 'Tegallalang Highlands',
        vibe: 'Sculptural, verdant, timeless',
        highlight: 'Steep emerald terraces watered by traditional cooperative irrigation channels.',
      },
      {
        name: 'Ubud Palace & Market Quarter',
        vibe: 'Ceremonial, aromatic, creative',
        highlight: 'Carved sandstone gates, evening dance courtyards, and craft galleries.',
      },
    ],
    signatureExperiences: [
      {
        title: 'First-Light Walk Along Campuhan Ridge',
        timing: '06:00 – 07:30',
        description:
          'Follow the paved hilltop spine between two lush river valleys while morning dew lifts off the palms.',
      },
      {
        title: 'Quiet Subak Stroll Above Tegallalang',
        timing: 'Early Morning',
        description:
          'Admire the layered geometry of irrigated terraces before midday warmth settles into the valley.',
      },
      {
        title: 'Rainy-Afternoon Spa & Jamu Ritual',
        timing: 'Afternoon',
        description:
          'Listen to warm tropical rain drum on coconut fronds while sipping fresh turmeric-ginger jamu above the gorge.',
      },
      {
        title: 'Candlelit Courtyard Gamelan Performance',
        timing: 'Evening',
        description:
          'Experience shimmering bronze percussion and classical storytelling beneath carved temple banyan trees.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Ayung River Valley Jungle Pavilions',
        placeId: 'bali-ayung-valley-sanctuary',
        editorialNote: 'Open-air valley sanctuaries suspended above Ubud’s emerald gorge.',
      },
      {
        mood: 'Hidden Escape',
        label: 'For a Hidden Escape',
        venueName: 'Campuhan Ridge Walk',
        placeId: 'campuhan-ridge',
        editorialNote: 'Breezy highland ridge path framed by palms and quiet hillside cafés.',
      },
      {
        mood: 'Sunday Morning',
        label: 'For a Sunday Morning',
        venueName: 'Tegallalang Subak Rice Terraces',
        placeId: 'tegallalang',
        editorialNote: 'Iconic stepped emerald valleys best savoured in soft dawn light.',
      },
    ],
  },

  paris: {
    destinationId: 'paris',
    welcomeHeadline: 'Welcome to Paris',
    welcomeIntro:
      'Paris is an enduring masterclass in light, proportion, and unhurried pleasure. Whether lingering over espresso on a zinc counter in Saint-Germain or tracing Impressionist brushstrokes beneath Beaux-Arts glass, the city’s finest moments happen when you leave room in the afternoon for serendipity.',
    bestFor: [
      'World-class museums & architectural salons',
      'Bistro gastronomy & Left Bank pâtisseries',
      'Canal-side strolls & hidden courtyards',
      'Private art curation & twilight Seine walks',
    ],
    bestTimeHeadline: 'April–June & September–October',
    bestTimeDetail:
      'Chestnut trees bloom along the boulevards in spring, while golden autumn brings crisp museum afternoons and luminous terrace evenings.',
    neighbourhoods: [
      {
        name: 'Saint-Germain-des-Prés',
        vibe: 'Literary, polished, timelessly chic',
        highlight: 'Bookshops, antique galleries, and storied Left Bank dining rooms.',
      },
      {
        name: 'Le Marais & Place des Vosges',
        vibe: 'Aristocratic, creative, intimate',
        highlight: '17th-century stone courtyards, perfumeries, and independent ateliers.',
      },
      {
        name: 'Canal Saint-Martin',
        vibe: 'Breezy, local, effortlessly cool',
        highlight: 'Iron footbridges, chestnut-lined quays, and neighbourhood bakeries.',
      },
      {
        name: 'Île Saint-Louis',
        vibe: 'Hushed, village-like, river-wrapped',
        highlight: 'A peaceful pocket of classical limestone mansions moored in the centre of the Seine.',
      },
      {
        name: 'Montmartre Backstreets',
        vibe: 'Cobbled, leafy, nostalgic',
        highlight: 'Quiet hillside vineyards and ivy-covered staircases away from main squares.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Impressionist Light Beneath Musée d’Orsay’s Clock',
        timing: 'Late Morning or Rainy Afternoon',
        description:
          'Admire Monet, Degas, and Van Gogh inside the soaring vaulted nave of a Belle Époque railway station.',
      },
      {
        title: 'Sunday Morning Pastry Walk by Canal Saint-Martin',
        timing: '09:00 – 11:00',
        description:
          'Cross arched cast-iron footbridges with a warm flaky croissant as lock gates slowly lift barges through the canal.',
      },
      {
        title: 'Blue Hour Along the Seine Bookstalls',
        timing: 'Dusk',
        description:
          'Stroll between Pont Neuf and Île Saint-Louis as limestone bridges turn warm gold against the twilight river.',
      },
      {
        title: 'Curated Private Architectural Walk',
        timing: 'Afternoon',
        description:
          'Uncover hidden glass-roofed 19th-century shopping passages and courtyard mansions rarely spotted from main boulevards.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Saint-Germain Fine Gastronomy & Sommelier Tables',
        placeId: 'paris-saint-germain-tasting',
        editorialNote: 'Refined Left Bank tasting menus paired with classic French cellar craft.',
      },
      {
        mood: 'Rainy Afternoon',
        label: 'For a Rainy Afternoon',
        venueName: 'Musée d’Orsay',
        placeId: 'musee-dorsay',
        editorialNote: 'Soaring glass-vaulted galleries sheltering iconic 19th-century masterpieces.',
      },
      {
        mood: 'Hidden Escape',
        label: 'For a Hidden Escape',
        venueName: 'Canal Saint-Martin Footbridges',
        placeId: 'canal-saint-martin',
        editorialNote: 'Tree-shaded waterside benches and unhurried neighbourhood cafés.',
      },
      {
        mood: 'Romantic Evening',
        label: 'For a Romantic Evening',
        venueName: 'Claire — Private Louvre & Architecture Curator Walks',
        placeId: 'paris-private-art-guide',
        editorialNote: 'Intimate architectural storytelling across illuminated historic courtyards.',
      },
    ],
  },

  singapore: {
    destinationId: 'singapore',
    welcomeHeadline: 'Welcome to Singapore',
    welcomeIntro:
      'A luminous garden metropolis where tropical rainforest canopies weave directly through heritage shophouses and futuristic glass conservatories. Singapore transitions effortlessly from UNESCO-celebrated hawker mastery at noon to white-tablecloth refinement beneath Marina Bay’s twilight skyline.',
    bestFor: [
      'Biophilic architecture & botanical domes',
      'UNESCO-listed hawker & Peranakan cuisine',
      'Heritage shophouse districts & galleries',
      'Effortless walkable & rail connectivity',
    ],
    bestTimeHeadline: 'February–April & July–September',
    bestTimeDetail:
      'Warm equatorial temperatures remain steady year-round, with crisp air-conditioned conservatories and covered walkways built for brief tropical showers.',
    neighbourhoods: [
      {
        name: 'Civic District & Marina Bay',
        vibe: 'Grand, architectural, waterfront-polished',
        highlight: 'Neoclassical museums, river promenades, and iconic botanical skywalks.',
      },
      {
        name: 'Tiong Bahru',
        vibe: 'Art Deco, leafy, indie-curated',
        highlight: '1930s curved-balcony residences housing artisan bakeries and independent bookshops.',
      },
      {
        name: 'Joo Chiat & Katong',
        vibe: 'Pastel, Peranakan, flavour-rich',
        highlight: 'Ornate ceramic-tiled terrace houses and heritage laksa kitchens.',
      },
      {
        name: 'Chinatown & Tanjong Pagar',
        vibe: 'Dynamic, aromatic, storied',
        highlight: 'Lantern-hung shophouses bridging traditional tea houses and acclaimed hawker stalls.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Cloud Forest Mist Inside Gardens by the Bay',
        timing: 'Midday Escape',
        description:
          'Step into cool highland mist beside a soaring indoor waterfall and orchid-draped aerial walkways.',
      },
      {
        title: 'Heritage Hawker Tasting at Maxwell',
        timing: 'Late Morning',
        description:
          'Beat the lunch rush to sample fragrant Hainanese dishes, crisp popiah, and fresh sugarcane juice alongside locals.',
      },
      {
        title: 'Shophouse Stroll Through Tiong Bahru',
        timing: 'Sunday Morning',
        description:
          'Wander quiet Art Deco lanes for pour-over coffee, heritage murals, and local market pastries.',
      },
      {
        title: 'Twilight Reflection Along Marina Bay',
        timing: 'Evening',
        description:
          'Watch the Supertree canopy and waterfront skyline illuminate above calm harbour water.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Civic District Heritage Grand Suites',
        placeId: 'singapore-marina-heritage-suites',
        editorialNote: 'Timeless colonial-era elegance steps from museums and waterfront promenades.',
      },
      {
        mood: 'Romantic Evening',
        label: 'For a Romantic Evening',
        venueName: 'Gardens by the Bay',
        placeId: 'gardens-by-the-bay',
        editorialNote: 'Illuminated tropical conservatories and breezy skyway views after dusk.',
      },
      {
        mood: 'Rainy Afternoon',
        label: 'For a Rainy Afternoon',
        venueName: 'Maxwell Food Centre',
        placeId: 'maxwell-food-centre',
        editorialNote: 'Covered culinary landmark bursting with comforting wok aromas and heritage recipes.',
      },
    ],
  },

  lisbon: {
    destinationId: 'lisbon',
    welcomeHeadline: 'Welcome to Lisbon',
    welcomeIntro:
      'Bathed in luminous Atlantic light across seven terraced hills, Lisbon charms with hand-painted azulejo tiles, rattling yellow trams, and soulful fado drifting out of limestone doorways. Every steep climb rewards you with a tiled miradouro overlooking terracotta roofs and the wide Tagus estuary.',
    bestFor: [
      'Tiled hillside viewpoints & Atlantic light',
      'Contemporary seafood & pastry culture',
      'Intimate fado alleys & historic trams',
      'Unhurried riverfront promenades',
    ],
    bestTimeHeadline: 'April–June & September–October',
    bestTimeDetail:
      'Jacaranda trees turn avenues violet in late spring, while warm autumn evenings linger pleasantly along sunlit outdoor terraces.',
    neighbourhoods: [
      {
        name: 'Alfama',
        vibe: 'Labyrinthine, soulful, sun-warmed',
        highlight: 'Lisbon’s oldest hillside quarter of stone stairways, bougainvillea, and fado taverns.',
      },
      {
        name: 'Chiado & Carmo',
        vibe: 'Refined, literary, café-filled',
        highlight: 'Elegant 19th-century squares, historic bookshops, and acclaimed tasting rooms.',
      },
      {
        name: 'Príncipe Real',
        vibe: 'Botanical, boutique, effortlessly stylish',
        highlight: 'Cedar-shaded garden plaza surrounded by Portuguese design ateliers and concept stores.',
      },
      {
        name: 'Estrela & Lapa',
        vibe: 'Residential, dignified, tranquil',
        highlight: 'Quiet diplomatic avenues, leafy park benches, and neighbourhood pastelarias.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Golden Light at Miradouro de Santa Luzia',
        timing: '08:00 or Sunset',
        description:
          'Lean against blue-and-white tile panels framed by bougainvillea as ships glide down the Tagus River.',
      },
      {
        title: 'Warm Pastel de Nata & Bica Ritual',
        timing: 'Sunday Morning',
        description:
          'Stand at a marble pastry counter for blistered custard tarts dusted with cinnamon and a bold espresso.',
      },
      {
        title: 'Chiado Atlantic Tasting Dinner',
        timing: 'Evening',
        description:
          'Explore modern Portuguese coastal flavours celebrating line-caught fish, olive oil, and Douro vintages.',
      },
      {
        title: 'Twilight Tram Ride Through Quiet Hills',
        timing: 'Late Evening',
        description:
          'Hear the brass bell echo through narrow curved streets once daytime crowds disperse.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Chiado Atlantic Tasting Rooms',
        placeId: 'lisbon-chiado-tasting-table',
        editorialNote: 'Refined Portuguese coastal tasting courses in Lisbon’s literary heart.',
      },
      {
        mood: 'Romantic Evening',
        label: 'For a Romantic Evening',
        venueName: 'Miradouro de Santa Luzia',
        placeId: 'alfama-miradouro',
        editorialNote: 'Tile-framed pergola glowing above Alfama’s terracotta cascade at dusk.',
      },
      {
        mood: 'Sunday Morning',
        label: 'For a Sunday Morning',
        venueName: 'Miradouro de Santa Luzia',
        placeId: 'alfama-miradouro',
        editorialNote: 'Quiet early-morning river breezes and sunlit azulejo terraces.',
      },
    ],
  },

  reykjavik: {
    destinationId: 'reykjavik',
    welcomeHeadline: 'Welcome to Reykjavík',
    welcomeIntro:
      'Set where corrugated-iron Nordic cottages meet volcanic fjords and geothermal steam, Reykjavík pairs intimate creative warmth with raw sub-Arctic grandeur. Mornings smell of cardamom buns and sea salt; evenings glow inside geothermal pools or beneath dancing winter auroras.',
    bestFor: [
      'Geothermal lagoons & volcanic landscapes',
      'Nordic design, bakeries & vinyl cafés',
      'Aurora skies & midnight-sun horizons',
      'Private geological & coastal expeditions',
    ],
    bestTimeHeadline: 'June–August (Midnight Sun) & September–March (Aurora)',
    bestTimeDetail:
      'Summer stretches golden daylight past midnight for highland touring, while crisp autumn and winter nights open windows for Northern Lights.',
    neighbourhoods: [
      {
        name: '101 Downtown & Skólavörðustígur',
        vibe: 'Creative, colourful, warmly Nordic',
        highlight: 'Rainbow-painted lane climbing toward Hallgrímskirkja lined with knitwear and cafés.',
      },
      {
        name: 'Grandi Old Harbour',
        vibe: 'Maritime, industrial-chic, culinary',
        highlight: 'Converted fish-packing sheds now hosting roasteries, design studios, and sea-view dining.',
      },
      {
        name: 'Vesturbær',
        vibe: 'Neighbourhood, poetic, geothermal',
        highlight: 'Quiet residential streets anchored by a beloved local thermal swimming pool and shoreline walks.',
      },
      {
        name: 'Seltjarnarnes Peninsula',
        vibe: 'Wild, windswept, horizon-wide',
        highlight: 'Tidal lighthouse point ideal for birdwatching and dark-sky aurora scanning.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Neighbourhood Geothermal Soak at Dawn',
        timing: '07:30 – 09:00',
        description:
          'Join Reykjavík locals in steaming mineral-rich outdoor pools as crisp Atlantic air swirls overhead.',
      },
      {
        title: 'Panoramic Spire Views Over Painted Roofs',
        timing: 'Sunday Morning',
        description:
          'Admire basalt-column architecture at Hallgrímskirkja and look across Faxaflói Bay toward Mount Esja.',
      },
      {
        title: 'Private Geothermal & Lava-Field Expedition',
        timing: 'Full Day or Evening',
        description:
          'Venture beyond the ring road with a local specialist to read volcanic geology and quiet dark-sky horizons.',
      },
      {
        title: 'Cardamom Pastry & Filter Coffee Shelter',
        timing: 'Rainy Afternoon',
        description:
          'Step inside timber-lined bakeries on Skólavörðustígur while North Atlantic squalls sweep past the windows.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Sigrún — Private Geothermal & Aurora Expeditions',
        placeId: 'reykjavik-geothermal-private-guide',
        editorialNote: 'Bespoke geology, quiet hot springs, and small-group dark-sky journeys.',
      },
      {
        mood: 'Rainy Afternoon',
        label: 'For a Rainy Afternoon',
        venueName: 'Hallgrímskirkja & Skólavörðustígur',
        placeId: 'hallgrimskirkja',
        editorialNote: 'Iconic basalt-inspired sanctuary steps from cozy Nordic cafés and galleries.',
      },
      {
        mood: 'Hidden Escape',
        label: 'For a Hidden Escape',
        venueName: 'Sigrún — Private Geothermal & Aurora Expeditions',
        placeId: 'reykjavik-geothermal-private-guide',
        editorialNote: 'Uncrowded coastal viewpoints and volcanic valleys tailored to live conditions.',
      },
    ],
  },

  queenstown: {
    destinationId: 'queenstown',
    welcomeHeadline: 'Welcome to Queenstown',
    welcomeIntro:
      'Cradled along glacial Lake Whakatipu beneath the serrated Remarkables peaks, Queenstown pairs exhilarating alpine wilderness with Southern Hemisphere vineyard sophistication. Spend your morning high on a tussock saddle and your evening beside a stone fireplace with Central Otago Pinot Noir.',
    bestFor: [
      'Alpine ridge hikes & glacial lake views',
      'Luxury lakeside lodges & stone-hearth dining',
      'Central Otago Pinot Noir vineyards',
      'Crisp four-season mountain escapes',
    ],
    bestTimeHeadline: 'December–April (Hiking) & June–September (Alpine Snow)',
    bestTimeDetail:
      'Long clear summer and golden autumn days open high-country tracks, while winter dusts the Remarkables in snow for cozy fireside stays.',
    neighbourhoods: [
      {
        name: 'Lakefront & Frankton Arm',
        vibe: 'Scenic, brisk, alpine-refined',
        highlight: 'Quiet lakeside cycling paths and secluded glass-walled lodges facing the Remarkables.',
      },
      {
        name: 'Arrowtown (20 min drive)',
        vibe: 'Heritage, golden-leafed, storybook',
        highlight: 'Historic miners’ cottages, riverside walks, and intimate wine bistros.',
      },
      {
        name: 'Gibbston Valley',
        vibe: 'Vinicultural, dramatic, sunlit',
        highlight: 'River-gorge vineyards celebrated for cool-climate Pinot Noir cellars.',
      },
      {
        name: 'Kelvin Heights Peninsula',
        vibe: 'Peaceful, sunlit, panoramic',
        highlight: 'Sheltered shoreline trails looking directly across glacial water to town.',
      },
    ],
    signatureExperiences: [
      {
        title: 'Ascent to Ben Lomond Saddle',
        timing: 'Morning',
        description:
          'Climb through fragrant beech forest onto open alpine tussock with sweeping views over Lake Whakatipu.',
      },
      {
        title: 'Fireside Pinot Noir Overlooking the Remarkables',
        timing: 'Twilight',
        description:
          'Watch alpenglow turn jagged peaks soft rose while glacial water darkens to deep sapphire.',
      },
      {
        title: 'Autumn Stroll Through Arrowtown',
        timing: 'Sunday Morning',
        description:
          'Wander tree-lined avenues and stone cottages along the sparkling Arrow River.',
      },
      {
        title: 'Quiet Lakeside Reading on a Crisp Afternoon',
        timing: 'Rainy Afternoon',
        description:
          'Settle beside floor-to-ceiling lodge windows as dramatic southern cloud banks roll across the valley.',
      },
    ],
    whereWedBook: [
      {
        mood: 'A Celebration',
        label: 'For a Celebration',
        venueName: 'Lake Whakatipu Alpine Lodge Enclave',
        placeId: 'queenstown-whakatipu-lodge',
        editorialNote: 'Private lakefront architecture framed by uninterrupted Remarkables panoramas.',
      },
      {
        mood: 'Hidden Escape',
        label: 'For a Hidden Escape',
        venueName: 'Ben Lomond Saddle Track',
        placeId: 'ben-lomond-track',
        editorialNote: 'High-country beech forest and expansive tussock ridgelines above the lake.',
      },
      {
        mood: 'Romantic Evening',
        label: 'For a Romantic Evening',
        venueName: 'Lake Whakatipu Alpine Lodge Enclave',
        placeId: 'queenstown-whakatipu-lodge',
        editorialNote: 'Stone hearths, Central Otago vintages, and serene twilight reflections.',
      },
    ],
  },
};

export function getDestinationDossier(destination: Destination): DestinationDossier {
  const curated = BESPOKE_DOSSIERS[destination.id];
  if (curated) return curated;

  return {
    destinationId: destination.id,
    welcomeHeadline: `Welcome to ${destination.name}`,
    welcomeIntro: destination.summary,
    bestFor: destination.categories.length > 0 ? destination.categories : ['Cultural discovery'],
    bestTimeHeadline: destination.bestSeason,
    bestTimeDetail: `Plan around ${destination.bestSeason} for balanced seasonal conditions and local neighbourhood rhythms.`,
    neighbourhoods: [
      {
        name: `${destination.name} Historic Core`,
        vibe: 'Walkable, storied, atmospheric',
        highlight: 'Explore local landmarks, cafés, and cultural streetscapes on foot.',
      },
    ],
    signatureExperiences: [
      {
        title: `Early Morning Walk in ${destination.name}`,
        timing: 'Early Morning',
        description: 'Experience the quiet opening rhythm of local neighbourhoods before midday crowds.',
      },
    ],
    whereWedBook: [],
  };
}

/**
 * Builds the exact non-fabricating AI "Local Eyes" prompt for the existing AI Companion.
 */
export function buildLocalEyesPrompt(destination: Destination): string {
  return `Give me 3 insider 'Local Eyes' tips for ${destination.name}, ${destination.country}, focusing on hidden escapes, local rhythms, and the best time to visit popular spots.`;
}

export function buildLocalEyesContext(destination: Destination): string {
  return [
    `Bespoke Dossier — Local Eyes Insider Tips for ${destination.name}, ${destination.country} (${destination.region}).`,
    `Best Season: ${destination.bestSeason}.`,
    'STRICT NON-FABRICATION RULE: Return exactly 3 concise numbered tips focusing ONLY on general neighbourhood rhythms, timing windows, crowd-avoidance strategies, and atmospheric local customs. Do NOT invent specific unverified business or restaurant names, ticket prices, opening hours, or guaranteed availability. Clearly frame all output as an AI Suggestion only.',
  ].join(' ');
}

/**
 * Parses an ephemeral AI reply into up to 3 clean Local Eyes tip blocks for card rendering.
 */
export function parseLocalEyesTips(reply: string): string[] {
  const clean = (reply || '').trim();
  if (!clean) return [];

  // Try splitting on numbered list markers like "1.", "2.", "3."
  const numberedMatches = clean
    .split(/(?:^|\n)\s*(?:\*\*)?[1-3][.)]\s*/)
    .map((segment) => segment.replace(/\*\*/g, '').trim())
    .filter((segment) => segment.length > 15);

  if (numberedMatches.length >= 2) {
    // Drop leading preamble if split produced 4 chunks (preamble + 3 tips)
    const tips =
      numberedMatches.length > 3 ? numberedMatches.slice(numberedMatches.length - 3) : numberedMatches;
    return tips.slice(0, 3);
  }

  // Fallback: split on double newlines
  const paragraphs = clean
    .split(/\n{2,}/)
    .map((p) => p.replace(/^[-•*]\s*/, '').replace(/\*\*/g, '').trim())
    .filter((p) => p.length > 15);

  return paragraphs.slice(0, 3);
}
