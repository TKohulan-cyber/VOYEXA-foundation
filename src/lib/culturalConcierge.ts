/**
 * Stage 3M: Royal Cultural Concierge & Offline Phrasebook Engine
 * - 100% offline ($0.00 cost) native Web Speech API pronunciation helper
 * - Graceful fallback when window.speechSynthesis is unavailable
 * - Parses AI-generated local phrases for one-tap audio playback
 * - Provides verified editorial cultural etiquette, tipping, and essential phrases
 *   across all 12 VOYEXA catalog destinations
 */

export interface SpeakablePhrase {
  phrase: string;
  meaning: string;
  lang: string;
}

export interface OfflineCulturalGuide {
  destinationId: string;
  destinationName: string;
  languageLabel: string;
  langCode: string;
  tippingNote: string;
  etiquetteTips: string[];
  phrases: SpeakablePhrase[];
}

export interface SpeechPlaybackResult {
  ok: boolean;
  error?: string;
}

const DESTINATION_LANG_MAP: Record<string, string> = {
  kyoto: 'ja-JP',
  ella: 'si-LK',
  lisbon: 'pt-PT',
  santorini: 'el-GR',
  bali: 'id-ID',
  marrakech: 'ar-MA',
  reykjavik: 'is-IS',
  'cape-town': 'en-ZA',
  cusco: 'es-PE',
  queenstown: 'en-NZ',
  banff: 'en-CA',
  amalfi: 'it-IT',
};

