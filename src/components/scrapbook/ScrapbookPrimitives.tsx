'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { ChristmasLightsBar, TwinklingSkyLayer } from '@/components/winter/SantaVillageScene';
import { DraggableBubble } from '@/components/winter/DraggableBubble';
import { burstSnowFlurry } from '@/lib/confetti';

/** 底部悬浮导航栏占用的高度（含安全区留白），雪村需整体抬高这么多才不会被挡住 */
export const NAV_CLEARANCE = 84;

export function WashiTape({
  variant = 'plaid',
  className = '',
}: {
  variant?: 'plaid' | 'pine' | 'gold';
  className?: string;
}) {
  const patternClass =
    variant === 'plaid'
      ? 'washi-plaid'
      : variant === 'pine'
        ? 'washi-pine'
        : 'washi-gold';

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none block h-4 w-20 rounded-full shadow-sm ${patternClass} ${className}`}
    />
  );
}

export function StampCard({
  children,
  className = '',
  tape,
  tapeAlign = 'center',
}: {
  children: React.ReactNode;
  className?: string;
  tape?: 'plaid' | 'pine' | 'gold';
  tapeAlign?: 'left' | 'center' | 'right';
}) {
  const tapePosition =
    tapeAlign === 'left'
      ? 'left-6 -rotate-3'
      : tapeAlign === 'right'
        ? 'right-6 rotate-3'
        : 'left-1/2 -translate-x-1/2 -rotate-1';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className={`relative rounded-3xl border-2 border-white/95 bg-card-snow p-5 text-ink-navy shadow-jelly ${className}`}
    >
      {tape && <WashiTape variant={tape} className={`absolute -top-2 ${tapePosition}`} />}
      {children}
    </motion.section>
  );
}

export function WaxSealButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  loading = false,
  variant = 'pine',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  loading?: boolean;
  variant?: 'pine' | 'red' | 'gold';
  className?: string;
}) {
  const colorClasses =
    variant === 'pine'
      ? 'bg-holly-green border-b-holly-deep text-white hover:brightness-105 shadow-wax'
      : variant === 'gold'
        ? 'bg-star-gold border-b-star-gold-deep text-ink-navy hover:brightness-105 shadow-jelly-sm'
        : 'bg-santa-red border-b-santa-red-deep text-white hover:brightness-105 shadow-wax-red';

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileTap={disabled || loading ? undefined : { scale: 0.97, y: 2 }}
      className={`relative inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3 text-[15px] font-bold tracking-wide transition-all disabled:cursor-not-allowed disabled:opacity-55 ${colorClasses} ${className}`}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/35 border-t-current" />
      )}
      <span>{children}</span>
    </motion.button>
  );
}

export function LoadingEnvelope({ text = '圣诞驯鹿正在派送信件...' }: { text?: string }) {
  return (
    <div className="flex min-h-[55dvh] flex-col items-center justify-center gap-4 px-6 text-center">
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [-4, 4, -4] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        className="flex h-20 w-24 items-center justify-center rounded-2xl border-2 border-white bg-santa-red shadow-envelope"
      >
        <span className="text-4xl">✉️</span>
      </motion.div>
      <p className="font-journal text-base font-bold text-white drop-shadow-sm">{text}</p>
    </div>
  );
}

export function MobileShell({
  children,
  title,
  subtitle,
  showNav = true,
  isAdmin = false,
  unreadNotesCount = 0,
  recipientReady = false,
  rightSlot,
  titleSlot,
  floatingControls = false,
  showVillage = true,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  showNav?: boolean;
  isAdmin?: boolean;
  unreadNotesCount?: number;
  recipientReady?: boolean;
  rightSlot?: React.ReactNode;
  titleSlot?: React.ReactNode;
  /** 为 true 时顶栏只放标题（占满整宽），❄️ 改为可自由拖动的悬浮按钮，rightSlot 不再渲染 */
  floatingControls?: boolean;
  showVillage?: boolean;
}) {
  const [snowBurst, setSnowBurst] = useState(false);

  useEffect(() => {
    let lastTrigger = 0;
    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      const magnitude = Math.abs(acc.x ?? 0) + Math.abs(acc.y ?? 0) + Math.abs(acc.z ?? 0);
      const now = Date.now();
      if (magnitude > 28 && now - lastTrigger > 2600) {
        lastTrigger = now;
        burstSnowFlurry();
        setSnowBurst(true);
        setTimeout(() => setSnowBurst(false), 3000);
      }
    };
    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, []);

  const triggerSnowBurst = () => {
    burstSnowFlurry();
    setSnowBurst(true);
    setTimeout(() => setSnowBurst(false), 2800);
  };

  return (
    <div className="winter-night-backdrop min-h-dvh w-full">
      <div className="winter-sky-stage relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-x-clip shadow-2xl">
        {/* Starry sky + glowing moon (hidden on inner headers with top-right buttons) + snowy village */}
        <TwinklingSkyLayer showVillage={showVillage} showMoon={!title} villageLift={showNav ? NAV_CLEARANCE : 0} />

        {/* Hanging glowing Christmas fairy lights */}
        <ChristmasLightsBar />

        {/* Lightweight snowfall layer */}
        <div
          aria-hidden="true"
          className={`css-snow-layer fixed inset-y-0 left-1/2 z-10 w-full max-w-[430px] -translate-x-1/2 ${
            snowBurst ? 'css-snow-burst' : 'opacity-75'
          }`}
        />

        {/* Optional luminous winter header */}
        {title && floatingControls && (
          <header className="relative z-20 -mx-0 pb-1 pt-0.5">
            {titleSlot ? (
              <>
                <h1 className="sr-only">{title}</h1>
                {titleSlot}
              </>
            ) : (
              <h1 className="truncate px-5 font-journal text-[22px] font-extrabold leading-tight text-white drop-shadow-sm">
                {title}
              </h1>
            )}
            {subtitle && <p className="mt-0.5 px-5 text-xs font-medium text-ice-blue">{subtitle}</p>}
          </header>
        )}

        {floatingControls && (
          <DraggableBubble
            storageKey="xmas-float-snow-v2"
            ariaLabel="点一下下场雪（可拖动）"
            onTap={triggerSnowBurst}
            initial={(vw) => {
              const stageRight = Math.min(vw, Math.floor((vw + 430) / 2));
              return { x: stageRight - 60, y: 86 };
            }}
          >
            ❄️
          </DraggableBubble>
        )}

        {title && !floatingControls && (
          <header className="relative z-20 flex items-center justify-between px-5 pb-2 pt-1">
            <div className="min-w-0 flex-1 pr-2">
              {titleSlot ? (
                <>
                  <h1 className="sr-only">{title}</h1>
                  {titleSlot}
                </>
              ) : (
                <h1 className="truncate font-journal text-[22px] font-extrabold leading-tight text-white drop-shadow-sm">
                  {title}
                </h1>
              )}
              {subtitle && <p className="mt-0.5 text-xs font-medium text-ice-blue">{subtitle}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.88, rotate: 20 }}
                onClick={triggerSnowBurst}
                title="点一下下场雪"
                aria-label="触发飘雪彩蛋"
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/50 bg-white/20 text-base text-white backdrop-blur-md shadow-jelly-sm"
              >
                ❄️
              </motion.button>
              {rightSlot}
            </div>
          </header>
        )}

        {/* Main Content */}
        <main
          className={`relative z-20 flex-1 px-4 pt-2 ${
            showNav ? 'pb-28' : 'pb-10'
          }`}
        >
          {children}
        </main>

        {/* Floating Frosted Capsule Bottom Nav */}
        {showNav && (
          <BottomNav
            isAdmin={isAdmin}
            unreadNotesCount={unreadNotesCount}
            recipientReady={recipientReady}
          />
        )}
      </div>
    </div>
  );
}

function BottomNav({
  isAdmin,
  unreadNotesCount,
  recipientReady,
}: {
  isAdmin: boolean;
  unreadNotesCount: number;
  recipientReady: boolean;
}) {
  const pathname = usePathname();

  const tabs = [
    {
      href: '/',
      label: '信封桌面',
      icon: '🏠',
      badge: unreadNotesCount > 0 ? String(unreadNotesCount) : null,
    },
    {
      href: '/wishlist',
      label: '许愿卡',
      icon: '✉️',
      badge: null,
    },
    {
      href: '/recipient',
      label: '神秘来信',
      icon: '🎁',
      badge: recipientReady ? '!' : null,
    },
  ];

  if (isAdmin) {
    tabs.push({
      href: '/admin',
      label: '邮局长',
      icon: '🎅',
      badge: null,
    });
  }

  return (
    <nav
      aria-label="主导航"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 px-3 pt-1"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div
        className={`grid gap-1 rounded-[24px] border-2 border-white/90 bg-white/95 p-1.5 shadow-envelope backdrop-blur-md ${
          isAdmin ? 'grid-cols-4' : 'grid-cols-3'
        }`}
      >
        {tabs.map((tab) => {
          const active =
            tab.href === '/'
              ? pathname === '/' || pathname === '/notes' || pathname === '/settings'
              : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-2xl px-1 py-1 text-xs font-bold transition-colors ${
                active ? 'text-white' : 'text-ink-soft hover:text-ink-navy'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="active-nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-santa-red shadow-wax-red"
                />
              )}
              <span className="relative z-10 text-base leading-none">{tab.icon}</span>
              <span className="relative z-10 mt-1 leading-none">{tab.label}</span>
              {tab.badge && (
                <span className="absolute right-2.5 top-1 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-star-gold px-1 text-[10px] font-extrabold text-ink-navy shadow-sm">
                  {tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
