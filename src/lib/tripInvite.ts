const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a high-entropy, human-readable VOYEXA group trip invite code
 * using Web Crypto (format: VYX-XXXX-XXXX, matching ^[A-Z0-9-]+$).
 * Ambiguous characters (0, O, 1, I) are omitted for clear sharing.
 */
export function generateTripInviteCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => INVITE_ALPHABET[b % INVITE_ALPHABET.length]);
  return `VYX-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}`;
}

export function normalizeTripInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
}

export function isValidTripInviteCodeFormat(code: string): boolean {
  return /^[A-Z0-9-]{6,24}$/.test(code);
}