const OFFLINE_CULTURAL_GUIDES: Record<string, OfflineCulturalGuide> = {
  kyoto: {
    destinationId: 'kyoto',
    destinationName: 'Kyoto',
    languageLabel: 'Japanese',
    langCode: 'ja-JP',
    tippingNote: 'Tipping is not customary in Japan and may cause polite confusion; great service is included.',
    etiquetteTips: [
      'Remove shoes when stepping onto tatami mats, ryokan entryways, or temple halls.',
      'Speak softly on trains and avoid eating while walking along busy shrines or markets.',
      'Use both hands when exchanging business cards, trays, or payment at traditional shops.',
    ],
    phrases: [
      { phrase: 'Konnichiwa', meaning: 'Hello / Good afternoon', lang: 'ja-JP' },
      { phrase: 'Arigatou gozaimasu', meaning: 'Thank you very much', lang: 'ja-JP' },
      { phrase: 'Sumimasen', meaning: 'Excuse me / Pardon me', lang: 'ja-JP' },
      { phrase: 'Okaikei onegaishimasu', meaning: 'The bill, please', lang: 'ja-JP' },
    ],
  },
  ella: {
    destinationId: 'ella',
    destinationName: 'Ella',
    languageLabel: 'Sinhala',
    langCode: 'si-LK',
    tippingNote: 'A modest 10% tip in restaurants (when no service charge is added) and small notes for drivers are appreciated.',
    etiquetteTips: [
      'Cover shoulders and knees and remove footwear and hats before entering Buddhist temples.',
      'Avoid turning your back to Buddha statues when taking photos.',
      'Use your right hand when giving or receiving money, gifts, or food.',
    ],
    phrases: [
      { phrase: 'Ayubowan', meaning: 'May you live long / Warm greeting', lang: 'si-LK' },
      { phrase: 'Istuti', meaning: 'Thank you', lang: 'si-LK' },
      { phrase: 'Karunakara', meaning: 'Please', lang: 'si-LK' },
      { phrase: 'Kohomada?', meaning: 'How are you?', lang: 'si-LK' },
    ],
  },
  lisbon: {
    destinationId: 'lisbon',
    destinationName: 'Lisbon',
    languageLabel: 'Portuguese',
    langCode: 'pt-PT',
    tippingNote: 'Tipping is optional; rounding up or leaving 5–10% for attentive sit-down dining is appreciated.',
    etiquetteTips: [
      'Greet shopkeepers and servers with "Bom dia" or "Boa tarde" before ordering.',
      'Couvert appetizers (bread, olives, cheese) placed on your table are charged only if eaten.',
      'Keep quiet during live Fado performances as a sign of respect for the singers.',
    ],
    phrases: [
      { phrase: 'Bom dia', meaning: 'Good morning', lang: 'pt-PT' },
      { phrase: 'Obrigado', meaning: 'Thank you (male speaker; Obrigada for female)', lang: 'pt-PT' },
      { phrase: 'Por favor', meaning: 'Please', lang: 'pt-PT' },
      { phrase: 'A conta, por favor', meaning: 'The check, please', lang: 'pt-PT' },
    ],
  },
  santorini: {
    destinationId: 'santorini',
    destinationName: 'Santorini',
    languageLabel: 'Greek',
    langCode: 'el-GR',
    tippingNote: 'Rounding up or leaving 5–10% in tavernas is warmly appreciated, usually in cash.',
    etiquetteTips: [
      'Do not climb onto blue church domes or private caldera rooftops for photos.',
      'Dress modestly when visiting monasteries or Orthodox chapels.',
      'Dinner starts late (often after 8:30 PM); lingering over shared meze is part of local hospitality.',
    ],
    phrases: [
      { phrase: 'Kalimera', meaning: 'Good morning', lang: 'el-GR' },
      { phrase: 'Efcharisto', meaning: 'Thank you', lang: 'el-GR' },
      { phrase: 'Parakalo', meaning: 'Please / You are welcome', lang: 'el-GR' },
      { phrase: 'Yia sou', meaning: 'Hello / Cheers', lang: 'el-GR' },
    ],
  },
  bali: {
    destinationId: 'bali',
    destinationName: 'Bali',
    languageLabel: 'Indonesian & Balinese',
    langCode: 'id-ID',
    tippingNote: 'Many hotels and cafés add service charge; leaving 5–10% cash for guides, drivers, and small warungs is kind.',
    etiquetteTips: [
      'Wear a sarong and temple sash when entering Hindu temples (Pura).',
      'Watch your step around Canang Sari (flower offerings) placed on sidewalks and doorways.',
      'Use your right hand for handing over money or items, and avoid pointing with your feet.',
    ],
    phrases: [
      { phrase: 'Om Swastiastu', meaning: 'Peace and greetings (Balinese)', lang: 'id-ID' },
      { phrase: 'Terima kasih', meaning: 'Thank you (Indonesian)', lang: 'id-ID' },
      { phrase: 'Permisi', meaning: 'Excuse me', lang: 'id-ID' },
      { phrase: 'Suksma', meaning: 'Thank you (Balinese)', lang: 'id-ID' },
    ],
  },
  marrakech: {
    destinationId: 'marrakech',
    destinationName: 'Marrakech',
    languageLabel: 'Moroccan Arabic (Darija) & French',
    langCode: 'ar-MA',
    tippingNote: 'Small tips (10% in cafés/restaurants, 10–20 MAD for porters/guides) are standard and appreciated.',
    etiquetteTips: [
      'Ask permission before photographing artisans, vendors, or local residents in the Medina.',
      'Dress modestly (shoulders and knees covered) when exploring traditional neighborhoods.',
      'Bargaining in the souks is friendly and unhurried—always keep a polite smile.',
    ],
    phrases: [
      { phrase: 'Salam Alaikum', meaning: 'Peace be upon you / Hello', lang: 'ar-MA' },
      { phrase: 'Shukran', meaning: 'Thank you', lang: 'ar-MA' },
      { phrase: 'Afak', meaning: 'Please', lang: 'ar-MA' },
      { phrase: 'Bslama', meaning: 'Goodbye', lang: 'ar-MA' },
    ],
  },
  reykjavik: {
    destinationId: 'reykjavik',
    destinationName: 'Reykjavik',
    languageLabel: 'Icelandic',
    langCode: 'is-IS',
    tippingNote: 'Tipping is not expected in Iceland; service charges and fair wages are built into menu prices.',
    etiquetteTips: [
      'Shower thoroughly without swimwear before entering public geothermal pools or lagoons.',
      'Never step on fragile volcanic moss or leave marked hiking paths in nature reserves.',
      'Take off shoes at the door when invited into an Icelandic home.',
    ],
    phrases: [
      { phrase: 'Halló', meaning: 'Hello', lang: 'is-IS' },
      { phrase: 'Takk fyrir', meaning: 'Thank you very much', lang: 'is-IS' },
      { phrase: 'Góðan daginn', meaning: 'Good day', lang: 'is-IS' },
      { phrase: 'Bless', meaning: 'Goodbye', lang: 'is-IS' },
    ],
  },
  'cape-town': {
    destinationId: 'cape-town',
    destinationName: 'Cape Town',
    languageLabel: 'English, Xhosa & Afrikaans',
    langCode: 'en-ZA',
    tippingNote: '10–15% is customary for restaurant servers, and small cash tips are common for car guards and tour guides.',
    etiquetteTips: [
      'A friendly greeting ("Hello", "Molo", or "Howzit") before asking a question goes a long way.',
      'Stay on marked trails on Table Mountain and never feed baboons along coastal roads.',
      'Check local water-conservation and sun-safety advisories during dry summer months.',
    ],
    phrases: [
      { phrase: 'Molo', meaning: 'Hello (isiXhosa, singular)', lang: 'en-ZA' },
      { phrase: 'Enkosi', meaning: 'Thank you (isiXhosa)', lang: 'en-ZA' },
      { phrase: 'Baie dankie', meaning: 'Thank you very much (Afrikaans)', lang: 'af-ZA' },
      { phrase: 'Sala kakuhle', meaning: 'Stay well / Goodbye (isiXhosa)', lang: 'en-ZA' },
    ],
  },
  cusco: {
    destinationId: 'cusco',
    destinationName: 'Cusco',
    languageLabel: 'Spanish & Quechua',
    langCode: 'es-PE',
    tippingNote: '10% in sit-down restaurants and modest cash tips for trekking guides/porters are customary.',
    etiquetteTips: [
      'Ask before taking photos of locals in traditional Andean dress or with alpacas, and offer a small tip if agreed.',
      'Respect sacred Inca stone walls—do not lean, climb, or touch fragile ruins.',
      'Take your first day slowly to acclimatize to Cusco’s high altitude (3,399 m).',
    ],
    phrases: [
      { phrase: 'Buenos días', meaning: 'Good morning (Spanish)', lang: 'es-PE' },
      { phrase: 'Muchas gracias', meaning: 'Thank you very much (Spanish)', lang: 'es-PE' },
      { phrase: 'Allillanchu', meaning: 'How are you? (Quechua)', lang: 'es-PE' },
      { phrase: 'Sulpayki', meaning: 'Thank you (Quechua)', lang: 'es-PE' },
    ],
  },
  queenstown: {
    destinationId: 'queenstown',
    destinationName: 'Queenstown',
    languageLabel: 'English & Te Reo Māori',
    langCode: 'en-NZ',
    tippingNote: 'Tipping is not expected in New Zealand, though appreciated for exceptional guided experiences.',
    etiquetteTips: [
      'Embrace Tiaki Promise principles: pack out all rubbish and keep alpine waterways pristine.',
      'Do not sit on tables or surfaces where food is served (respecting Māori tikanga).',
      'Always greet people warmly and queue patiently for shuttles, gondolas, and trails.',
    ],
    phrases: [
      { phrase: 'Kia ora', meaning: 'Hello / Thank you / Be well (Māori)', lang: 'en-NZ' },
      { phrase: 'Tēnā koe', meaning: 'Thank you / Formal greeting to one person', lang: 'en-NZ' },
      { phrase: 'Ka kite anō', meaning: 'See you again', lang: 'en-NZ' },
      { phrase: 'Haere mai', meaning: 'Welcome', lang: 'en-NZ' },
    ],
  },
  banff: {
    destinationId: 'banff',
    destinationName: 'Banff',
    languageLabel: 'English & French',
    langCode: 'en-CA',
    tippingNote: '15–20% is standard at sit-down restaurants and for guided excursions in Canada.',
    etiquetteTips: [
      'Maintain at least 30 m from elk/deer and 100 m from bears; never feed wildlife.',
      'Carry out all trash and respect Parks Canada seasonal trail closures.',
      'Yield to uphill hikers on narrow mountain trails and keep voices low near lakeshores.',
    ],
    phrases: [
      { phrase: 'Bonjour', meaning: 'Hello / Good day (French)', lang: 'fr-CA' },
      { phrase: 'Merci beaucoup', meaning: 'Thank you very much (French)', lang: 'fr-CA' },
      { phrase: 'Excusez-moi', meaning: 'Excuse me (French)', lang: 'fr-CA' },
      { phrase: 'Bonne journée', meaning: 'Have a nice day (French)', lang: 'fr-CA' },
    ],
  },
  amalfi: {
    destinationId: 'amalfi',
    destinationName: 'Amalfi Coast',
    languageLabel: 'Italian',
    langCode: 'it-IT',
    tippingNote: 'A small "coperto" (cover charge) is listed on menus; rounding up or leaving 5–10% cash is appreciated.',
    etiquetteTips: [
      'Wear cover-ups over swimwear when walking away from beaches into town squares or cafés.',
      'Greet with "Buongiorno" before noon and "Buonasera" in the afternoon/evening.',
      'Cover shoulders and knees before entering historic cathedrals like Duomo di Amalfi.',
    ],
    phrases: [
      { phrase: 'Buongiorno', meaning: 'Good morning / Good day', lang: 'it-IT' },
      { phrase: 'Grazie mille', meaning: 'Thank you very much', lang: 'it-IT' },
      { phrase: 'Per favore', meaning: 'Please', lang: 'it-IT' },
      { phrase: 'Il conto, per favore', meaning: 'The bill, please', lang: 'it-IT' },
    ],
  },
};

