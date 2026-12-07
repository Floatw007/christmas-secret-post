'use client';

import React from 'react';

export function ReindeerPostmanSticker({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      {/* Crisp white-rimmed cobalt circular sticker (Scheme 1 style) */}
      <circle cx="48" cy="48" r="45" fill="#FFFFFF" />
      <circle cx="48" cy="48" r="40" fill="#1C57B2" />
      {/* Antlers */}
      <path d="M36 31 L29 16 M32 23 L24 21 M34 26 L38 18" stroke="#6E4427" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M60 31 L67 16 M64 23 L72 21 M62 26 L58 18" stroke="#6E4427" strokeWidth="3.8" strokeLinecap="round" />
      {/* Ears */}
      <ellipse cx="26" cy="40" rx="8.5" ry="5" transform="rotate(-24 26 40)" fill="#C97B35" />
      <ellipse cx="70" cy="40" rx="8.5" ry="5" transform="rotate(24 70 40)" fill="#C97B35" />
      {/* Head + cream lower mask */}
      <ellipse cx="48" cy="50" rx="22" ry="19" fill="#E3964E" />
      <path d="M29 52 C29 43 37 41 42 45 C45 47 51 47 54 45 C59 41 67 43 67 52 C67 63 59 68 48 68 C37 68 29 63 29 52 Z" fill="#F7C891" />
      {/* Freckles */}
      <circle cx="43" cy="36" r="1.5" fill="#F5C78E" />
      <circle cx="48" cy="34.5" r="1.7" fill="#F5C78E" />
      <circle cx="53" cy="36" r="1.5" fill="#F5C78E" />
      {/* Glossy dark eyes */}
      <circle cx="39" cy="49" r="3.2" fill="#3A2214" />
      <circle cx="40.1" cy="47.8" r="1.1" fill="#FFFFFF" />
      <circle cx="57" cy="49" r="3.2" fill="#3A2214" />
      <circle cx="58.1" cy="47.8" r="1.1" fill="#FFFFFF" />
      {/* Cheeks & glowing red nose */}
      <ellipse cx="34" cy="55" rx="3.8" ry="2.3" fill="#FF7B8E" opacity="0.75" />
      <ellipse cx="62" cy="55" rx="3.8" ry="2.3" fill="#FF7B8E" opacity="0.75" />
      <ellipse cx="48" cy="53" rx="5.5" ry="4.5" fill="#E63946" />
      <circle cx="46.2" cy="51.4" r="1.4" fill="#FFFFFF" opacity="0.82" />
      <path d="M44.5 60 Q48 63 51.5 60" stroke="#5A3318" strokeWidth="1.9" strokeLinecap="round" />
      {/* Mini white envelope */}
      <rect x="34" y="67" width="28" height="17" rx="3" fill="#FFFFFF" stroke="#E63946" strokeWidth="2" />
      <path d="M35.5 68.5 L48 77 L60.5 68.5" stroke="#E63946" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="76.5" r="2.6" fill="#FFCA3A" />
    </svg>
  );
}

