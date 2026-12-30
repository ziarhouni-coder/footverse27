import React from 'react';
import { Crown, Gem, FlaskConical } from 'lucide-react';
import type { PublicUserTags } from '../shared/types';

interface PlayerTagBadgesProps {
  tags?: Partial<Pick<PublicUserTags, 'isOwner' | 'isVip' | 'isTester'>> | null;
  size?: 'xs' | 'sm';
  className?: string;
}

export const PlayerTagBadges: React.FC<PlayerTagBadgesProps> = ({ tags, size = 'xs', className = '' }) => {
  if (!tags || (!tags.isOwner && !tags.isVip && !tags.isTester)) {
    return null;
  }

  const pad = size === 'sm' ? 'px-2 py-0.5 text-[10px] gap-1' : 'px-1.5 py-0.5 text-[9px] gap-0.5';
  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-2.5 h-2.5';

  return (
    <span className={`inline-flex items-center flex-wrap gap-1 ${className}`}>
      {tags.isOwner && (
        <span
          className={`inline-flex items-center ${pad} rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 font-bold uppercase tracking-wider leading-none shrink-0`}
        >
          <Crown className={iconSize} />
          Owner
        </span>
      )}
      {tags.isVip && (
        <span
          className={`inline-flex items-center ${pad} rounded-md bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 font-bold uppercase tracking-wider leading-none shrink-0`}
        >
          <Gem className={iconSize} />
          VIP
        </span>
      )}
      {tags.isTester && (
        <span
          className={`inline-flex items-center ${pad} rounded-md bg-sky-500/20 border border-sky-400/50 text-sky-200 font-bold uppercase tracking-wider leading-none shrink-0`}
        >
          <FlaskConical className={iconSize} />
          Tester
        </span>
      )}
    </span>
  );
};
