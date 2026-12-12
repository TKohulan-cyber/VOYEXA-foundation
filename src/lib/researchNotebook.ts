import { decryptText, encryptText } from './crypto';
import {
  EncryptedResearchEnvelope,
  JournalEntry,
  ResearchEra,
  ResearchNoteMetadata,
} from '../types/voyexa';

export const RESEARCH_ERAS: readonly ResearchEra[] = [
  'Ancient',
  'Medieval',
  'Early Modern',
  'Modern',
] as const;

export const RESEARCH_NON_FABRICATION_NOTICE =
  'Record only verified field observations, archival records, or cited sources. VOYEXA never fabricates historical dates, attributions, or bibliography entries.';

export const ENCRYPTED_RESEARCH_TITLE_PLACEHOLDER = '[Encrypted Research Note]';
export const ENCRYPTED_RESEARCH_BODY_PLACEHOLDER =
  '[AES-GCM-256 Encrypted Research Note — Unlock locally with your Vault Passphrase]';

export interface DecryptedResearchContent {
  title: string;
  body: string;
  locationNote?: string;
  researchMetadata: ResearchNoteMetadata;
}

export function isValidResearchEra(value: unknown): value is ResearchEra {
  return typeof value === 'string' && (RESEARCH_ERAS as readonly string[]).includes(value);
}

/**
 * Normalizes comma- or space-separated tags into clean deduplicated "#tag" tokens (max 12).
 */
export function parseResearchTags(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  const parts = raw
    .split(/[,\s]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const part of parts) {
    const cleaned = part.replace(/^#+/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    if (!cleaned) continue;
    const tag = `#${cleaned.toLowerCase()}`;
    if (!seen.has(tag)) {
      seen.add(tag);
      normalized.push(tag);
      if (normalized.length >= 12) break;
    }
  }
  return normalized;
}

/**
 * Encrypts a Research Mode entry's sensitive fields (title, body, locationNote, and researchMetadata)
 * using VOYEXA's existing Web Crypto AES-GCM-256 vault before syncing to Firestore.
 */
export async function encryptResearchNoteForCloud(
  content: DecryptedResearchContent,
  passphrase: string
): Promise<EncryptedResearchEnvelope> {
  const payloadJson = JSON.stringify({
    v: 1,
    title: content.title,
    body: content.body,
    locationNote: content.locationNote ?? '',
    researchMetadata: content.researchMetadata,
  });
  return encryptText(payloadJson, passphrase);
}

/**
 * Decrypts an AES-GCM-256 encrypted Research Mode entry from Firestore back into readable metadata.
 */
export async function decryptResearchNoteFromCloud(
  envelope: EncryptedResearchEnvelope,
  passphrase: string
): Promise<DecryptedResearchContent> {
  const plaintext = await decryptText(envelope, passphrase);
  const parsed = JSON.parse(plaintext) as Partial<DecryptedResearchContent>;
  const meta = parsed.researchMetadata;
  return {
    title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : 'Research Note',
    body: typeof parsed.body === 'string' ? parsed.body : '',
    locationNote:
      typeof parsed.locationNote === 'string' && parsed.locationNote.trim()
        ? parsed.locationNote
        : undefined,
    researchMetadata: {
      siteName: typeof meta?.siteName === 'string' ? meta.siteName : '',
      era: isValidResearchEra(meta?.era) ? meta.era : 'Modern',
      sourceReference: typeof meta?.sourceReference === 'string' ? meta.sourceReference : '',
      tags: Array.isArray(meta?.tags)
        ? meta.tags.filter((t): t is string => typeof t === 'string').slice(0, 12)
        : [],
    },
  };
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

/**
 * Generates an academic plain-text bibliography strictly from user-recorded research entries.
 * Never fabricates missing citations, dates, or historical claims.
 */
export function formatBibliographyText(
  entries: JournalEntry[],
  tripName: string,
  destinationName: string
): string {
  const researchEntries = entries.filter((e) => e.isResearchNote && !e.isLockedResearchNote);
  const headerLines = [
    `VOYEXA RESEARCHER'S NOTEBOOK — FIELD BIBLIOGRAPHY`,
    `Trip: ${tripName} (${destinationName})`,
    `Exported: ${new Date().toISOString().slice(0, 10)}`,
    `Entries: ${researchEntries.length}`,
    `Notice: Compiled strictly from user-entered field observations and cited sources.`,
    `--------------------------------------------------------------------------------`,
    '',
  ];

  if (researchEntries.length === 0) {
    return [
      ...headerLines,
      'No unlocked Research Mode entries available for export.',
    ].join('\n');
  }

  const bodyLines = researchEntries.map((entry, idx) => {
    const meta = entry.researchMetadata;
    const site = meta?.siteName?.trim() || entry.locationNote?.trim() || 'Site not specified';
    const era = meta?.era || 'Not specified';
    const source = meta?.sourceReference?.trim() || 'Source not specified';
    const tags = meta?.tags?.length ? meta.tags.join(' ') : 'None';
    const cleanNote = entry.body.trim().replace(/\s+/g, ' ');
    return [
      `[${idx + 1}] ${entry.title} (${entry.entryDate})`,
      `    Site / Location : ${site}`,
      `    Historical Era  : ${era}`,
      `    Source / Ref    : ${source}`,
      `    Tags            : ${tags}`,
      `    Field Notes     : ${cleanNote}`,
      '',
    ].join('\n');
  });

  return [...headerLines, ...bodyLines].join('\n');
}

/**
 * Generates an RFC 4180 CSV bibliography for academic spreadsheets & citation tools.
 */
export function formatBibliographyCsv(
  entries: JournalEntry[],
  tripName: string,
  destinationName: string
): string {
  const researchEntries = entries.filter((e) => e.isResearchNote && !e.isLockedResearchNote);
  const columns = [
    'Entry Date',
    'Trip',
    'Destination',
    'Title',
    'Site / Location',
    'Era',
    'Source / Reference',
    'Tags',
    'Field Notes',
  ];

  const rows = [columns.map(escapeCsvCell).join(',')];
  for (const entry of researchEntries) {
    const meta = entry.researchMetadata;
    const row = [
      entry.entryDate,
      tripName,
      destinationName,
      entry.title,
      meta?.siteName?.trim() || entry.locationNote?.trim() || '',
      meta?.era || '',
      meta?.sourceReference?.trim() || '',
      meta?.tags?.join(' ') || '',
      entry.body.trim(),
    ];
    rows.push(row.map(escapeCsvCell).join(','));
  }

  return rows.join('\r\n');
}

export function downloadResearchFile(
  filename: string,
  content: string,
  mimeType: string
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
