'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { burstGiftSparkle } from '@/lib/confetti';

const BULB_COLORS = [
  '#E63946',
  '#3B9BFF',
  '#FFCA3A',
  '#22C58B',
  '#3B9BFF',
  '#22C58B',
  '#E63946',
  '#22C58B',
  '#FFCA3A',
];

const LIGHT_HOOKS = [0, 107.5, 215, 322.5, 430];
const HOOK_Y = 3;
const SAG_CONTROL_Y = 38;

// y on the sagging cord (quadratic scallop between two hooks) for a given x
function cordY(x: number) {
  for (let i = 0; i < LIGHT_HOOKS.length - 1; i += 1) {
    const x0 = LIGHT_HOOKS[i];
    const x1 = LIGHT_HOOKS[i + 1];
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      return (1 - t) * (1 - t) * HOOK_Y + 2 * t * (1 - t) * SAG_CONTROL_Y + t * t * HOOK_Y;
    }
  }
  return HOOK_Y;
}

const CORD_PATH = LIGHT_HOOKS.slice(0, -1)
  .map((x0, i) => {
    const x1 = LIGHT_HOOKS[i + 1];
    return `${i === 0 ? `M${x0 - 8} ${HOOK_Y}` : ''} Q ${(x0 + x1) / 2} ${SAG_CONTROL_Y}, ${x1} ${HOOK_Y}`;
  })
  .join(' ');

