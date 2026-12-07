'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { MobileShell, WaxSealButton } from '@/components/scrapbook/ScrapbookPrimitives';
import { WaxSealEmblem, WinterStampSticker } from '@/components/scrapbook/Stickers';
import {
  FlyingSantaSleigh,
  PeekingMiniSanta,
  PeekingReindeer,
} from '@/components/winter/SantaVillageScene';
import { burstEnvelopeCelebration } from '@/lib/confetti';

function ChristmasCountdown() {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const christmas = new Date(now.getFullYear(), 11, 25);
    setDays(Math.round((christmas.getTime() - today.getTime()) / 86_400_000));
  }, []);

  if (days === null) return <div className="h-[42px]" aria-hidden="true" />;

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-dashed border-white/45 bg-night-deep/35 px-4 py-1.5 text-[13px] font-medium text-white/90 backdrop-blur-sm">
      <span aria-hidden="true">🎄</span>
      {days > 0 ? (
        <span>
          距离 12·25 圣诞派对还有
          <span className="mx-1.5 font-handwriting text-[24px] leading-none text-star-gold">{days}</span>
          天
        </span>
      ) : days === 0 ? (
        <span>今天就是圣诞派对，记得带上礼物！</span>
      ) : (
        <span>圣诞快乐！愿这份温暖一直都在</span>
      )}
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/me')
      .then((res) => {
        if (active && res.ok) {
          router.replace('/');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router]);

  const handleOpenEnvelope = () => {
    if (envelopeOpen) return;
    burstEnvelopeCelebration(0.55);
    setEnvelopeOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || '登录失败，请核对用户名和专属口令。');
        return;
      }
      burstEnvelopeCelebration(0.45);
      router.replace('/');
      router.refresh();
    } catch {
      setError('网络似乎有点卡顿，请稍后再试。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileShell showNav={false} showVillage={true}>
      <div className="flex min-h-[calc(100dvh-86px)] flex-col pb-[76px] pt-1">
        {/* Top Living Sky Stage: Free-roaming Santa & Reindeer Sleigh */}
        <div>
          <FlyingSantaSleigh />

          <div className="-mt-1 text-center">
            <span className="font-festive inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-white/15 px-3.5 py-0.5 text-[13px] font-normal tracking-[0.14em] text-star-gold backdrop-blur-sm">
              ✨ NORTH POLE · 2026
            </span>
            <h1 className="mt-2 font-handwriting text-[44px] font-normal leading-tight text-white [text-shadow:0_3px_0_#B81F2D,0_8px_18px_rgba(11,29,64,0.45)]">
              圣诞秘密邮局
            </h1>
            <p className="mt-1.5 font-journal text-[14px] font-normal text-white/85">
              {envelopeOpen
                ? '输入微信收到的邮票账号，抽出你的专属手账'
                : '轻点金色火漆，拆开你的圣诞密信'}
            </p>
          </div>
        </div>

        {/* Center Hero: Giant 3D Interactive Christmas Envelope -> Slides Out Login Hand-Account Card */}
        <div className="flex flex-1 flex-col items-center justify-center py-4">
        <div className="relative mx-auto mt-16 w-full max-w-[358px] perspective-1200">
          {/* Interactive Peeking Reindeer perched cleanly on upper-left rim */}
          <div className="absolute -top-[58px] left-4 z-30">
            <PeekingReindeer />
          </div>

          {/* Interactive Waving Mini Santa perched cleanly on upper-right rim */}
          <div className="absolute -top-[56px] right-4 z-30">
            <PeekingMiniSanta />
          </div>

          <AnimatePresence mode="wait">
            {!envelopeOpen ? (
              <motion.div
                key="sealed-cover"
                initial={{ opacity: 0, scale: 0.92, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: [0, -3, 0] }}
                exit={{ opacity: 0, scale: 1.04, y: -12, transition: { duration: 0.3, ease: 'easeOut' } }}
                transition={{
                  opacity: { duration: 0.35 },
                  scale: { duration: 0.35 },
                  y: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="relative h-[288px] w-full overflow-hidden rounded-2xl border-[1.5px] border-[#FF8C95]/70 bg-santa-red shadow-envelope-3d"
              >
                {/* Paper envelope folds: darker side pockets, lit top flap with cast shadow */}
                <svg
                  viewBox="0 0 358 288"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="flapSheenLogin" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FF6A76" />
                      <stop offset="100%" stopColor="#EE4653" />
                    </linearGradient>
                  </defs>
                  <polygon points="0,0 160,144 0,288" fill="#D32B38" />
                  <polygon points="358,0 198,144 358,288" fill="#C2212F" />
                  <polygon points="0,288 179,130 358,288" fill="#DE3442" />
                  <path d="M0 288 L179 130 L358 288" fill="none" stroke="#A51C2A" strokeWidth="1.5" opacity="0.6" />
                  {/* Flap cast shadow + lit flap */}
                  <polygon points="0,0 358,0 179,153" fill="#8E1622" opacity="0.28" />
                  <polygon points="0,0 358,0 179,144" fill="url(#flapSheenLogin)" />
                  <path d="M0 0 L179 144 L358 0" fill="none" stroke="#FFE7D1" strokeWidth="1.6" opacity="0.6" />
                </svg>

                {/* Scheme 1 Flowing Golden Satin Ribbon & Hanging Ribbon Tail */}
                <svg
                  viewBox="0 0 358 288"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="ribbonGoldLogin" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#E6A119" />
                      <stop offset="28%" stopColor="#FFD859" />
                      <stop offset="50%" stopColor="#F5B324" />
                      <stop offset="76%" stopColor="#FFD859" />
                      <stop offset="100%" stopColor="#E6A119" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M-4 128 Q90 144 179 136 Q268 128 362 142 L362 158 Q268 144 179 152 Q90 160 -4 144 Z"
                    fill="url(#ribbonGoldLogin)"
                  />
                  <path
                    d="M167 146 L189 148 L166 232 L155 217 L141 226 Z"
                    fill="#F5B324"
                  />
                </svg>

                {/* Winter stamp moved to lower-right so it never collides with the peeking Santa */}
                <WinterStampSticker className="pointer-events-none absolute right-3 top-[160px] h-[52px] w-[52px] rotate-[8deg] drop-shadow-md" />

                {/* Cream address tag below the seal */}
                <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 w-[62%] -translate-x-1/2 rounded-xl bg-card-cream px-3 py-2 text-center shadow-tag-3d">
                  <p className="font-festive text-[11px] font-bold tracking-[0.18em] text-santa-red">
                    TO · 圣诞秘密好友
                  </p>
                  <p className="mt-0.5 font-journal text-[14px] font-bold text-ink-navy">
                    轻点火漆 · 拆开密信
                  </p>
                </div>

                {/* Pure Positioning Wrapper -> Keeps Breathing Seal Dead-Center! */}
                <div className="absolute left-1/2 top-[134px] z-20 -translate-x-1/2 -translate-y-1/2">
                  <motion.button
                    type="button"
                    onClick={handleOpenEnvelope}
                    aria-label="点击打开圣诞秘密邮局信封"
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.92 }}
                    className="wax-seal-breathe block cursor-pointer rounded-full focus:outline-none"
                  >
                    <WaxSealEmblem variant="gold" className="h-[82px] w-[82px]" />
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="opened-envelope-login"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.35 }}
                className="relative pt-12"
              >
                {/* Open red envelope back pocket with peppermint liner */}
                <div className="relative rounded-2xl border-[1.5px] border-[#FF8C95]/70 bg-santa-red p-2.5 pb-4 shadow-envelope-3d">
                  {/* Flipped-open triangular flap folded back behind the pocket */}
                  <div className="relative mx-auto -mt-[50px] mb-1 h-[46px] w-[90%]" aria-hidden="true">
                    <div className="absolute inset-0 bg-santa-red [clip-path:polygon(0_100%,50%_0,100%_100%)]" />
                    <div className="peppermint-liner absolute inset-x-[7px] bottom-0 top-[5px] [clip-path:polygon(0_100%,50%_0,100%_100%)]" />
                  </div>

                  {/* Snow-White Login Postcard sliding out */}
                  <motion.div
                    initial={{ y: 54, opacity: 0, scale: 0.95 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 250, damping: 24 }}
                    className="relative rounded-[24px] bg-card-snow p-5 text-ink-navy shadow-jelly"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <span className="inline-block rounded-full bg-holly-soft px-2.5 py-0.5 text-[11px] font-extrabold text-holly-deep">
                          ✉️ 密信已启封
                        </span>
                        <h2 className="mt-1 font-journal text-lg font-extrabold text-ink-navy">
                          邮票账号登录
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEnvelopeOpen(false)}
                        className="rounded-full bg-snow-hill px-3 py-1.5 text-[11px] font-bold text-ink-soft transition-colors hover:bg-snow-mist"
                      >
                        合上信封
                      </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-3.5">
                      <div>
                        <label
                          htmlFor="username"
                          className="mb-1.5 block text-xs font-bold text-ink-navy"
                        >
                          邮票账号（用户名）
                        </label>
                        <input
                          id="username"
                          type="text"
                          autoComplete="username"
                          autoCapitalize="none"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="例如：alice"
                          required
                          className="w-full rounded-2xl border-2 border-snow-mist bg-snow-hill/60 px-4 py-3 text-base font-medium text-ink-navy placeholder:text-ink-soft/60 focus:border-holly-green focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="password"
                          className="mb-1.5 block text-xs font-bold text-ink-navy"
                        >
                          专属口令
                        </label>
                        <input
                          id="password"
                          type="password"
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="例如：snow-4829"
                          required
                          className="w-full rounded-2xl border-2 border-snow-mist bg-snow-hill/60 px-4 py-3 text-base font-medium text-ink-navy placeholder:text-ink-soft/60 focus:border-holly-green focus:bg-white focus:outline-none"
                        />
                      </div>

                      {error && (
                        <div className="rounded-2xl border-2 border-berry-coral/35 bg-santa-red-soft px-3.5 py-2.5 text-xs font-bold text-santa-red">
                          ⚠️ {error}
                        </div>
                      )}

                      <div className="pt-1">
                        <WaxSealButton type="submit" loading={submitting} variant="pine">
                          🎁 推开邮局大门 · 进入手账
                        </WaxSealButton>
                      </div>
                    </form>

                    <p className="mt-4 text-center text-[11px] font-medium text-ink-soft">
                      登录后 30 天免重复输入 · 忘记口令可找邮局长重置
                    </p>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!envelopeOpen && (
          <div className="mt-7">
            <ChristmasCountdown />
          </div>
        )}
        </div>

        {/* Footer reassurance */}
        <div className="text-center">
          <p className="inline-block rounded-full bg-night-deep/45 px-4 py-1.5 text-[11px] font-semibold text-white/90 backdrop-blur-sm">
            🎄 全程双向匿名 · 礼物线下贴圣诞代号签交换
          </p>
        </div>
      </div>
    </MobileShell>
  );
}
