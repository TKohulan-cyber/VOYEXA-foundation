import React, { useEffect, useRef, useState } from 'react';
import { Lock, MessageSquareHeart, Send, ShieldCheck, X } from 'lucide-react';
import { FAMILY_NO_GPS_NOTICE, formatSafeArrivalTime } from '../lib/familyCircle';
import { FamilyRoomRecord } from '../types/voyexa';

interface FamilyChatModalProps {
  isOpen: boolean;
  room: FamilyRoomRecord | null;
  currentRole: 'parent' | 'minor';
  currentUserId: string;
  currentUserName: string;
  onClose: () => void;
  onSendMessage: (roomId: string, text: string) => void;
}

export const FamilyChatModal: React.FC<FamilyChatModalProps> = ({
  isOpen,
  room,
  currentRole,
  currentUserId,
  currentUserName,
  onClose,
  onSendMessage,
}) => {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, room?.messages.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !room) return null;

  const counterpartName = currentRole === 'parent' ? room.minorName : room.parentName;
  const counterpartRoleLabel = 'Mutually Consented Trusted Circle Member';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(room.id, trimmed);
    setDraft('');
  };

  return (
    <div
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trusted-chat-modal-title"
    >
      <div className="voyexa-modal-panel voyexa-royal-hero-card relative flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/15 text-[#F5F7FA] shadow-2xl">
        {/* Header */}
        <div className="relative flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
              <MessageSquareHeart className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="trusted-chat-modal-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Trusted Chat · {counterpartName}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#00D4FF]/35 bg-[#00D4FF]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#00D4FF]">
                  <Lock className="h-3 w-3" />
                  Trusted Circle
                </span>
              </div>
              <p className="text-xs text-[#F5F7FA]/75">
                {counterpartRoleLabel} · Code{' '}
                <span className="font-mono font-semibold tabular-nums text-[#00D4FF]">
                  {room.linkCode}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Trusted Chat"
            className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl text-white/80 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Governance Banner */}
        <div className="shrink-0 border-b border-white/10 bg-[#07152A]/65 px-5 py-2.5 sm:px-6">
          <div className="flex items-start gap-2 text-[11px] leading-relaxed text-[#F5F7FA]/80">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
            <span>
              Mutually consented Trusted Circle room only. Global Adult-to-Minor messaging remains strictly blocked everywhere else. {FAMILY_NO_GPS_NOTICE}
            </span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 sm:px-6">
          {room.messages.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center text-xs text-[#F5F7FA]/70">
              No messages yet. Say hello to {counterpartName}!
            </div>
          ) : (
            room.messages.map((msg) => {
              const isMine =
                msg.senderRole === currentRole || msg.senderId === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-1.5 text-[10px] text-[#F5F7FA]/65">
                    <span className="font-semibold text-[#F5F7FA]/85">
                      {isMine ? currentUserName : msg.senderName}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatSafeArrivalTime(msg.createdAt)}
                    </span>
                  </div>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isMine
                        ? 'bg-[#00D4FF] font-medium text-[#0B1F3B]'
                        : 'border border-white/12 bg-white/[0.08] text-white'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="flex shrink-0 items-center gap-2 border-t border-white/10 bg-[#07152A]/75 px-4 py-3.5 sm:px-6"
        >
          <input
            type="text"
            maxLength={600}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${counterpartName} inside Trusted Circle...`}
            aria-label={`Message ${counterpartName}`}
            className="min-h-[44px] flex-1 rounded-xl border border-white/20 bg-[#0B1F3B] px-3.5 text-sm text-white placeholder:text-white/45 focus:border-[#00D4FF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 text-sm font-bold text-[#0B1F3B] transition-all hover:bg-[#33DFFF] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
