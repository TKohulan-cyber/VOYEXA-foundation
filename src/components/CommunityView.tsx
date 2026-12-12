import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Cloud,
  Compass,
  Flag,
  Heart,
  Lock,
  MessageCircle,
  Plus,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Stamp,
  Star,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { SEED_TRAVELLERS } from '../data/catalog';
import { decryptText, encryptText } from '../lib/crypto';
import { WeeklyDispatch } from '../lib/innerCircle';
import { sanitizeImageFile } from '../lib/mediaSanitizer';
import { calculateAge } from '../lib/storage';
import { isChildSafetyCompatibleForMatching } from '../lib/travelBuddyMatcher';
import { calculatePlayStoreRatingsSummary } from '../lib/playStoreRatings';
import {
  CommunityPost,
  Destination,
  EncryptedMessage,
  GlobalMission,
  InnerCircleMembership,
  MessageRoom,
  Place,
  PlayStoreRating,
  PublicTravellerCard,
  RoyalFrameId,
  TravellerPersona,
  Trip,
  UserProfile,
} from '../types/voyexa';
import { GlobalMissionsBoard } from './GlobalMissionsBoard';
import { InnerCircleCard } from './InnerCircleCard';
import { PlayStoreRatingsPanel } from './PlayStoreRatingsPanel';
import { RoyalFramedAvatar } from './RoyalFramedAvatar';
import { TravelBuddyMatcherModal } from './TravelBuddyMatcherModal';

