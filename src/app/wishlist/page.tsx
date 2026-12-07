'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LoadingEnvelope,
  MobileShell,
  StampCard,
  WaxSealButton,
} from '@/components/scrapbook/ScrapbookPrimitives';
import { MiniSleighSticker } from '@/components/scrapbook/Stickers';
import {
  AESTHETIC_STYLE_OPTIONS,
  DAILY_SCENES_OPTIONS,
  GIFT_VIBE_OPTIONS,
  SCENT_FOOD_PREF_OPTIONS,
  SIZE_AVOID_OPTIONS,
  type QuestionnaireAnswers,
} from '@/lib/ai/questionnaire';
import { burstEnvelopeCelebration } from '@/lib/confetti';
import type { MeResponse, WishlistResponse } from '@/lib/client-types';

const DEFAULT_FORM: QuestionnaireAnswers = {
  gift_vibe: [],
  daily_scenes: [],
  aesthetic_style: '暖系复古可爱',
  scent_food_pref: '喜欢香薰与护手霜',
  size_avoid_tags: [],
  absolute_taboos: '',
  recent_wishlist_hint: '',
  vibe_keywords: '',
};

const TOTAL_STEPS = 8;

const STEP_META = [
  { title: '最偏爱哪类圣诞礼物感觉？', badge: '多选 1~3 项', emoji: '🎁' },
  { title: '最近最常出现的生活场景？', badge: '多选 1~3 项', emoji: '☕' },
  { title: '更戳你的审美画风是？', badge: '单选', emoji: '🎨' },
  { title: '关于香氛和入口小食？', badge: '单选', emoji: '🍪' },
  { title: '想提前避开的礼物形态？', badge: '可选 0~3 项', emoji: '🛡️' },
  { title: '绝对雷区 / 千万别送', badge: '必填手写', emoji: '🚫' },
  { title: '最近的小烦恼，或想拥有的小确幸', badge: '必填手写', emoji: '✨' },
  { title: '用 3 个关键词形容最近的自己', badge: '最后一题', emoji: '❄️' },
] as const;

