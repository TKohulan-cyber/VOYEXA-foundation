import React from 'react';
import { User } from 'lucide-react';
import { getRoyalFrameById } from '../lib/voyexaLoyalty';
import { RoyalFrameId } from '../types/voyexa';

interface RoyalFramedAvatarProps {
  name: string;
  photoUrl?: string | null;
  frameId?: RoyalFrameId;
  size?: 'sm' | 'md' | 'lg';
  animateGlow?: boolean;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { outer: string; inner: string; text: string; icon: string }> = {
  sm: {
    outer: 'h-10 w-10 p-[2.5px]',
    inner: 'h-full w-full',
    text: 'text-xs',
    icon: 'h-4 w-4',
  },
  md: {
    outer: 'h-12 w-12 p-[3px]',
    inner: 'h-full w-full',
    text: 'text-sm',
    icon: 'h-5 w-5',
  },
  lg: {
    outer: 'h-16 w-16 p-[3.5px]',
    inner: 'h-full w-full',
    text: 'text-lg',
    icon: 'h-7 w-7',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const RoyalFramedAvatar: React.FC<RoyalFramedAvatarProps> = ({
  name,
  photoUrl,
  frameId = 'none',
  size = 'md',
  animateGlow = false,
}) => {
  const frame = getRoyalFrameById(frameId);
  const dims = SIZE_CLASSES[size];
  const initials = getInitials(name);

  const outerClasses = frame
    ? `${dims.outer} ${frame.ringGradientClass} ${frame.glowShadowClass}`
    : `${dims.outer} bg-slate-200 dark:bg-[#1E3A63]`;

  return (
    <div
      data-testid="royal-framed-avatar"
      data-royal-frame={frameId}
      title={frame ? `${name} · ${frame.name} Frame` : name}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full transition-shadow ${outerClasses} ${
        animateGlow ? 'voyexa-coin-glow motion-reduce:animate-none' : ''
      }`}
    >
      <div
        className={`${dims.inner} overflow-hidden rounded-full bg-[#0B1F3B] ring-2 ring-white dark:bg-[#0E2444] dark:ring-[#0B1F3B]`}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : initials ? (
          <span
            aria-hidden="true"
            className={`flex h-full w-full items-center justify-center font-display font-bold tracking-tight text-[#00D4FF] ${dims.text}`}
          >
            {initials}
          </span>
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[#00D4FF]">
            <User className={dims.icon} />
          </span>
        )}
      </div>
    </div>
  );
};