interface CommunityViewProps {
  profile: UserProfile;
  isCloudSignedIn: boolean;
  publicProfiles: PublicTravellerCard[];
  destinations: Destination[];
  places: Place[];
  trips?: Trip[];
  posts: CommunityPost[];
  followingIds: string[];
  messageRooms: MessageRoom[];
  innerCircle?: InnerCircleMembership | null;
  weeklyDispatch?: WeeklyDispatch;
  onSubscribeInnerCircle?: (memberName: string, memberHandle: string) => void;
  onUnsubscribeInnerCircle?: () => void;
  onOpenWeeklyDispatch?: () => void;
  onOpenPostcardStudio?: (destinationId?: string) => void;
  onToggleFollow: (travellerId: string) => void;
  onCreatePost: (post: CommunityPost) => void;
  onToggleLikePost: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onReportPost: (postId: string) => void;
  onCreateEncryptedRoom: (
    roomName: string,
    roomType: 'group' | 'direct' | 'provider',
    peer?: PublicTravellerCard
  ) => Promise<string | null>;
  onOpenOrCreateBuddyRoom?: (buddy: TravellerPersona) => string | null;
  onSendEncryptedMessage: (roomId: string, msg: EncryptedMessage) => void;
  onRecordSafetyBlock: (roomName: string, code: string) => void;
  equippedFrameId?: RoyalFrameId;
  authPhotoUrl?: string | null;
  prefillPostDraft?: { destinationId: string; caption: string } | null;
  onClearPrefillPostDraft?: () => void;
  destinationFilterId?: string | null;
  onClearDestinationFilter?: () => void;
  missions?: GlobalMission[];
  initialCommunityTab?: 'feed' | 'missions' | 'messages' | 'play_store' | null;
  onClearInitialCommunityTab?: () => void;
  onCreateMission?: (mission: GlobalMission) => void;
  onReportMission?: (missionId: string) => void;
  onOpenOrCreateMissionRoom?: (mission: GlobalMission) => string | null;
  playStoreRatings?: PlayStoreRating[];
  onSubmitPlayStoreRating?: (rating: PlayStoreRating, shareToFeed: boolean) => void;
  onToggleHelpfulPlayStoreRating?: (ratingId: string) => void;
  onSharePlayStoreRatingToFeed?: (rating: PlayStoreRating) => void;
  onReportPlayStoreRating?: (ratingId: string) => void;
  onDeletePlayStoreRating?: (ratingId: string) => void;
  onIngestSyncedPlayStoreRatings?: (synced: PlayStoreRating[]) => void;
  onToast: (message: string) => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({
  profile,
  isCloudSignedIn,
  publicProfiles,
  destinations,
  places,
  trips = [],
  posts,
  followingIds,
  messageRooms,
  innerCircle = null,
  weeklyDispatch,
  onSubscribeInnerCircle,
  onUnsubscribeInnerCircle,
  onOpenWeeklyDispatch,
  onOpenPostcardStudio,
  onToggleFollow,
  onCreatePost,
  onToggleLikePost,
  onAddComment,
  onDeleteComment,
  onReportPost,
  onCreateEncryptedRoom,
  onOpenOrCreateBuddyRoom,
  onSendEncryptedMessage,
  onRecordSafetyBlock,
  equippedFrameId = 'none',
  authPhotoUrl = null,
  prefillPostDraft = null,
  onClearPrefillPostDraft,
  destinationFilterId = null,
  onClearDestinationFilter,
  missions = [],
  initialCommunityTab = null,
  onClearInitialCommunityTab,
  onCreateMission,
  onReportMission,
  onOpenOrCreateMissionRoom,
  playStoreRatings = [],
  onSubmitPlayStoreRating,
  onToggleHelpfulPlayStoreRating,
  onSharePlayStoreRatingToFeed,
  onReportPlayStoreRating,
  onDeletePlayStoreRating,
  onIngestSyncedPlayStoreRatings,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'missions' | 'messages' | 'play_store'>('feed');
  const [feedScope, setFeedScope] = useState<'for_you' | 'following'>('for_you');
  const [activeDestFilter, setActiveDestFilter] = useState<string | null>(destinationFilterId);
  const [buddyMatcherOpen, setBuddyMatcherOpen] = useState(false);

  const playStoreSummary = useMemo(
    () => calculatePlayStoreRatingsSummary(playStoreRatings),
    [playStoreRatings]
  );

  useEffect(() => {
    if (!initialCommunityTab) return;
    setActiveTab(initialCommunityTab);
    onClearInitialCommunityTab?.();
  }, [initialCommunityTab, onClearInitialCommunityTab]);

  useEffect(() => {
    setActiveDestFilter(destinationFilterId ?? null);
    if (destinationFilterId) {
      setActiveTab('feed');
      setFeedScope('for_you');
    }
  }, [destinationFilterId]);

  // Post Composer State
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [caption, setCaption] = useState('');
  const [destId, setDestId] = useState('kyoto');
  const [placeId, setPlaceId] = useState('');
  const [isHiddenGem, setIsHiddenGem] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [sanitizing, setSanitizing] = useState(false);

  useEffect(() => {
    if (!prefillPostDraft) return;
    setActiveTab('feed');
    if (destinations.some((d) => d.id === prefillPostDraft.destinationId)) {
      setDestId(prefillPostDraft.destinationId);
    }
    setPlaceId('');
    setCaption(prefillPostDraft.caption);
    setTimeout(() => {
      composerTextareaRef.current?.focus();
      composerTextareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    onClearPrefillPostDraft?.();
  }, [prefillPostDraft, destinations, onClearPrefillPostDraft]);

  // Per-post comment draft & long-post expand state
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});

  // Encrypted Group & Provider Messaging State
  const [activeRoomId, setActiveRoomId] = useState<string>(messageRooms[0]?.id ?? '');
  const [roomPassphrase, setRoomPassphrase] = useState('voyexa-trip-2026');
  const [messageDraft, setMessageDraft] = useState('');
  const [safetyBlockError, setSafetyBlockError] = useState<string | null>(null);
  const [decryptedMessages, setDecryptedMessages] = useState<Record<string, string>>({});
  const [sendingMsg, setSendingMsg] = useState(false);

  // Cloud Encrypted Room Creator State
  const [showNewRoomForm, setShowNewRoomForm] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomType, setNewRoomType] = useState<'group' | 'direct' | 'provider'>('group');
  const [selectedPeerUid, setSelectedPeerUid] = useState('');
  const [creatingRoom, setCreatingRoom] = useState(false);

  const userAge = calculateAge(profile.dob);
  const userIsMinor = userAge !== null && userAge < 18;

  const liveAdultPeers = useMemo(
    () => publicProfiles.filter((p) => p.uid !== profile.id && !p.isMinor && p.isPublic),
    [publicProfiles, profile.id]
  );

  const visiblePosts = useMemo(() => {
    let sorted = [...posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (activeDestFilter) {
      sorted = sorted.filter((p) => p.destinationId === activeDestFilter);
    }
    if (feedScope === 'following') {
      return sorted.filter(
        (p) => followingIds.includes(p.authorId) || p.authorId === profile.id
      );
    }
    return sorted;
  }, [posts, feedScope, followingIds, profile.id, activeDestFilter]);

  const activeFilterDestination = useMemo(
    () => (activeDestFilter ? destinations.find((d) => d.id === activeDestFilter) ?? null : null),
    [activeDestFilter, destinations]
  );

  const activeRoom = useMemo(
    () => messageRooms.find((r) => r.id === activeRoomId) ?? messageRooms[0] ?? null,
    [messageRooms, activeRoomId]
  );

  const destinationPlaces = useMemo(
    () => places.filter((p) => p.destinationId === destId && p.listingStatus === 'Published'),
    [places, destId]
  );

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 6 - photos.length);
    if (files.length === 0) return;
    setUploadError(null);
    setSanitizing(true);
    try {
      const sanitizedList: string[] = [];
      for (const file of files) {
        const cleanDataUrl = await sanitizeImageFile(file);
        sanitizedList.push(cleanDataUrl);
      }
      setPhotos((prev) => [...prev, ...sanitizedList].slice(0, 6));
      onToast(`Sanitized ${sanitizedList.length} photo(s) — EXIF & GPS metadata stripped.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to sanitize uploaded photo.');
    } finally {
      setSanitizing(false);
      e.target.value = '';
    }
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;
    const dest = destinations.find((d) => d.id === destId);
    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      authorId: profile.id,
      authorName: profile.displayName,
      authorHandle: profile.username,
      authorLocation: dest ? `${dest.name}, ${dest.country}` : profile.homeCountry,
      caption: caption.trim(),
      photos,
      destinationId: destId,
      placeId: placeId || undefined,
      isHiddenGem,
      likes: 0,
      likedByMe: false,
      reported: false,
      createdAt: new Date().toISOString(),
      comments: [],
    };
    onCreatePost(newPost);
    setCaption('');
    setPhotos([]);
    setIsHiddenGem(false);
    setPlaceId('');
  };

  const handleSharePost = async (post: CommunityPost) => {
    const shareText = `VOYEXA Story by ${post.authorName} (${post.authorLocation}): "${post.caption.slice(0, 120)}"`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
      onToast('Story summary copied to clipboard for sharing.');
    } catch {
      onToast('Ready to share this traveller story.');
    }
  };

  const handleSendRoomMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !messageDraft.trim()) return;
    setSafetyBlockError(null);

    if (!roomPassphrase || roomPassphrase.length < 4) {
      setSafetyBlockError('Enter a room encryption passphrase (4+ characters) first.');
      return;
    }

    setSendingMsg(true);
    try {
      // 1. MANDATORY SERVER-SIDE CHILD-SAFETY ENFORCEMENT (HTTP 403 on Adult <-> Minor)
      const recipientDobs = activeRoom.participantDobs.filter((_, idx) => {
        const pid = activeRoom.participantIds[idx];
        return pid !== profile.id;
      });

      const safetyRes = await fetch('/api/safety/check-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          senderDob: profile.dob,
          recipientDobs: recipientDobs.length > 0 ? recipientDobs : activeRoom.participantDobs,
          contextType: activeRoom.roomType,
        }),
      });

      const safetyContentType = safetyRes.headers.get('content-type') || '';
      const safetyRaw = await safetyRes.text();
      let safetyData: { allowed?: boolean; code?: string; message?: string; error?: string } = {};
      if (safetyContentType.includes('application/json')) {
        try {
          safetyData = JSON.parse(safetyRaw);
        } catch {
          safetyData = {};
        }
      }
      if (!safetyRes.ok || !safetyData.allowed) {
        const code = safetyData.code || 'BLOCKED';
        onRecordSafetyBlock(activeRoom.name, `HTTP ${safetyRes.status} ${code}`);
        setSafetyBlockError(
          `HTTP ${safetyRes.status} [${code}]: ${
            safetyData.message || safetyData.error || 'Blocked by VOYEXA server-side safety policy.'
          }`
        );
        return;
      }

      // 2. Client-side AES-GCM-256 Encryption before storing message
      const encrypted = await encryptText(messageDraft.trim(), roomPassphrase);
      const newMsg: EncryptedMessage = {
        id: `msg-${Date.now()}`,
        roomId: activeRoom.id,
        senderId: profile.id,
        senderName: profile.displayName,
        ciphertextBase64: encrypted.ciphertextBase64,
        ivBase64: encrypted.ivBase64,
        saltBase64: encrypted.saltBase64,
        encrypted: true,
        createdAt: new Date().toISOString(),
      };
      onSendEncryptedMessage(activeRoom.id, newMsg);
      setDecryptedMessages((prev) => ({ ...prev, [newMsg.id]: messageDraft.trim() }));
      setMessageDraft('');
    } catch {
      setSafetyBlockError(
        'Cannot verify server-side safety check while offline. Messaging fails closed until connection resumes.'
      );
    } finally {
      setSendingMsg(false);
    }
  };

  const handleDecryptAllRoomMessages = async () => {
    if (!activeRoom || !roomPassphrase) return;
    const next: Record<string, string> = { ...decryptedMessages };
    let failedCount = 0;
    for (const msg of activeRoom.messages) {
      try {
        next[msg.id] = await decryptText(
          {
            saltBase64: msg.saltBase64,
            ivBase64: msg.ivBase64,
            ciphertextBase64: msg.ciphertextBase64,
          },
          roomPassphrase
        );
      } catch {
        failedCount += 1;
      }
    }
    setDecryptedMessages(next);
    if (failedCount > 0) {
      onToast(`${failedCount} message(s) used a different passphrase and remain locked.`);
    } else {
      onToast('Encrypted room messages unlocked locally.');
    }
  };

  const handleCreateRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    const peer = liveAdultPeers.find((p) => p.uid === selectedPeerUid);
    if (userIsMinor && peer) {
      setSafetyBlockError(
        'Child-Safety Policy (Permanent Rule #7): Minor (<18) accounts cannot start direct/mixed rooms with adult (18+) accounts.'
      );
      return;
    }
    setCreatingRoom(true);
    try {
      const createdId = await onCreateEncryptedRoom(newRoomName.trim(), newRoomType, peer);
      if (createdId) {
        setActiveRoomId(createdId);
        setNewRoomName('');
        setSelectedPeerUid('');
        setShowNewRoomForm(false);
      }
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleStartDirectPeerThread = async (peer: PublicTravellerCard) => {
    if (userIsMinor) {
      onRecordSafetyBlock(
        `Direct Attempt -> ${peer.displayName}`,
        'HTTP 403 CHILD_SAFETY_ADULT_MINOR_BLOCKED'
      );
      onToast(
        'Blocked by VOYEXA Child-Safety Policy: Minor (<18) accounts cannot message adult (18+) accounts.'
      );
      return;
    }
    const existingRoom = messageRooms.find(
      (r) =>
        r.isCloudRoom &&
        r.roomType === 'direct' &&
        r.participantIds.includes(peer.uid) &&
        r.participantIds.includes(profile.id)
    );
    if (existingRoom) {
      setActiveRoomId(existingRoom.id);
      setActiveTab('messages');
      return;
    }
    const createdId = await onCreateEncryptedRoom(
      `Direct: ${profile.displayName.split(' ')[0]} & ${peer.displayName.split(' ')[0]}`,
      'direct',
      peer
    );
    if (createdId) {
      setActiveRoomId(createdId);
      setActiveTab('messages');
    }
  };

  const handleMessageTravelBuddy = (buddy: TravellerPersona) => {
    if (!isChildSafetyCompatibleForMatching(profile.dob, buddy)) {
      onRecordSafetyBlock(
        `Travel Buddy Attempt -> ${buddy.displayName}`,
        'HTTP 403 CHILD_SAFETY_ADULT_MINOR_BLOCKED'
      );
      onToast(
        'Blocked by VOYEXA Child-Safety Policy (Rule #7): Adult and minor accounts cannot match or message.'
      );
      return;
    }

    const existingRoom = messageRooms.find(
      (r) =>
        r.participantIds.includes(buddy.id) ||
        r.participantNames.some((n) => n.toLowerCase().includes(buddy.displayName.toLowerCase()))
    );

    if (existingRoom) {
      setBuddyMatcherOpen(false);
      setActiveRoomId(existingRoom.id);
      setActiveTab('messages');
      onToast(`Opened E2EE room with ${buddy.displayName}.`);
      return;
    }

    const createdRoomId = onOpenOrCreateBuddyRoom?.(buddy) ?? null;
    if (createdRoomId) {
      setBuddyMatcherOpen(false);
      setActiveRoomId(createdRoomId);
      setActiveTab('messages');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Top Switcher */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            Permanently Free ($0.00) · Audience & Traveller Network
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
            Community & Encrypted Messaging
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Follow travellers and local guides, share EXIF-stripped stories and hidden gems, or coordinate trips in encrypted group rooms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBuddyMatcherOpen(true)}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border border-[#00D4FF]/45 bg-[#00D4FF]/15 px-4 py-2 text-sm font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#00D4FF]/25 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#F5F7FA] dark:hover:bg-[#00D4FF]/25"
          >
            <Users className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Find Travel Buddies
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className={`voyexa-tap min-h-[44px] touch-manipulation rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
              activeTab === 'feed'
                ? 'bg-[#0B1F3B] text-white'
                : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#183864]'
            }`}
          >
            Traveller Feed ({posts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('missions')}
            className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
              activeTab === 'missions'
                ? 'bg-[#0B1F3B] text-white'
                : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#183864]'
            }`}
          >
            <Compass className="h-3.5 w-3.5 text-[#00D4FF]" />
            Missions Board ({missions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('play_store')}
            className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
              activeTab === 'play_store'
                ? 'bg-[#0B1F3B] text-white'
                : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#183864]'
            }`}
          >
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            Play Store Ratings ({playStoreSummary.totalRatings > 0 ? `${playStoreSummary.averageRating.toFixed(1)}★` : playStoreRatings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
              activeTab === 'messages'
                ? 'bg-[#0B1F3B] text-white'
                : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#183864]'
            }`}
          >
            <Lock className="h-3.5 w-3.5 text-[#00D4FF]" />
            Encrypted Messaging ({messageRooms.length})
          </button>
        </div>
      </div>

