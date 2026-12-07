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
      <div className="flex min-h-[86dvh] flex-col justify-between pb-4 pt-1">
        {/* Top Living Sky Stage: Free-roaming Santa & Reindeer Sleigh */}
        <div>
          <FlyingSantaSleigh />

          <div className="-mt-1 text-center">
            <span className="font-festive inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-white/15 px-3.5 py-0.5 text-[13px] font-normal tracking-[0.14em] text-star-gold backdrop-blur-sm">
              ✨ NORTH POLE · 2026
            </span>
            <h1 className="mt-1.5 font-handwriting text-[40px] font-normal leading-tight text-white drop-shadow-[0_3px_10px_rgba(11,29,64,0.45)]">
              圣诞秘密邮局
            </h1>
            <p className="mt-1 font-journal text-[13px] font-normal text-ice-blue">
              {envelopeOpen
                ? '输入微信收到的邮票账号，抽出你的专属手账'
                : '点一点空中的圣诞老人和小驯鹿，再点击信封拆封吧！'}
            </p>
          </div>
        </div>

        {/* Center Hero: Giant 3D Interactive Christmas Envelope -> Slides Out Login Hand-Account Card */}
        <div className="relative mx-auto my-6 w-full max-w-[358px] perspective-1200">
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
                animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
                exit={{ opacity: 0, scale: 1.04, y: -12 }}
                transition={{
                  opacity: { duration: 0.35 },
                  scale: { duration: 0.35 },
                  y: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="relative h-[288px] w-full overflow-hidden rounded-[30px] border-[3px] border-white/95 bg-santa-red shadow-envelope"
              >
                {/* Clean Two-Tone Red Envelope Folds (zero leaked seam stripes) */}
                <svg
                  viewBox="0 0 358 288"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <polygon points="0,0 160,144 0,288" fill="#D92E3B" />
                  <polygon points="358,0 198,144 358,288" fill="#CC2734" />
                  <polygon points="0,288 179,134 358,288" fill="#E63946" />
                  <path d="M0 288 L179 134 L358 288" fill="none" stroke="#C02432" strokeWidth="2" opacity="0.55" />
                  {/* Top triangular flap */}
                  <polygon points="0,0 358,0 179,144" fill="#F04754" />
                  <path d="M0 0 L179 144 L358 0" fill="none" stroke="#FFCA3A" strokeWidth="2.4" opacity="0.85" />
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

                {/* Crisp White-Rimmed Scheme 1 Winter Stamp on top-right */}
                <WinterStampSticker className="pointer-events-none absolute right-3.5 top-3.5 h-14 w-14 rotate-6 drop-shadow-md" />

                {/* Front invitation tag positioned cleanly below the seal */}
                <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 w-[78%] -translate-x-1/2 rounded-2xl border-2 border-star-gold/85 bg-white/95 px-4 py-2 text-center shadow-jelly-sm">
                  <p className="font-festive text-[11px] font-bold tracking-[0.18em] text-santa-red">
                    TO · 圣诞秘密好友
                  </p>
                  <p className="mt-0.5 font-journal text-[14px] font-bold text-ink-navy">
                    点击中央火漆 · 拆开我的手账信封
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
                className="relative pt-7"
              >
                {/* Open red envelope back pocket with peppermint liner */}
                <div className="relative rounded-[30px] border-[3px] border-white/95 bg-santa-red p-2.5 pb-4 shadow-envelope">
                  {/* Flipped-open 3D top flap peeking behind */}
                  <div className="peppermint-liner mx-auto -mt-6 mb-2 h-6 w-[86%] rounded-t-2xl border-2 border-white/90 shadow-sm" />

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
