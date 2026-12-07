'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { PeekingReindeer } from '@/components/winter/SantaVillageScene';
import { WaxSealEmblem, WinterStampSticker } from '@/components/scrapbook/Stickers';
import { burstEnvelopeCelebration } from '@/lib/confetti';

export function EnvelopeReveal({
  recipientCodename,
  onRevealed,
}: {
  recipientCodename: string;
  onRevealed: () => Promise<void> | void;
}) {
  const [stage, setStage] = useState<'sealed' | 'opening' | 'opened'>('sealed');

  const handleOpen = async () => {
    if (stage !== 'sealed') return;
    setStage('opening');
    burstEnvelopeCelebration(0.54);
    setTimeout(async () => {
      setStage('opened');
      await onRevealed();
    }, 1050);
  };

  const isOpen = stage !== 'sealed';

  return (
    <div className="flex flex-col items-center py-3">
      <div className="mb-3 text-center">
        <span className="inline-block rounded-full bg-star-gold px-3 py-1 text-[11px] font-extrabold text-ink-navy shadow-jelly-sm">
          ✨ 北极急件 · 神秘收礼人已送达
        </span>
        <h2 className="mt-2 font-journal text-xl font-extrabold text-white drop-shadow-sm">
          一封盖着圣诞邮戳的密信
        </h2>
        <p className="mt-1 text-xs font-medium text-ice-blue">
          确认周围没有偷看的小伙伴，轻点封口模拟拆信~
        </p>
      </div>

      {/* Interactive 3D Bright Red Christmas Envelope */}
      <div className="relative mt-11 w-full max-w-[346px] perspective-1200">
        {/* Cute Peeking Reindeer sitting on top edge */}
        <div className="pointer-events-auto absolute -top-[52px] left-5 z-30">
          <PeekingReindeer messageOverride={isOpen ? '拆开啦！快看是谁 ✨' : undefined} />
        </div>

        <motion.div
          animate={stage === 'sealed' ? { y: [0, -3, 0] } : { y: 0 }}
          transition={stage === 'sealed' ? { duration: 3.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
          className="relative h-[280px] w-full rounded-2xl border-[1.5px] border-[#FF8C95]/70 bg-santa-red shadow-envelope-3d"
        >
          {/* Peppermint candy-cane inner liner revealed cleanly when open */}
          <div
            className={`peppermint-liner absolute inset-2 rounded-[10px] transition-opacity duration-300 ${
              isOpen ? 'opacity-95' : 'opacity-0'
            }`}
          />

          {/* Crisp Snow-White Secret Postcard rising out of envelope */}
          <motion.div
            initial={false}
            animate={
              isOpen
                ? { y: -44, opacity: 1, scale: 1 }
                : { y: 36, opacity: 0, scale: 0.94 }
            }
            transition={{ type: 'spring', stiffness: 210, damping: 20, delay: isOpen ? 0.2 : 0 }}
            className="absolute inset-x-4 top-6 z-20 rounded-2xl border-2 border-snow-mist bg-card-snow p-4 text-center shadow-jelly"
          >
            <p className="font-festive text-[10px] font-extrabold tracking-[0.22em] text-santa-red">
              SECRET RECIPIENT
            </p>
            <p className="mt-1 font-journal text-2xl font-extrabold text-holly-green">
              {recipientCodename}
            </p>
            <p className="mt-1 text-xs font-medium text-ink-soft">
              正在抽出 TA 的专属圣诞手账档案...
            </p>
          </motion.div>

          {/* Envelope Front Pocket Folds */}
          <svg
            viewBox="0 0 346 256"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full rounded-[14px]"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polygon points="0,0 144,132 0,256" fill="#D32B38" />
            <polygon points="346,0 202,132 346,256" fill="#C2212F" />
            <polygon points="0,256 173,118 346,256" fill="#DE3442" />
            <path d="M0 256 L173 118 L346 256" fill="none" stroke="#A51C2A" strokeWidth="1.5" opacity="0.6" />
          </svg>

          {/* Scheme 1 Flowing Curved Golden Satin Ribbon & Notched Tails */}
          <motion.svg
            viewBox="0 0 346 256"
            aria-hidden="true"
            animate={isOpen ? { opacity: 0, scale: 1.12 } : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          >
            <defs>
              <linearGradient id="ribbonGoldReveal" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#E6A119" />
                <stop offset="28%" stopColor="#FFD859" />
                <stop offset="50%" stopColor="#F5B324" />
                <stop offset="76%" stopColor="#FFD859" />
                <stop offset="100%" stopColor="#E6A119" />
              </linearGradient>
            </defs>
            {/* Flowing horizontal ribbon */}
            <path
              d="M-4 114 Q86 130 173 122 Q260 114 350 128 L350 144 Q260 130 173 138 Q86 146 -4 130 Z"
              fill="url(#ribbonGoldReveal)"
            />
            {/* Hanging notched swallow-tail ribbon tail */}
            <path
              d="M161 132 L182 134 L162 216 L151 201 L137 210 Z"
              fill="#F5B324"
            />
          </motion.svg>

          {/* 3D Animated Top Envelope Flap */}
          <motion.div
            initial={false}
            animate={{ rotateX: isOpen ? -172 : 0 }}
            transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'top center', zIndex: isOpen ? 10 : 25 }}
            className="pointer-events-none absolute inset-x-0 top-0 preserve-3d"
          >
            <svg viewBox="0 0 346 138" className="h-[138px] w-full drop-shadow-[0_5px_4px_rgba(142,22,34,0.35)]" preserveAspectRatio="none">
              <defs>
                <linearGradient id="flapSheenReveal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF6A76" />
                  <stop offset="100%" stopColor="#EE4653" />
                </linearGradient>
              </defs>
              <polygon points="1,0 345,0 173,132" fill="url(#flapSheenReveal)" stroke="#FFE7D1" strokeOpacity="0.6" strokeWidth="1.6" />
            </svg>
          </motion.div>

          {/* Winter stamp on lower-right, clear of the closed flap */}
          <WinterStampSticker className="pointer-events-none absolute right-3 top-[154px] z-20 h-[52px] w-[52px] rotate-[8deg] drop-shadow-md" />

          {/* Cream address tag below seal */}
          <div className="pointer-events-none absolute bottom-3.5 left-1/2 z-20 w-[64%] -translate-x-1/2 rounded-xl bg-card-cream px-3 py-1.5 text-center shadow-tag-3d">
            <p className="font-festive text-[11px] font-bold tracking-widest text-santa-red">TO · 神秘收礼人</p>
            <p className="font-journal text-sm font-bold text-ink-navy">
              {stage === 'sealed' ? '🔒 圣诞密信已封印' : recipientCodename}
            </p>
          </div>

          {/* Pure Positioning Wrapper -> Keeps Breathing Seal Dead-Center! */}
          <div className="absolute left-1/2 top-[128px] z-30 -translate-x-1/2 -translate-y-1/2">
            <motion.button
              type="button"
              onClick={handleOpen}
              disabled={stage !== 'sealed'}
              aria-label="轻点中央圣诞封口拆开密信"
              animate={isOpen ? { scale: 1.35, opacity: 0 } : { scale: 1, opacity: 1 }}
              whileTap={stage === 'sealed' ? { scale: 0.9 } : undefined}
              className={`block rounded-full focus:outline-none ${
                stage === 'sealed' ? 'wax-seal-breathe cursor-pointer' : 'pointer-events-none'
              }`}
            >
              <WaxSealEmblem variant="gold" className="h-[78px] w-[78px]" />
            </motion.button>
          </div>
        </motion.div>

        <p className="mt-6 text-center text-xs font-bold text-white/85">
          {stage === 'sealed' ? '轻点金色火漆，拆开密信' : '✨ 丝带已解开，正在抽出神秘手账...'}
        </p>
      </div>
    </div>
  );
}
