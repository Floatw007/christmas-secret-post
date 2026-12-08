'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { burstSnowballChip, burstSnowballExplosion } from '@/lib/confetti';
import { NAV_CLEARANCE } from '@/components/scrapbook/ScrapbookPrimitives';

export interface ProgressStepItem {
  num: string;
  title: string;
  done: boolean;
  href: string;
}

const BALL_SIZE = 64;
const EDGE_PAD = 12;
const POPOVER_W = 276;
const EXPLODE_CLICKS = 5;
const CLICK_DECAY_MS = 2400;
const REFORM_DELAY_MS = 3200;
const REFORM_PRELUDE_MS = 650;

// 10 precomputed radiating angles for the SVG snowflake explosion
const FLAKE_VECTORS = Array.from({ length: 10 }, (_, idx) => {
  const angle = (idx * Math.PI * 2) / 10;
  const dist = idx % 2 === 0 ? 74 : 52;
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist),
    rot: idx % 2 === 0 ? 110 : -110,
    scale: idx % 2 === 0 ? 1.05 : 0.78,
  };
});

// 6 crystal sparks converging inward right before the snowball reforms
const REFORM_SPARKS = Array.from({ length: 6 }, (_, idx) => {
  const angle = (idx * Math.PI * 2) / 6;
  return {
    x: Math.round(Math.cos(angle) * 34),
    y: Math.round(Math.sin(angle) * 34),
    delay: idx * 0.04,
  };
});

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

function MiniSnowflakeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 drop-shadow-sm" aria-hidden="true">
      <g stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round">
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="3.3" y1="7" x2="20.7" y2="17" />
        <line x1="20.7" y1="7" x2="3.3" y2="17" />
      </g>
      <circle cx="12" cy="12" r="2.2" fill="#D6EBFF" />
    </svg>
  );
}