export default function WishlistPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [meta, setMeta] = useState<WishlistResponse | null>(null);
  const [form, setForm] = useState<QuestionnaireAnswers>(DEFAULT_FORM);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetch('/api/me'), fetch('/api/wishlist')])
      .then(async ([meRes, wishRes]) => {
        if (meRes.status === 401 || wishRes.status === 401) {
          router.replace('/login');
          return;
        }
        if (meRes.ok && wishRes.ok) {
          const meData = (await meRes.json()) as MeResponse;
          const wishData = (await wishRes.json()) as WishlistResponse;
          if (!active) return;
          setMe(meData);
          setMeta(wishData);
          if (wishData.answers) setForm(wishData.answers);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const toggleMulti = <T extends string>(
    field: 'gift_vibe' | 'daily_scenes' | 'size_avoid_tags',
    value: T,
    max: number,
  ) => {
    setForm((prev) => {
      const current = prev[field] as T[];
      if (current.includes(value)) {
        return { ...prev, [field]: current.filter((item) => item !== value) };
      }
      if (current.length >= max) return prev;
      return { ...prev, [field]: [...current, value] };
    });
  };

  const goToStep = (nextStep: number) => {
    setError('');
    setDirection(nextStep >= step ? 1 : -1);
    setStep(Math.max(0, Math.min(TOTAL_STEPS - 1, nextStep)));
  };

  const handleNext = () => {
    setError('');
    if (step === 0 && form.gift_vibe.length === 0) {
      setError('请至少选择 1 项你偏爱的礼物感觉~');
      return;
    }
    if (step === 1 && form.daily_scenes.length === 0) {
      setError('请至少选择 1 项日常场景~');
      return;
    }
    if (step === 5 && !form.absolute_taboos.trim()) {
      setError('请写下你的绝对雷区（若无忌口可写“暂无特别雷区”）~');
      return;
    }
    if (step === 6 && !form.recent_wishlist_hint.trim()) {
      setError('请写一点最近的小确幸或生活线索，方便 AI 生成灵感~');
      return;
    }
    goToStep(step + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (form.gift_vibe.length === 0) {
      goToStep(0);
      setError('第 1 题请至少选择 1 项礼物感觉~');
      return;
    }
    if (form.daily_scenes.length === 0) {
      goToStep(1);
      setError('第 2 题请至少选择 1 项生活场景~');
      return;
    }
    if (!form.absolute_taboos.trim()) {
      goToStep(5);
      setError('第 6 题绝对雷区为必填项~');
      return;
    }
    if (!form.recent_wishlist_hint.trim()) {
      goToStep(6);
      setError('第 7 题小确幸线索为必填项~');
      return;
    }
    if (!form.vibe_keywords.trim()) {
      setError('第 8 题关键词为必填项~');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/wishlist', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as {
        error?: string;
        editCount?: number;
        remainingEdits?: number;
      };
      if (!res.ok) {
        setError(data.error || '提交失败，请检查每一题是否已按要求填写。');
        return;
      }
      setMeta((prev) =>
        prev
          ? {
              ...prev,
              submitted: true,
              answers: form,
              editCount: data.editCount ?? prev.editCount + 1,
              remainingEdits: data.remainingEdits ?? Math.max(0, prev.remainingEdits - 1),
              profileStatus: 'pending_review',
            }
          : prev,
      );
      burstEnvelopeCelebration(0.5);
      setSuccessMsg('🎉 许愿卡已寄往北极！AI 已为你生成匿名档案，正等待邮局长盖章派发~');
    } catch {
      setError('网络请求失败，请稍后重试（不会消耗你的修改次数）。');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !meta || !me) {
    return (
      <MobileShell title="我的圣诞许愿卡" showNav={false}>
        <LoadingEnvelope />
      </MobileShell>
    );
  }

  const readOnly = meta.questionnaireLocked || meta.remainingEdits <= 0;
  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;
  const currentMeta = STEP_META[step];

  return (
    <MobileShell
      title="我的圣诞许愿卡"
      subtitle={`参考预算：${meta.partySettings.budgetHint}`}
      isAdmin={me.user.role === 'admin'}
      unreadNotesCount={me.unreadReceivedNotesCount}
      recipientReady={me.recipientStatus === 'ready' && !me.user.hasOpenedLetter}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Sleigh Progress Track Card */}
        <StampCard className="py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-journal text-sm font-extrabold text-ink-navy">
                第 {step + 1} / {TOTAL_STEPS} 张许愿卡
              </p>
              <p className="text-[11px] font-medium text-ink-soft">
                AI 会帮你抹去口癖，只给送礼人看匿名档案
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${
                readOnly ? 'bg-santa-red-soft text-santa-red' : 'bg-holly-soft text-holly-deep'
              }`}
            >
              {meta.questionnaireLocked ? '已锁定' : `余 ${meta.remainingEdits}/3 次`}
            </span>
          </div>

          {/* Animated Mini Sleigh Progress Track */}
          <div className="relative mt-5 mb-2">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-snow-hill">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-holly-green via-star-gold to-santa-red"
                animate={{ width: `${progressPct}%` }}
                transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              />
            </div>
            <motion.div
              className="pointer-events-none absolute -top-5 -translate-x-1/2"
              animate={{ left: `${Math.min(95, Math.max(7, progressPct))}%` }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            >
              <MiniSleighSticker className="h-7 w-9 drop-shadow-sm" />
            </motion.div>
          </div>

          {/* Quick Jump Step Dots */}
          <div className="mt-3 grid grid-cols-8 gap-1">
            {Array.from({ length: TOTAL_STEPS }, (_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToStep(idx)}
                className={`h-7 rounded-xl text-[11px] font-extrabold transition-all ${
                  idx === step
                    ? 'bg-santa-red text-white shadow-sm'
                    : idx < step
                      ? 'bg-holly-soft text-holly-deep'
                      : 'bg-snow-hill text-ink-soft'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          {meta.profileStatus === 'published' && (
            <p className="mt-2.5 rounded-xl bg-holly-soft px-3 py-1.5 text-[11px] font-bold text-holly-deep">
              ✅ 邮局长已派发你的匿名档案；若更新重交，将重新进入把关队列。
            </p>
          )}
        </StampCard>

        {/* Animated Slide Question Postcard */}
        <div className="overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 48 : -48 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -48 : 48 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <StampCard tape={step % 2 === 0 ? 'plaid' : 'pine'} tapeAlign="left" className="min-h-[270px] space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-full bg-star-gold-soft px-2.5 py-0.5 text-[11px] font-extrabold text-ink-navy">
                      Q{step + 1} · {currentMeta.badge}
                    </span>
                    <h2 className="mt-1.5 font-journal text-lg font-extrabold text-ink-navy">
                      {currentMeta.title}
                    </h2>
                  </div>
                  <span className="text-2xl">{currentMeta.emoji}</span>
                </div>

                {step === 0 && (
                  <div className="flex flex-wrap gap-2">
                    {GIFT_VIBE_OPTIONS.map((opt) => {
                      const selected = form.gift_vibe.includes(opt);
                      return (
                        <motion.button
                          key={opt}
                          type="button"
                          disabled={readOnly}
                          whileTap={{ scale: 0.93 }}
                          onClick={() => toggleMulti('gift_vibe', opt, 3)}
                          className={`min-h-[42px] rounded-2xl border-2 px-3.5 py-2 text-xs font-bold transition-all ${
                            selected
                              ? 'border-holly-green bg-holly-green text-white shadow-jelly-sm'
                              : 'border-snow-mist bg-snow-hill/60 text-ink-navy'
                          } disabled:opacity-65`}
                        >
                          {selected ? '✓ ' : ''}
                          {opt}
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {step === 1 && (
                  <div className="flex flex-wrap gap-2">
                    {DAILY_SCENES_OPTIONS.map((opt) => {
                      const selected = form.daily_scenes.includes(opt);
                      return (
                        <motion.button
                          key={opt}
                          type="button"
                          disabled={readOnly}
                          whileTap={{ scale: 0.93 }}
                          onClick={() => toggleMulti('daily_scenes', opt, 3)}
                          className={`min-h-[42px] rounded-2xl border-2 px-3.5 py-2 text-xs font-bold transition-all ${
                            selected
                              ? 'border-holly-green bg-holly-green text-white shadow-jelly-sm'
                              : 'border-snow-mist bg-snow-hill/60 text-ink-navy'
                          } disabled:opacity-65`}
                        >
                          {selected ? '✓ ' : ''}
                          {opt}
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {step === 2 && (
                  <div className="flex flex-wrap gap-2">
                    {AESTHETIC_STYLE_OPTIONS.map((opt) => {
                      const selected = form.aesthetic_style === opt;
                      return (
                        <motion.button
                          key={opt}
                          type="button"
                          disabled={readOnly}
                          whileTap={{ scale: 0.93 }}
                          onClick={() => setForm((p) => ({ ...p, aesthetic_style: opt }))}
                          className={`min-h-[42px] rounded-2xl border-2 px-3.5 py-2 text-xs font-bold transition-all ${
                            selected
                              ? 'border-santa-red bg-santa-red text-white shadow-jelly-sm'
                              : 'border-snow-mist bg-snow-hill/60 text-ink-navy'
                          } disabled:opacity-65`}
                        >
                          {selected ? '★ ' : ''}
                          {opt}
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {step === 3 && (
                  <div className="grid grid-cols-1 gap-2">
                    {SCENT_FOOD_PREF_OPTIONS.map((opt) => {
                      const selected = form.scent_food_pref === opt;
                      return (
                        <motion.button
                          key={opt}
                          type="button"
                          disabled={readOnly}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setForm((p) => ({ ...p, scent_food_pref: opt }))}
                          className={`min-h-[46px] rounded-2xl border-2 px-4 py-2.5 text-left text-xs font-bold transition-all ${
                            selected
                              ? 'border-star-gold bg-star-gold-soft text-ink-navy shadow-jelly-sm'
                              : 'border-snow-mist bg-snow-hill/60 text-ink-navy'
                          } disabled:opacity-65`}
                        >
                          {selected ? '🎄 ' : '○ '}
                          {opt}
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {step === 4 && (
                  <div className="flex flex-wrap gap-2">
                    {SIZE_AVOID_OPTIONS.map((opt) => {
                      const selected = form.size_avoid_tags.includes(opt);
                      return (
                        <motion.button
                          key={opt}
                          type="button"
                          disabled={readOnly}
                          whileTap={{ scale: 0.93 }}
                          onClick={() => toggleMulti('size_avoid_tags', opt, 3)}
                          className={`min-h-[42px] rounded-2xl border-2 px-3.5 py-2 text-xs font-bold transition-all ${
                            selected
                              ? 'border-berry-coral bg-santa-red-soft text-santa-red'
                              : 'border-snow-mist bg-snow-hill/60 text-ink-navy'
                          } disabled:opacity-65`}
                        >
                          {selected ? '✕ ' : ''}
                          {opt}
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {step === 5 && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-santa-red">
                      <span>切勿写自己真实姓名哦</span>
                      <span>{form.absolute_taboos.length}/120</span>
                    </div>
                    <textarea
                      id="q6"
                      rows={4}
                      maxLength={120}
                      disabled={readOnly}
                      value={form.absolute_taboos}
                      onChange={(e) => setForm((p) => ({ ...p, absolute_taboos: e.target.value }))}
                      placeholder="如过敏源、忌口、已经太多或绝不想要的东西..."
                      className="journal-lined w-full rounded-2xl border-2 border-berry-coral/40 px-3.5 py-2 text-base text-ink-navy placeholder:text-sm placeholder:text-ink-soft/60 focus:border-santa-red focus:outline-none disabled:opacity-70"
                    />
                  </div>
                )}

                {step === 6 && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-ink-soft">
                      <span>给送礼人一点可爱的小线索</span>
                      <span>{form.recent_wishlist_hint.length}/180</span>
                    </div>
                    <textarea
                      id="q7"
                      rows={5}
                      maxLength={180}
                      disabled={readOnly}
                      value={form.recent_wishlist_hint}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, recent_wishlist_hint: e.target.value }))
                      }
                      placeholder="比如冬天工位手冷、最近迷上手冲咖啡、想给书桌添点暖光氛围..."
                      className="journal-lined w-full rounded-2xl border-2 border-snow-mist px-3.5 py-2 text-base text-ink-navy placeholder:text-sm placeholder:text-ink-soft/60 focus:border-holly-green focus:outline-none disabled:opacity-70"
                    />
                  </div>
                )}

                {step === 7 && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-ink-soft">
                      <span>让 AI 捕捉你的圣诞人设气质</span>
                      <span>{form.vibe_keywords.length}/100</span>
                    </div>
                    <textarea
                      id="q8"
                      rows={3}
                      maxLength={100}
                      disabled={readOnly}
                      value={form.vibe_keywords}
                      onChange={(e) => setForm((p) => ({ ...p, vibe_keywords: e.target.value }))}
                      placeholder="例如：慢热、咖啡续命、期待一场大雪"
                      className="journal-lined w-full rounded-2xl border-2 border-snow-mist px-3.5 py-2 text-base text-ink-navy placeholder:text-sm placeholder:text-ink-soft/60 focus:border-holly-green focus:outline-none disabled:opacity-70"
                    />
                  </div>
                )}
              </StampCard>
            </motion.div>
          </AnimatePresence>
        </div>

        {error && (
          <div className="rounded-2xl border-2 border-berry-coral/40 bg-santa-red-soft px-4 py-3 text-xs font-bold text-santa-red shadow-sm">
            ⚠️ {error}
          </div>
        )}

        {successMsg && (
          <div className="rounded-2xl border-2 border-holly-green/40 bg-holly-soft px-4 py-3 text-xs font-bold text-holly-deep shadow-sm">
            {successMsg}
          </div>
        )}

        {/* Wizard Controls */}
        <div className="flex items-center gap-2.5">
          {step > 0 && (
            <button
              type="button"
              onClick={() => goToStep(step - 1)}
              className="min-h-[50px] shrink-0 rounded-2xl border-2 border-white/80 bg-white/90 px-4 text-sm font-extrabold text-ink-navy shadow-jelly-sm active:scale-95"
            >
              ‹ 上一题
            </button>
          )}

          {step < TOTAL_STEPS - 1 ? (
            <WaxSealButton type="button" onClick={handleNext} variant="gold">
              下一张许愿卡 ({step + 2}/{TOTAL_STEPS}) ›
            </WaxSealButton>
          ) : !readOnly ? (
            <WaxSealButton type="submit" loading={submitting} variant="red">
              {submitting
                ? '圣诞邮差正在手绘匿名档案...'
                : meta.submitted
                  ? `更新并重新生成档案（余 ${meta.remainingEdits} 次）`
                  : '📮 封口投递我的圣诞许愿卡'}
            </WaxSealButton>
          ) : (
            <div className="flex-1 rounded-2xl bg-white/90 py-3.5 text-center text-xs font-bold text-ink-soft shadow-jelly-sm">
              当前许愿卡已锁定，不可再修改
            </div>
          )}
        </div>
      </form>
    </MobileShell>
  );
}
