import { haversineDistanceKm, resolveItemCoordinates } from '../lib/routeOptimizer';
import { FreeTimeSpot, FreeTimeSpotCategory, ItineraryItem, Place } from '../types/voyexa';

export const FREE_TIME_THEATRE_BOOKING_HINT =
  'Editorial — check the venue directly for current shows & ticket prices' as const;

export const FREE_TIME_CATEGORIES: readonly FreeTimeSpotCategory[] = [
  'Park & Garden',
  'Town & Village Life',
  'Rest & Shade',
  'Viewpoint',
  'Waterfront',
  'Theatre & Performance',
] as const;

/**
 * Curated offline Free Time Explorer dataset (4 spots × 12 destinations = 48 spots).
 * 100% offline ($0.00), catalog coordinates only (zero live GPS), no fabricated showtimes or prices.
 * Destinations with a real historic theatre/performance venue include at least one
 * 'Theatre & Performance' spot carrying the honest editorial bookingHint.
 * (Ella is a small hill-country town without a historic playhouse, so it lists four non-theatre spots.)
 */
export const FREE_TIME_SPOTS: FreeTimeSpot[] = [
  // 1. Kyoto, Japan
  {
    id: 'ft-kyoto-maruyama-park',
    destinationId: 'kyoto',
    name: 'Maruyama Park',
    category: 'Park & Garden',
    latitude: 35.0036,
    longitude: 135.781,
    editorialNote:
      'Kyoto’s oldest public park winds behind Yasaka Shrine with stone ponds and arched bridges. It is easy to wander slowly between temple visits without a tight schedule.',
    quietTip: 'Follow the upper gravel paths east toward the hillside lanterns for quieter benches.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-kyoto-gion-shirakawa',
    destinationId: 'kyoto',
    name: 'Gion Shirakawa Back Lanes',
    category: 'Town & Village Life',
    latitude: 35.0056,
    longitude: 135.7749,
    editorialNote:
      'Willow-lined stone alleys run alongside a narrow canal framed by wooden machiya townhouses. Strolling here reveals everyday Kyoto architecture at walking pace.',
    quietTip: 'Keep voices soft along residential lanes and step aside for cyclists crossing the small bridges.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-kyoto-kamogawa-stones',
    destinationId: 'kyoto',
    name: 'Kamogawa Riverbank Stepping Stones',
    category: 'Waterfront',
    latitude: 35.0297,
    longitude: 135.7717,
    editorialNote:
      'Where the Takano and Kamo rivers merge, turtle-shaped stone blocks invite a gentle crossing over shallow water. Locals gather on the grassy embankment to read and watch the sky shift.',
    quietTip: 'Bring a light jacket near dusk when river breezes turn cooler.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-kyoto-minamiza-theatre',
    destinationId: 'kyoto',
    name: 'Minamiza Theatre',
    category: 'Theatre & Performance',
    latitude: 35.0037,
    longitude: 135.7725,
    editorialNote:
      'Standing beside Shijo Bridge since the early Edo era, Minamiza is Kyoto’s historic kabuki playhouse. Its ornate gabled facade alone is worth pausing to admire from the riverbank.',
    quietTip: 'Box office signage is easiest to view before early evening crowds gather along Shijo-dori.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 2. Ella, Sri Lanka (no historic theatre/performance house — honestly excluded)
  {
    id: 'ft-ella-town-market',
    destinationId: 'ella',
    name: 'Ella Town Junction & Produce Market',
    category: 'Town & Village Life',
    latitude: 6.8667,
    longitude: 81.0469,
    editorialNote:
      'Small family stalls line the main hill road with tropical fruit, spices, and warm roti shops. Lingering near the corner bakeries offers an unhurried glimpse of daily hill-country life.',
    quietTip: 'Late morning between arriving trains tends to be calmer along the main footpath.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-ella-tea-clearing',
    destinationId: 'ella',
    name: 'Nine Arches Shaded Tea Clearing',
    category: 'Rest & Shade',
    latitude: 6.8768,
    longitude: 81.0605,
    editorialNote:
      'Broad tea-bush terraces and tall eucalyptus shade frame the approach trail above the viaduct. Visitors often pause beneath the trees to listen to mountain birds between hikes.',
    quietTip: 'Carry water and wear grippy shoes because red clay paths stay damp after afternoon mist.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-ella-gap-lookout',
    destinationId: 'ella',
    name: 'Ella Gap Ridge Lookout',
    category: 'Viewpoint',
    latitude: 6.8548,
    longitude: 81.0482,
    editorialNote:
      'From the south rim of the valley, forested ridges open out toward the southern plains of Sri Lanka. On clear mornings the layered cloud lines drift slowly across the gorge.',
    quietTip: 'Early light usually brings the clearest horizon before midday valley haze builds.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-ella-ravana-overlook',
    destinationId: 'ella',
    name: 'Ravana Falls Pool Overlook',
    category: 'Waterfront',
    latitude: 6.841,
    longitude: 81.0545,
    editorialNote:
      'Stepped rock ledges channel cool mountain runoff down the hillside beside Wellawaya Road. Pausing at the roadside viewing shelf lets you enjoy the rushing spray without committing to a climb.',
    quietTip: 'Stay well behind damp granite edges, especially after upland rain.',
    infoSource: 'Editorial',
  },

  // 3. Santorini, Greece
  {
    id: 'ft-santorini-pyrgos-lanes',
    destinationId: 'santorini',
    name: 'Pyrgos Kallistis Village Lanes',
    category: 'Town & Village Life',
    latitude: 36.3834,
    longitude: 25.4494,
    editorialNote:
      'Circular medieval alleyways spiral up to the old Venetian castle ruins at Santorini’s highest village. Whitewashed doorways, potted bougainvillea, and quiet chapels reward aimless wandering.',
    quietTip: 'Take the back stairways off the central square for shady stone walls and fewer footfalls.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-santorini-skaros-terrace',
    destinationId: 'santorini',
    name: 'Skaros Rock Terrace',
    category: 'Viewpoint',
    latitude: 36.4337,
    longitude: 25.417,
    editorialNote:
      'A volcanic headland juts into the caldera below Imerovigli, framed by steep stone terraces and wide Aegean views. You can stop on the upper viewing landing for calm coastal air without descending further.',
    quietTip: 'Sunscreen and a hat help on exposed cliffside steps during late afternoon.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-santorini-amoudi-promenade',
    destinationId: 'santorini',
    name: 'Amoudi Bay Jetty Promenade',
    category: 'Waterfront',
    latitude: 36.4606,
    longitude: 25.3712,
    editorialNote:
      'Red volcanic cliffs shelter a tiny working fishing harbor at the foot of Oia’s staircase. Wooden skiffs bob beside clear water as the cliffs catch warm evening light.',
    quietTip: 'Allow extra time for the uphill walk or arrange local transit before sunset.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-santorini-cine-kamari',
    destinationId: 'santorini',
    name: 'Cine Kamari Open-Air Cinema',
    category: 'Theatre & Performance',
    latitude: 36.3775,
    longitude: 25.481,
    editorialNote:
      'Tucked inside a walled eucalyptus garden on the eastern side of the island, Cine Kamari is a beloved outdoor cinema. Its relaxed amphitheatre feel makes it a classic island evening tradition.',
    quietTip: 'Bring a light layer for breezy island evenings after nightfall.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 4. Cusco, Peru
  {
    id: 'ft-cusco-san-blas-plaza',
    destinationId: 'cusco',
    name: 'San Blas Cobblestone Plaza',
    category: 'Town & Village Life',
    latitude: -13.5149,
    longitude: -71.9742,
    editorialNote:
      'Steep whitewashed alleys converge at the artisan quarter’s stone fountain and historic adobe church. Small workshops and balconies give this hillside square a calm creative rhythm.',
    quietTip: 'Walk uphill slowly to respect Cusco’s high altitude and rest on the shaded stone steps.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-cusco-plaza-arcades',
    destinationId: 'cusco',
    name: 'Plaza de Armas Arcade Benches',
    category: 'Rest & Shade',
    latitude: -13.5167,
    longitude: -71.9788,
    editorialNote:
      'Carved colonial portales shelter wide stone walkways around Cusco’s central square. Sitting beneath the arches is an effortless way to watch mountain clouds roll over the surrounding peaks.',
    quietTip: 'Mid-afternoon sunlight feels crisp under the colonnades while wind picks up quickly after dark.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-cusco-san-cristobal-terrace',
    destinationId: 'cusco',
    name: 'San Cristóbal Hillside Terrace',
    category: 'Viewpoint',
    latitude: -13.5125,
    longitude: -71.981,
    editorialNote:
      'Just above the historic center, this broad terrace overlooks Cusco’s terracotta rooftops and church spires. It offers sweeping valley perspective without entering a ticketed ruin.',
    quietTip: 'Pause halfway up the cobblestone steps to catch your breath and look back toward the cathedral domes.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-cusco-teatro-municipal',
    destinationId: 'cusco',
    name: 'Teatro Municipal Daniel Alomía Robles',
    category: 'Theatre & Performance',
    latitude: -13.5179,
    longitude: -71.9818,
    editorialNote:
      'Located a few blocks off the Plaza de Armas, Cusco’s historic municipal theatre hosts regional music, folk dance, and stage works. Its classic lobby and timber hall preserve decades of Andean performing arts.',
    quietTip: 'Ask at the entrance desk during daytime hours for printed cultural program notices.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 5. Malé Atolls, Maldives
  {
    id: 'ft-maldives-sultan-park',
    destinationId: 'maldives',
    name: 'Sultan Park (Rasrani Bageecha)',
    category: 'Park & Garden',
    latitude: 4.1782,
    longitude: 73.5105,
    editorialNote:
      'Shaded banyan trees and water lilies create a cool green refuge on the former royal palace grounds in central Malé. It is a welcome break from sunny harbour streets.',
    quietTip: 'Visit under the tree canopy around midday when island streets are brightest.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-maldives-lonuziyaaraiy-park',
    destinationId: 'maldives',
    name: 'Lonuziyaaraiy Park',
    category: 'Rest & Shade',
    latitude: 4.1726,
    longitude: 73.5163,
    editorialNote:
      'Fringed by palms and landscaped walkways along the eastern edge of Malé, this breezy park feels spacious and relaxed. Benches overlook the reef wall and passing boats.',
    quietTip: 'Late afternoon brings steady sea breezes and soft pastel skies over the lagoon.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-maldives-rasfannu-promenade',
    destinationId: 'maldives',
    name: 'Rasfannu Artificial Beach Promenade',
    category: 'Waterfront',
    latitude: 4.1731,
    longitude: 73.5015,
    editorialNote:
      'Curved seawalls shelter a calm sandy cove facing west across the Indian Ocean. Local families stroll the boardwalk to watch sunset fade behind neighboring islands.',
    quietTip: 'Carry modest swimwear or light linen cover-ups in keeping with public island customs.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-maldives-olympus-cinema',
    destinationId: 'maldives',
    name: 'Olympus Cinema',
    category: 'Theatre & Performance',
    latitude: 4.1745,
    longitude: 73.5131,
    editorialNote:
      'First opened in the late 1950s, Olympus is Malé’s historic national cinema and cultural performance hall. It has long served as a gathering space for Maldivian film, music, and stage events.',
    quietTip: 'Check the noticeboard outside the main gate when passing through central Malé.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 6. Cape Town, South Africa
  {
    id: 'ft-cape-town-companys-garden',
    destinationId: 'cape-town',
    name: "Company's Garden",
    category: 'Park & Garden',
    latitude: -33.9265,
    longitude: 18.4173,
    editorialNote:
      'Oak-lined paths bisect Cape Town’s historic botanical park between Parliament and the Iziko museums. Benches beneath century-old trees make it an ideal pause in the City Bowl.',
    quietTip: 'Look for the historic heritage pear tree and quiet side lawns off Queen Victoria Street.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-cape-town-signal-hill',
    destinationId: 'cape-town',
    name: 'Signal Hill Sunset Ridge',
    category: 'Viewpoint',
    latitude: -33.9175,
    longitude: 18.4026,
    editorialNote:
      'This broad hillside ridge overlooks Table Bay, Robben Island, and the Atlantic seaboard on two sides. Travellers bring warm layers to watch city lights flicker on below.',
    quietTip: 'Cape Town’s coastal wind drops temperatures sharply after sunset, so bring a windbreaker.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-cape-town-sea-point-promenade',
    destinationId: 'cape-town',
    name: 'Sea Point Promenade',
    category: 'Waterfront',
    latitude: -33.9143,
    longitude: 18.3879,
    editorialNote:
      'A wide paved oceanfront path stretches past grassy lawns, tidal pools, and public sculptures along the Atlantic. It welcomes runners, families, and slow evening walkers alike.',
    quietTip: 'Morning walks often catch calm glassy swells and crisp light on Lion’s Head.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-cape-town-artscape-theatre',
    destinationId: 'cape-town',
    name: 'Artscape Theatre Centre',
    category: 'Theatre & Performance',
    latitude: -33.9182,
    longitude: 18.4285,
    editorialNote:
      'Artscape is Cape Town’s flagship performing arts centre hosting opera, ballet, symphonic music, and contemporary South African theatre. Its spacious foyers celebrate local visual and stage craft.',
    quietTip: 'Allow a few extra minutes before performances to walk the plaza facing Table Mountain.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 7. Ubud & Bali, Indonesia
  {
    id: 'ft-bali-campuhan-ridge',
    destinationId: 'bali',
    name: 'Campuhan Ridge Walk',
    category: 'Viewpoint',
    latitude: -8.5016,
    longitude: 115.2546,
    editorialNote:
      'A gently paved crest trail threads between two lush river valleys north of central Ubud. Tall grass slopes and palm silhouettes feel peaceful minutes away from town traffic.',
    quietTip: 'Start near dawn for cool highland air and long shadows across the valley floor.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-bali-ubud-market-courtyard',
    destinationId: 'bali',
    name: 'Ubud Traditional Market Courtyard',
    category: 'Town & Village Life',
    latitude: -8.5068,
    longitude: 115.263,
    editorialNote:
      'Woven baskets, hand-dyed textiles, and ceremonial offerings fill the lanes around Jalan Raya Ubud. Watching daily market rhythms offers genuine insight into Balinese craft and hospitality.',
    quietTip: 'Step into quieter side streets just east of the main intersection for calm gallery windows.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-bali-saraswati-terrace',
    destinationId: 'bali',
    name: 'Taman Saraswati Lotus Terrace',
    category: 'Rest & Shade',
    latitude: -8.5064,
    longitude: 115.261,
    editorialNote:
      'Carved sandstone gates rise behind wide lotus ponds right off Ubud’s main street. Pausing on the outer walkway brings instant quiet beneath floating green lily pads.',
    quietTip: 'Morning light reflects cleanly off the temple stonework across still pond water.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-bali-ubud-palace-stage',
    destinationId: 'bali',
    name: 'Ubud Palace (Puri Saren Agung) Stage',
    category: 'Theatre & Performance',
    latitude: -8.5067,
    longitude: 115.2625,
    editorialNote:
      'The historic royal courtyard of Puri Saren Agung serves as a traditional open-air venue for classical Balinese dance and gamelan music. Intricately carved banyan gates frame the evening stage.',
    quietTip: 'Dress respectfully when entering temple-adjacent palace courtyards.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 8. Paris, France
  {
    id: 'ft-paris-jardin-luxembourg',
    destinationId: 'paris',
    name: 'Jardin du Luxembourg',
    category: 'Park & Garden',
    latitude: 48.8462,
    longitude: 2.3372,
    editorialNote:
      'Chestnut-lined promenades surround a broad octagonal basin where classic green metal chairs invite unhurried reading. Statue gardens and quiet orchard corners give the Left Bank a restful heartbeat.',
    quietTip: 'Head toward the southwestern Medici Fountain alley for dappled shade and quieter seating.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-paris-place-des-vosges',
    destinationId: 'paris',
    name: 'Place des Vosges Arcades',
    category: 'Rest & Shade',
    latitude: 48.8556,
    longitude: 2.3655,
    editorialNote:
      'Symmetrical red-brick townhouses wrap around Paris’s oldest planned square in the Marais. Covered stone arcades offer shelter during passing showers and peaceful lawns when sunny.',
    quietTip: 'Corner benches under the northern gallery feel hushed even on lively weekend afternoons.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-paris-canal-saint-martin',
    destinationId: 'paris',
    name: 'Canal Saint-Martin Towpath',
    category: 'Waterfront',
    latitude: 48.8712,
    longitude: 2.3654,
    editorialNote:
      'Iron footbridges arch over quiet water locks flanked by plane trees and neighborhood bakeries. Walking the stone quay is a favorite way to experience everyday Parisian life.',
    quietTip: 'Stop beside the lock gates to watch passing canal boats slowly change water level.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-paris-palais-garnier',
    destinationId: 'paris',
    name: 'Palais Garnier',
    category: 'Theatre & Performance',
    latitude: 48.872,
    longitude: 2.3316,
    editorialNote:
      'Completed in 1875, Palais Garnier is Paris’s grand Beaux-Arts opera house famed for its marble staircase and gilded auditorium. Even admiring the sculpted facade from the plaza feels timeless.',
    quietTip: 'The quieter side loggias along Rue Scribe show fine stonework away from the front steps.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 9. Singapore
  {
    id: 'ft-singapore-botanic-gardens',
    destinationId: 'singapore',
    name: 'Singapore Botanic Gardens',
    category: 'Park & Garden',
    latitude: 1.3138,
    longitude: 103.8159,
    editorialNote:
      'A UNESCO-listed tropical garden filled with rain trees, palm valleys, and reflective swan lakes stretches across central Singapore. Its broad paved loops stay calm and breezy for slow morning strolls.',
    quietTip: 'Carry water and enter near Tanglin Gate for wide shaded heritage tree walks.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-singapore-tiong-bahru',
    destinationId: 'singapore',
    name: 'Tiong Bahru Walk-Up Quarter',
    category: 'Town & Village Life',
    latitude: 1.2847,
    longitude: 103.833,
    editorialNote:
      'Low-rise Art Deco curved apartment blocks frame calm neighborhood lanes lined with bookshops and traditional kopi stalls. It offers a relaxed contrast to downtown skyscrapers.',
    quietTip: 'Wander the shaded ground-floor five-foot ways during warm midday hours.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-singapore-marina-barrage',
    destinationId: 'singapore',
    name: 'Marina Barrage Green Roof',
    category: 'Waterfront',
    latitude: 1.2806,
    longitude: 103.8712,
    editorialNote:
      'A sloping rooftop lawn bridges the freshwater reservoir and the open strait with panoramic skyline views. Steady harbor winds draw kite flyers and evening loungers alike.',
    quietTip: 'Late afternoon brings softer coastal glare and cool breezes across the grassy terrace.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-singapore-esplanade',
    destinationId: 'singapore',
    name: 'Esplanade – Theatres on the Bay',
    category: 'Theatre & Performance',
    latitude: 1.2895,
    longitude: 103.8558,
    editorialNote:
      'Recognizable by its sun-shaded spiky shells along Marina Bay, Esplanade is Singapore’s premier performing arts centre. Its waterfront concourse and outdoor amphitheatre connect architecture with live culture.',
    quietTip: 'The outdoor bayfront boardwalk outside the main doors is breezy for a calm pause before dusk.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 10. Lisbon, Portugal
  {
    id: 'ft-lisbon-principe-real',
    destinationId: 'lisbon',
    name: 'Jardim do Príncipe Real',
    category: 'Park & Garden',
    latitude: 38.7163,
    longitude: -9.1489,
    editorialNote:
      'A spreading century-old cedar canopies the centre of this hillside neighborhood park above Bairro Alto. Stone kiosks and shaded benches create an unhurried afternoon pause.',
    quietTip: 'Sit on the inner ring benches beneath the cedar branches to enjoy cool dappled shade.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-lisbon-senhora-do-monte',
    destinationId: 'lisbon',
    name: 'Miradouro da Senhora do Monte',
    category: 'Viewpoint',
    latitude: 38.7192,
    longitude: -9.1331,
    editorialNote:
      'High in Graça, this hilltop terrace opens a sweeping view over São Jorge Castle, Alfama’s rooftops, and the Tagus River. Pine trees frame the stone balustrade as trams rattle below.',
    quietTip: 'Wear comfortable walking shoes for the steep tiled streets climbing from Mouraria.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-lisbon-ribeira-das-naus',
    destinationId: 'lisbon',
    name: 'Ribeira das Naus Waterfront',
    category: 'Waterfront',
    latitude: 38.7059,
    longitude: -9.1422,
    editorialNote:
      'Wide stone steps descend straight to the Tagus estuary between Praça do Comércio and Cais do Sodré. It is an inviting spot to sit beside lapping river water and watch ferries cross.',
    quietTip: 'Afternoon light gleams across the suspension bridge, though Atlantic breezes feel brisk.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-lisbon-d-maria-ii',
    destinationId: 'lisbon',
    name: 'Teatro Nacional D. Maria II',
    category: 'Theatre & Performance',
    latitude: 38.7145,
    longitude: -9.1396,
    editorialNote:
      'Anchoring the north end of Rossio Square, this neoclassical national theatre dates to the mid-19th century. Its columned portico overlooks Lisbon’s patterned limestone mosaic pavements.',
    quietTip: 'Pause across the square’s fountains to take in the full facade and pediment sculpture.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 11. Reykjavík, Iceland
  {
    id: 'ft-reykjavik-hljomskalagardurinn',
    destinationId: 'reykjavik',
    name: 'Hljómskálagarðurinn Park',
    category: 'Park & Garden',
    latitude: 64.1426,
    longitude: -21.9422,
    editorialNote:
      'South of Tjörnin pond, open lawns, birches, and footbridges create a peaceful pocket of greenery in central Reykjavík. Sculpture paths link easily to the surrounding residential streets.',
    quietTip: 'Walk along the southern duck pond edge when the northern shoreline feels breezy.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-reykjavik-laugavegur-lanes',
    destinationId: 'reykjavik',
    name: 'Laugavegur Side Streets & Squares',
    category: 'Town & Village Life',
    latitude: 64.1456,
    longitude: -21.9269,
    editorialNote:
      'Corrugated-iron houses painted in deep reds, ochres, and blues line the quiet residential lanes branching off Laugavegur. Exploring on foot reveals independent design studios and cozy reading corners.',
    quietTip: 'Layer up even in mild weather because Nordic coastal gusts change quickly between blocks.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-reykjavik-sun-voyager-shore',
    destinationId: 'reykjavik',
    name: 'Sólfar (Sun Voyager) Shore Path',
    category: 'Waterfront',
    latitude: 64.1476,
    longitude: -21.9223,
    editorialNote:
      'A paved coastal trail follows Faxaflói Bay toward Mount Esja past Reykjavík’s iconic steel boat sculpture. Clear northern air brings crisp mountain reflections across the harbor water.',
    quietTip: 'Check footing along sea-sprayed basalt stones during windy high-tide hours.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-reykjavik-harpa',
    destinationId: 'reykjavik',
    name: 'Harpa Concert Hall',
    category: 'Theatre & Performance',
    latitude: 64.1504,
    longitude: -21.9324,
    editorialNote:
      'Set beside the Old Harbour, Harpa’s geometric glass facade shifts color with the Icelandic sky and sea light. Public atrium walkways offer sheltered harbor views even on rainy days.',
    quietTip: 'Step inside the calm ground-floor lobby to warm up and admire the basalt-inspired glasswork.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },

  // 12. Queenstown, New Zealand
  {
    id: 'ft-queenstown-gardens',
    destinationId: 'queenstown',
    name: 'Queenstown Gardens Peninsula',
    category: 'Park & Garden',
    latitude: -45.0355,
    longitude: 168.6596,
    editorialNote:
      'A forested botanical peninsula juts into Lake Wakatipu just minutes from town. Flat gravel loops wind beneath towering conifers with steady alpine peak views across the water.',
    quietTip: 'Take the western shoreline path for tranquil lake reflections and fewer passersby.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-queenstown-earnslaw-shore',
    destinationId: 'queenstown',
    name: 'Earnslaw Park Lakefront Shore',
    category: 'Waterfront',
    latitude: -45.0324,
    longitude: 168.6591,
    editorialNote:
      'Grassy slopes and pebble beaches curve along the main bay looking straight toward the Remarkables range. Sitting near the historic jetty lets you watch gentle glacial lake ripples.',
    quietTip: 'Alpine evenings cool rapidly once the sun dips behind Cecil Peak.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-queenstown-hill-outlook',
    destinationId: 'queenstown',
    name: 'Queenstown Hill Time Walk Outlook',
    category: 'Viewpoint',
    latitude: -45.0252,
    longitude: 168.6805,
    editorialNote:
      'Above the town streets, pine-bordered switchbacks open to wide panoramas of Lake Wakatipu and surrounding alpine ridges. Turning back at the lower clearing still rewards you with mountain scale.',
    quietTip: 'Start gently and bring a windproof layer for the exposed shoulder trail.',
    infoSource: 'Editorial',
  },
  {
    id: 'ft-queenstown-memorial-centre',
    destinationId: 'queenstown',
    name: 'Queenstown Memorial Centre',
    category: 'Theatre & Performance',
    latitude: -45.0337,
    longitude: 168.6562,
    editorialNote:
      'Located beside the historic parklands on Memorial Street, this civic performance hall anchors Queenstown’s local theatre, choir, and touring concert calendar. Its modest timber-lined hall reflects long-standing community arts traditions.',
    quietTip: 'Event posters inside the foyer vestibule share upcoming community gatherings.',
    infoSource: 'Editorial',
    bookingHint: FREE_TIME_THEATRE_BOOKING_HINT,
  },
];

export function getFreeTimeSpotsForDestination(destinationId: string): FreeTimeSpot[] {
  if (!destinationId) return [];
  return FREE_TIME_SPOTS.filter((spot) => spot.destinationId === destinationId);
}

export function getFreeTimeSpotDistanceKm(
  spot: FreeTimeSpot,
  origin: { latitude: number; longitude: number }
): number {
  return haversineDistanceKm(origin.latitude, origin.longitude, spot.latitude, spot.longitude);
}

export function formatFreeTimeDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '—';
  if (km < 1) {
    return `${Math.max(50, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1)} km`;
}

/**
 * Finds the most recently completed (visited) stop with usable catalog coordinates.
 * Uses strictly static/catalog coordinates — never live GPS.
 */
export function findLastVisitedStop(
  items: ItineraryItem[],
  places: Place[]
): { item: ItineraryItem; latitude: number; longitude: number } | null {
  const visitedWithCoords = items
    .filter((item) => item.visited)
    .sort((a, b) => b.dayNumber - a.dayNumber || b.sortOrder - a.sortOrder)
    .map((item) => {
      const coords = resolveItemCoordinates(item, places);
      return coords ? { item, latitude: coords.latitude, longitude: coords.longitude } : null;
    })
    .filter(
      (entry): entry is { item: ItineraryItem; latitude: number; longitude: number } =>
        entry !== null
    );
  return visitedWithCoords[0] ?? null;
}
