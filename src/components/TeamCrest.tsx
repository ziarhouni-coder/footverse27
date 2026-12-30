import React from 'react';
import { KitColors, Team } from '../shared/types';

interface TeamCrestProps {
  team: Team;
  size?: number;
  className?: string;
}

export const TeamCrest: React.FC<TeamCrestProps> = ({ team, size = 40, className = '' }) => {
  const { crest } = team;
  const uid = React.useId().replace(/:/g, '');
  const clipId = `crest_clip_${team.id}_${uid}`;
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [crest.imageUrl]);

  const safeImageUrl =
    crest.imageUrl &&
    (crest.imageUrl.startsWith('data:image/') ||
      crest.imageUrl.startsWith('https://') ||
      crest.imageUrl.startsWith('http://'))
      ? crest.imageUrl
      : undefined;

  if (safeImageUrl && !imgFailed) {
    return (
      <img
        src={safeImageUrl}
        alt={`${team.name} logo`}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size }}
        className={`shrink-0 select-none object-contain rounded-sm ${className}`}
      />
    );
  }

  const renderShapePath = () => {
    switch (crest.shape) {
      case 'circle':
        return <circle cx="32" cy="32" r="27" />;
      case 'diamond':
        return <polygon points="32,4 58,32 32,60 6,32" />;
      case 'hexagon':
        return <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" />;
      case 'shield':
      default:
        return <path d="M10 10 L54 10 L54 32 C54 46 43 55 32 60 C21 55 10 46 10 32 Z" />;
    }
  };

  const isLightTextNeeded = () => {
    const hex = crest.primary.toLowerCase();
    return !(hex === '#ffffff' || hex === '#f8fafc' || hex === '#ffdf00' || hex === '#fde100');
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 select-none ${className}`}
      aria-label={`${team.name} crest`}
    >
      <defs>
        <clipPath id={clipId}>{renderShapePath()}</clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill={crest.primary} />
        {crest.pattern === 'stripes' && (
          <>
            <rect x="14" y="0" width="9" height="64" fill={crest.secondary} />
            <rect x="32" y="0" width="9" height="64" fill={crest.secondary} />
            <rect x="50" y="0" width="9" height="64" fill={crest.secondary} />
          </>
        )}
        {crest.pattern === 'halves' && <rect x="32" y="0" width="32" height="64" fill={crest.secondary} />}
        {crest.pattern === 'quarters' && (
          <>
            <rect x="0" y="0" width="32" height="32" fill={crest.secondary} />
            <rect x="32" y="32" width="32" height="32" fill={crest.secondary} />
          </>
        )}
        {crest.pattern === 'sash' && (
          <polygon points="0,48 48,0 62,0 0,62" fill={crest.secondary} />
        )}
        {crest.pattern === 'band' && (
          <rect x="0" y="22" width="64" height="20" fill={crest.secondary} />
        )}
        {/* Subtle gloss bevel */}
        <polygon points="0,0 64,0 0,48" fill="rgba(255,255,255,0.12)" />
      </g>

      {/* Outer crisp metallic rim */}
      <g fill="none" stroke={crest.accent} strokeWidth="3.2">
        {renderShapePath()}
      </g>

      {/* Monogram badge core */}
      <rect
        x="15"
        y="22"
        width="34"
        height="20"
        rx="4"
        fill={crest.pattern === 'band' ? crest.secondary : isLightTextNeeded() ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.88)'}
        stroke={crest.accent}
        strokeWidth="1.2"
      />
      <text
        x="32"
        y="36"
        textAnchor="middle"
        fontSize={crest.monogram.length >= 3 ? '12.5' : '15'}
        fontWeight="800"
        fontFamily="Barlow Condensed, sans-serif"
        letterSpacing="0.5"
        fill={
          crest.pattern === 'band'
            ? crest.secondary.toLowerCase() === '#ffffff' || crest.secondary.toLowerCase() === '#f8fafc' || crest.secondary.toLowerCase() === '#ffdf00'
              ? '#0F172A'
              : '#FFFFFF'
            : isLightTextNeeded()
              ? '#FFFFFF'
              : '#0F172A'
        }
      >
        {crest.monogram}
      </text>
    </svg>
  );
};

export const KitDiscPreview: React.FC<{ kit: KitColors; number?: number; size?: number }> = ({
  kit,
  number = 10,
  size = 32,
}) => {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className="shrink-0">
      <defs>
        <clipPath id={`kit_${number}_${kit.primary.replace('#', '')}_${kit.pattern}`}>
          <circle cx="18" cy="18" r="15" />
        </clipPath>
      </defs>
      <g clipPath={`url(#kit_${number}_${kit.primary.replace('#', '')}_${kit.pattern})`}>
        <rect x="0" y="0" width="36" height="36" fill={kit.primary} />
        {kit.pattern === 'stripes' && (
          <>
            <rect x="9" y="0" width="5" height="36" fill={kit.secondary} />
            <rect x="20" y="0" width="5" height="36" fill={kit.secondary} />
          </>
        )}
        {kit.pattern === 'hoops' && (
          <>
            <rect x="0" y="9" width="36" height="5" fill={kit.secondary} />
            <rect x="0" y="20" width="36" height="5" fill={kit.secondary} />
          </>
        )}
        {kit.pattern === 'halves' && <rect x="18" y="0" width="18" height="36" fill={kit.secondary} />}
        {kit.pattern === 'sash' && <polygon points="0,28 28,0 36,0 0,36" fill={kit.secondary} />}
        {kit.pattern === 'cross' && (
          <>
            <rect x="15" y="0" width="6" height="36" fill={kit.secondary} />
            <rect x="0" y="15" width="36" height="6" fill={kit.secondary} />
          </>
        )}
      </g>
      <circle cx="18" cy="18" r="15" fill="none" stroke={kit.border} strokeWidth="2.6" />
      <text
        x="18"
        y="22.5"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        fontFamily="Barlow Condensed, sans-serif"
        fill={kit.text}
        stroke={kit.pattern === 'stripes' || kit.pattern === 'halves' ? 'rgba(0,0,0,0.65)' : 'none'}
        strokeWidth={kit.pattern === 'stripes' || kit.pattern === 'halves' ? '2' : '0'}
        paintOrder="stroke"
      >
        {number}
      </text>
    </svg>
  );
};
