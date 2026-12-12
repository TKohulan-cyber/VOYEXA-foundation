import { Destination } from '../types/voyexa';

export type VibeLandscape = 'mountains' | 'beaches' | 'cities';
export type VibeStyle = 'culture' | 'adventure' | 'relaxed';
export type VibeBudget = 'budget' | 'moderate' | 'luxury';

export interface VibeQuizAnswers {
  landscape: VibeLandscape;
  style: VibeStyle;
  budget: VibeBudget;
}

export interface VibeQuestionOption<T extends string> {
  value: T;
  label: string;
  detail: string;
}

export interface VibeQuizQuestion<K extends keyof VibeQuizAnswers> {
  id: K;
  step: number;
  prompt: string;
  helper: string;
  options: Array<VibeQuestionOption<VibeQuizAnswers[K]>>;
}

export const VIBE_QUIZ_QUESTIONS = [
  {
    id: 'landscape',
    step: 1,
    prompt: 'Mountains, beaches, or historic cities?',
    helper: 'Choose the scenery you want to wake up to first.',
    options: [
      {
        value: 'mountains',
        label: 'Mountains & Highlands',
        detail: 'Alpine peaks, misty tea ridges, volcanic trails, and fjord drives.',
      },
      {
        value: 'beaches',
        label: 'Beaches & Coastlines',
        detail: 'Coral lagoons, cliffside islands, surf bays, and sunlit harbours.',
      },
      {
        value: 'cities',
        label: 'Historic Cities & Heritage',
        detail: 'Walkable quarters, temples, galleries, trams, and neighbourhood markets.',
      },
    ],
  },
  {
    id: 'style',
    step: 2,
    prompt: 'Culture, outdoor adventure, or relaxed pace?',
    helper: 'Pick how you prefer to spend your days on the ground.',
    options: [
      {
        value: 'culture',
        label: 'Culture & Local Food',
        detail: 'Culinary markets, historic architecture, artisans, and local guides.',
      },
      {
        value: 'adventure',
        label: 'Adventure & Trails',
        detail: 'Scenic treks, kayak routes, coastal cliff walks, and mountain railways.',
      },
      {
        value: 'relaxed',
        label: 'Relaxed & Family-Friendly',
        detail: 'Calm beaches, botanical gardens, easy transit, and unhurried days.',
      },
    ],
  },
  {
    id: 'budget',
    step: 3,
    prompt: 'Budget-friendly, balanced, or luxury retreat?',
    helper: 'Matches your preferred comfort level and local cost profile.',
    options: [
      {
        value: 'budget',
        label: 'Budget & Value',
        detail: 'Great street food, guesthouses, scenic public trains, and free trails.',
      },
      {
        value: 'moderate',
        label: 'Balanced Moderate',
        detail: 'Boutique stays, regional dining, and a mix of iconic and local stops.',
      },
      {
        value: 'luxury',
        label: 'Boutique & Luxury',
        detail: 'Iconic lagoon views, fine dining, cliffside retreats, and curated stays.',
      },
    ],
  },
] as const;

interface DestinationVibeProfile {
  landscapes: VibeLandscape[];
  styles: VibeStyle[];
  budgets: VibeBudget[];
  primaryLandscape: VibeLandscape;
  primaryBudget: VibeBudget;
}

const DESTINATION_VIBE_PROFILES: Record<string, DestinationVibeProfile> = {
  kyoto: {
    landscapes: ['cities', 'mountains'],
    styles: ['culture', 'relaxed'],
    budgets: ['moderate', 'luxury'],
    primaryLandscape: 'cities',
    primaryBudget: 'moderate',
  },
  ella: {
    landscapes: ['mountains'],
    styles: ['adventure', 'culture'],
    budgets: ['budget', 'moderate'],
    primaryLandscape: 'mountains',
    primaryBudget: 'budget',
  },
  santorini: {
    landscapes: ['beaches', 'cities'],
    styles: ['culture', 'relaxed'],
    budgets: ['luxury', 'moderate'],
    primaryLandscape: 'beaches',
    primaryBudget: 'luxury',
  },
  cusco: {
    landscapes: ['mountains', 'cities'],
    styles: ['culture', 'adventure'],
    budgets: ['budget', 'moderate'],
    primaryLandscape: 'mountains',
    primaryBudget: 'budget',
  },
  maldives: {
    landscapes: ['beaches'],
    styles: ['relaxed'],
    budgets: ['luxury', 'moderate'],
    primaryLandscape: 'beaches',
    primaryBudget: 'luxury',
  },
  'cape-town': {
    landscapes: ['mountains', 'beaches'],
    styles: ['adventure', 'culture'],
    budgets: ['moderate', 'budget'],
    primaryLandscape: 'beaches',
    primaryBudget: 'moderate',
  },
  bali: {
    landscapes: ['beaches', 'mountains'],
    styles: ['relaxed', 'culture'],
    budgets: ['budget', 'moderate'],
    primaryLandscape: 'beaches',
    primaryBudget: 'budget',
  },
  paris: {
    landscapes: ['cities'],
    styles: ['culture', 'relaxed'],
    budgets: ['luxury', 'moderate'],
    primaryLandscape: 'cities',
    primaryBudget: 'luxury',
  },
  singapore: {
    landscapes: ['cities'],
    styles: ['culture', 'relaxed'],
    budgets: ['moderate', 'luxury'],
    primaryLandscape: 'cities',
    primaryBudget: 'moderate',
  },
  lisbon: {
    landscapes: ['cities', 'beaches'],
    styles: ['culture', 'relaxed'],
    budgets: ['budget', 'moderate'],
    primaryLandscape: 'cities',
    primaryBudget: 'budget',
  },
  reykjavik: {
    landscapes: ['mountains', 'beaches'],
    styles: ['adventure'],
    budgets: ['luxury', 'moderate'],
    primaryLandscape: 'mountains',
    primaryBudget: 'luxury',
  },
  queenstown: {
    landscapes: ['mountains'],
    styles: ['adventure', 'relaxed'],
    budgets: ['moderate', 'luxury'],
    primaryLandscape: 'mountains',
    primaryBudget: 'moderate',
  },
};