export function GingerbreadSticker({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      {/* Scheme 1 Emerald Green Circular Badge with Crisp White Sticker Rim */}
      <circle cx="40" cy="40" r="38" fill="#FFFFFF" />
      <circle cx="40" cy="40" r="33" fill="#16A36E" />
      {/* Head & Body */}
      <circle cx="40" cy="25" r="12" fill="#C97B35" />
      <path
        d="M28 36 C19 36 17 43 22 46 L29 47 L27.5 61 C27.5 65 34.5 66 37 61 L39 54 H41 L43 61 C45.5 66 52.5 65 52.5 61 L51 47 L58 46 C63 43 61 36 52 36 Z"
        fill="#C97B35"
      />
      {/* White icing eyes, smile & squiggly cuffs */}
      <circle cx="35.5" cy="23.5" r="2.1" fill="#FFFFFF" />
      <circle cx="44.5" cy="23.5" r="2.1" fill="#FFFFFF" />
      <path d="M35.5 29 Q40 33 44.5 29" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M21 41 Q23 43 25 41" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M55 41 Q57 43 59 41" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M29 59 Q32 61 35 59" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M45 59 Q48 61 51 59" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      {/* Bright Red Bowtie */}
      <path d="M33 36 L40 39.5 L33 43 Z M47 36 L40 39.5 L47 43 Z" fill="#E63946" />
      <circle cx="40" cy="39.5" r="2.3" fill="#C02432" />
      {/* White icing buttons */}
      <circle cx="40" cy="46.5" r="2.2" fill="#FFFFFF" />
      <circle cx="40" cy="52" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}

export function GiftBoxSticker({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      {/* Scheme 1 Emerald Green Circular Badge with Crisp White Rim */}
      <circle cx="40" cy="40" r="38" fill="#FFFFFF" />
      <circle cx="40" cy="40" r="33" fill="#16A36E" />
      {/* Red Gift Box & Lid */}
      <rect x="23" y="37" width="34" height="25" rx="3" fill="#E63946" />
      <rect x="20" y="30" width="40" height="9" rx="2.5" fill="#F04754" />
      {/* Gold Vertical Ribbon & Bow */}
      <rect x="36.5" y="30" width="7" height="32" fill="#FFCA3A" />
      <path d="M40 30 C32 18 23 24 31 30 Z" fill="#FFCA3A" />
      <path d="M40 30 C48 18 57 24 49 30 Z" fill="#F4B32A" />
      <circle cx="40" cy="30" r="3.5" fill="#FFD966" />
    </svg>
  );
}

export function WinterStampSticker({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      {/* Scheme 1 Bright Red Circular Badge with Crisp White Rim */}
      <circle cx="40" cy="40" r="38" fill="#FFFFFF" />
      <circle cx="40" cy="40" r="33" fill="#E63946" />
      {/* Scalloped White Postage Stamp */}
      <rect x="22" y="21" width="36" height="38" rx="3" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="3 3" />
      <rect x="26" y="25" width="28" height="30" rx="1.5" fill="#1C57B2" />
      {/* Snow slope & pine tree inside stamp */}
      <path d="M26 48 Q40 43 54 48 L54 55 L26 55 Z" fill="#EFF7FF" />
      <polygon points="40,30 32,44 48,44" fill="#16A36E" />
      <polygon points="40,30 36,37 44,37" fill="#FFFFFF" />
      <circle cx="32" cy="31" r="1.5" fill="#FFFFFF" />
      <circle cx="49" cy="33" r="1.3" fill="#FFCA3A" />
      <circle cx="47" cy="41" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}

export function PineSprigSticker({ className = 'w-16 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 88 44" fill="none" className={className} aria-hidden="true">
      <path d="M10 24 Q44 16 78 24" stroke="#0F7A52" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M18 22 L28 9 M30 20 L40 8 M44 19 L54 8 M58 21 L68 11" stroke="#16A36E" strokeWidth="3" strokeLinecap="round" />
      <path d="M20 24 L29 36 M34 22 L42 35 M48 22 L56 35 M62 24 L70 34" stroke="#22C58B" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="44" cy="21" r="4.8" fill="#E63946" />
      <circle cx="37.5" cy="25.5" r="4.2" fill="#FF5D6C" />
      <circle cx="50.5" cy="25.5" r="4.2" fill="#E63946" />
      <circle cx="42.6" cy="19.5" r="1.4" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

export function PostmarkStamp({
  dateLabel = '2026.12.25',
  label = 'NORTH POLE',
  className = 'w-20 h-20',
}: {
  dateLabel?: string;
  label?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="43" stroke="#E63946" strokeWidth="2.4" strokeDasharray="4 3" opacity="0.72" />
      <circle cx="50" cy="50" r="35" stroke="#1E52A8" strokeWidth="1.5" opacity="0.55" />
      <line x1="16" y1="41" x2="84" y2="41" stroke="#1E52A8" strokeWidth="1.2" opacity="0.45" />
      <line x1="16" y1="59" x2="84" y2="59" stroke="#1E52A8" strokeWidth="1.2" opacity="0.45" />
      <text x="50" y="32" textAnchor="middle" fill="#E63946" fontSize="8.5" fontWeight="800" letterSpacing="1.2">
        {label}
      </text>
      <text x="50" y="53.5" textAnchor="middle" fill="#1E52A8" fontSize="10.5" fontWeight="800" letterSpacing="0.8">
        {dateLabel}
      </text>
      <text x="50" y="73" textAnchor="middle" fill="#16A36E" fontSize="8" fontWeight="800" letterSpacing="1.1">
        SECRET POST
      </text>
    </svg>
  );
}

export function WaxSealEmblem({
  variant = 'gold',
  className = 'w-16 h-16',
}: {
  variant?: 'pine' | 'red' | 'gold';
  className?: string;
}) {
  // Scheme 1 Organic Scalloped Golden Wax Seal with Embossed Christmas Tree
  const outer = variant === 'pine' ? '#16A36E' : variant === 'red' ? '#E63946' : '#F4B32A';
  const rim = variant === 'pine' ? '#0F7A52' : variant === 'red' ? '#C02432' : '#E09A15';
  const center = variant === 'pine' ? '#21C47B' : variant === 'red' ? '#F04754' : '#FFD65A';
  const tree = variant === 'gold' ? '#D6890E' : '#FFFFFF';
  return (
    <svg viewBox="0 0 84 84" fill="none" className={className} aria-hidden="true">
      {/* Organic irregular melted wax blob */}
      <path
        d="M42 5 C53 4 64 9 71 18 C79 27 80 41 75 53 C70 65 59 77 45 78 C31 80 17 74 10 62 C3 50 4 33 11 21 C18 10 30 6 42 5 Z"
        fill={outer}
      />
      <circle cx="42" cy="42" r="28" fill={rim} />
      <circle cx="42" cy="42" r="23.5" fill={center} />
      {/* Subtle top specular arc */}
      <path d="M26 29 A21 21 0 0 1 56 26" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
      {/* Embossed Christmas tree silhouette */}
      <path d="M42 24 L31 39 H37 L28 52 H56 L47 39 H53 L42 24 Z" fill={tree} />
      <rect x="39.5" y="52" width="5" height="6" rx="1.2" fill={tree} />
    </svg>
  );
}

export function SnowglobeSticker({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 84 84" fill="none" className={className} aria-hidden="true">
      {/* Scheme 1 Cobalt Blue Circular Sticker with Crisp White Rim */}
      <circle cx="42" cy="42" r="40" fill="#FFFFFF" />
      <circle cx="42" cy="42" r="35" fill="#1C57B2" />
      {/* Glass globe */}
      <circle cx="42" cy="37" r="22" fill="#D8EEFF" stroke="#FFFFFF" strokeWidth="2.5" />
      <path d="M23 47 Q42 40 61 47 A22 22 0 0 1 23 47 Z" fill="#FFFFFF" />
      {/* Two-tone pine tree inside globe */}
      <polygon points="42,22 33,36 42,36" fill="#21C47B" />
      <polygon points="42,22 51,36 42,36" fill="#139960" />
      <polygon points="42,30 30,45 42,45" fill="#21C47B" />
      <polygon points="42,30 54,45 42,45" fill="#139960" />
      <circle cx="42" cy="20.5" r="2.6" fill="#FFCA3A" />
      {/* Snow dots */}
      <circle cx="30" cy="29" r="1.8" fill="#FFFFFF" />
      <circle cx="53" cy="31" r="1.5" fill="#FFFFFF" />
      <circle cx="33" cy="39" r="1.3" fill="#FFFFFF" />
      {/* Red wooden base with gold band */}
      <path d="M27 56 H57 L60 66 Q42 69 24 66 Z" fill="#E63946" />
      <rect x="31" y="59" width="22" height="3.5" rx="1.75" fill="#FFCA3A" />
    </svg>
  );
}

export function MiniSleighSticker({ className = 'w-9 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 54 38" fill="none" className={className} aria-hidden="true">
      <path d="M6 31 H42 Q49 31 50 24" stroke="#9C6F44" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M8 16 Q11 27 22 27 H39 Q45 27 46 18 L40 18 Q37 22 30 22 H20 Q15 22 14 16 Z" fill="#E63946" />
      <path d="M8 16 H14 Q15 22 20 22 H30 Q37 22 40 18 H46" stroke="#FFCA3A" strokeWidth="2" />
      <rect x="17" y="9" width="9" height="9" rx="2" fill="#21C47B" />
      <rect x="20.5" y="9" width="2.2" height="9" fill="#FFCA3A" />
      <circle cx="33" cy="13" r="4.5" fill="#FFD9BD" />
      <path d="M28 11 Q33 4 38 11 Z" fill="#E63946" />
      <circle cx="38" cy="9" r="2" fill="#FFFFFF" />
    </svg>
  );
}

export function PostageStampBadge({
  used = false,
  index,
}: {
  used?: boolean;
  index: number;
}) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-bold transition-colors ${
        used
          ? 'border-snow-mist bg-snow-hill text-ink-soft line-through'
          : 'border-star-gold bg-star-gold-soft text-ink-navy shadow-jelly-sm'
      }`}
    >
      <span>{used ? '✓' : '⭐'}</span>
      <span>邮票 #{index}</span>
    </div>
  );
}
