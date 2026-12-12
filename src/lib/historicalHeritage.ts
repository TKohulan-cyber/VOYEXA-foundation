import { Destination, HeritageSnapshot } from '../types/voyexa';

export const HERITAGE_NON_FABRICATION_NOTICE =
  'AI Suggestion — based on general historical knowledge, not verified archival records.';

export function getDestinationHeritageSnapshot(
  destination: Destination | null | undefined
): HeritageSnapshot | null {
  if (!destination?.heritageSnapshot) return null;
  return destination.heritageSnapshot;
}

export function getHeritageDestinations(destinations: Destination[]): Destination[] {
  return destinations.filter(
    (dest) =>
      Boolean(dest.heritageSnapshot) &&
      Array.isArray(dest.heritageSnapshot?.timeline) &&
      dest.heritageSnapshot.timeline.length >= 3
  );
}

export function formatHeritageScoreLabel(score: 1 | 2 | 3 | 4 | 5): string {
  return `Heritage Score ${score}/5`;
}

/**
 * Builds the "Then & Now" AI Companion prompt with explicit VOYEXA non-fabrication guardrails:
 * requires the AI to label its description as an "AI Suggestion" and cite general historical
 * knowledge rather than verified archival records.
 */
export function buildHeritageThenAndNowPrompt(destination: Destination): string {
  const eraSuffix = destination.heritageSnapshot?.era
    ? ` (noting its ${destination.heritageSnapshot.era} heritage)`
    : '';
  return [
    `What did ${destination.name}, ${destination.country} look like 500 years ago${eraSuffix} compared to today?`,
    `Label your response clearly as an "AI Suggestion" and state that it is based on general historical knowledge, not verified archives.`,
    `Briefly contrast daily life, architecture, and trade then vs. now, and mention any surviving historical traces respectful travellers can observe today without fabricating live prices, ticket hours, or archival citations.`,
  ].join(' ');
}