export function FloatingSnowballProgress({ steps }: { steps: ProgressStepItem[] }) {
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [phase, setPhase] = useState<'intact' | 'exploding' | 'reforming'>('intact');
  const [clicks, setClicks] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const decayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reformTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intactTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    setViewport({ w, h });
    // 默认停在雪村中间的空雪地上（左侧松树与右侧红屋之间），不遮挡房子和树
    const stageW = Math.min(w, 430);
    const stageLeft = Math.max(0, Math.floor((w - 430) / 2));
    const fieldCenterX = stageLeft + (196 / 430) * stageW;
    setPos({
      x: clamp(fieldCenterX - BALL_SIZE / 2, EDGE_PAD, w - BALL_SIZE - EDGE_PAD),
      y: clamp(h - NAV_CLEARANCE - BALL_SIZE - 6, EDGE_PAD, h - BALL_SIZE - EDGE_PAD),
    });

    const onResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      setViewport({ w: nw, h: nh });
      setPos((prev) =>
        prev
          ? {
              x: clamp(prev.x, EDGE_PAD, nw - BALL_SIZE - EDGE_PAD),
              y: clamp(prev.y, EDGE_PAD, nh - BALL_SIZE - EDGE_PAD),
            }
          : prev,
      );
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (decayTimerRef.current) clearTimeout(decayTimerRef.current);
      if (reformTimerRef.current) clearTimeout(reformTimerRef.current);
      if (intactTimerRef.current) clearTimeout(intactTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!pinnedOpen) return;
    const onDocDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setPinnedOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocDown);
    return () => document.removeEventListener('pointerdown', onDocDown);
  }, [pinnedOpen]);

  if (!pos) return null;

  const doneCount = steps.filter((s) => s.done).length;
  const allDone = doneCount === steps.length && steps.length > 0;
  const isPopoverOpen = phase === 'intact' && !isDragging && (hovered || pinnedOpen);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openHover = () => {
    clearCloseTimer();
    if (phase === 'intact' && !isDragging) {
      setHovered(true);
    }
  };

  const scheduleCloseHover = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setHovered(false);
    }, 180);
  };

  const handleBallTap = (pointerType: string) => {
    if (phase !== 'intact') return;
    const nextClicks = clicks + 1;
    if (decayTimerRef.current) clearTimeout(decayTimerRef.current);

    const originX = (pos.x + BALL_SIZE / 2) / Math.max(viewport.w, 1);
    const originY = (pos.y + BALL_SIZE / 2) / Math.max(viewport.h, 1);

    if (nextClicks >= EXPLODE_CLICKS) {
      setClicks(0);
      setHovered(false);
      setPinnedOpen(false);
      setPhase('exploding');
      burstSnowballExplosion(originX, originY);

      reformTimerRef.current = setTimeout(() => {
        setPhase('reforming');
      }, REFORM_DELAY_MS - REFORM_PRELUDE_MS);

      intactTimerRef.current = setTimeout(() => {
        setPhase('intact');
      }, REFORM_DELAY_MS);
      return;
    }

    setClicks(nextClicks);
    setShakeKey((k) => k + 1);
    burstSnowballChip(originX, originY);
    if (pointerType !== 'mouse' && nextClicks === 1) {
      setPinnedOpen((prev) => !prev);
    }

    decayTimerRef.current = setTimeout(() => {
      setClicks(0);
    }, CLICK_DECAY_MS);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (phase !== 'intact') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: pos.x,
      startY: pos.y,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setIsDragging(true);
      setHovered(false);
      setPinnedOpen(false);
    }
    if (drag.moved) {
      setPos({
        x: clamp(drag.startX + dx, EDGE_PAD, viewport.w - BALL_SIZE - EDGE_PAD),
        y: clamp(drag.startY + dy, EDGE_PAD, viewport.h - BALL_SIZE - EDGE_PAD),
      });
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLButtonElement>, isCancel: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasMoved = drag.moved;
    dragRef.current = null;
    setIsDragging(false);
    if (!isCancel && !wasMoved) {
      handleBallTap(e.pointerType);
    }
  };

  const popLeft = clamp(
    pos.x + BALL_SIZE / 2 - POPOVER_W / 2,
    EDGE_PAD,
    viewport.w - POPOVER_W - EDGE_PAD,
  );
  const openAbove = pos.y > viewport.h * 0.48;
  const popVerticalStyle: React.CSSProperties = openAbove
    ? { bottom: viewport.h - pos.y + 10 }
    : { top: pos.y + BALL_SIZE + 10 };

  return (
    <div ref={rootRef} className="pointer-events-none fixed inset-0 z-40">
      {/* Hover / Tap Progress Card */}
      <AnimatePresence>
        {isPopoverOpen && (
          <motion.div
            key="snowball-popover"
            role="dialog"
            aria-label="圣诞送礼手账进度"
            initial={{ opacity: 0, scale: 0.94, y: openAbove ? 8 : -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: openAbove ? 8 : -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            style={{ left: popLeft, width: POPOVER_W, ...popVerticalStyle }}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') openHover();
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') scheduleCloseHover();
            }}
            className="pointer-events-auto fixed rounded-3xl border-2 border-white/95 bg-card-snow/95 p-4 text-ink-navy shadow-envelope backdrop-blur-md"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="font-journal text-sm font-extrabold text-ink-navy">
                🎄 圣诞送礼手账进度
              </h3>
              <div className="flex items-center gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    allDone
                      ? 'bg-star-gold text-ink-navy'
                      : 'bg-holly-soft text-holly-deep'
                  }`}
                >
                  {doneCount}/{steps.length}
                </span>
                {pinnedOpen && (
                  <button
                    type="button"
                    aria-label="关闭进度"
                    onClick={() => setPinnedOpen(false)}
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-snow-hill text-[11px] font-bold text-ink-soft"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {steps.map((step) => (
                <Link
                  key={step.num}
                  href={step.href}
                  onClick={() => {
                    setHovered(false);
                    setPinnedOpen(false);
                  }}
                  className={`flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-xs font-bold transition-colors ${
                    step.done
                      ? 'border-holly-green/30 bg-holly-soft/70 text-holly-deep'
                      : 'border-snow-mist bg-snow-hill/60 text-ink-navy hover:bg-white'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                      step.done ? 'bg-holly-green text-white' : 'bg-white text-ink-soft shadow-sm'
                    }`}
                  >
                    {step.done ? '✓' : step.num}
                  </span>
                  <span className="flex-1 leading-snug">{step.title}</span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Positioned Anchor for Snowball / Explosion / Reform */}
      <div
        style={{ left: pos.x, top: pos.y, width: BALL_SIZE, height: BALL_SIZE }}
        className="fixed"
      >
        {phase === 'intact' && (
          <div
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') openHover();
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') scheduleCloseHover();
            }}
            className="pointer-events-auto relative h-full w-full"
          >
            <motion.button
              type="button"
              aria-label="圣诞送礼手账进度小雪球（可拖动、悬停看进度、连点会炸成雪花）"
              style={{ touchAction: 'none' }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={(e) => endPointer(e, false)}
              onPointerCancel={(e) => endPointer(e, true)}
              initial={{ scale: 0, opacity: 0 }}
              animate={{
                scale: isDragging ? 1.08 : 1,
                opacity: 1,
                y: isDragging ? 0 : [0, -4, 0],
              }}
              transition={{
                scale: { type: 'spring', stiffness: 360, damping: 20 },
                opacity: { duration: 0.25 },
                y: isDragging
                  ? { duration: 0.1 }
                  : { duration: 3, repeat: Infinity, ease: 'easeInOut' },
              }}
              className={`relative block h-full w-full select-none rounded-full focus:outline-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {/* Inner shake wrapper keyed on tap so consecutive taps jolt visibly */}
              <motion.span
                key={shakeKey}
                animate={
                  shakeKey > 0
                    ? {
                        rotate: [0, -8 - clicks * 2, 8 + clicks * 2, -4, 0],
                        scale: [1, 1.06, 0.95, 1],
                      }
                    : undefined
                }
                transition={{ duration: 0.28 }}
                className="relative block h-full w-full"
              >
                <svg
                  viewBox="0 0 72 72"
                  className="h-full w-full drop-shadow-[0_10px_20px_rgba(8,22,54,0.42)]"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="snowballGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#8CCBFF" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  {/* Soft ice halo */}
                  <circle cx="36" cy="36" r="35" fill="url(#snowballGlow)" />
                  {/* Main crisp white snowball */}
                  <circle cx="36" cy="36" r="29" fill="#FFFFFF" />
                  {/* Lower cool sky-blue cel-shaded crescent */}
                  <path
                    d="M12 43 C18 59 54 59 60 43 C54 53 18 53 12 43 Z"
                    fill="#D6EBFF"
                  />
                  {/* Glossy highlight + crystal speckles */}
                  <path
                    d="M18 24 Q24 14 35 14"
                    fill="none"
                    stroke="#EFF7FF"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                  <circle cx="44" cy="19" r="2.2" fill="#E3F1FF" />
                  <circle cx="49" cy="24" r="1.4" fill="#D6EBFF" />
                  {/* Subtle festive holly berry dot on top */}
                  <circle cx="36" cy="24" r="2.3" fill="#E63946" opacity="0.88" />
                  <path d="M36 21.5 Q39 18.5 42 20" stroke="#16A36E" strokeWidth="2" strokeLinecap="round" fill="none" />

                  {/* Progressive ice cracks on rapid taps */}
                  {clicks >= 2 && (
                    <path
                      d="M27 25 L32 33 L29 39"
                      fill="none"
                      stroke="#6BA8E8"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {clicks >= 3 && (
                    <path
                      d="M32 33 L42 35 L47 42 M23 36 L29 39 L24 46"
                      fill="none"
                      stroke="#5596DC"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {clicks >= 4 && (
                    <path
                      d="M42 35 L46 27 M32 33 L36 47 L42 52 M19 29 L27 25"
                      fill="none"
                      stroke="#3D82CF"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>

                {/* Progress pill badge */}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-white px-1.5 py-0.5 text-[10px] font-extrabold leading-none shadow-sm ${
                    allDone
                      ? 'bg-star-gold text-ink-navy'
                      : 'bg-holly-green text-white'
                  }`}
                >
                  {doneCount}/{steps.length}
                </span>
              </motion.span>
            </motion.button>
          </div>
        )}

        {/* Radiating Snowflake Burst */}
        {phase === 'exploding' && (
          <div data-snowball-state="exploding" className="relative h-full w-full">
            {FLAKE_VECTORS.map((v, idx) => (
              <motion.div
                key={idx}
                initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                animate={{
                  x: v.dx,
                  y: v.dy,
                  scale: [0.4, v.scale * 1.15, 0.5],
                  opacity: [1, 1, 0],
                  rotate: v.rot,
                }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
                className="absolute left-1/2 top-1/2 -ml-2.5 -mt-2.5"
              >
                <MiniSnowflakeIcon />
              </motion.div>
            ))}
          </div>
        )}

        {/* Reforming Sparkle Prelude */}
        {phase === 'reforming' && (
          <div data-snowball-state="reforming" className="relative h-full w-full">
            {REFORM_SPARKS.map((sp, idx) => (
              <motion.span
                key={idx}
                initial={{ x: sp.x, y: sp.y, scale: 0.4, opacity: 0 }}
                animate={{ x: 0, y: 0, scale: [0.5, 1.1, 0.7], opacity: [0, 1, 0.9] }}
                transition={{ duration: 0.55, delay: sp.delay, ease: 'easeIn' }}
                className="absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5 h-3 w-3 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)]"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