const DEFAULT_GUIDE: OfflineCulturalGuide = OFFLINE_CULTURAL_GUIDES.kyoto;

/**
 * Safely checks whether the browser supports native Web Speech Synthesis ($0.00 offline).
 */
export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.speechSynthesis.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Speaks a local phrase using the browser's native Web Speech API ($0.00, works offline).
 * Never throws; returns a graceful status result if unsupported or blocked.
 */
export function speakLocalPhrase(phrase: string, lang = 'en-US'): SpeechPlaybackResult {
  const cleaned = phrase.trim();
  if (!cleaned) {
    return { ok: false, error: 'Nothing to pronounce.' };
  }
  if (!isSpeechSynthesisSupported()) {
    return {
      ok: false,
      error: 'Voice pronunciation is not supported in this browser.',
    };
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(cleaned);
    utterance.lang = lang || 'en-US';
    utterance.rate = 0.92;
    utterance.pitch = 1.0;

    // Select a matching local voice if already loaded
    const voices =
      typeof window.speechSynthesis.getVoices === 'function'
        ? window.speechSynthesis.getVoices()
        : [];
    if (voices.length > 0 && lang) {
      const lowerLang = lang.toLowerCase();
      const baseLang = lowerLang.split('-')[0];
      const match =
        voices.find((v) => v.lang.toLowerCase() === lowerLang) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(`${baseLang}-`)) ||
        voices.find((v) => v.lang.toLowerCase() === baseLang);
      if (match) {
        utterance.voice = match;
      }
    }

    window.speechSynthesis.speak(utterance);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to start speech playback on this device.',
    };
  }
}

