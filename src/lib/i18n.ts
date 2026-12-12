import { SupportedLanguage } from '../types/voyexa';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeLabel: string;
  englishName: string;
  speechLocale: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishName: 'English', speechLocale: 'en-US' },
  { code: 'es', nativeLabel: 'Español', englishName: 'Spanish', speechLocale: 'es-ES' },
  { code: 'fr', nativeLabel: 'Français', englishName: 'French', speechLocale: 'fr-FR' },
  { code: 'ja', nativeLabel: '日本語', englishName: 'Japanese', speechLocale: 'ja-JP' },
  { code: 'si', nativeLabel: 'සිංහල', englishName: 'Sinhala', speechLocale: 'si-LK' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishName: 'Tamil', speechLocale: 'ta-IN' },
];

export interface UiDictionary {
  tagline: string;
  nav: {
    home: string;
    explore: string;
    map: string;
    trips: string;
    community: string;
    health: string;
    signIn: string;
    offlineBanner: string;
  };
  hero: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    openMapCta: string;
    planTripCta: string;
    askAi: string;
    exploreBtn: string;
    voiceLabel: string;
    voiceListening: string;
    imageSearchLabel: string;
    imageAnalyzing: string;
  };
  home: {
    activeTripEyebrow: string;
    allTrips: string;
    openPlanner: string;
    savedPlaces: string;
    viewOnMap: string;
    curatedEyebrow: string;
    trendingTitle: string;
    browseAll: string;
    communityEyebrow: string;
    recentStoriesTitle: string;
    openCommunity: string;
  };
  explore: {
    eyebrow: string;
    title: string;
    subtitle: string;
    filterPlaceholder: string;
    region: string;
    interest: string;
  };
  profile: {
    title: string;
    subtitle: string;
    languageLabel: string;
    moderationTab: string;
    accountTab: string;
  };
}