      {activeTab === 'feed' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main Feed Column */}
          <div className="space-y-6 lg:col-span-8">
            {/* Post Composer + Send a Postcard Action */}
            <form
              onSubmit={handlePublishPost}
              className="voyexa-royal-card rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <RoyalFramedAvatar
                    name={profile.displayName}
                    photoUrl={isCloudSignedIn ? authPhotoUrl : null}
                    frameId={equippedFrameId}
                    size="sm"
                  />
                  <div>
                    <p className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      Share a Travel Experience or Hidden Gem
                    </p>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                      Auto EXIF &amp; GPS stripping active
                    </span>
                  </div>
                </div>

                {onOpenPostcardStudio && (
                  <button
                    type="button"
                    data-testid="send-postcard-btn"
                    onClick={() => onOpenPostcardStudio(destId)}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-[#00D4FF]/45 bg-[#0B1F3B] px-4 py-2 font-display text-xs font-bold text-[#F5F7FA] shadow-sm transition-all hover:border-[#00D4FF] hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                  >
                    <Stamp className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                    Send a Postcard
                  </button>
                )}
              </div>

              <textarea
                ref={composerTextareaRef}
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Share a quiet viewpoint, local market tip, or excursion photo with fellow travellers..."
                className="mt-3 w-full rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-3 text-sm text-[#0B1F3B] dark:text-[#F5F7FA] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
              />

              {uploadError && (
                <p className="mt-2 rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
                  {uploadError}
                </p>
              )}

              {photos.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {photos.map((src, idx) => (
                    <div key={idx} className="relative overflow-hidden rounded-lg border border-slate-200 dark:border-[#1E3A63]">
                      <img src={src} alt="Sanitized preview" className="h-16 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove photo"
                        className="absolute right-1 top-1 rounded-full bg-[#0B1F3B]/80 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Tag destination"
                  value={destId}
                  onChange={(e) => {
                    setDestId(e.target.value);
                    setPlaceId('');
                  }}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-xs font-medium text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}, {d.country}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Tag specific place"
                  value={placeId}
                  onChange={(e) => setPlaceId(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-2 text-xs font-medium text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  <option value="">Optional place tag</option>
                  {destinationPlaces.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]">
                  <Camera className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                  {sanitizing ? 'Stripping EXIF...' : `Photos (${photos.length}/6)`}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoSelect}
                    disabled={photos.length >= 6 || sanitizing}
                    className="hidden"
                  />
                </label>

                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isHiddenGem}
                    onChange={(e) => setIsHiddenGem(e.target.checked)}
                    className="h-4 w-4 accent-[#0B1F3B]"
                  />
                  Mark as Hidden Gem
                </label>

                <button
                  type="submit"
                  disabled={!caption.trim() || sanitizing}
                  className="ml-auto rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058] disabled:opacity-50"
                >
                  Publish Story
                </button>
              </div>
            </form>

            {/* For You / Following Filter + Local Pulse Destination Filter */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-[#1E3A63] pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFeedScope('for_you')}
                  className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                    feedScope === 'for_you'
                      ? 'bg-[#0B1F3B] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                  }`}
                >
                  For You
                </button>
                <button
                  type="button"
                  onClick={() => setFeedScope('following')}
                  className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                    feedScope === 'following'
                      ? 'bg-[#0B1F3B] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#183864]'
                  }`}
                >
                  Following ({followingIds.length})
                </button>
              </div>

              {activeDestFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDestFilter(null);
                    onClearDestinationFilter?.();
                  }}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/12 px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/20 active:scale-95 dark:text-[#00D4FF]"
                >
                  <span>
                    Destination: {activeFilterDestination?.name ?? activeDestFilter}
                  </span>
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Feed Cards */}
            {visiblePosts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-8 text-center sm:p-10">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF]">
                  <UserPlus className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {feedScope === 'following' && followingIds.length === 0
                    ? 'You are not following any travellers yet'
                    : 'No stories in this feed yet'}
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {feedScope === 'following'
                    ? 'Follow fellow travellers below or switch to For You to discover hidden gems, trail notes, and local food stories.'
                    : 'Be the first to share an authentic travel memory or hidden gem using the composer above.'}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {feedScope === 'following' && (
                    <button
                      type="button"
                      onClick={() => setFeedScope('for_you')}
                      className="inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058]"
                    >
                      Browse For You Feed
                    </button>
                  )}
                </div>

                {feedScope === 'following' && SEED_TRAVELLERS.length > 0 && (
                  <div className="mx-auto mt-6 max-w-md border-t border-slate-100 dark:border-[#1E3A63] pt-5 text-left">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Suggested Travellers to Follow
                    </p>
                    <ul className="mt-3 divide-y divide-slate-100 dark:divide-[#1E3A63]">
                      {SEED_TRAVELLERS.slice(0, 3).map((traveller) => {
                        const alreadyFollowing = followingIds.includes(traveller.id);
                        return (
                          <li
                            key={traveller.id}
                            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                {traveller.displayName}
                              </p>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                @{traveller.username.replace(/^@/, '')} · {traveller.homeCountry}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleFollow(traveller.id)}
                              className={`inline-flex min-h-[36px] shrink-0 touch-manipulation items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                alreadyFollowing
                                  ? 'border border-slate-200 dark:border-[#1E3A63] text-[#0B1F3B] dark:text-[#F5F7FA]'
                                  : 'bg-[#0B1F3B] text-white hover:bg-[#143058]'
                              }`}
                            >
                              {alreadyFollowing ? (
                                <>
                                  <UserCheck className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                                  Following
                                </>
                              ) : (
                                <>
                                  <UserPlus className="h-3.5 w-3.5 text-[#00D4FF]" />
                                  Follow
                                </>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                {visiblePosts.map((post) => {
                  const isFollowing = followingIds.includes(post.authorId);
                  const isSelf = post.authorId === profile.id;
                  const draft = commentDrafts[post.id] ?? '';
                  const isLongCaption = post.caption.length > 360;
                  const isExpanded = Boolean(expandedPostIds[post.id]);
                  return (
                    <article
                      key={post.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D]"
                    >
                      <div className="flex items-center justify-between gap-3 p-5 pb-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <RoyalFramedAvatar
                            name={post.authorName}
                            photoUrl={isSelf && isCloudSignedIn ? authPhotoUrl : null}
                            frameId={isSelf ? equippedFrameId : 'none'}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                              {post.authorName}{' '}
                              <span className="font-normal text-slate-500 dark:text-slate-400">{post.authorHandle}</span>
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {post.authorLocation} · {new Date(post.createdAt).toLocaleDateString()}
                              {post.isHiddenGem ? ' · Hidden Gem Recommendation' : ''}
                            </p>
                          </div>
                        </div>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => onToggleFollow(post.authorId)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                              isFollowing
                                ? 'border border-slate-200 dark:border-[#1E3A63] text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]'
                                : 'bg-[#0B1F3B] text-white hover:bg-[#143058]'
                            }`}
                          >
                            {isFollowing ? (
                              <>
                                <UserCheck className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                                Following
                              </>
                            ) : (
                              <>
                                <UserPlus className="h-3.5 w-3.5 text-[#00D4FF]" />
                                Follow
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="px-5 pb-4">
                        <p
                          className={`break-words whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200 ${
                            isLongCaption && !isExpanded ? 'line-clamp-4' : ''
                          }`}
                        >
                          {post.caption}
                        </p>
                        {isLongCaption && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPostIds((prev) => ({
                                ...prev,
                                [post.id]: !prev[post.id],
                              }))
                            }
                            className="mt-1.5 text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF] hover:underline"
                          >
                            {isExpanded ? 'Show less' : 'Read full story'}
                          </button>
                        )}
                      </div>

                      {post.photos.length > 0 && (
                        <div
                          className={`grid gap-1 ${
                            post.photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                          }`}
                        >
                          {post.photos.map((photo, idx) => (
                            <img
                              key={idx}
                              src={photo}
                              alt={`${post.authorLocation} memory ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="max-h-96 w-full object-cover"
                            />
                          ))}
                        </div>
                      )}

                      {/* Actions Row */}
                      <div className="flex items-center justify-between border-t border-slate-100 dark:border-[#1E3A63] px-5 py-3">
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => onToggleLikePost(post.id)}
                            className={`voyexa-tap inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                              post.likedByMe
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 hover:text-[#0B1F3B] dark:hover:bg-[#183864] dark:hover:text-[#F5F7FA]'
                            }`}
                          >
                            <span
                              key={post.likedByMe ? 'liked' : 'unliked'}
                              className={post.likedByMe ? 'voyexa-pop inline-flex' : 'inline-flex'}
                            >
                              <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-current' : ''}`} />
                            </span>
                            <span className="font-mono tabular-nums">{post.likes}</span>
                          </button>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            <MessageCircle className="h-4 w-4" />
                            <span className="font-mono tabular-nums">{post.comments.length}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSharePost(post)}
                            className="voyexa-tap inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 hover:text-[#0B1F3B] dark:hover:bg-[#183864] dark:hover:text-[#F5F7FA]"
                          >
                            <Share2 className="h-4 w-4" />
                            Share
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onReportPost(post.id)}
                          disabled={post.reported}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-red-600 disabled:text-amber-600"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          {post.reported ? 'Reported for review' : 'Report'}
                        </button>
                      </div>

                      {/* Inline Comments */}
                      <div className="border-t border-slate-100 dark:border-[#1E3A63] bg-[#F5F7FA]/70 px-5 py-3.5">
                        {post.comments.length > 0 && (
                          <ul className="mb-3 space-y-2">
                            {post.comments.map((comment) => (
                              <li
                                key={comment.id}
                                className="flex items-start justify-between gap-2 text-xs"
                              >
                                <p className="min-w-0 flex-1 break-words text-slate-700 dark:text-slate-200">
                                  <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                    {comment.authorName}
                                  </span>{' '}
                                  {comment.text}
                                </p>
                                {comment.authorId === profile.id && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteComment(post.id, comment.id)}
                                    aria-label="Delete comment"
                                    className="shrink-0 text-slate-400 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!draft.trim()) return;
                            onAddComment(post.id, draft.trim());
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            placeholder="Add a helpful comment..."
                            className="flex-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA] focus:border-[#0284C7] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-[#0B1F3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#143058]"
                          >
                            Post
                          </button>
                        </form>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Sidebar: Google Play Ratings Highlight + Inner Circle + Live Public Travellers */}
          <aside className="space-y-5 lg:col-span-4">
            {/* Compact Google Play Store Rating Community Card */}
            <div className="relative overflow-hidden rounded-2xl border border-[#00D4FF]/35 bg-[#0B1F3B] p-5 text-[#F5F7FA] shadow-md">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#00D4FF] to-amber-400"
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#00D4FF]">
                    <Smartphone className="h-3 w-3" />
                    Play Store Ratings
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-extrabold tabular-nums text-white">
                      {playStoreSummary.totalRatings > 0
                        ? playStoreSummary.averageRating.toFixed(1)
                        : '—'}
                    </span>
                    <span className="font-mono text-xs text-slate-300">
                      / 5.0 · {playStoreSummary.totalRatings} reviews
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-3.5 w-3.5 ${
                        star <= Math.round(playStoreSummary.averageRating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {playStoreRatings[0] && (
                <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="line-clamp-1 text-xs font-bold text-white">
                    “{playStoreRatings[0].title}”
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-300">
                    {playStoreRatings[0].comment}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] text-[#00D4FF]">
                    {playStoreRatings[0].authorName} · {playStoreRatings[0].starRating}★ ·{' '}
                    {playStoreRatings[0].verificationSource}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('play_store')}
                className="voyexa-tap mt-3.5 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 py-2 text-xs font-extrabold text-[#0B1F3B] transition-all hover:bg-[#38E1FF] active:scale-95"
              >
                <Star className="h-3.5 w-3.5 fill-current" />
                Rate on Play Store &amp; View All
              </button>
            </div>

            {weeklyDispatch &&
              onSubscribeInnerCircle &&
              onUnsubscribeInnerCircle &&
              onOpenWeeklyDispatch && (
                <InnerCircleCard
                  profile={profile}
                  membership={innerCircle}
                  issueNumber={weeklyDispatch.issueNumber}
                  weekLabel={weeklyDispatch.weekLabel}
                  compact
                  onSubscribe={onSubscribeInnerCircle}
                  onUnsubscribe={onUnsubscribeInnerCircle}
                  onOpenDispatch={onOpenWeeklyDispatch}
                />
              )}

            {isCloudSignedIn && (
              <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    Live VOYEXA Community
                  </h2>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                    <Cloud className="h-3.5 w-3.5" />
                    {liveAdultPeers.length} public
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Public adult traveller accounts synced via Firestore (minors &lt;18 are permanently excluded at the database rules layer).
                </p>

                {liveAdultPeers.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-slate-100 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-3 text-xs text-slate-500 dark:text-slate-400">
                    No other public adult accounts discovered yet. Set your profile to Public in Profile settings to appear to fellow adult travellers.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E3A63]">
                    {liveAdultPeers.map((peer) => {
                      const isFollowing = followingIds.includes(peer.uid);
                      return (
                        <div key={peer.uid} className="py-3 first:pt-0 last:pb-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{peer.displayName}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {peer.username} · {peer.roleLabel}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onToggleFollow(peer.uid)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                  isFollowing
                                    ? 'border border-slate-200 dark:border-[#1E3A63] text-[#0B1F3B] dark:text-[#F5F7FA]'
                                    : 'bg-[#0B1F3B] text-white'
                                }`}
                              >
                                {isFollowing ? 'Following' : 'Follow'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleStartDirectPeerThread(peer)}
                                aria-label={`Encrypted message with ${peer.displayName}`}
                                className="rounded-lg border border-slate-200 dark:border-[#1E3A63] p-1.5 text-[#0284C7] dark:text-[#00D4FF] hover:bg-slate-50 dark:hover:bg-[#183864]"
                              >
                                <Lock className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          {peer.bio && (
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                              {peer.bio}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-5">
              <h2 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Travellers & Local Guides to Follow
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Audience accounts can follow traveller IDs, explore their journeys, like, comment, and share stories for free.
              </p>

              <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E3A63]">
                {SEED_TRAVELLERS.map((trav) => {
                  const isFollowing = followingIds.includes(trav.id);
                  return (
                    <div key={trav.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">{trav.displayName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {trav.username} · {trav.roleLabel} · {trav.homeCountry}
                          </p>
                        </div>
                        {trav.isMinor ? (
                          <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-700">
                            Private &lt;18
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleFollow(trav.id)}
                            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              isFollowing
                                ? 'border border-slate-200 dark:border-[#1E3A63] text-[#0B1F3B] dark:text-[#F5F7FA]'
                                : 'bg-[#0B1F3B] text-white'
                            }`}
                          >
                            {isFollowing ? 'Following' : 'Follow'}
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{trav.bio}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      ) : activeTab === 'missions' ? (
        <GlobalMissionsBoard
          profile={profile}
          destinations={destinations}
          missions={missions}
          followingIds={followingIds}
          onCreateMission={(mission) => onCreateMission?.(mission)}
          onRequestJoinMission={(mission) => {
            const roomId = onOpenOrCreateMissionRoom?.(mission) ?? null;
            if (roomId) {
              setActiveRoomId(roomId);
              setActiveTab('messages');
            }
          }}
          onReportMission={(missionId) => onReportMission?.(missionId)}
          onRecordSafetyBlock={onRecordSafetyBlock}
          onToast={onToast}
        />
      ) : activeTab === 'play_store' ? (
        <PlayStoreRatingsPanel
          profile={profile}
          isCloudSignedIn={isCloudSignedIn}
          ratings={playStoreRatings}
          onSubmitRating={(rating, shareToFeed) => onSubmitPlayStoreRating?.(rating, shareToFeed)}
          onToggleHelpful={(ratingId) => onToggleHelpfulPlayStoreRating?.(ratingId)}
          onShareToFeed={(rating) => onSharePlayStoreRatingToFeed?.(rating)}
          onReportRating={(ratingId) => onReportPlayStoreRating?.(ratingId)}
          onDeleteRating={(ratingId) => onDeletePlayStoreRating?.(ratingId)}
          onIngestSyncedRatings={(synced) => onIngestSyncedPlayStoreRatings?.(synced)}
          onToast={onToast}
        />
      ) : (
        /* ENCRYPTED GROUP & PROVIDER MESSAGING VIEW */
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Room List */}
          <div className="space-y-3 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Encrypted Rooms & Safety Verification
                </p>
                {isCloudSignedIn && (
                  <button
                    type="button"
                    onClick={() => setShowNewRoomForm((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]"
                  >
                    <Plus className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                    New Room
                  </button>
                )}
              </div>

              {showNewRoomForm && isCloudSignedIn && (
                <form
                  onSubmit={handleCreateRoomSubmit}
                  className="mt-3 space-y-2.5 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-3"
                >
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Room name (e.g., Kyoto Rail Crew)"
                    className="w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newRoomType}
                      onChange={(e) =>
                        setNewRoomType(e.target.value as 'group' | 'direct' | 'provider')
                      }
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                    >
                      <option value="group">Trip Group</option>
                      <option value="direct">Direct Peer</option>
                      <option value="provider">Provider Inquiry</option>
                    </select>
                    <select
                      value={selectedPeerUid}
                      onChange={(e) => setSelectedPeerUid(e.target.value)}
                      disabled={userIsMinor}
                      className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2 py-1.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA] disabled:opacity-50"
                    >
                      <option value="">Solo / Self Notes</option>
                      {liveAdultPeers.map((peer) => (
                        <option key={peer.uid} value={peer.uid}>
                          + {peer.displayName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={creatingRoom || !newRoomName.trim()}
                    className="w-full rounded-lg bg-[#0B1F3B] py-1.5 text-xs font-semibold text-white hover:bg-[#143058] disabled:opacity-50"
                  >
                    {creatingRoom ? 'Creating Cloud Room...' : 'Create Cloud E2EE Room'}
                  </button>
                </form>
              )}

              <div className="mt-3 space-y-2">
                {messageRooms.map((room) => {
                  const selected = activeRoom?.id === room.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => {
                        setActiveRoomId(room.id);
                        setSafetyBlockError(null);
                      }}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white'
                          : 'border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] text-[#0B1F3B] dark:text-[#F5F7FA] hover:border-[#0B1F3B]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold">{room.name}</p>
                        {room.isCloudRoom && (
                          <span
                            className={`font-mono text-[10px] font-semibold ${
                              selected ? 'text-[#00D4FF]' : 'text-[#0284C7]'
                            }`}
                          >
                            Cloud E2EE
                          </span>
                        )}
                      </div>
                      <p className={`mt-0.5 text-xs ${selected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                        {room.roomType === 'group'
                          ? 'Group Trip Coordination'
                          : room.roomType === 'provider'
                          ? 'Service Provider Thread'
                          : 'Direct / Safety Thread'}{' '}
                        · {room.messages.length} msg
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 border-t border-slate-100 dark:border-[#1E3A63] pt-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Room AES-GCM Passphrase
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="password"
                    value={roomPassphrase}
                    onChange={(e) => setRoomPassphrase(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs text-[#0B1F3B] dark:text-[#F5F7FA]"
                  />
                  <button
                    type="button"
                    onClick={handleDecryptAllRoomMessages}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]"
                  >
                    <Unlock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    Unlock
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Encrypted Room Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] lg:col-span-8">
            {activeRoom && (
              <>
                <div className="border-b border-slate-100 dark:border-[#1E3A63] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {activeRoom.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Participants: {activeRoom.participantNames.join(', ')}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                      <Lock className="h-3.5 w-3.5" />
                      AES-GCM-256 + Server Safety Gate
                    </span>
                  </div>
                </div>

                {/* Messages Stream */}
                <div className="min-h-[300px] space-y-3 p-5">
                  {activeRoom.id === 'room-safety-test-minor' && (
                    <div className="rounded-xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                      <p className="flex items-center gap-1.5 font-bold">
                        <ShieldAlert className="h-4 w-4 text-amber-700" />
                        Server-Side Child-Safety Enforcement Demo (Permanent Rule #7)
                      </p>
                      <p className="mt-1">
                        Try sending a message below to verify that `/api/safety/check-message` permanently blocks adult-to-minor direct messaging with `HTTP 403` and zero opt-in bypass.
                      </p>
                    </div>
                  )}

                  {activeRoom.messages.length === 0 ? (
                    <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      No messages yet. Messages sent in eligible adult/peer rooms are encrypted client-side with AES-GCM-256 after passing the server-side safety check.
                    </p>
                  ) : (
                    activeRoom.messages.map((msg) => {
                      const plain = decryptedMessages[msg.id];
                      const isMine = msg.senderId === profile.id;
                      return (
                        <div
                          key={msg.id}
                          className={`max-w-lg rounded-xl p-3.5 ${
                            isMine
                              ? 'ml-auto bg-[#0B1F3B] text-white'
                              : 'bg-[#F5F7FA] dark:bg-[#0B1F3B] text-[#0B1F3B] dark:text-[#F5F7FA]'
                          }`}
                        >
                          <p className={`text-[11px] font-semibold ${isMine ? 'text-[#00D4FF]' : 'text-slate-500 dark:text-slate-400'}`}>
                            {msg.senderName} · {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                          {plain ? (
                            <p className="mt-1 text-sm">{plain}</p>
                          ) : (
                            <p className="mt-1 truncate font-mono text-xs opacity-75">
                              [Locked AES-GCM] {msg.ciphertextBase64.slice(0, 36)}...
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Composer & Server Safety Alert */}
                <div className="border-t border-slate-100 dark:border-[#1E3A63] p-4">
                  {safetyBlockError && (
                    <div className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs font-medium text-red-800 dark:text-red-200">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <span>{safetyBlockError}</span>
                    </div>
                  )}
                  <form onSubmit={handleSendRoomMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={messageDraft}
                      onChange={(e) => setMessageDraft(e.target.value)}
                      placeholder="Write an encrypted message..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3.5 py-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA] focus:border-[#0284C7] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !messageDraft.trim()}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#0B1F3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143058] disabled:opacity-50"
                    >
                      <Send className="h-4 w-4 text-[#00D4FF]" />
                      {sendingMsg ? 'Checking...' : 'Send'}
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <TravelBuddyMatcherModal
        isOpen={buddyMatcherOpen}
        profile={profile}
        trips={trips}
        destinations={destinations}
        onClose={() => setBuddyMatcherOpen(false)}
        onMessageBuddy={handleMessageTravelBuddy}
      />
    </div>
  );
};