export function resolveDestinationSpeechLang(destinationIdOrText?: string | null): string {
  if (!destinationIdOrText) return 'en-US';
  const lower = destinationIdOrText.toLowerCase();
  if (DESTINATION_LANG_MAP[lower]) {
    return DESTINATION_LANG_MAP[lower];
  }
  for (const [id, code] of Object.entries(DESTINATION_LANG_MAP)) {
    const guide = OFFLINE_CULTURAL_GUIDES[id];
    if (
      lower.includes(id) ||
      (guide && lower.includes(guide.destinationName.toLowerCase()))
    ) {
      return code;
    }
  }
  if (lower.includes('japan') || lower.includes('tokyo') || lower.includes('osaka')) return 'ja-JP';
  if (lower.includes('italy') || lower.includes('rome') || lower.includes('venice')) return 'it-IT';
  if (lower.includes('portugal') || lower.includes('porto')) return 'pt-PT';
  if (lower.includes('greece') || lower.includes('athens')) return 'el-GR';
  if (lower.includes('peru') || lower.includes('spain') || lower.includes('mexico')) return 'es-ES';
  if (lower.includes('france') || lower.includes('paris')) return 'fr-FR';
  if (lower.includes('morocco') || lower.includes('arabic')) return 'ar-MA';
  if (lower.includes('iceland')) return 'is-IS';
  if (lower.includes('indonesia') || lower.includes('bali')) return 'id-ID';
  if (lower.includes('sri lanka')) return 'si-LK';
  return 'en-US';
}

export function getOfflineCulturalGuide(destinationId?: string | null): OfflineCulturalGuide {
  if (!destinationId) return DEFAULT_GUIDE;
  return OFFLINE_CULTURAL_GUIDES[destinationId.toLowerCase()] ?? DEFAULT_GUIDE;
}