const DICTIONARIES: Record<SupportedLanguage, UiDictionary> = {
  en: {
    tagline: 'One World. One Platform. Endless Possibilities.',
    nav: {
      home: 'Home',
      explore: 'Explore',
      map: 'Global Map',
      trips: 'My Trips',
      community: 'Community',
      health: 'Health & Safety',
      signIn: 'Sign In',
      offlineBanner: 'Offline Mode — Showing cached itineraries, saved places, FX baselines, and map data.',
    },
    hero: {
      title: 'Your intelligent workspace for every journey.',
      subtitle:
        'Plan day-by-day adventures, navigate offline maps, connect in a travel community safe for families, and travel safe with $0.00 core care—all from one calm account.',
      searchPlaceholder: 'Search destinations, hidden gems, guides, food delivery, or stories...',
      openMapCta: 'Open Global Interactive Map',
      planTripCta: 'Plan a Curated Trip',
      askAi: 'Ask AI',
      exploreBtn: 'Explore',
      voiceLabel: 'Voice Search',
      voiceListening: 'Listening...',
      imageSearchLabel: 'Visual Search',
      imageAnalyzing: 'Analyzing photo...',
    },
    home: {
      activeTripEyebrow: 'Active Trip Workspace',
      allTrips: 'All trips',
      openPlanner: 'Open Planner',
      savedPlaces: 'Saved Places',
      viewOnMap: 'View on map',
      curatedEyebrow: 'Curated Global Discovery',
      trendingTitle: 'Trending Destinations',
      browseAll: 'Browse all destinations',
      communityEyebrow: 'Free Traveller & Audience Network ($0.00)',
      recentStoriesTitle: 'Recent Stories & Hidden Gems',
      openCommunity: 'Open Community Feed',
    },
    explore: {
      eyebrow: 'Global Discovery Catalog',
      title: 'Explore Destinations',
      subtitle:
        'Browse curated international destinations, hidden local gems, and service directories with transparent sourcing.',
      filterPlaceholder: 'Filter destinations...',
      region: 'Region',
      interest: 'Interest',
    },
    profile: {
      title: 'Account Profile & Unified Portal',
      subtitle:
        'Manage your Traveller/Audience profile, switch seamlessly to Business & Service Provider management, or review local governance queues.',
      languageLabel: 'Interface Language',
      moderationTab: 'Governance & Moderation Sandbox',
      accountTab: 'Profile & Business Portal',
    },
  },
  es: {
    tagline: 'Un Mundo. Una Plataforma. Posibilidades Infinitas.',
    nav: {
      home: 'Inicio',
      explore: 'Explorar',
      map: 'Mapa Global',
      trips: 'Mis Viajes',
      community: 'Comunidad',
      health: 'Salud y Seguridad',
      signIn: 'Iniciar sesión',
      offlineBanner: 'Modo sin conexión — Mostrando itinerarios, lugares guardados y mapas en caché.',
    },
    hero: {
      title: 'Descubre el mundo con claridad, privacidad y criterio local honesto.',
      subtitle:
        'Planifica itinerarios diarios con presupuestos multidivisa, explora mapas interactivos sin conexión, conecta gratis con viajeros y accede a directorios de salud transparentes desde una sola cuenta.',
      searchPlaceholder: 'Busca destinos, joyas ocultas, guías, comida o historias...',
      openMapCta: 'Abrir Mapa Interactivo Global',
      planTripCta: 'Planificar un Viaje',
      askAi: 'Preguntar a IA',
      exploreBtn: 'Explorar',
      voiceLabel: 'Búsqueda por voz',
      voiceListening: 'Escuchando...',
      imageSearchLabel: 'Búsqueda visual',
      imageAnalyzing: 'Analizando foto...',
    },
    home: {
      activeTripEyebrow: 'Espacio de Viaje Activo',
      allTrips: 'Todos los viajes',
      openPlanner: 'Abrir Planificador',
      savedPlaces: 'Lugares Guardados',
      viewOnMap: 'Ver en el mapa',
      curatedEyebrow: 'Descubrimiento Global Curado',
      trendingTitle: 'Destinos Destacados',
      browseAll: 'Ver todos los destinos',
      communityEyebrow: 'Red Gratuita de Viajeros ($0.00)',
      recentStoriesTitle: 'Historias Recientes y Joyas Ocultas',
      openCommunity: 'Abrir Comunidad',
    },
    explore: {
      eyebrow: 'Catálogo de Descubrimiento Global',
      title: 'Explorar Destinos',
      subtitle:
        'Descubre destinos internacionales, joyas locales ocultas y servicios con fuentes verificadas.',
      filterPlaceholder: 'Filtrar destinos...',
      region: 'Región',
      interest: 'Interés',
    },
    profile: {
      title: 'Perfil y Portal Unificado',
      subtitle:
        'Administra tu perfil de Viajero, cambia al Portal de Negocios o revisa las colas de moderación locales.',
      languageLabel: 'Idioma de la Interfaz',
      moderationTab: 'Consola de Gobernanza y Moderación',
      accountTab: 'Perfil y Portal de Negocios',
    },
  },
  fr: {
    tagline: 'Un Monde. Une Plateforme. Des Possibilités Infinies.',
    nav: {
      home: 'Accueil',
      explore: 'Explorer',
      map: 'Carte Mondiale',
      trips: 'Mes Voyages',
      community: 'Communauté',
      health: 'Santé & Sécurité',
      signIn: 'Connexion',
      offlineBanner: 'Mode hors ligne — Itinéraires, lieux enregistrés et cartes en cache affichés.',
    },
    hero: {
      title: 'Découvrez le monde avec clarté, confidentialité et authenticité locale.',
      subtitle:
        'Planifiez des itinéraires jour par jour avec budgets multidevises, explorez des cartes hors ligne, échangez gratuitement entre voyageurs et accédez à une découverte santé transparente.',
      searchPlaceholder: 'Rechercher destinations, trésors cachés, guides ou récits...',
      openMapCta: 'Ouvrir la Carte Mondiale',
      planTripCta: 'Planifier un Voyage',
      askAi: 'Demander à l’IA',
      exploreBtn: 'Explorer',
      voiceLabel: 'Recherche vocale',
      voiceListening: 'Écoute...',
      imageSearchLabel: 'Recherche visuelle',
      imageAnalyzing: 'Analyse photo...',
    },
    home: {
      activeTripEyebrow: 'Espace Voyage Actif',
      allTrips: 'Tous les voyages',
      openPlanner: 'Ouvrir le Planificateur',
      savedPlaces: 'Lieux Enregistrés',
      viewOnMap: 'Voir sur la carte',
      curatedEyebrow: 'Découverte Mondiale Sélectionnée',
      trendingTitle: 'Destinations Tendances',
      browseAll: 'Parcourir les destinations',
      communityEyebrow: 'Réseau Voyageurs Gratuit (0,00 $)',
      recentStoriesTitle: 'Récits Récents & Lieux Secrets',
      openCommunity: 'Ouvrir la Communauté',
    },
    explore: {
      eyebrow: 'Catalogue Mondial',
      title: 'Explorer les Destinations',
      subtitle:
        'Parcourez des destinations internationales, des lieux secrets et des prestataires locaux en toute transparence.',
      filterPlaceholder: 'Filtrer les destinations...',
      region: 'Région',
      interest: 'Intérêt',
    },
    profile: {
      title: 'Profil & Portail Unifié',
      subtitle:
        'Gérez votre compte Voyageur, accédez au Portail Prestataire ou vérifiez les files de modération.',
      languageLabel: 'Langue de l’interface',
      moderationTab: 'Console de Modération (Sandbox)',
      accountTab: 'Profil & Portail Prestataire',
    },
  },
  ja: {
    tagline: 'ひとつの世界。ひとつのプラットフォーム。無限の可能性。',
    nav: {
      home: 'ホーム',
      explore: '探索',
      map: '世界マップ',
      trips: 'マイトリップ',
      community: 'コミュニティ',
      health: '医療・安全',
      signIn: 'サインイン',
      offlineBanner: 'オフラインモード — キャッシュ済みの旅程・保存スポット・地図を表示しています。',
    },
    hero: {
      title: '透明性とプライバシーを守りながら、世界の確かな魅力を旅しよう。',
      subtitle:
        '多通貨予算付きの日別プラン作成、オフライン対応の世界マップ、無料の旅行者コミュニティ、非EHRの透明な医療検索をひとつのアカウントで。',
      searchPlaceholder: '目的地、穴場スポット、ガイド、グルメ、体験記を検索...',
      openMapCta: 'グローバルマップを開く',
      planTripCta: '旅のプランを作成',
      askAi: 'AIに相談',
      exploreBtn: '探索する',
      voiceLabel: '音声検索',
      voiceListening: '聞き取り中...',
      imageSearchLabel: '画像検索',
      imageAnalyzing: '写真を解析中...',
    },
    home: {
      activeTripEyebrow: '進行中の旅ワークスペース',
      allTrips: 'すべての旅',
      openPlanner: 'プランナーを開く',
      savedPlaces: '保存したスポット',
      viewOnMap: '地図で見る',
      curatedEyebrow: '厳選グローバル探索',
      trendingTitle: '注目の目的地',
      browseAll: 'すべての目的地を見る',
      communityEyebrow: '無料トラベラーコミュニティ ($0.00)',
      recentStoriesTitle: '最新の旅ストーリー・穴場情報',
      openCommunity: 'コミュニティを開く',
    },
    explore: {
      eyebrow: 'グローバル探索カタログ',
      title: '目的地を探索',
      subtitle: '情報元が明示された世界各地の目的地、穴場スポット、現地サービスを検索できます。',
      filterPlaceholder: '目的地を絞り込む...',
      region: '地域',
      interest: '興味',
    },
    profile: {
      title: 'アカウント＆統合ポータル',
      subtitle: '旅行者プロフィール、事業者ポータル、ローカル審査・モデレーション機能を切り替えて管理します。',
      languageLabel: '表示言語',
      moderationTab: '審査・安全モデレーション (サンドボックス)',
      accountTab: 'プロフィール＆事業者ポータル',
    },
  },
  si: {
    tagline: 'එකම ලෝකයක්. එකම වේදිකාවක්. අසීමිත අවස්ථා.',
    nav: {
      home: 'මුල් පිටුව',
      explore: 'ගවේෂණය',
      map: 'ලෝක සිතියම',
      trips: 'මගේ චාරිකා',
      community: 'ප්‍රජාව',
      health: 'සෞඛ්‍ය සහ ආරක්ෂාව',
      signIn: 'පිවිසෙන්න',
      offlineBanner: 'නොබැඳි ප්‍රකාරය — සුරැකි ගමන් සැලසුම්, ස්ථාන සහ සිතියම් පෙන්වයි.',
    },
    hero: {
      title: 'පැහැදිලිකම, පෞද්ගලිකත්වය සහ විශ්වාසදායක දේශීය තොරතුරු සමඟ ලෝකය ගවේෂණය කරන්න.',
      subtitle:
        'බහු-මුදල් අයවැය සමඟ දෛනික චාරිකා සැලසුම් කරන්න, නොබැඳි සිතියම් භාවිතා කරන්න, නොමිලේ සංචාරක ප්‍රජාවට එක්වන්න, සහ එක් ගිණුමකින් විනිවිද පෙනෙන සෞඛ්‍ය තොරතුරු ලබා ගන්න.',
      searchPlaceholder: 'ගමනාන්ත, සැඟවුණු ස්ථාන, මාර්ගෝපදේශකයින් හෝ අත්දැකීම් සොයන්න...',
      openMapCta: 'ලෝක සිතියම විවෘත කරන්න',
      planTripCta: 'චාරිකාවක් සැලසුම් කරන්න',
      askAi: 'AI අසන්න',
      exploreBtn: 'ගවේෂණය',
      voiceLabel: 'හඬ සෙවීම',
      voiceListening: 'සවන් දෙමින්...',
      imageSearchLabel: 'ඡායාරූප සෙවීම',
      imageAnalyzing: 'ඡායාරූපය විශ්ලේෂණය කරමින්...',
    },
    home: {
      activeTripEyebrow: 'සක්‍රීය චාරිකා සැලසුම',
      allTrips: 'සියලු චාරිකා',
      openPlanner: 'සැලසුම්කරු විවෘත කරන්න',
      savedPlaces: 'සුරැකි ස්ථාන',
      viewOnMap: 'සිතියමේ බලන්න',
      curatedEyebrow: 'තෝරාගත් ගෝලීය ගවේෂණය',
      trendingTitle: 'ජනප්‍රිය ගමනාන්ත',
      browseAll: 'සියලු ගමනාන්ත බලන්න',
      communityEyebrow: 'නොමිලේ සංචාරක ප්‍රජා ජාලය ($0.00)',
      recentStoriesTitle: 'මෑතකාලීන අත්දැකීම් සහ සැඟවුණු ස්ථාන',
      openCommunity: 'ප්‍රජා පිටුව විවෘත කරන්න',
    },
    explore: {
      eyebrow: 'ගෝලීය ගවේෂණ නාමාවලිය',
      title: 'ගමනාන්ත ගවේෂණය කරන්න',
      subtitle: 'විනිවිද පෙනෙන තොරතුරු මූලාශ්‍ර සමඟ ජාත්‍යන්තර ගමනාන්ත සහ දේශීය සේවාවන් සොයා ගන්න.',
      filterPlaceholder: 'ගමනාන්ත පෙරන්න...',
      region: 'කලාපය',
      interest: 'කැමැත්ත',
    },
    profile: {
      title: 'ගිණුම සහ ඒකාබද්ධ ද්වාරය',
      subtitle: 'ඔබේ සංචාරක පැතිකඩ, ව්‍යාපාරික ද්වාරය සහ පාලන/නියාමන පුවරුව එක් ගිණුමකින් කළමනාකරණය කරන්න.',
      languageLabel: 'අතුරුමුහුණත් භාෂාව',
      moderationTab: 'පාලන සහ ආරක්ෂක පුවරුව (Sandbox)',
      accountTab: 'පැතිකඩ සහ ව්‍යාපාරික ද්වාරය',
    },
  },
  ta: {
    tagline: 'ஒரு உலகம். ஒரு தளம். எல்லையற்ற வாய்ப்புகள்.',
    nav: {
      home: 'முகப்பு',
      explore: 'ஆராய்க',
      map: 'உலக வரைபடம்',
      trips: 'என் பயணங்கள்',
      community: 'சமூகம்',
      health: 'சுகாதாரம் & பாதுகாப்பு',
      signIn: 'உள்நுழைக',
      offlineBanner: 'ஆஃப்லைன் பயன்முறை — சேமித்த பயணத் திட்டங்கள் மற்றும் வரைபடங்கள் காட்டப்படுகின்றன.',
    },
    hero: {
      title: 'தெளிவு, தனியுரிமை மற்றும் நேர்மையான உள்ளூர் தகவல்களுடன் உலகை ஆராயுங்கள்.',
      subtitle:
        'பல நாணய பட்ஜெட்டுடன் தினசரி பயணத் திட்டங்களை உருவாக்குங்கள், ஆஃப்லைன் வரைபடங்களைப் பயன்படுத்துங்கள், இலவச பயணியர் சமூகத்தில் இணையுங்கள்.',
      searchPlaceholder: 'இடங்கள், மறைந்திருக்கும் அழகிய தளங்கள், வழிகாட்டிகள் அல்லது கதைகளைத் தேடுங்கள்...',
      openMapCta: 'உலக வரைபடத்தைத் திறக்கவும்',
      planTripCta: 'பயணத்தைத் திட்டமிடுங்கள்',
      askAi: 'AI-யிடம் கேளுங்கள்',
      exploreBtn: 'ஆராய்க',
      voiceLabel: 'குரல் தேடல்',
      voiceListening: 'கேட்கிறது...',
      imageSearchLabel: 'படத் தேடல்',
      imageAnalyzing: 'படத்தை ஆய்வு செய்கிறது...',
    },
    home: {
      activeTripEyebrow: 'செயலில் உள்ள பயணத் திட்டம்',
      allTrips: 'அனைத்து பயணங்கள்',
      openPlanner: 'திட்டமிடுதலைத் திறக்கவும்',
      savedPlaces: 'சேமித்த இடங்கள்',
      viewOnMap: 'வரைபடத்தில் காண்க',
      curatedEyebrow: 'தேர்ந்தெடுக்கப்பட்ட உலகத் தேடல்',
      trendingTitle: 'பிரபலமான இடங்கள்',
      browseAll: 'அனைத்து இடங்களையும் காண்க',
      communityEyebrow: 'இலவச பயணியர் சமூகம் ($0.00)',
      recentStoriesTitle: 'சமீபத்திய பயணக் கதைகள்',
      openCommunity: 'சமூகப் பக்கத்தைத் திறக்கவும்',
    },
    explore: {
      eyebrow: 'உலகளாவிய பயணப் பட்டியல்',
      title: 'இடங்களை ஆராயுங்கள்',
      subtitle: 'வெளிப்படையான தகவல் ஆதாரங்களுடன் உலக இடங்கள் மற்றும் உள்ளூர் சேவைகளைக் கண்டறியுங்கள்.',
      filterPlaceholder: 'இடங்களை வடிகட்டவும்...',
      region: 'பகுதி',
      interest: 'ஆர்வம்',
    },
    profile: {
      title: 'கணக்கு & ஒருங்கிணைந்த தளம்',
      subtitle: 'உங்கள் பயணியர் சுயவிவரம், வணிகத் தளம் மற்றும் உள்ளூர் மதிப்பாய்வுப் பலகையை நிர்வகிக்கவும்.',
      languageLabel: 'இடைமுக மொழி',
      moderationTab: 'ஆளுகை & பாதுகாப்பு மதிப்பாய்வு',
      accountTab: 'சுயவிவரம் & வணிகத் தளம்',
    },
  },
};

export function getDictionary(lang: SupportedLanguage | undefined): UiDictionary {
  return DICTIONARIES[lang ?? 'en'] ?? DICTIONARIES.en;
}

export function getLanguageMeta(lang: SupportedLanguage | undefined): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0];
}
