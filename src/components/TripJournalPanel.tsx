import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookHeart,
  BookMarked,
  BookOpen,
  Calendar,
  Camera,
  Cloud,
  CloudOff,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Images,
  KeyRound,
  Layers,
  Lock,
  MapPin,
  Mic,
  Plus,
  ShieldCheck,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { formatRecordingElapsed, useVoiceJournal } from '../hooks/useVoiceJournal';
import {
  formatWeatherForJournalPrompt,
  requestSmartJournalPrompts,
  SmartJournalPromptsResult,
} from '../lib/journalPrompts';
import { sanitizeImageFile } from '../lib/mediaSanitizer';
import {
  DecryptedResearchContent,
  decryptResearchNoteFromCloud,
  downloadResearchFile,
  encryptResearchNoteForCloud,
  formatBibliographyCsv,
  formatBibliographyText,
  parseResearchTags,
  RESEARCH_ERAS,
  RESEARCH_NON_FABRICATION_NOTICE,
} from '../lib/researchNotebook';
import { requestFormattedJournalEntry } from '../lib/voiceJournal';
import {
  Destination,
  ItineraryItem,
  JournalEntry,
  JournalMood,
  MissionPersonaId,
  ResearchEra,
  SupportedLanguage,
  TimeCapsule,
  Trip,
  WeatherSnapshot,
} from '../types/voyexa';
import { TravelStoryModal } from './TravelStoryModal';
import { TravelTimeCapsuleSection } from './TravelTimeCapsuleSection';
import { TripMemoirModal } from './TripMemoirModal';
import { TripScrapbookModal } from './TripScrapbookModal';

const MOOD_OPTIONS: JournalMood[] = [
  'Inspired',
  'Relaxed',
  'Adventurous',
  'Grateful',
  'Reflective',
];

const MAX_PHOTOS_PER_ENTRY = 4;

interface TripJournalPanelProps {
  trip: Trip;
  destination?: Destination | null;
  destinationName: string;
  itineraryItems?: ItineraryItem[];
  weatherSnapshot?: WeatherSnapshot | null;
  preferredLanguage?: SupportedLanguage;
  entries: JournalEntry[];
  timeCapsules?: TimeCapsule[];
  missionPersona?: MissionPersonaId;
  isOnline: boolean;
  isCloudSignedIn: boolean;
  onSaveEntry: (entry: JournalEntry, isEdit: boolean) => void;
  onUnlockResearchEntry?: (entryId: string, decrypted: DecryptedResearchContent) => void;
  onDeleteEntry: (entryId: string) => void;
  onSaveTimeCapsule?: (capsule: TimeCapsule) => void;
  onDeleteTimeCapsule?: (capsuleId: string) => void;
  onToast: (message: string) => void;
}

function formatEntryTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const TripJournalPanel: React.FC<TripJournalPanelProps> = ({
  trip,
  destination = null,
  destinationName,
  itineraryItems = [],
  weatherSnapshot = null,
  preferredLanguage = 'en',
  entries,
  timeCapsules = [],
  missionPersona,
  isOnline,
  isCloudSignedIn,
  onSaveEntry,
  onUnlockResearchEntry,
  onDeleteEntry,
  onSaveTimeCapsule,
  onDeleteTimeCapsule,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [journalMode, setJournalMode] = useState<'standard' | 'research'>(
    missionPersona === 'researcher' ? 'research' : 'standard'
  );
  const [title, setTitle] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [locationNote, setLocationNote] = useState('');
  const [mood, setMood] = useState<JournalMood>('Inspired');
  const [body, setBody] = useState('');
  const [siteName, setSiteName] = useState('');
  const [era, setEra] = useState<ResearchEra>('Modern');
  const [sourceReference, setSourceReference] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [encryptBusy, setEncryptBusy] = useState(false);
  const [unlockPassphrases, setUnlockPassphrases] = useState<Record<string, string>>({});
  const [unlockErrors, setUnlockErrors] = useState<Record<string, string>>({});
  const [unlockBusyId, setUnlockBusyId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [promptLoading, setPromptLoading] = useState(false);
  const [promptResult, setPromptResult] = useState<SmartJournalPromptsResult | null>(null);
  const [voiceFormatting, setVoiceFormatting] = useState(false);
  const [voiceStatusNote, setVoiceStatusNote] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    if (missionPersona === 'researcher' && !editingId) {
      setJournalMode('research');
    }
  }, [missionPersona, editingId]);

  const {
    isRecording: isVoiceRecording,
    elapsedSeconds: voiceElapsedSeconds,
    liveTranscript: liveVoiceTranscript,
    voiceError,
    startRecording: startVoiceRecording,
    stopRecording: stopVoiceRecording,
    clearVoiceError,
  } = useVoiceJournal(preferredLanguage, {
    onUnsupported: (msg) => {
      onToast(msg);
    },
    onFinishedTranscript: async (capturedTranscript) => {
      if (!capturedTranscript.trim()) return;
      setVoiceFormatting(true);
      setVoiceStatusNote(null);
      try {
        const formatted = await requestFormattedJournalEntry({
          rawTranscript: capturedTranscript,
          destinationName,
          tripName: trip.name,
          entryDate,
          targetLanguage: preferredLanguage,
          isOnline,
        });
        setBody((prev) => {
          const trimmed = prev.trimEnd();
          const next = trimmed
            ? `${trimmed}\n\n${formatted.formattedBody}`
            : formatted.formattedBody;
          return next.slice(0, 5000);
        });
        setTitle((prev) => (prev.trim() ? prev : formatted.suggestedTitle));
        if (formatted.suggestedMood) {
          setMood(formatted.suggestedMood);
        }
        setVoiceStatusNote(
          formatted.isOfflineFallback
            ? 'Offline Voice Transcript — cleaned locally on your device. Edit freely before saving.'
            : 'AI Suggestion — voice note polished into your travel diary. Verify and edit freely before saving.'
        );
        bodyTextareaRef.current?.focus();
        onToast(
          formatted.isOfflineFallback
            ? 'Voice note transcribed offline into your diary.'
            : 'Voice note formatted into a reflective journal entry.'
        );
      } finally {
        setVoiceFormatting(false);
      }
    },
  });
  const [scrapbookOpen, setScrapbookOpen] = useState(false);
  const [memoirOpen, setMemoirOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);

  const tripEntries = useMemo(
    () =>
      entries
        .filter((entry) => entry.tripId === trip.id)
        .sort((a, b) => {
          if (a.entryDate !== b.entryDate) return b.entryDate.localeCompare(a.entryDate);
          return b.createdAt.localeCompare(a.createdAt);
        }),
    [entries, trip.id]
  );

  const scrapbookPhotoCount = useMemo(() => {
    let count = 0;
    for (const entry of tripEntries) {
      if (!Array.isArray(entry.photos)) continue;
      for (const src of entry.photos) {
        if (typeof src === 'string' && src.startsWith('data:image/')) {
          count += 1;
          if (count >= 4) return 4;
        }
      }
    }
    return count;
  }, [tripEntries]);

  const researchEntries = useMemo(
    () => tripEntries.filter((entry) => Boolean(entry.isResearchNote)),
    [tripEntries]
  );

  const unlockedResearchEntries = useMemo(
    () => researchEntries.filter((entry) => !entry.isLockedResearchNote),
    [researchEntries]
  );

  const parsedTagsPreview = useMemo(() => parseResearchTags(tagsInput), [tagsInput]);

  const resetComposer = () => {
    setEditingId(null);
    setTitle('');
    setEntryDate(new Date().toISOString().slice(0, 10));
    setLocationNote('');
    setMood('Inspired');
    setBody('');
    setSiteName('');
    setEra('Modern');
    setSourceReference('');
    setTagsInput('');
    setPhotos([]);
    setFormError(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setFormError(null);
    const remainingSlots = MAX_PHOTOS_PER_ENTRY - photos.length;
    if (remainingSlots <= 0) {
      setFormError(`Up to ${MAX_PHOTOS_PER_ENTRY} sanitized photos are allowed per journal entry.`);
      e.target.value = '';
      return;
    }

    const selectedFiles = Array.from(fileList).slice(0, remainingSlots);
    setPhotoBusy(true);
    try {
      const sanitizedBatch: string[] = [];
      for (const file of selectedFiles) {
        // Strictly runs every photo through HTMLCanvas re-encoding to strip EXIF, GPS, IPTC, and XMP headers
        const cleanDataUrl = await sanitizeImageFile(file);
        sanitizedBatch.push(cleanDataUrl);
      }
      setPhotos((prev) => [...prev, ...sanitizedBatch].slice(0, MAX_PHOTOS_PER_ENTRY));
      onToast(
        `${sanitizedBatch.length} photo${sanitizedBatch.length === 1 ? '' : 's'} sanitized (EXIF & GPS metadata stripped).`
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process image through EXIF/GPS sanitizer.'
      );
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleRemoveDraftPhoto = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleStartEdit = (entry: JournalEntry) => {
    if (entry.isResearchNote && entry.isLockedResearchNote) {
      onToast('Unlock this encrypted research note with your Vault Passphrase before editing.');
      return;
    }
    setEditingId(entry.id);
    setJournalMode(entry.isResearchNote ? 'research' : 'standard');
    setTitle(entry.title);
    setEntryDate(entry.entryDate);
    setLocationNote(entry.locationNote || '');
    setMood(entry.mood || 'Inspired');
    setBody(entry.body);
    setSiteName(entry.researchMetadata?.siteName || '');
    setEra(entry.researchMetadata?.era || 'Modern');
    setSourceReference(entry.researchMetadata?.sourceReference || '');
    setTagsInput(entry.researchMetadata?.tags?.join(' ') || '');
    setPhotos(entry.photos || []);
    setFormError(null);
  };

  const handleUnlockNote = async (entry: JournalEntry) => {
    if (!entry.encryptedResearchPayload) return;
    const pass = (unlockPassphrases[entry.id] || vaultPassphrase).trim();
    if (pass.length < 4) {
      setUnlockErrors((prev) => ({
        ...prev,
        [entry.id]: 'Enter your AES-GCM Vault Passphrase (at least 4 characters) to unlock.',
      }));
      return;
    }
    setUnlockBusyId(entry.id);
    setUnlockErrors((prev) => {
      const next = { ...prev };
      delete next[entry.id];
      return next;
    });
    try {
      const decrypted = await decryptResearchNoteFromCloud(entry.encryptedResearchPayload, pass);
      onUnlockResearchEntry?.(entry.id, decrypted);
      setUnlockPassphrases((prev) => {
        const next = { ...prev };
        delete next[entry.id];
        return next;
      });
      onToast('Research note decrypted locally via AES-GCM-256.');
    } catch {
      setUnlockErrors((prev) => ({
        ...prev,
        [entry.id]: 'Incorrect passphrase or corrupted ciphertext. Please verify and try again.',
      }));
    } finally {
      setUnlockBusyId(null);
    }
  };

  const handleExportBibliography = (format: 'txt' | 'csv') => {
    if (unlockedResearchEntries.length === 0) {
      onToast(
        researchEntries.length > 0
          ? 'Unlock at least one encrypted Research Mode note before exporting your bibliography.'
          : 'Add at least one Research Mode note to export an academic bibliography.'
      );
      return;
    }
    const slug = `${trip.name}-${destinationName}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    if (format === 'txt') {
      const text = formatBibliographyText(tripEntries, trip.name, destinationName);
      downloadResearchFile(
        `voyexa-bibliography-${slug || 'field-notes'}.txt`,
        text,
        'text/plain;charset=utf-8'
      );
      onToast(
        `Exported ${unlockedResearchEntries.length} research ${
          unlockedResearchEntries.length === 1 ? 'entry' : 'entries'
        } as formatted .TXT bibliography.`
      );
    } else {
      const csv = formatBibliographyCsv(tripEntries, trip.name, destinationName);
      downloadResearchFile(
        `voyexa-bibliography-${slug || 'field-notes'}.csv`,
        csv,
        'text/csv;charset=utf-8'
      );
      onToast(
        `Exported ${unlockedResearchEntries.length} research ${
          unlockedResearchEntries.length === 1 ? 'entry' : 'entries'
        } as academic .CSV bibliography.`
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle) {
      setFormError('Please add a title for your journal entry.');
      return;
    }
    if (!cleanBody) {
      setFormError('Write your travel reflection or field note before saving.');
      return;
    }

    const isResearch = journalMode === 'research';
    const cleanSiteName = siteName.trim().slice(0, 140);
    const cleanSource = sourceReference.trim().slice(0, 240);
    const cleanTags = parseResearchTags(tagsInput);
    const cleanPassphrase = vaultPassphrase.trim();

    if (isResearch && !cleanSiteName) {
      setFormError('Research Mode requires a Location / Site Name for academic indexing.');
      return;
    }
    if (isResearch && cleanPassphrase.length < 4) {
      setFormError(
        'Enter an AES-GCM Vault Passphrase (4+ characters) to encrypt this research note before saving or syncing.'
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const existing = editingId ? tripEntries.find((item) => item.id === editingId) : null;
    const safeLocationNote = locationNote.trim().slice(0, 160) || undefined;

    let encryptedResearchPayload = undefined;
    let researchMetadata = undefined;

    if (isResearch) {
      researchMetadata = {
        siteName: cleanSiteName,
        era,
        sourceReference: cleanSource,
        tags: cleanTags,
      };
      setEncryptBusy(true);
      try {
        encryptedResearchPayload = await encryptResearchNoteForCloud(
          {
            title: cleanTitle.slice(0, 140),
            body: cleanBody.slice(0, 5000),
            locationNote: safeLocationNote,
            researchMetadata,
          },
          cleanPassphrase
        );
      } catch {
        setFormError('Local AES-GCM encryption failed. Please try again.');
        setEncryptBusy(false);
        return;
      } finally {
        setEncryptBusy(false);
      }
    }

    const entry: JournalEntry = {
      id: existing ? existing.id : `journal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tripId: trip.id,
      ownerId: existing?.ownerId,
      title: cleanTitle.slice(0, 140),
      body: cleanBody.slice(0, 5000),
      entryDate: /^\d{4}-\d{2}-\d{2}$/.test(entryDate) ? entryDate : nowIso.slice(0, 10),
      locationNote: safeLocationNote,
      mood,
      photos,
      photoCount: photos.length,
      isResearchNote: isResearch || undefined,
      researchMetadata,
      researchEncrypted: isResearch ? true : undefined,
      encryptedResearchPayload,
      isLockedResearchNote: false,
      createdAt: existing ? existing.createdAt : nowIso,
      updatedAt: nowIso,
      pendingCloudSync: isCloudSignedIn && !isOnline,
    };

    onSaveEntry(entry, Boolean(existing));
    resetComposer();
  };

  return (
    <div className="space-y-8">
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Daily Journal Composer */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          className="voyexa-royal-card rounded-2xl p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                {journalMode === 'research' ? (
                  <BookMarked className="h-3.5 w-3.5" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5" />
                )}
                {editingId
                  ? journalMode === 'research'
                    ? 'Edit Research Note'
                    : 'Edit Journal Entry'
                  : journalMode === 'research'
                  ? "Researcher's Notebook"
                  : 'New Daily Diary Entry'}
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                {journalMode === 'research'
                  ? `Field Research — ${destinationName}`
                  : `During Travelling — ${destinationName}`}
              </h3>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetComposer}
                className="min-h-[44px] rounded-lg px-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 active:scale-95 dark:text-slate-300 dark:hover:bg-[#183864]"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Stage 4I: Standard Diary vs Researcher's Notebook Mode Switcher */}
          <div
            role="tablist"
            aria-label="Journal writing mode"
            className="mt-3.5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200/90 bg-[#F5F7FA]/90 p-1 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#081529]/85"
          >
            <button
              type="button"
              role="tab"
              aria-selected={journalMode === 'standard'}
              onClick={() => setJournalMode('standard')}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
                journalMode === 'standard'
                  ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Standard Diary
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={journalMode === 'research'}
              onClick={() => setJournalMode('research')}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
                journalMode === 'research'
                  ? 'bg-[#0B1F3B] text-[#00D4FF] shadow-sm ring-1 ring-[#00D4FF]/40 dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              Research Mode
            </button>
          </div>

          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
            {journalMode === 'research'
              ? 'AES-GCM-256 encrypted locally before Firestore sync · Zero plaintext research notes in cloud'
              : 'Saved offline in IndexedDB · Syncs privately to Firestore when online · Photos stripped of EXIF & GPS'}
          </p>

          <div className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="journal-title"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Entry Title
              </label>
              <input
                id="journal-title"
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Early morning walk through Fushimi Inari"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#0B1F3B] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="journal-date"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Date
                </label>
                <input
                  id="journal-date"
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#0B1F3B] px-3 py-2 font-mono text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>

              <div>
                <label
                  htmlFor="journal-location"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Place or Neighborhood (Optional)
                </label>
                <input
                  id="journal-location"
                  type="text"
                  maxLength={160}
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  placeholder="e.g., Higashiyama Ward"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#0B1F3B] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>
            </div>

            {/* Stage 4I: Researcher's Notebook Academic Metadata & AES-GCM Encryption Vault */}
            {journalMode === 'research' && (
              <div className="space-y-3 rounded-2xl border border-[#0284C7]/35 bg-[#F5F7FA]/85 p-4 backdrop-blur-md dark:border-[#00D4FF]/30 dark:bg-[#081529]/85">
                <div className="flex items-start gap-2">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
                      Research Mode · Academic Metadata &amp; Vault Encryption
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {RESEARCH_NON_FABRICATION_NOTICE}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="research-site-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Location / Site Name *
                    </label>
                    <input
                      id="research-site-name"
                      type="text"
                      required={journalMode === 'research'}
                      maxLength={140}
                      value={siteName}
                      onChange={(e) => setSiteName(e.target.value)}
                      placeholder="e.g., Byodoin Phoenix Hall"
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="research-era"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Historical Era
                    </label>
                    <select
                      id="research-era"
                      value={era}
                      onChange={(e) => setEra(e.target.value as ResearchEra)}
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                    >
                      {RESEARCH_ERAS.map((eraOption) => (
                        <option key={eraOption} value={eraOption}>
                          {eraOption}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="research-source-ref"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Source / Reference
                  </label>
                  <input
                    id="research-source-ref"
                    type="text"
                    maxLength={240}
                    value={sourceReference}
                    onChange={(e) => setSourceReference(e.target.value)}
                    placeholder="e.g., Museum Plaque #14, UNESCO Dossier 688, Field Survey"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="research-tags"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Tags (e.g., #architecture, #folklore)
                  </label>
                  <input
                    id="research-tags"
                    type="text"
                    maxLength={200}
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="#architecture #folklore #epigraphy"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                  {parsedTagsPreview.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {parsedTagsPreview.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-md border border-[#0284C7]/30 bg-[#00D4FF]/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0B1F3B] dark:border-[#00D4FF]/35 dark:text-[#00D4FF]"
                        >
                          <Tag className="h-3 w-3" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="research-vault-passphrase"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    AES-GCM Vault Passphrase * (Encrypts before Firestore sync)
                  </label>
                  <input
                    id="research-vault-passphrase"
                    type="password"
                    autoComplete="new-password"
                    required={journalMode === 'research'}
                    minLength={4}
                    value={vaultPassphrase}
                    onChange={(e) => setVaultPassphrase(e.target.value)}
                    placeholder="Min 4 characters — never stored in Firestore"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[#0284C7]/40 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#00D4FF]/40 dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                </div>
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Mood
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {MOOD_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMood(option)}
                    className={`min-h-[38px] touch-manipulation rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      mood === option
                        ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                        : 'border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="journal-body"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Diary Reflection
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={voiceFormatting}
                    onClick={() => {
                      clearVoiceError();
                      if (isVoiceRecording) {
                        stopVoiceRecording();
                      } else {
                        startVoiceRecording();
                      }
                    }}
                    className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold backdrop-blur-md transition-all active:scale-95 disabled:opacity-60 ${
                      isVoiceRecording
                        ? 'border border-red-400/70 bg-red-500/15 text-red-700 hover:bg-red-500/25 dark:border-red-400/60 dark:bg-red-500/20 dark:text-red-200'
                        : 'border border-slate-200 bg-[#F5F7FA] text-[#0B1F3B] hover:border-[#0284C7]/45 hover:bg-white dark:border-[#274878] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/55 dark:hover:bg-[#183864]'
                    }`}
                  >
                    {isVoiceRecording ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current text-red-500 dark:text-red-300" />
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        Record Voice Note
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={promptLoading}
                    onClick={async () => {
                      setPromptLoading(true);
                      try {
                        // Prioritize itinerary stops matching the chosen entry day when within trip dates
                        let dayFilteredStops = itineraryItems;
                        if (trip.departureDate && entryDate) {
                          const startMs = Date.parse(`${trip.departureDate}T00:00:00Z`);
                          const entryMs = Date.parse(`${entryDate}T00:00:00Z`);
                          if (!Number.isNaN(startMs) && !Number.isNaN(entryMs)) {
                            const dayNumber = Math.floor((entryMs - startMs) / 86_400_000) + 1;
                            const matching = itineraryItems.filter((item) => item.dayNumber === dayNumber);
                            if (matching.length > 0) {
                              dayFilteredStops = matching;
                            }
                          }
                        }

                        const result = await requestSmartJournalPrompts({
                          destinationName,
                          tripName: trip.name,
                          entryDate,
                          stops: dayFilteredStops.slice(0, 12).map((item) => ({
                            title: item.title,
                            itemType: item.itemType,
                            notes: item.notes,
                          })),
                          weather: formatWeatherForJournalPrompt(weatherSnapshot),
                          targetLanguage: preferredLanguage,
                          isOnline,
                        });
                        setPromptResult(result);
                        if (result.isOfflineFallback) {
                          onToast('Loaded offline travel reflection prompts.');
                        }
                      } finally {
                        setPromptLoading(false);
                      }
                    }}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#0284C7]/35 bg-[#00D4FF]/12 px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] backdrop-blur-md transition-all hover:bg-[#00D4FF]/22 active:scale-95 disabled:opacity-60 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    {promptLoading ? 'Gathering Prompts...' : 'Need Inspiration?'}
                  </button>
                </div>
              </div>

              {/* Stage 3Z: Live Voice Recording Banner (Pulsing Red/Cyan + Stop Button) */}
              {isVoiceRecording && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-2.5 rounded-2xl border border-red-400/50 bg-[#0B1F3B]/92 p-4 text-[#F5F7FA] shadow-lg backdrop-blur-md dark:border-[#00D4FF]/45"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-[#00D4FF]/60 motion-safe:animate-ping motion-reduce:animate-none" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-[#00D4FF]/70 motion-safe:animate-pulse motion-reduce:animate-none" />
                      </span>
                      <div>
                        <p className="text-xs font-bold tracking-wide text-white">
                          Recording...{' '}
                          <span className="ml-1.5 font-mono tabular-nums text-[#00D4FF]">
                            {formatRecordingElapsed(voiceElapsedSeconds)}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-300">
                          Speak naturally about your day — live transcription only, no raw audio stored.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={stopVoiceRecording}
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 py-2 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#38E1FF] active:scale-95"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Stop &amp; Format
                    </button>
                  </div>

                  <p className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs leading-relaxed text-slate-100">
                    {liveVoiceTranscript || 'Listening for your voice note...'}
                  </p>
                </div>
              )}

              {voiceFormatting && (
                <div
                  aria-live="polite"
                  className="mt-2.5 space-y-2 rounded-2xl border border-[#0284C7]/30 bg-[#F5F7FA]/90 p-3.5 backdrop-blur-md dark:border-[#00D4FF]/30 dark:bg-[#0B1F3B]/80"
                >
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                    Polishing your voice note into a travel reflection...
                  </p>
                  <div className="voyexa-skeleton h-4 w-full rounded-lg" />
                  <div className="voyexa-skeleton h-4 w-5/6 rounded-lg" />
                </div>
              )}

              {voiceError && (
                <div className="mt-2.5 flex items-start justify-between gap-2 rounded-xl border border-amber-300/70 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
                  <span>{voiceError}</span>
                  <button
                    type="button"
                    onClick={clearVoiceError}
                    aria-label="Dismiss voice notice"
                    className="shrink-0 text-amber-700 hover:text-amber-950 dark:text-amber-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {voiceStatusNote && !voiceFormatting && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-[#0284C7] dark:text-[#00D4FF]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>{voiceStatusNote}</span>
                </p>
              )}
              <textarea
                ref={bodyTextareaRef}
                id="journal-body"
                rows={5}
                required
                maxLength={5000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write moments, food highlights, transit tips, or reflections from today..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#0B1F3B] px-3 py-2.5 text-sm leading-relaxed text-[#0B1F3B] dark:text-[#F5F7FA]"
              />
              <p className="mt-1 text-right font-mono text-[11px] tabular-nums text-slate-400">
                {body.length}/5000
              </p>

              {/* Stage 3Y: Smart Journal Prompts Glassmorphic Card */}
              {promptLoading && (
                <div
                  aria-live="polite"
                  className="mt-3 space-y-2.5 rounded-2xl border border-[#0284C7]/25 bg-[#F5F7FA]/85 p-4 backdrop-blur-md dark:border-[#00D4FF]/25 dark:bg-[#0B1F3B]/75"
                >
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                    Crafting reflection prompts for {destinationName}...
                  </p>
                  <div className="voyexa-skeleton h-11 w-full rounded-xl" />
                  <div className="voyexa-skeleton h-11 w-full rounded-xl" />
                  <div className="voyexa-skeleton h-11 w-4/5 rounded-xl" />
                </div>
              )}

              {!promptLoading && promptResult && (
                <div className="mt-3 rounded-2xl border border-[#0284C7]/30 bg-white/80 p-4 shadow-sm backdrop-blur-md dark:border-[#00D4FF]/30 dark:bg-[#0B1F3B]/80">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        {promptResult.source}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {promptResult.contextSummary} · Tap any question to insert it into your diary.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPromptResult(null)}
                      aria-label="Dismiss journal prompts"
                      className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-[#183864] dark:hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    {promptResult.prompts.map((question, idx) => (
                      <button
                        key={`${idx}-${question.slice(0, 24)}`}
                        type="button"
                        onClick={() => {
                          setBody((prev) => {
                            const trimmed = prev.trimEnd();
                            const next = trimmed ? `${trimmed}\n\n${question}\n` : `${question}\n\n`;
                            return next.slice(0, 5000);
                          });
                          bodyTextareaRef.current?.focus();
                          onToast('Prompt inserted into your diary reflection.');
                        }}
                        className="voyexa-tap flex min-h-[44px] w-full touch-manipulation items-start gap-2.5 rounded-xl border border-slate-200/90 bg-[#F5F7FA]/90 px-3.5 py-2.5 text-left text-xs leading-relaxed text-[#0B1F3B] transition-all hover:border-[#0284C7]/50 hover:bg-white active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D]/85 dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#183864]"
                      >
                        <span className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                          0{idx + 1}
                        </span>
                        <span className="flex-1">{question}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sanitized Photo Attachments */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Photos ({photos.length}/{MAX_PHOTOS_PER_ENTRY})
                </span>
                <button
                  type="button"
                  disabled={photoBusy || photos.length >= MAX_PHOTOS_PER_ENTRY}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#274878] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] transition-colors hover:bg-slate-100 dark:hover:bg-[#183864] disabled:opacity-50"
                >
                  <Camera className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  {photoBusy ? 'Sanitizing Photo...' : 'Attach Photo'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              {photos.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {photos.map((src, idx) => (
                    <div
                      key={`${idx}-${src.slice(0, 24)}`}
                      className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B]"
                    >
                      <img
                        src={src}
                        alt={`Sanitized travel journal attachment ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-28 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDraftPhoto(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute right-1.5 top-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1F3B]/80 text-white hover:bg-[#0B1F3B]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {formError && (
              <p className="rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={photoBusy || encryptBusy}
              className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-lg bg-[#0B1F3B] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-60 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
            >
              {journalMode === 'research' ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {encryptBusy
                ? 'Encrypting with AES-GCM...'
                : editingId
                ? journalMode === 'research'
                  ? 'Re-Encrypt & Update Research Note'
                  : 'Update Journal Entry'
                : journalMode === 'research'
                ? 'Encrypt & Save Research Note'
                : 'Save Journal Entry'}
            </button>
          </div>
        </form>
      </div>

      {/* Right Column: Chronological Journal Timeline */}
      <div className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <BookOpen className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Trip Diary ({tripEntries.length})
              <span className="font-mono text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                · {scrapbookPhotoCount}/4 scrapbook photos
              </span>
            </div>
            <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              {isCloudSignedIn && isOnline ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                  Cloud sync active (private to your account)
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5 text-slate-400" />
                  Offline local IndexedDB storage
                </>
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(journalMode === 'research' || researchEntries.length > 0) && (
              <>
                <button
                  type="button"
                  onClick={() => handleExportBibliography('txt')}
                  disabled={unlockedResearchEntries.length === 0}
                  title="Export unlocked Research Mode entries as a formatted .TXT academic bibliography"
                  className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl border border-[#0284C7]/45 bg-[#00D4FF]/14 px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm backdrop-blur-md transition-all hover:bg-[#00D4FF]/24 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
                >
                  <FileText className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  Export Bibliography (.TXT)
                </button>
                <button
                  type="button"
                  onClick={() => handleExportBibliography('csv')}
                  disabled={unlockedResearchEntries.length === 0}
                  title="Export unlocked Research Mode entries as a .CSV academic spreadsheet"
                  className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl border border-[#0B1F3B]/15 bg-[#F5F7FA] px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm backdrop-blur-md transition-all hover:border-[#00D4FF]/60 hover:bg-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#132E54]"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                  Export .CSV
                  <Download className="h-3.5 w-3.5 opacity-70" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMemoirOpen(true)}
              disabled={tripEntries.length === 0}
              title={
                tripEntries.length === 0
                  ? 'Add at least 1 journal entry to generate your Trip Memoir'
                  : 'Generate a 3-paragraph keepsake memoir from your journal entries'
              }
              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 rounded-xl border border-[#0B1F3B]/15 bg-[#F5F7FA] px-4 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:border-[#00D4FF]/60 hover:bg-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#132E54]"
            >
              <BookHeart className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Generate Trip Memoir
            </button>

            <button
              type="button"
              onClick={() => setStoryOpen(true)}
              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/12 px-4 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#F5F7FA] dark:hover:bg-[#00D4FF]/25"
            >
              <Layers className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Create Story
            </button>

            <button
              type="button"
              onClick={() => setScrapbookOpen(true)}
              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#132E54] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
            >
              <Images className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Generate Scrapbook
            </button>
          </div>
        </div>

        {tripEntries.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF]">
              <BookOpen className="h-6 w-6" />
            </div>
            <h4 className="mt-4 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Capture your {destinationName} story
            </h4>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Record daily travel memories and EXIF-free photos directly inside this trip. Everything works offline and syncs privately to your account when you reconnect.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {tripEntries.map((entry) => (
              <article
                key={entry.id}
                className="voyexa-royal-card rounded-2xl p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {entry.isResearchNote && (
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#0284C7]/35 bg-[#00D4FF]/12 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0284C7] dark:border-[#00D4FF]/40 dark:text-[#00D4FF]">
                          <BookMarked className="h-3 w-3" />
                          Research Mode
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-[#F5F7FA] px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300">
                          <Lock className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                          AES-GCM Encrypted
                        </span>
                        {entry.researchMetadata?.era && !entry.isLockedResearchNote && (
                          <span className="inline-flex items-center rounded-md bg-[#0B1F3B] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#00D4FF] dark:bg-[#183864]">
                            {entry.researchMetadata.era}
                          </span>
                        )}
                      </div>
                    )}
                    <h4 className="break-words font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {entry.title}
                    </h4>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                        <Calendar className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                        {entry.entryDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatEntryTimestamp(entry.createdAt)}
                      </span>
                      {entry.mood && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{entry.mood}</span>
                        </>
                      )}
                      {entry.locationNote && !entry.isLockedResearchNote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                            {entry.locationNote}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>
                        {entry.pendingCloudSync
                          ? 'Saved offline · Pending cloud sync'
                          : isCloudSignedIn
                          ? entry.isResearchNote
                            ? 'Encrypted · Synced'
                            : 'Saved offline · Synced'
                          : 'Saved locally'}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {!entry.isLockedResearchNote && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(entry)}
                        aria-label={`Edit ${entry.title}`}
                        className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-lg border border-slate-200 dark:border-[#1E3A63] text-slate-600 dark:text-slate-300 hover:bg-slate-50 active:scale-95 dark:hover:bg-[#183864]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete ${entry.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-lg border border-slate-200 dark:border-[#1E3A63] text-red-600 dark:text-red-300 hover:bg-red-50 active:scale-95 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {entry.isResearchNote && entry.isLockedResearchNote && entry.encryptedResearchPayload ? (
                  <div className="mt-3 rounded-xl border border-[#0284C7]/35 bg-[#F5F7FA]/90 p-4 backdrop-blur-md dark:border-[#00D4FF]/35 dark:bg-[#081529]/90">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      <Lock className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                      Encrypted Research Note — Stored as AES-GCM-256 ciphertext in Firestore.
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Enter your Vault Passphrase to decrypt the field notes, site metadata, and citations locally on this device.
                    </p>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="password"
                        value={unlockPassphrases[entry.id] ?? ''}
                        onChange={(e) =>
                          setUnlockPassphrases((prev) => ({ ...prev, [entry.id]: e.target.value }))
                        }
                        placeholder="Enter AES-GCM Vault Passphrase"
                        aria-label="Research note unlock passphrase"
                        className="min-h-[44px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                      />
                      <button
                        type="button"
                        disabled={unlockBusyId === entry.id}
                        onClick={() => void handleUnlockNote(entry)}
                        className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-60 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
                      >
                        <Unlock className="h-4 w-4" />
                        {unlockBusyId === entry.id ? 'Decrypting...' : 'Unlock Research Note'}
                      </button>
                    </div>
                    {unlockErrors[entry.id] && (
                      <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-300">
                        {unlockErrors[entry.id]}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    {entry.isResearchNote && entry.researchMetadata && (
                      <div className="mt-3 grid gap-2 rounded-xl border border-slate-200/90 bg-[#F5F7FA]/85 p-3.5 text-xs dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75 sm:grid-cols-2">
                        <div>
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Site / Location
                          </span>
                          <p className="mt-0.5 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {entry.researchMetadata.siteName || 'Not specified'}
                          </p>
                        </div>
                        <div>
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Source / Reference
                          </span>
                          <p className="mt-0.5 font-medium text-slate-700 dark:text-slate-200">
                            {entry.researchMetadata.sourceReference || 'Field observation (no external citation entered)'}
                          </p>
                        </div>
                        {entry.researchMetadata.tags.length > 0 && (
                          <div className="sm:col-span-2 flex flex-wrap items-center gap-1.5 pt-1">
                            {entry.researchMetadata.tags.map((tag) => (
                              <span
                                key={`${entry.id}-${tag}`}
                                className="inline-flex items-center gap-1 rounded-md border border-[#0284C7]/30 bg-[#00D4FF]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0B1F3B] dark:border-[#00D4FF]/35 dark:text-[#00D4FF]"
                              >
                                <Tag className="h-3 w-3" />
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {entry.body}
                    </p>
                  </>
                )}

                {entry.photos.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {entry.photos.map((photoSrc, idx) => (
                      <button
                        key={`${entry.id}-photo-${idx}`}
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            src: photoSrc,
                            caption: `${entry.title} · ${entry.entryDate}`,
                          })
                        }
                        className="group overflow-hidden rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] focus-visible:outline-2 focus-visible:outline-[#00D4FF]"
                      >
                        <img
                          src={photoSrc}
                          alt={`${entry.title} photo ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-32 w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {entry.photos.length === 0 && entry.photoCount > 0 && (
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    {entry.photoCount} EXIF-stripped photo{entry.photoCount === 1 ? '' : 's'} stored locally on the device where this entry was created.
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal for Attached Photos */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Journal photo preview"
          onClick={() => setLightboxPhoto(null)}
          className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="voyexa-modal-panel relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl border border-[#1E3A63] bg-[#0B1F3B]/95 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#1E3A63] px-4 py-3 text-xs text-[#F5F7FA]">
              <span className="truncate font-medium">{lightboxPhoto.caption}</span>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photo preview"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-300 hover:bg-[#112A4D] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.caption}
              referrerPolicy="no-referrer"
              className="max-h-[76vh] w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>

    {onSaveTimeCapsule && onDeleteTimeCapsule && (
      <TravelTimeCapsuleSection
        trip={trip}
        destinationName={destinationName}
        capsules={timeCapsules}
        isOnline={isOnline}
        isCloudSignedIn={isCloudSignedIn}
        onSaveCapsule={onSaveTimeCapsule}
        onDeleteCapsule={onDeleteTimeCapsule}
        onToast={onToast}
      />
    )}

    <TripScrapbookModal
      isOpen={scrapbookOpen}
      trip={trip}
      destination={destination}
      destinationName={destinationName}
      entries={tripEntries}
      onClose={() => setScrapbookOpen(false)}
      onToast={onToast}
    />

    <TripMemoirModal
      isOpen={memoirOpen}
      trip={trip}
      destination={destination}
      destinationName={destinationName}
      itineraryItems={itineraryItems}
      entries={tripEntries}
      isOnline={isOnline}
      onClose={() => setMemoirOpen(false)}
      onToast={onToast}
    />

    <TravelStoryModal
      isOpen={storyOpen}
      trip={trip}
      destination={destination}
      destinationName={destinationName}
      entries={tripEntries}
      onClose={() => setStoryOpen(false)}
      onToast={onToast}
    />
    </div>
  );
};