export function ChristmasLightsBar({ className = '' }: { className?: string }) {
  const [poppedIndex, setPoppedIndex] = useState<number | null>(null);

  const handleBulbTap = (index: number, e: React.MouseEvent) => {
    setPoppedIndex(index);
    const x = e.clientX / Math.max(window.innerWidth, 1);
    const y = e.clientY / Math.max(window.innerHeight, 1);
    burstGiftSparkle(x, y);
    setTimeout(() => setPoppedIndex((cur) => (cur === index ? null : cur)), 500);
  };

  return (
    <div
      className={`relative z-30 w-full select-none overflow-visible ${className}`}
      aria-label="圣诞彩灯装饰"
    >
      <svg
        viewBox="0 0 430 44"
        className="h-[38px] w-full overflow-visible"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id="bulbGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d={CORD_PATH}
          fill="none"
          stroke="#1D6B52"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {LIGHT_HOOKS.map((x) => (
          <circle key={x} cx={x} cy={HOOK_Y} r="2.6" fill="#1D6B52" />
        ))}
        {BULB_COLORS.map((color, idx) => {
          const cx = 24 + idx * 47.5;
          const cy = cordY(cx) + 6;
          const isPopped = poppedIndex === idx;
          const twinkleDelay = `${(idx % 3) * 0.7}s`;
          return (
            <g
              key={idx}
              onClick={(e) => handleBulbTap(idx, e)}
              className="cursor-pointer"
              style={{ transformOrigin: `${cx}px ${cy - 5}px` }}
            >
              <rect x={cx - 3.6} y={cy - 7.5} width="7.2" height="5.5" rx="1.6" fill="#165B46" />
              <circle
                cx={cx}
                cy={cy + 4}
                r={isPopped ? 15 : 10.5}
                fill={color}
                opacity={isPopped ? 0.55 : 0.3}
                className="fairy-bulb-a"
                style={{ animationDelay: twinkleDelay }}
              />
              <ellipse
                cx={cx}
                cy={cy + 4}
                rx={isPopped ? 6.6 : 5.1}
                ry={isPopped ? 8.4 : 6.9}
                fill={color}
                filter="url(#bulbGlow)"
                className="fairy-bulb-a"
                style={{ animationDelay: twinkleDelay }}
              />
              <ellipse cx={cx - 1.6} cy={cy + 1.4} rx="1.5" ry="2.2" fill="#FFFFFF" opacity="0.82" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const SKY_STARS = [
  { left: '8%', top: '9%', size: 8, delay: '0s' },
  { left: '22%', top: '16%', size: 5, delay: '0.6s' },
  { left: '38%', top: '7%', size: 9, delay: '1.1s' },
  { left: '61%', top: '12%', size: 6, delay: '0.3s' },
  { left: '90%', top: '20%', size: 5, delay: '0.9s' },
  { left: '14%', top: '29%', size: 4, delay: '1.7s' },
  { left: '84%', top: '31%', size: 7, delay: '0.4s' },
  { left: '6%', top: '46%', size: 5, delay: '2.1s' },
  { left: '93%', top: '52%', size: 4, delay: '1.3s' },
];

// Tiny far-away static star dust (non-animated, low cost)
const STAR_DUST = [
  { left: '17%', top: '5%', o: 0.55 },
  { left: '31%', top: '21%', o: 0.4 },
  { left: '47%', top: '15%', o: 0.5 },
  { left: '55%', top: '4%', o: 0.45 },
  { left: '70%', top: '19%', o: 0.4 },
  { left: '28%', top: '35%', o: 0.35 },
  { left: '74%', top: '38%', o: 0.35 },
  { left: '4%', top: '22%', o: 0.45 },
  { left: '96%', top: '40%', o: 0.35 },
  { left: '11%', top: '60%', o: 0.3 },
  { left: '89%', top: '64%', o: 0.3 },
];

export function TwinklingSkyLayer({
  showVillage = true,
  showMoon = true,
  villageLift = 0,
}: {
  showVillage?: boolean;
  showMoon?: boolean;
  /** 底部有固定导航栏时，把雪村整体抬高的像素数；导航栏后方补一段雪地 */
  villageLift?: number;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {showMoon && (
        <>
          {/* Soft moon halo */}
          <div className="absolute right-0 top-6 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(255,224,138,0.32)_0%,rgba(255,224,138,0.08)_45%,transparent_70%)]" />

          {/* True SVG Glowing Crescent Moon (zero background-color mismatch) */}
          <svg
            viewBox="0 0 56 56"
            className="absolute right-5 top-11 h-14 w-14 drop-shadow-[0_0_16px_rgba(255,202,58,0.7)]"
          >
            <path
              d="M35 8 A20 20 0 1 0 47 38 A15.5 15.5 0 1 1 35 8 Z"
              fill="#FFCA3A"
            />
          </svg>
        </>
      )}

      {/* Far static star dust */}
      {STAR_DUST.map((dot, idx) => (
        <span
          key={`dust-${idx}`}
          className="absolute h-[3px] w-[3px] rounded-full bg-white"
          style={{ left: dot.left, top: dot.top, opacity: dot.o }}
        />
      ))}

      {/* Twinkling storybook stars */}
      {SKY_STARS.map((star, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className="star-twinkle absolute"
          style={{
            left: star.left,
            top: star.top,
            width: `${star.size * 1.5}px`,
            height: `${star.size * 1.5}px`,
            animationDelay: star.delay,
          }}
        >
          <path
            d="M12 2L14.4 9.2L22 12L14.4 14.8L12 22L9.6 14.8L2 12L9.6 9.2Z"
            fill="#FFF3B0"
          />
        </svg>
      ))}

      {/* Snow ground continuing behind the bottom nav when the village is lifted */}
      {showVillage && villageLift > 0 && (
        <div
          className="absolute bottom-0 left-0 w-full bg-[#EFF7FF]/95"
          style={{ height: villageLift + 1 }}
        />
      )}

      {/* Scheme 1 Snowy Emerald Pines + Glowing Red Cottage Village */}
      {showVillage && (
        <svg
          viewBox="0 0 430 148"
          className="absolute left-0 h-[150px] w-full"
          style={{ bottom: villageLift }}
          preserveAspectRatio="none"
        >
          {/* Far misty blue hills with distant pine silhouettes */}
          <path d="M0 80 Q 95 46, 200 70 T 430 58 L 430 148 L 0 148 Z" fill="#7FB4EC" opacity="0.38" />
          <g fill="#5B93D8" opacity="0.55">
            <polygon points="150,74 158,56 166,74" />
            <polygon points="166,72 172,59 178,72" />
            <polygon points="228,70 236,50 244,70" />
            <polygon points="404,62 411,46 418,62" />
          </g>

          {/* Soft ice-blue back snowdrift */}
          <path d="M0 100 Q 115 52, 240 86 T 430 74 L 430 148 L 0 148 Z" fill="#C7E4FF" opacity="0.52" />

          {/* Left Two-Tone Snowy Emerald Pine Tree (Tall) */}
          <g transform="translate(26, 36)">
            <rect x="22" y="64" width="10" height="14" rx="2" fill="#8C5332" />
            {/* Bottom tier */}
            <polygon points="27,32 2,66 27,66" fill="#21C47B" />
            <polygon points="27,32 52,66 27,66" fill="#139960" />
            <path d="M9 56 Q17 51 24 58 Q30 62 36 55 Q42 52 46 57 L52 66 L2 66 Z" fill="#FFFFFF" opacity="0.92" />
            {/* Mid tier */}
            <polygon points="27,16 7,46 27,46" fill="#21C47B" />
            <polygon points="27,16 47,46 27,46" fill="#139960" />
            <path d="M12 38 Q20 33 27 40 Q34 44 41 37 L47 46 L7 46 Z" fill="#FFFFFF" opacity="0.92" />
            {/* Top snow-capped peak */}
            <polygon points="27,0 13,26 27,26" fill="#21C47B" />
            <polygon points="27,0 41,26 27,26" fill="#139960" />
            <polygon points="27,0 19,15 27,13 35,15" fill="#FFFFFF" />
          </g>

          {/* Left Secondary Snowy Pine */}
          <g transform="translate(76, 54) scale(0.76)">
            <rect x="22" y="64" width="10" height="14" rx="2" fill="#8C5332" />
            <polygon points="27,32 2,66 27,66" fill="#21C47B" />
            <polygon points="27,32 52,66 27,66" fill="#139960" />
            <polygon points="27,14 8,44 27,44" fill="#21C47B" />
            <polygon points="27,14 46,44 27,44" fill="#139960" />
            <polygon points="27,0 17,18 27,15 37,18" fill="#FFFFFF" />
          </g>

          {/* Scheme 1 Glowing Red Christmas Cottage on Right */}
          <g transform="translate(274, 54)">
            {/* Chimney smoke puffs */}
            <circle cx="48.5" cy="0" r="3.2" fill="#FFFFFF" className="chimney-smoke" />
            <circle cx="48.5" cy="0" r="3.2" fill="#FFFFFF" className="chimney-smoke" style={{ animationDelay: '1.2s' }} />
            <circle cx="48.5" cy="0" r="3.2" fill="#FFFFFF" className="chimney-smoke" style={{ animationDelay: '2.4s' }} />
            {/* Chimney */}
            <rect x="44" y="6" width="9" height="16" rx="1.5" fill="#C92635" />
            <rect x="42" y="4" width="13" height="4" rx="2" fill="#FFFFFF" />
            {/* Main wall & shaded right wall */}
            <rect x="8" y="24" width="32" height="30" fill="#E63946" />
            <rect x="40" y="24" width="28" height="30" fill="#C92635" />
            {/* Gable triangle */}
            <polygon points="8,24 24,8 40,24" fill="#E63946" />
            {/* Thick snowy roof */}
            <polygon points="3,26 24,5 45,26 39,26 24,11 9,26" fill="#FFFFFF" />
            <polygon points="24,5 54,5 73,26 45,26" fill="#F0F7FF" />
            {/* Round glowing attic window */}
            <circle cx="24" cy="24" r="5" fill="#FFCA3A" />
            <line x1="24" y1="19" x2="24" y2="29" stroke="#C92635" strokeWidth="1.2" />
            <line x1="19" y1="24" x2="29" y2="24" stroke="#C92635" strokeWidth="1.2" />
            {/* Cozy wooden door */}
            <rect x="19" y="36" width="10" height="18" rx="1.5" fill="#8C5332" />
            <circle cx="26.5" cy="45" r="1.2" fill="#FFCA3A" />
            {/* Glowing side windows */}
            <rect x="45" y="34" width="8" height="9" rx="1.2" fill="#FFCA3A" />
            <rect x="56" y="34" width="8" height="9" rx="1.2" fill="#FFCA3A" />
            <line x1="49" y1="34" x2="49" y2="43" stroke="#C92635" strokeWidth="1" />
            <line x1="45" y1="38.5" x2="53" y2="38.5" stroke="#C92635" strokeWidth="1" />
            <line x1="60" y1="34" x2="60" y2="43" stroke="#C92635" strokeWidth="1" />
            <line x1="56" y1="38.5" x2="64" y2="38.5" stroke="#C92635" strokeWidth="1" />
          </g>

          {/* Right Small Snowy Pine */}
          <g transform="translate(362, 62) scale(0.68)">
            <rect x="22" y="64" width="10" height="14" rx="2" fill="#8C5332" />
            <polygon points="27,32 2,66 27,66" fill="#21C47B" />
            <polygon points="27,32 52,66 27,66" fill="#139960" />
            <polygon points="27,14 8,44 27,44" fill="#21C47B" />
            <polygon points="27,14 46,44 27,44" fill="#139960" />
            <polygon points="27,0 17,18 27,15 37,18" fill="#FFFFFF" />
          </g>

          {/* Foreground bright snow slope */}
          <path d="M0 112 Q 130 84, 255 108 T 430 98 L 430 148 L 0 148 Z" fill="#EFF7FF" opacity="0.94" />
        </svg>
      )}
    </div>
  );
}

const SLEIGH_QUIPS = [
  'Ho Ho Ho! 密信派送中~',
  '圣诞老人路过撒星星 ✨',
  '驯鹿加速奔向你的信封！',
  '今晚会有神秘礼物哦 🎁',
];

export function FlyingSantaSleigh({ className = '' }: { className?: string }) {
  const [quipIndex, setQuipIndex] = useState<number | null>(null);
  const [hopCount, setHopCount] = useState(0);

  const handleTap = (e: React.MouseEvent) => {
    const x = e.clientX / Math.max(window.innerWidth, 1);
    const y = e.clientY / Math.max(window.innerHeight, 1);
    burstGiftSparkle(x, y);
    setHopCount((c) => c + 1);
    setQuipIndex((prev) => ((prev ?? -1) + 1) % SLEIGH_QUIPS.length);
    setTimeout(() => {
      setQuipIndex(null);
    }, 2200);
  };

  return (
    <div className={`relative h-[100px] w-full overflow-visible ${className}`}>
      <motion.div
        className="absolute top-1 left-0"
        initial={{ x: '-30%' }}
        animate={{
          x: ['-14%', '54%', '112%'],
          y: [4, -10, 6],
        }}
        transition={{
          x: { duration: 14, repeat: Infinity, ease: 'linear' },
          y: { duration: 3.4, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
        }}
      >
        <motion.button
          type="button"
          onClick={handleTap}
          aria-label="点击空中巡航的圣诞老人雪橇"
          key={hopCount}
          animate={hopCount > 0 ? { scale: [1, 1.16, 0.96, 1], rotate: [0, -7, 4, 0] } : undefined}
          transition={{ duration: 0.45 }}
          className="relative cursor-pointer focus:outline-none"
        >
          <AnimatePresence>
            {quipIndex !== null && (
              <motion.span
                initial={{ opacity: 0, y: 8, scale: 0.8 }}
                animate={{ opacity: 1, y: -12, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.85 }}
                className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1 font-journal text-[12px] font-bold text-ink-navy shadow-jelly-sm"
              >
                {SLEIGH_QUIPS[quipIndex]}
              </motion.span>
            )}
          </AnimatePresence>

          {/* Scheme 1 Google Santa Tracker Two-Tone Flat-Vector Santa + Sleigh + Bounding Reindeer */}
          <svg
            viewBox="0 0 220 88"
            overflow="visible"
            className="h-[90px] w-[226px] drop-shadow-[0_6px_12px_rgba(8,22,54,0.36)]"
          >
            <defs>
              <radialGradient id="sleighNoseGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FF4D5E" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#FF5D6C" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FF5D6C" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Magic golden sparkle trail */}
            <path
              d="M-78 70 Q-50 52 -24 60 T 22 50"
              fill="none"
              stroke="#FFE08A"
              strokeWidth="2.4"
              strokeDasharray="1 7"
              strokeLinecap="round"
              opacity="0.85"
            />
            <circle cx="-40" cy="55" r="1.8" fill="#FFFFFF" opacity="0.8" />
            <circle cx="8" cy="52" r="2.8" fill="#FFCA3A" opacity="0.9" />
            <circle cx="18" cy="58" r="2.1" fill="#FFFFFF" opacity="0.85" />
            <circle cx="27" cy="46" r="3.2" fill="#FFCA3A" opacity="0.95" />

            {/* Tilted Mint & Gold Gift Boxes stacked in back of sleigh */}
            <g transform="translate(26, 20) rotate(-14)">
              <rect x="0" y="6" width="18" height="18" rx="3" fill="#43D39E" />
              <rect x="7" y="6" width="4" height="18" fill="#16A36E" />
              <path d="M9 6 C4 0 2 5 7 6 M9 6 C14 0 16 5 11 6" fill="none" stroke="#16A36E" strokeWidth="2.4" strokeLinecap="round" />
            </g>
            <g transform="translate(42, 24) rotate(8)">
              <rect x="0" y="5" width="17" height="17" rx="3" fill="#FFD166" />
              <rect x="6.5" y="5" width="4" height="17" fill="#E63946" />
              <path d="M8.5 5 C4 0 2 4 7 5 M8.5 5 C13 0 15 4 10 5" fill="none" stroke="#E63946" strokeWidth="2.2" strokeLinecap="round" />
            </g>

            {/* Santa Waving Left Arm (Animated!) */}
            <motion.g
              animate={{ rotate: [-10, 12, -10] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '80px 38px' }}
            >
              <path d="M78 40 Q94 31 101 18" fill="none" stroke="#D92B3A" strokeWidth="10" strokeLinecap="round" />
              <rect x="93" y="18" width="11" height="5" rx="2.5" transform="rotate(-35 98 20)" fill="#FFFFFF" />
              <circle cx="103" cy="14" r="5.5" fill="#C62230" />
              <circle cx="99" cy="12" r="2.5" fill="#C62230" />
            </motion.g>

            {/* Chubby Joyful Santa */}
            <g transform="translate(56, 6)">
              {/* Body */}
              <path d="M6 34 Q22 25 36 36 L34 50 L8 50 Z" fill="#E63946" />
              {/* White coat trim & belt */}
              <rect x="19" y="33" width="4.5" height="16" fill="#FFFFFF" />
              <rect x="8" y="42" width="27" height="5" rx="1.5" fill="#3B2314" />
              <rect x="18" y="41" width="7" height="7" rx="1.5" fill="#FFCA3A" />
              <rect x="20" y="43" width="3" height="3" fill="#3B2314" />
              {/* Face */}
              <circle cx="21" cy="21" r="10.5" fill="#FFD9BD" />
              {/* Happy squinting eyes ^ ^ */}
              <path d="M15 19 Q17 16.8 19 19" fill="none" stroke="#3B2314" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M23 19 Q25 16.8 27 19" fill="none" stroke="#3B2314" strokeWidth="1.8" strokeLinecap="round" />
              {/* Rosy cheeks & button nose */}
              <circle cx="13.5" cy="22.5" r="2.4" fill="#FF8FA3" opacity="0.7" />
              <circle cx="28.5" cy="22.5" r="2.4" fill="#FF8FA3" opacity="0.7" />
              <circle cx="21" cy="21.5" r="2.5" fill="#FF758F" />
              {/* Fluffy cloud beard */}
              <path
                d="M9 22 C8 32 14 38 21 38 C28 38 34 32 33 22 C30 25 26 24 21 24 C16 24 12 25 9 22 Z"
                fill="#FFFFFF"
              />
              {/* Cute mustache & smiling mouth */}
              <path d="M15 24.5 Q18 22 21 24.5 Q24 22 27 24.5" fill="none" stroke="#F0F4FA" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M18.5 27.5 Q21 30 23.5 27.5" fill="none" stroke="#E63946" strokeWidth="1.6" strokeLinecap="round" />
              {/* Santa Hat with soft drooping pom-pom */}
              <path d="M10 14 Q16 0 28 8 Q32 11 31 15 Z" fill="#E63946" />
              <path d="M12 10 Q4 10 2 16" fill="none" stroke="#E63946" strokeWidth="5.5" strokeLinecap="round" />
              <circle cx="1.5" cy="17.5" r="3.8" fill="#FFFFFF" />
              <rect x="8.5" y="12.5" width="25" height="5.5" rx="2.75" fill="#FFFFFF" />
            </g>

            {/* Sculpted Red Sleigh Body with Two-Tone Cel Shading & Gold Trim */}
            <path
              d="M20 44 C24 63 36 70 55 70 H96 C105 70 110 64 110 53 L100 53 C95 60 88 61 78 61 H58 C48 61 42 54 39 44 Z"
              fill="#E63946"
            />
            {/* Lower cel-shaded curve */}
            <path
              d="M25 56 C32 66 42 70 55 70 H96 C103 70 107 66 109 60 C102 65 94 66 84 66 H52 C40 66 31 62 25 56 Z"
              fill="#C62230"
            />
            {/* Warm golden rim */}
            <path
              d="M19 44 H39 C43 54 49 60 59 60 H80 C89 60 95 57 99 52 H111"
              fill="none"
              stroke="#FFCA3A"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Bronze sleigh runners */}
            <line x1="45" y1="69" x2="42" y2="77" stroke="#9C6F44" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="88" y1="69" x2="88" y2="77" stroke="#9C6F44" strokeWidth="3.2" strokeLinecap="round" />
            <path
              d="M26 77 H106 C116 77 121 71 120 64 C119 60 115 59 113 62"
              fill="none"
              stroke="#9C6F44"
              strokeWidth="3.8"
              strokeLinecap="round"
            />

            {/* Curved Reins */}
            <path d="M98 46 Q126 57 154 55" fill="none" stroke="#6E4427" strokeWidth="2.1" />
            <path d="M101 51 Q130 61 155 57" fill="none" stroke="#8C5936" strokeWidth="1.6" />

            {/* Scheme 1 Bounding Reindeer with Glowing Red Nose */}
            <g transform="translate(132, 16)">
              {/* Back shaded legs */}
              <path d="M17 44 L8 60" stroke="#C97B35" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M44 43 L56 54" stroke="#C97B35" strokeWidth="5" strokeLinecap="round" />
              {/* Body */}
              <path
                d="M12 39 C12 31 24 27 39 29 C48 30 53 35 53 41 C53 48 45 51 33 51 C21 51 12 47 12 39 Z"
                fill="#E89D54"
              />
              {/* Soft cream belly highlight */}
              <path d="M22 46 Q34 50 45 45" fill="none" stroke="#F7C891" strokeWidth="4.5" strokeLinecap="round" />
              {/* Front legs */}
              <path d="M23 47 L16 61" stroke="#E89D54" strokeWidth="5.8" strokeLinecap="round" />
              <path d="M46 44 L61 48 L55 56" fill="none" stroke="#E89D54" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
              {/* Dark brown hooves */}
              <circle cx="8" cy="60" r="2.6" fill="#5A3318" />
              <circle cx="16" cy="61" r="2.6" fill="#5A3318" />
              <circle cx="55" cy="56" r="2.6" fill="#5A3318" />
              {/* Fluffy tail */}
              <path d="M13 38 Q7 34 10 31 Q14 33 15 36 Z" fill="#F7C891" />
              {/* Neck */}
              <path d="M38 33 L44 17 L56 21 L51 39 Z" fill="#E89D54" />
              {/* Red festive harness & gold buckle */}
              <path d="M40 27 L55 34" stroke="#E63946" strokeWidth="5" strokeLinecap="round" />
              <circle cx="48" cy="31" r="3.2" fill="#FFCA3A" />
              {/* Head */}
              <ellipse cx="55" cy="18" rx="13" ry="9.5" fill="#E89D54" />
              <ellipse cx="62" cy="20" rx="7.5" ry="5.5" fill="#F7C891" />
              {/* Ear */}
              <ellipse cx="44" cy="13" rx="6" ry="3.2" transform="rotate(-28 44 13)" fill="#D98B43" />
              {/* Curved branching antlers */}
              <path
                d="M47 10 L43 0 M45 5 L39 3 M52 9 L55 0 M54 4 L59 3"
                stroke="#6E4427"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {/* Eye & cute smile */}
              <circle cx="55" cy="16.5" r="2" fill="#2A1B12" />
              <circle cx="55.6" cy="15.8" r="0.7" fill="#FFFFFF" />
              <path d="M60 22.5 Q63.5 24.5 66 22" fill="none" stroke="#6E4427" strokeWidth="1.6" strokeLinecap="round" />
              {/* Glowing Red Rudolph Nose */}
              <circle cx="69" cy="17.5" r="9.5" fill="url(#sleighNoseGlow)" />
              <circle cx="69" cy="17.5" r="4" fill="#E63946" />
              <circle cx="67.8" cy="16.2" r="1.2" fill="#FFFFFF" opacity="0.88" />
            </g>
          </svg>
        </motion.button>
      </motion.div>
    </div>
  );
}

const REINDEER_QUIPS = [
  '轻点封口拆信呀！',
  '红鼻子亮啦 🔴',
  '秘密礼物藏在里面~',
];

export function PeekingReindeer({
  className = '',
  messageOverride,
}: {
  className?: string;
  messageOverride?: string;
}) {
  const [noseLit, setNoseLit] = useState(false);
  const [quipIdx, setQuipIdx] = useState<number | null>(null);

  const handleTap = (e: React.MouseEvent) => {
    const x = e.clientX / Math.max(window.innerWidth, 1);
    const y = e.clientY / Math.max(window.innerHeight, 1);
    burstGiftSparkle(x, y);
    setNoseLit(true);
    setQuipIdx((prev) => ((prev ?? -1) + 1) % REINDEER_QUIPS.length);
    setTimeout(() => setNoseLit(false), 1600);
    setTimeout(() => setQuipIdx(null), 2000);
  };

  const bubbleText = messageOverride ?? (quipIdx !== null ? REINDEER_QUIPS[quipIdx] : null);

  return (
    <motion.button
      type="button"
      onClick={handleTap}
      aria-label="点击趴在信封上的小驯鹿"
      animate={{ y: noseLit ? [0, -12, 0] : [0, -3, 0], rotate: noseLit ? [0, -5, 5, 0] : [0, -1.5, 1.5, 0] }}
      transition={
        noseLit
          ? { duration: 0.45 }
          : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
      }
      whileTap={{ scale: 0.92 }}
      className={`relative cursor-pointer select-none focus:outline-none ${className}`}
    >
      <AnimatePresence>
        {bubbleText && (
          <motion.span
            initial={{ opacity: 0, y: 6, scale: 0.85 }}
            animate={{ opacity: 1, y: -6, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.85 }}
            className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1 font-journal text-[12px] font-bold text-ink-navy shadow-jelly-sm"
          >
            {bubbleText}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Scheme 1 Plump Freckled Peeking Rudolph */}
      <svg viewBox="0 0 112 92" className="h-[74px] w-[90px] drop-shadow-[0_5px_10px_rgba(13,33,73,0.3)]">
        <defs>
          <radialGradient id="rudolphNoseHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF4D5E" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#FF5D6C" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#FF5D6C" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Curved branching antlers */}
        <path
          d="M36 28 C33 17 29 12 28 6 M32 17 L23 13 M34 21 L40 12"
          stroke="#6E4427"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M76 28 C79 17 83 12 84 6 M80 17 L89 13 M78 21 L72 12"
          stroke="#6E4427"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Perked ears with inner ear highlight */}
        <ellipse cx="20" cy="36" rx="13" ry="7.5" transform="rotate(-24 20 36)" fill="#C97B35" />
        <ellipse cx="21" cy="36.5" rx="7.5" ry="4" transform="rotate(-24 21 36.5)" fill="#F2B892" />
        <ellipse cx="92" cy="36" rx="13" ry="7.5" transform="rotate(24 92 36)" fill="#C97B35" />
        <ellipse cx="91" cy="36.5" rx="7.5" ry="4" transform="rotate(24 91 36.5)" fill="#F2B892" />

        {/* Round caramel head */}
        <ellipse cx="56" cy="50" rx="33" ry="28" fill="#E3964E" />
        {/* Warm cream lower face / muzzle mask (Scheme 1 signature!) */}
        <path
          d="M27 52 C27 39 39 35 47 41 C51 44 61 44 65 41 C73 35 85 39 85 52 C85 68 72 76 56 76 C40 76 27 68 27 52 Z"
          fill="#F7C891"
        />

        {/* Cute forehead freckles */}
        <circle cx="48" cy="29" r="2.2" fill="#F5C78E" opacity="0.85" />
        <circle cx="56" cy="26.5" r="2.5" fill="#F5C78E" opacity="0.85" />
        <circle cx="64" cy="29.5" r="2.1" fill="#F5C78E" opacity="0.85" />

        {/* Big glossy dark eyes with sparkle & gentle blink */}
        <motion.g
          animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
          transition={{ duration: 4.2, times: [0, 0.9, 0.94, 0.98, 1], repeat: Infinity }}
          style={{ transformOrigin: '56px 50px' }}
        >
          <ellipse cx="41" cy="50" rx="4.5" ry="5" fill="#3A2214" />
          <circle cx="42.5" cy="48" r="1.7" fill="#FFFFFF" />
          <ellipse cx="71" cy="50" rx="4.5" ry="5" fill="#3A2214" />
          <circle cx="72.5" cy="48" r="1.7" fill="#FFFFFF" />
        </motion.g>

        {/* Soft oval rosy cheeks */}
        <ellipse cx="33" cy="59" rx="5.5" ry="3.2" fill="#FF7B8E" opacity="0.72" />
        <ellipse cx="79" cy="59" rx="5.5" ry="3.2" fill="#FF7B8E" opacity="0.72" />

        {/* Glowing cherry-red oval nose */}
        <circle cx="56" cy="56" r={noseLit ? 17 : 12} fill="url(#rudolphNoseHalo)" opacity={noseLit ? 1 : 0.72} />
        <ellipse cx="56" cy="56" rx="8.2" ry="6.8" fill="#E63946" />
        <ellipse cx="53.5" cy="53.5" rx="2.6" ry="1.8" fill="#FFFFFF" opacity="0.78" />

        {/* Sweet little smile */}
        <path d="M51 65.5 Q56 69.5 61 65.5" fill="none" stroke="#5A3318" strokeWidth="2.4" strokeLinecap="round" />

        {/* Plump little hooves gripping the envelope edge */}
        <g transform="translate(21, 69)">
          <ellipse cx="9" cy="9" rx="9.5" ry="8.5" fill="#C97B35" />
          <path d="M0 11 C1 16 5 18 9 18 C13 18 17 16 18 11 C14 13 4 13 0 11 Z" fill="#5A3318" />
        </g>
        <g transform="translate(73, 69)">
          <ellipse cx="9" cy="9" rx="9.5" ry="8.5" fill="#C97B35" />
          <path d="M0 11 C1 16 5 18 9 18 C13 18 17 16 18 11 C14 13 4 13 0 11 Z" fill="#5A3318" />
        </g>
      </svg>
    </motion.button>
  );
}

const SANTA_QUIPS = ['欢迎光临秘密邮局！', '别被旁边人偷看哦 🤫', '祝你抽到超棒礼物 🎄'];

export function PeekingMiniSanta({ className = '' }: { className?: string }) {
  const [quipIdx, setQuipIdx] = useState<number | null>(null);
  const [waving, setWaving] = useState(false);

  const handleTap = (e: React.MouseEvent) => {
    const x = e.clientX / Math.max(window.innerWidth, 1);
    const y = e.clientY / Math.max(window.innerHeight, 1);
    burstGiftSparkle(x, y);
    setWaving(true);
    setQuipIdx((prev) => ((prev ?? -1) + 1) % SANTA_QUIPS.length);
    setTimeout(() => setWaving(false), 700);
    setTimeout(() => setQuipIdx(null), 2000);
  };

  return (
    <motion.button
      type="button"
      onClick={handleTap}
      aria-label="点击角落挥手的小圣诞老人"
      animate={{ y: waving ? [0, -10, 0] : [0, -2.5, 0] }}
      transition={waving ? { duration: 0.45 } : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      whileTap={{ scale: 0.92 }}
      className={`relative cursor-pointer select-none focus:outline-none ${className}`}
    >
      <AnimatePresence>
        {quipIdx !== null && (
          <motion.span
            initial={{ opacity: 0, y: 6, scale: 0.85 }}
            animate={{ opacity: 1, y: -6, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.85 }}
            className="pointer-events-none absolute -top-8 right-0 z-30 whitespace-nowrap rounded-full bg-white px-3 py-1 font-journal text-[12px] font-bold text-ink-navy shadow-jelly-sm"
          >
            {SANTA_QUIPS[quipIdx]}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Scheme 1 Joyful Waving Santa matching Sleigh Santa */}
      <svg viewBox="0 0 92 84" className="h-[68px] w-[76px] drop-shadow-[0_5px_10px_rgba(13,33,73,0.3)]">
        {/* Santa Hat with drooping pom-pom */}
        <path d="M18 33 Q38 4 64 28 Z" fill="#E63946" />
        <path d="M58 18 Q70 20 72 28" fill="none" stroke="#E63946" strokeWidth="7" strokeLinecap="round" />
        <circle cx="74" cy="30" r="6.5" fill="#FFFFFF" />
        <rect x="14" y="28" width="50" height="10" rx="5" fill="#FFFFFF" />
        {/* Face */}
        <circle cx="39" cy="48" r="19" fill="#FFD9BD" />
        {/* Happy squinting eyes ^ ^ */}
        <path d="M29 44 Q32 40.5 35 44" fill="none" stroke="#3B2314" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M43 44 Q46 40.5 49 44" fill="none" stroke="#3B2314" strokeWidth="2.4" strokeLinecap="round" />
        {/* Rosy cheeks & button nose */}
        <circle cx="25.5" cy="49.5" r="3.8" fill="#FF8FA3" opacity="0.7" />
        <circle cx="52.5" cy="49.5" r="3.8" fill="#FF8FA3" opacity="0.7" />
        <circle cx="39" cy="49" r="3.8" fill="#FF758F" />
        {/* Fluffy white beard */}
        <path d="M19 50 C19 69 29 77 39 77 C49 77 59 69 59 50 C52 54 45 52 39 52 C33 52 26 54 19 50 Z" fill="#FFFFFF" />
        <path d="M35 58 Q39 62 43 58" fill="none" stroke="#E63946" strokeWidth="2" strokeLinecap="round" />
        {/* Waving red mitten */}
        <motion.g
          animate={{ rotate: [-14, 16, -14] }}
          transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '66px 64px' }}
        >
          <ellipse cx="73" cy="56" rx="8" ry="10" fill="#E63946" />
          <circle cx="66" cy="54" r="3.6" fill="#E63946" />
          <rect x="65" y="63" width="15" height="5.5" rx="2.75" fill="#FFFFFF" />
        </motion.g>
      </svg>
    </motion.button>
  );
}
