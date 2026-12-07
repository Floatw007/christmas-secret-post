'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LoadingEnvelope,
  MobileShell,
  StampCard,
} from '@/components/scrapbook/ScrapbookPrimitives';
import {
  GiftBoxSticker,
  GingerbreadSticker,
  PostmarkStamp,
  SnowglobeSticker,
  WinterStampSticker,
} from '@/components/scrapbook/Stickers';
import { burstSnowFlurry } from '@/lib/confetti';
import type { MeResponse } from '@/lib/client-types';

function computeDaysUntil(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - startOfToday.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export default function HomePage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [globeShake, setGlobeShake] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/me')
      .then(async (res) => {
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as MeResponse;
        if (active) setMe(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleShakeSnowglobe = () => {
    setGlobeShake((c) => c + 1);
    burstSnowFlurry();
  };

  if (loading || !me) {
    return (
      <MobileShell title="圣诞秘密邮局" showNav={false}>
        <LoadingEnvelope />
      </MobileShell>
    );
  }

  const daysLeft = computeDaysUntil(me.partySettings.partyDate);
  const recipientReady = me.recipientStatus === 'ready';

  const recipientLabel =
    me.recipientStatus === 'ready'
      ? me.user.hasOpenedLetter
        ? '已启封 · 随时查看档案或寄纸条'
        : '✨ 密信已送达！点我拆开封口'
      : me.recipientStatus === 'pending_review'
        ? '对方已写完，邮局长正在盖章把关'
        : me.recipientStatus === 'waiting_questionnaire'
          ? '你的神秘收礼人还在写许愿卡~'
          : '等待邮局长分配神秘收礼对象';

  const steps = [
    {
      num: '1',
      title: '写下 10 题圣诞许愿手账卡',
      done: me.questionnaire.submitted,
      href: '/wishlist',
    },
    {
      num: '2',
      title: '邮局长审核匿名档案并派发密信',
      done: recipientReady,
      href: '/recipient',
    },
    {
      num: '3',
      title: '拆开 3D 圣诞密信查看收礼人档案',
      done: me.user.hasOpenedLetter,
      href: '/recipient',
    },
    {
      num: '4',
      title: `备好礼物贴代号签 · ${me.partySettings.partyDate} 交换`,
      done: false,
      href: '/recipient',
    },
  ];

  return (
    <MobileShell
      title={me.partySettings.partyTitle}
      subtitle={`参考预算：${me.partySettings.budgetHint}`}
      isAdmin={me.user.role === 'admin'}
      unreadNotesCount={me.unreadReceivedNotesCount}
      recipientReady={recipientReady && !me.user.hasOpenedLetter}
      rightSlot={
        <Link
          href="/settings"
          aria-label="个人账户设置"
          className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/50 bg-white/20 text-base text-white backdrop-blur-md shadow-jelly-sm"
        >
          ⚙️
        </Link>
      }
    >
      <div className="space-y-4">
        {/* Hero Identity & Interactive Snowglobe Countdown Card */}
        <StampCard tape="gold" tapeAlign="right" className="overflow-hidden">
          <PostmarkStamp
            dateLabel={me.partySettings.partyDate.replaceAll('-', '.')}
            className="pointer-events-none absolute -right-2 -top-2 h-20 w-20 rotate-12 opacity-40"
          />
          <div className="flex items-center gap-3.5">
            <motion.button
              type="button"
              key={globeShake}
              onClick={handleShakeSnowglobe}
              aria-label="点击摇晃圣诞雪球"
              animate={globeShake > 0 ? { rotate: [0, -14, 14, -8, 6, 0], scale: [1, 1.1, 1] } : undefined}
              transition={{ duration: 0.55 }}
              whileTap={{ scale: 0.9 }}
              className="shrink-0 cursor-pointer focus:outline-none"
              title="点我摇雪球下雪！"
            >
              <SnowglobeSticker className="h-[68px] w-[68px] drop-shadow-sm" />
            </motion.button>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-holly-soft px-2.5 py-0.5 text-[11px] font-extrabold text-holly-deep">
                🎄 我的圣诞代号
              </span>
              <h2 className="mt-1 truncate font-handwriting text-[30px] font-normal leading-tight text-ink-navy">
                {me.user.codename}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-ink-soft">
                账号：{me.user.username}
                {me.user.role === 'admin' ? ' · 邮局长' : ''} · 点雪球可下雪 ❄️
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl bg-gradient-to-r from-night-sky to-night-light px-4 py-3 text-white shadow-jelly-sm">
            <div>
              <p className="text-xs font-bold text-star-gold">距圣诞线下交换礼物</p>
              <p className="text-[11px] font-medium text-ice-blue">
                {me.partySettings.partyDate} · 线下贴代号签分发
              </p>
            </div>
            <div className="flex items-baseline gap-1 rounded-xl bg-white/15 px-3 py-1 backdrop-blur-sm">
              <span className="font-festive text-2xl font-extrabold text-star-gold">{daysLeft}</span>
              <span className="text-xs font-bold text-white">天</span>
            </div>
          </div>
        </StampCard>

        {/* Open Christmas Envelope Desktop: 3 Extractable Theme Postcards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-journal text-sm font-extrabold text-white drop-shadow-sm">
              📮 从我的圣诞信封里抽出明信片
            </h3>
            <span className="text-[11px] font-semibold text-ice-blue">轻点卡片展开</span>
          </div>

          {/* Postcard 1: My Wishlist Card */}
          <Link href="/wishlist" className="block">
            <motion.div
              whileTap={{ scale: 0.98 }}
              className="relative overflow-hidden rounded-3xl border-2 border-white bg-card-snow p-4 shadow-jelly"
            >
              <div className="absolute inset-y-0 left-0 w-2 bg-holly-green" />
              <div className="flex items-center justify-between gap-3 pl-2">
                <div className="flex items-center gap-3">
                  <WinterStampSticker className="h-14 w-14 shrink-0 drop-shadow-sm" />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="font-journal text-base font-extrabold text-ink-navy">
                        我的圣诞许愿卡
                      </h4>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          me.questionnaire.submitted
                            ? 'bg-holly-soft text-holly-deep'
                            : 'bg-star-gold-soft text-ink-navy'
                        }`}
                      >
                        {me.questionnaire.submitted
                          ? `已投递 · 余 ${me.questionnaire.remainingEdits} 次`
                          : '待填写'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-ink-soft">
                      10 道有趣小题，AI 为你生成匿名送礼档案
                    </p>
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-snow-hill text-base font-bold text-holly-green">
                  ›
                </span>
              </div>
            </motion.div>
          </Link>

          {/* Postcard 2: Secret Recipient Envelope */}
          <Link href="/recipient" className="block">
            <motion.div
              whileTap={{ scale: 0.98 }}
              className={`relative overflow-hidden rounded-3xl border-2 border-white bg-card-snow p-4 shadow-jelly ${
                recipientReady && !me.user.hasOpenedLetter ? 'ring-4 ring-star-gold/75' : ''
              }`}
            >
              <div className="absolute inset-y-0 left-0 w-2 bg-santa-red" />
              <div className="flex items-center justify-between gap-3 pl-2">
                <div className="flex items-center gap-3">
                  <GiftBoxSticker className="h-14 w-14 shrink-0 drop-shadow-sm" />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="font-journal text-base font-extrabold text-ink-navy">
                        神秘收礼人密信
                      </h4>
                      {recipientReady && !me.user.hasOpenedLetter && (
                        <span className="rounded-full bg-santa-red px-2 py-0.5 text-[10px] font-extrabold text-white">
                          待拆封!
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-ink-soft">{recipientLabel}</p>
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-santa-red-soft text-base font-bold text-santa-red">
                  ›
                </span>
              </div>
            </motion.div>
          </Link>

          {/* Postcard 3: Secret Notes Inbox */}
          <Link href="/notes" className="block">
            <motion.div
              whileTap={{ scale: 0.98 }}
              className={`relative overflow-hidden rounded-3xl border-2 border-white bg-card-snow p-4 shadow-jelly ${
                me.unreadReceivedNotesCount > 0 ? 'ring-4 ring-berry-coral/60' : ''
              }`}
            >
              <div className="absolute inset-y-0 left-0 w-2 bg-star-gold" />
              <div className="flex items-center justify-between gap-3 pl-2">
                <div className="flex items-center gap-3">
                  <GingerbreadSticker className="h-14 w-14 shrink-0" />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="font-journal text-base font-extrabold text-ink-navy">
                        圣诞老人的小纸条
                      </h4>
                      {me.unreadReceivedNotesCount > 0 && (
                        <span className="rounded-full bg-berry-coral px-2 py-0.5 text-[10px] font-extrabold text-white">
                          {me.unreadReceivedNotesCount} 条待回复
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-ink-soft">
                      {me.unreadReceivedNotesCount > 0
                        ? '你的神秘送礼人悄悄发来一条追问，快匿名回复~'
                        : '查看并回复来自神秘圣诞老人的匿名提问'}
                    </p>
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-star-gold-soft text-base font-bold text-star-gold-deep">
                  ›
                </span>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* Compact 4-Step Journey Card */}
        <StampCard tape="pine" tapeAlign="center" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-journal text-sm font-extrabold text-ink-navy">
              🎄 圣诞送礼手账进度
            </h3>
            <span className="rounded-full bg-snow-hill px-2.5 py-0.5 text-[10px] font-bold text-ink-soft">
              双向匿名 · 永不揭晓
            </span>
          </div>

          <div className="space-y-2">
            {steps.map((step) => (
              <Link
                key={step.num}
                href={step.href}
                className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-xs font-bold transition-colors ${
                  step.done
                    ? 'border-holly-green/30 bg-holly-soft/70 text-holly-deep'
                    : 'border-snow-mist bg-snow-hill/60 text-ink-navy hover:bg-white'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                    step.done ? 'bg-holly-green text-white' : 'bg-white text-ink-soft shadow-sm'
                  }`}
                >
                  {step.done ? '✓' : step.num}
                </span>
                <span className="flex-1">{step.title}</span>
              </Link>
            ))}
          </div>
        </StampCard>
      </div>
    </MobileShell>
  );
}