export interface VibeRecommendation {
  destination: Destination;
  score: number;
  matchSummary: string;
}

const LANDSCAPE_LABELS: Record<VibeLandscape, string> = {
  mountains: 'Mountains & Highlands',
  beaches: 'Beaches & Coastlines',
  cities: 'Historic Cities',
};

const STYLE_LABELS: Record<VibeStyle, string> = {
  culture: 'Culture & Food',
  adventure: 'Adventure & Trails',
  relaxed: 'Relaxed Pace',
};

const BUDGET_LABELS: Record<VibeBudget, string> = {
  budget: 'Budget-Friendly',
  moderate: 'Balanced Moderate',
  luxury: 'Boutique & Luxury',
};

export function matchDestinationsByVibe(
  destinations: Destination[],
  answers: VibeQuizAnswers,
  maxResults = 2
): VibeRecommendation[] {
  const scored = destinations.map((destination) => {
    const profile = DESTINATION_VIBE_PROFILES[destination.id];
    let score = 0;
    const matchedTraits: string[] = [];

    if (profile) {
      if (profile.primaryLandscape === answers.landscape) {
        score += 4;
        matchedTraits.push(LANDSCAPE_LABELS[answers.landscape]);
      } else if (profile.landscapes.includes(answers.landscape)) {
        score += 2;
        matchedTraits.push(LANDSCAPE_LABELS[answers.landscape]);
      }

      if (profile.styles.includes(answers.style)) {
        score += 3;
        matchedTraits.push(STYLE_LABELS[answers.style]);
      }

      if (profile.primaryBudget === answers.budget) {
        score += 3;
        matchedTraits.push(BUDGET_LABELS[answers.budget]);
      } else if (profile.budgets.includes(answers.budget)) {
        score += 1;
        matchedTraits.push(BUDGET_LABELS[answers.budget]);
      }
    } else {
      // Graceful category fallback if new editorial destinations are added later
      if (
        (answers.landscape === 'mountains' && destination.categories.includes('Mountains & Nature')) ||
        (answers.landscape === 'beaches' && destination.categories.includes('Beaches & Islands')) ||
        (answers.landscape === 'cities' && destination.categories.includes('History & Culture'))
      ) {
        score += 3;
        matchedTraits.push(LANDSCAPE_LABELS[answers.landscape]);
      }
      if (
        (answers.style === 'culture' &&
          (destination.categories.includes('History & Culture') || destination.categories.includes('Food'))) ||
        (answers.style === 'adventure' && destination.categories.includes('Adventure')) ||
        (answers.style === 'relaxed' && destination.categories.includes('Family'))
      ) {
        score += 2;
        matchedTraits.push(STYLE_LABELS[answers.style]);
      }
    }

    const matchSummary =
      matchedTraits.length > 0
        ? matchedTraits.join(' · ')
        : `${destination.region} · ${destination.categories.slice(0, 2).join(' · ')}`;

    return {
      destination,
      score,
      matchSummary,
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.destination.savedCount - a.destination.savedCount;
  });

  const clampedMax = Math.max(1, Math.min(2, maxResults));
  return scored.slice(0, clampedMax);
}

export const VIBE_QUIZ_STORAGE_KEY = 'voyexa_vibe_quiz_answers_v1';

const VALID_LANDSCAPES: VibeLandscape[] = ['mountains', 'beaches', 'cities'];
const VALID_STYLES: VibeStyle[] = ['culture', 'adventure', 'relaxed'];
const VALID_BUDGETS: VibeBudget[] = ['budget', 'moderate', 'luxury'];

export function saveVibeQuizAnswers(answers: VibeQuizAnswers): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(VIBE_QUIZ_STORAGE_KEY, JSON.stringify(answers));
  } catch {
    // Non-blocking in restricted storage contexts
  }
}

export function loadVibeQuizAnswers(): VibeQuizAnswers | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(VIBE_QUIZ_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VibeQuizAnswers>;
    if (
      parsed &&
      VALID_LANDSCAPES.includes(parsed.landscape as VibeLandscape) &&
      VALID_STYLES.includes(parsed.style as VibeStyle) &&
      VALID_BUDGETS.includes(parsed.budget as VibeBudget)
    ) {
      return {
        landscape: parsed.landscape as VibeLandscape,
        style: parsed.style as VibeStyle,
        budget: parsed.budget as VibeBudget,
      };
    }
    return null;
  } catch {
    return null;
  }
}

