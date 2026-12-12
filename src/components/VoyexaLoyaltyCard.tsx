import React, { useEffect, useState } from 'react';
import { CheckCircle2, Coins, Crown, ShieldCheck, Sparkles } from 'lucide-react';
import {
  COIN_REWARDS,
  COSMETIC_ONLY_NOTICE,
  getRoyalFrameById,
  ROYAL_FRAMES,
  ROYAL_FRAME_PRICE,
} from '../lib/voyexaLoyalty';
import { RoyalFrameId, UserProfile, VoyexaLoyaltyState } from '../types/voyexa';
import { RoyalFramedAvatar } from './RoyalFramedAvatar';

interface VoyexaLoyaltyCardProps {
  profile: UserProfile;
  authPhotoUrl?: string | null;
  loyalty: VoyexaLoyaltyState;
  onPurchaseFrame: (frameId: Exclude<RoyalFrameId, 'none'>) => void;
  onEquipFrame: (frameId: RoyalFrameId) => void;
}

export const VoyexaLoyaltyCard: React.FC<VoyexaLoyaltyCardProps> = ({
  profile,
  authPhotoUrl,
  loyalty,
  onPurchaseFrame,
  onEquipFrame,
}) => {
  const [pulseActive, setPulseActive] = useState(false);

  useEffect(() => {
    if (!loyalty.lastCoinEvent?.at) return;
    setPulseActive(true);
    const timer = window.setTimeout(() => setPulseActive(false), 750);
    return () => window.clearTimeout(timer);
  }, [loyalty.lastCoinEvent?.at, loyalty.coins, loyalty.equippedFrameId]);

  const equippedFrame = getRoyalFrameById(loyalty.equippedFrameId);

  return (
    <section
      aria-label="Voyexa Coin Loyalty and Royal Frames Shop"
      className="voyexa-royal-card voyexa-glass rounded-2xl border border-white/50 p-5 dark:border-[#1E3A63] sm:p-6"
    >
      {/* Top Row: Coin Balance + Live Avatar Frame Preview */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/70 pb-5 dark:border-[#1E3A63] sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div
            data-testid="voyexa-coin-emblem"
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#00D4FF]/40 bg-gradient-to-br from-[#0B1F3B] via-[#12305C] to-[#0B1F3B] text-[#00D4FF] shadow-lg backdrop-blur-md ${
              pulseActive ? 'voyexa-coin-glow motion-reduce:animate-none' : ''
            }`}
          >
            <Coins className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
              Voyexa Coin Loyalty · Free Cosmetic Rewards
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
              <span
                data-testid="voyexa-coin-balance"
                className={`font-mono text-3xl font-extrabold tabular-nums tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA] ${
                  pulseActive ? 'voyexa-pop motion-reduce:animate-none' : ''
                }`}
              >
                {loyalty.coins}
              </span>
              <span className="font-display text-sm font-bold text-slate-600 dark:text-slate-300">
                Voyexa {loyalty.coins === 1 ? 'Coin' : 'Coins'}
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                · {loyalty.totalEarned} lifetime earned
              </span>
            </div>
            {loyalty.lastCoinEvent && (
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#0284C7] dark:text-[#00D4FF]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {loyalty.lastCoinEvent.amount > 0
                    ? `+${loyalty.lastCoinEvent.amount} coins`
                    : `${loyalty.lastCoinEvent.amount} coins`}{' '}
                  · {loyalty.lastCoinEvent.reason}
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Equipped Frame Summary */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 px-3.5 py-2.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80">
          <RoyalFramedAvatar
            name={profile.displayName}
            photoUrl={authPhotoUrl}
            frameId={loyalty.equippedFrameId}
            size="md"
            animateGlow={pulseActive}
          />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Avatar Frame
            </p>
            <p className="truncate font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {equippedFrame ? equippedFrame.name : 'Classic VOYEXA Ring'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Shown in Profile &amp; Community Feed
            </p>
          </div>
        </div>
      </div>

      {/* Transparent Earning Rules */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
        <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">How to earn:</span>
        <span>
          Packing item{' '}
          <strong className="font-mono tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
            +{COIN_REWARDS.PACKING_ITEM}
          </strong>
        </span>
        <span>
          Pre-departure task{' '}
          <strong className="font-mono tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
            +{COIN_REWARDS.PRE_DEPARTURE_TASK}
          </strong>
        </span>
        <span>
          Journal entry{' '}
          <strong className="font-mono tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
            +{COIN_REWARDS.JOURNAL_ENTRY}
          </strong>
        </span>
        <span>
          Achievement badge{' '}
          <strong className="font-mono tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
            +{COIN_REWARDS.BADGE_EARNED}
          </strong>
        </span>
      </div>

      {/* Royal Frames Shop */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <Crown className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Royal Frames Shop
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {loyalty.unlockedFrameIds.length}/{ROYAL_FRAMES.length} unlocked · {ROYAL_FRAME_PRICE} coins each
          </span>
        </div>

        <div className="mt-3.5 grid gap-4 md:grid-cols-3">
          {ROYAL_FRAMES.map((frame) => {
            const isUnlocked = loyalty.unlockedFrameIds.includes(frame.id);
            const isEquipped = loyalty.equippedFrameId === frame.id;
            const canAfford = loyalty.coins >= frame.price;
            const coinsNeeded = Math.max(0, frame.price - loyalty.coins);

            return (
              <div
                key={frame.id}
                data-testid={`royal-frame-card-${frame.id}`}
                className={`flex flex-col justify-between rounded-2xl border p-4 backdrop-blur-md transition-all ${
                  isEquipped
                    ? 'border-[#00D4FF] bg-[#0B1F3B]/5 shadow-md dark:border-[#00D4FF] dark:bg-[#0E2444]'
                    : 'border-slate-200/80 bg-white/80 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75'
                }`}
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <RoyalFramedAvatar
                      name={profile.displayName}
                      photoUrl={authPhotoUrl}
                      frameId={frame.id}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {frame.name}
                      </p>
                      <p className={`font-mono text-xs font-semibold tabular-nums ${frame.accentLabelClass}`}>
                        {isEquipped
                          ? 'Equipped'
                          : isUnlocked
                          ? 'Unlocked'
                          : `${frame.price} Voyexa Coins`}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {frame.tagline}
                  </p>
                </div>

                <div className="mt-4">
                  {isEquipped ? (
                    <button
                      type="button"
                      onClick={() => onEquipFrame('none')}
                      className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#00D4FF]/60 bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E0FF]"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                      Equipped · Switch to Classic
                    </button>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onEquipFrame(frame.id)}
                      className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E0FF]"
                    >
                      <Crown className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                      Equip Frame
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onPurchaseFrame(frame.id)}
                      className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E0FF] dark:disabled:bg-[#162F54] dark:disabled:text-slate-400"
                    >
                      <Coins className="h-4 w-4" />
                      {canAfford
                        ? `Unlock for ${frame.price} Coins`
                        : `Need ${coinsNeeded} More Coins`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Strict Cosmetic-Only Governance Notice */}
      <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
        <span>{COSMETIC_ONLY_NOTICE}</span>
      </p>
    </section>
  );
};