export function getAllOfflineCulturalGuides(): OfflineCulturalGuide[] {
  return Object.values(OFFLINE_CULTURAL_GUIDES);
}

/**
 * Extracts speakable local phrases from an AI Cultural Concierge reply.
 * Strictly requires an explicit BCP-47 language tag like `[ja-JP]` or `(ja-JP)`
 * so ordinary advice sentences or "Tip:" bullets are never extracted as phrases.
 * Supports:
 *  - `- "Konnichiwa" (Hello) [ja-JP]`
 *  - `- "Ikura desu ka?" (ja-JP) — How much is this?`
 *  - `• **Sumimasen** — Excuse me [ja-JP]`
 */
export function extractSpeakablePhrases(
  text: string,
  fallbackLang = 'en-US'
): SpeakablePhrase[] {
  if (!text || !text.trim()) return [];

  const results: SpeakablePhrase[] = [];
  const seen = new Set<string>();
  const inferredLang = resolveDestinationSpeechLang(text);
  const defaultLang = fallbackLang !== 'en-US' ? fallbackLang : inferredLang;

  const pushUnique = (rawPhrase: string, rawMeaning: string, rawLang?: string) => {
    const phrase = rawPhrase.replace(/^[*_`"“”'\s]+|[*_`"“”'\s]+$/g, '').trim();
    const meaning = rawMeaning.replace(/^[*_`(\s\-—:]+|[*_`)\s.]+$/g, '').trim();
    if (!phrase || phrase.length < 2 || phrase.length > 60) return;

    // Require an explicit BCP-47 language code tag (e.g. ja-JP)
    const normalizedLang = rawLang?.trim() ?? '';
    if (!/^[a-z]{2}-[A-Z]{2}$/.test(normalizedLang)) return;

    // Skip generic UI labels, disclaimers, or etiquette headings
    const lower = phrase.toLowerCase();
    if (
      lower.includes('ai suggestion') ||
      lower.includes('emergency') ||
      lower.includes('verify locally') ||
      /\b(tip|tips|tipping|note|etiquette|customs|dress code)\b/.test(lower)
    ) {
      return;
    }
    const key = lower;
    if (seen.has(key)) return;
    seen.add(key);

    results.push({
      phrase,
      meaning: meaning || 'Local phrase',
      lang: normalizedLang || defaultLang,
    });
  };

  const lines = text.split(/\r?\n/);

  for (const line of lines) {
    // Pattern 1a: "Local Phrase" (English meaning) [ja-JP] or (ja-JP)
    const quotedMeaningThenTag =
      /["“]([^"”]{2,60})["”]\s*(?:\(([^)]{2,80})\)|[-—:]\s*([^[\n(]{2,80}))\s*[[(]([a-z]{2}-[A-Z]{2})[\])]/g;
    let match: RegExpExecArray | null;
    while ((match = quotedMeaningThenTag.exec(line)) !== null) {
      pushUnique(match[1], match[2] || match[3] || '', match[4]);
    }

    // Pattern 1b: "Local Phrase" (ja-JP) — English meaning
    const quotedTagThenMeaning =
      /["“]([^"”]{2,60})["”]\s*[[(]([a-z]{2}-[A-Z]{2})[\])]\s*(?:[-—:]\s*([^\n]{2,80}))?/g;
    while ((match = quotedTagThenMeaning.exec(line)) !== null) {
      pushUnique(match[1], match[3] || '', match[2]);
    }

    // Pattern 2: - **Local Phrase** — English meaning [ja-JP] or (ja-JP)
    const boldBulletPattern =
      /^\s*[-*•]\s*\*\*([^*]{2,55})\*\*\s*(?:[-—:]\s*|\()([^[\n)]{2,80})\)?\s*[[(]([a-z]{2}-[A-Z]{2})[\])]/;
    const boldMatch = line.match(boldBulletPattern);
    if (boldMatch) {
      pushUnique(boldMatch[1], boldMatch[2], boldMatch[3]);
    }
  }

  return results.slice(0, 8);
}

export function buildCulturalQuickPrompts(destinationName?: string): string[] {
  const place = destinationName || 'Kyoto';
  return [
    `What is the dining etiquette and tipping custom in ${place}? Include 4 polite local phrases.`,
    `Teach me 5 essential local phrases for markets and transport in ${place}.`,
    `What dress code and temple/sacred-site customs should I respect in ${place}?`,
  ];
}
