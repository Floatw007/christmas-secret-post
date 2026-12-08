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
  COLOR_PREF_OPTIONS,
  DAILY_SCENES_OPTIONS,
  EXCLUSIVE_OPTIONS,
  GIFT_VIBE_OPTIONS,
  INTEREST_OPTIONS,
  SCENT_FOOD_PREF_OPTIONS,
  SIZE_AVOID_OPTIONS,
  type QuestionnaireAnswers,
} from '@/lib/ai/questionnaire';
import { burstEnvelopeCelebration } from '@/lib/confetti';
import type { MeResponse, WishlistResponse } from '@/lib/client-types';

const DEFAULT_FORM: QuestionnaireAnswers = {
  gift_vibe: [],
  daily_scenes: [],
  interest_tags: [],
  interest_detail: '',
  aesthetic_style: '都可以看缘分',
  color_prefs: [],
  scent_food_pref: [],
  size_avoid_tags: [],
  absolute_taboos: '',
  recent_wishlist_hint: '',
  vibe_keywords: '',
};

type MultiField =
  | 'gift_vibe'
  | 'daily_scenes'
  | 'interest_tags'
  | 'color_prefs'
  | 'scent_food_pref'
  | 'size_avoid_tags';
type TextField = 'absolute_taboos' | 'recent_wishlist_hint' | 'vibe_keywords';
type Tone = 'green' | 'red' | 'gold' | 'coral';

interface StepBase {
  title: string;
  badge: string;
  emoji: string;
}

type StepDef =
  | (StepBase & {
      kind: 'multi';
      field: MultiField;
      options: readonly string[];
      min: number;
      tone: Tone;
      requiredMsg?: string;
    })
  | (StepBase & { kind: 'single'; field: 'aesthetic_style'; options: readonly string[] })
  | (StepBase & {
      kind: 'text';
      field: TextField;
      maxLength: number;
      rows: number;
      placeholder: string;
      chips: readonly string[];
      replaceChip?: string;
      requiredMsg: string;
    });

const STEPS: readonly StepDef[] = [
  {
    kind: 'multi',
    field: 'gift_vibe',
    options: GIFT_VIBE_OPTIONS,
    min: 1,
    tone: 'green',
    title: '最偏爱哪类圣诞礼物感觉？',
    badge: '多选',
    emoji: '🎁',
    requiredMsg: '请至少选择 1 项你偏爱的礼物感觉~',
  },
  {
    kind: 'multi',
    field: 'daily_scenes',
    options: DAILY_SCENES_OPTIONS,
    min: 1,
    tone: 'green',
    title: '最近最常出现的生活场景？',
    badge: '多选',
    emoji: '☕',
    requiredMsg: '请至少选择 1 项日常场景~',
  },
  {
    kind: 'multi',
    field: 'interest_tags',
    options: INTEREST_OPTIONS,
    min: 0,
    tone: 'green',
    title: '你的兴趣小宇宙里有什么？',
    badge: '可多选',
    emoji: '🪐',
  },
  {
    kind: 'single',
    field: 'aesthetic_style',
    options: AESTHETIC_STYLE_OPTIONS,
    title: '更戳你的审美画风是？',
    badge: '单选',
    emoji: '🎨',
  },
  {
    kind: 'multi',
    field: 'color_prefs',
    options: COLOR_PREF_OPTIONS,
    min: 0,
    tone: 'gold',
    title: '偏爱哪些颜色？',
    badge: '可多选',
    emoji: '🖍️',
  },
  {
    kind: 'multi',
    field: 'scent_food_pref',
    options: SCENT_FOOD_PREF_OPTIONS,
    min: 1,
    tone: 'gold',
    title: '关于香氛和入口小食？',
    badge: '多选',
    emoji: '🍪',
    requiredMsg: '请至少选择 1 项香氛或吃喝偏好~',
  },
  {
    kind: 'multi',
    field: 'size_avoid_tags',
    options: SIZE_AVOID_OPTIONS,
    min: 0,
    tone: 'coral',
    title: '想提前避开的礼物形态？',
    badge: '可多选',
    emoji: '🛡️',
  },
  {
    kind: 'text',
    field: 'absolute_taboos',
    maxLength: 120,
    rows: 4,
    placeholder: '如过敏源、忌口、已经太多或绝不想要的东西（勿写真实姓名）...',
    chips: ['坚果过敏', '不吃辣', '别送浓香', '酒精过敏'],
    replaceChip: '暂无特别禁忌',
    title: '绝对雷区 / 千万别送',
    badge: '必填',
    emoji: '🚫',
    requiredMsg: '请写下你的绝对雷区（若无忌口可点“暂无特别禁忌”）~',
  },
  {
    kind: 'text',
    field: 'recent_wishlist_hint',
    maxLength: 180,
    rows: 5,
    placeholder: '比如冬天工位手冷、最近迷上手冲咖啡、想给书桌添点暖光氛围...',
    chips: ['冬天手脚冰凉', '最近睡不太好', '工位太单调', '总忘记喝水'],
    title: '最近的小烦恼，或想拥有的小确幸',
    badge: '必填',
    emoji: '✨',
    requiredMsg: '请写一点最近的小确幸或生活线索，方便 AI 生成灵感~',
  },
  {
    kind: 'text',
    field: 'vibe_keywords',
    maxLength: 100,
    rows: 3,
    placeholder: '例如：慢热、咖啡续命、期待一场大雪',
    chips: ['慢热', '宅', '咖啡续命', '治愈系', '容易满足'],
    title: '用几个关键词形容最近的自己',
    badge: '必填',
    emoji: '❄️',
    requiredMsg: '请用几个关键词形容最近的自己~',
  },
];

const TOTAL_STEPS = STEPS.length;

const COLOR_SWATCHES: Record<string, string> = {
  奶油白米色: 'linear-gradient(135deg,#FFF8E7,#EADBC0)',
  圣诞红: '#E63946',
  森林绿: '#16A36E',
  雾霾蓝: '#8FA9C8',
  黑白灰: 'linear-gradient(135deg,#1B1B1B 0 50%,#D9D9D9 50% 100%)',
  粉紫马卡龙: 'linear-gradient(135deg,#FFC4D6,#C9B6FF)',
  大地棕咖: '#9C6F44',
  明黄暖橙: 'linear-gradient(135deg,#FFD23F,#FF9F43)',
};

const TONE_SELECTED: Record<Tone, string> = {
  green: 'border-holly-green bg-holly-green text-white shadow-jelly-sm',
  red: 'border-santa-red bg-santa-red text-white shadow-jelly-sm',
  gold: 'border-star-gold bg-star-gold-soft text-ink-navy shadow-jelly-sm',
  coral: 'border-berry-coral bg-santa-red-soft text-santa-red',
};

const TONE_MARK: Record<Tone, string> = {
  green: '✓ ',
  red: '★ ',
  gold: '✓ ',
  coral: '✕ ',
};

const CHIP_BASE =
  'min-h-[42px] rounded-2xl border-2 px-3.5 py-2 text-xs font-bold transition-all disabled:opacity-65';
const CHIP_IDLE = 'border-snow-mist bg-snow-hill/60 text-ink-navy';

function validateStep(def: StepDef, form: QuestionnaireAnswers): string | null {
  if (def.kind === 'multi') {
    return form[def.field].length < def.min ? (def.requiredMsg ?? '请完成这一题~') : null;
  }
  if (def.kind === 'text') {
    return form[def.field].trim() ? null : def.requiredMsg;
  }
  return null;
}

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
          if (wishData.answers) setForm({ ...DEFAULT_FORM, ...wishData.answers });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const toggleMulti = (field: MultiField, value: string) => {
    setError('');
    const current = form[field] as string[];
    if (current.includes(value)) {
      setForm((prev) => ({
        ...prev,
        [field]: (prev[field] as string[]).filter((item) => item !== value),
      }) as QuestionnaireAnswers);
      return;
    }
    if (EXCLUSIVE_OPTIONS.includes(value)) {
      setForm((prev) => ({ ...prev, [field]: [value] }) as QuestionnaireAnswers);
      return;
    }
    const base = current.filter((item) => !EXCLUSIVE_OPTIONS.includes(item));
    setForm((prev) => ({ ...prev, [field]: [...base, value] }) as QuestionnaireAnswers);
  };

  const applyChip = (def: Extract<StepDef, { kind: 'text' }>, chip: string) => {
    setError('');
    setForm((prev) => {
      if (chip === def.replaceChip) return { ...prev, [def.field]: chip };
      const current = prev[def.field] === def.replaceChip ? '' : prev[def.field].trim();
      if (current.includes(chip)) return prev;
      const next = current ? `${current}、${chip}` : chip;
      if (next.length > def.maxLength) return prev;
      return { ...prev, [def.field]: next };
    });
  };

  const goToStep = (nextStep: number) => {
    setError('');
    setDirection(nextStep >= step ? 1 : -1);
    setStep(Math.max(0, Math.min(TOTAL_STEPS - 1, nextStep)));
  };

  const handleNext = () => {
    setError('');
    const msg = validateStep(STEPS[step], form);
    if (msg) {
      setError(msg);
      return;
    }
    goToStep(step + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    for (let idx = 0; idx < TOTAL_STEPS; idx += 1) {
      const msg = validateStep(STEPS[idx], form);
      if (msg) {
        goToStep(idx);
        setError(`第 ${idx + 1} 题：${msg}`);
        return;
      }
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
  const current = STEPS[step];

  const renderStepBody = (def: StepDef) => {
    if (def.kind === 'multi') {
      const selectedList = form[def.field] as string[];
      const showInterestDetail =
        def.field === 'interest_tags' &&
        (selectedList.length > 0 || form.interest_detail.trim().length > 0);
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {def.options.map((opt) => {
              const selected = selectedList.includes(opt);
              const swatch = def.field === 'color_prefs' ? COLOR_SWATCHES[opt] : undefined;
              return (
                <motion.button
                  key={opt}
                  type="button"
                  disabled={readOnly}
                  whileTap={{ scale: 0.93 }}
                  onClick={() => toggleMulti(def.field, opt)}
                  className={`${CHIP_BASE} inline-flex items-center gap-1.5 ${
                    selected ? TONE_SELECTED[def.tone] : CHIP_IDLE
                  }`}
                >
                  {swatch && (
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-white shadow-[0_0_0_1px_rgba(27,42,74,0.18)]"
                      style={{ background: swatch }}
                    />
                  )}
                  <span>
                    {selected ? TONE_MARK[def.tone] : ''}
                    {opt}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {showInterestDetail && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="border-t border-dashed border-snow-mist pt-3"
              >
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-ink-soft">
                  <span>补充聊聊这些兴趣（选填）</span>
                  <span>{form.interest_detail.length}/180</span>
                </div>
                <textarea
                  id="interest_detail"
                  rows={3}
                  maxLength={180}
                  disabled={readOnly}
                  value={form.interest_detail}
                  onChange={(e) => setForm((p) => ({ ...p, interest_detail: e.target.value }))}
                  placeholder="比如在追的剧/番、常玩的游戏、偏爱的品牌或风格，自由发挥..."
                  className="journal-lined w-full rounded-2xl border-2 border-snow-mist px-3.5 py-2 text-base text-ink-navy placeholder:text-sm placeholder:text-ink-soft/60 focus:border-holly-green focus:outline-none disabled:opacity-70"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    if (def.kind === 'single') {
      return (
        <div className="flex flex-wrap gap-2">
          {def.options.map((opt) => {
            const selected = form.aesthetic_style === opt;
            return (
              <motion.button
                key={opt}
                type="button"
                disabled={readOnly}
                whileTap={{ scale: 0.93 }}
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    aesthetic_style: opt as QuestionnaireAnswers['aesthetic_style'],
                  }))
                }
                className={`${CHIP_BASE} ${selected ? TONE_SELECTED.red : CHIP_IDLE}`}
              >
                {selected ? TONE_MARK.red : ''}
                {opt}
              </motion.button>
            );
          })}
        </div>
      );
    }

    const value = form[def.field];
    const chipList = def.replaceChip ? [def.replaceChip, ...def.chips] : def.chips;
    return (
      <div>
        <div className="mb-1.5 flex items-center justify-end text-[11px] font-bold text-ink-soft">
          <span>
            {value.length}/{def.maxLength}
          </span>
        </div>
        <textarea
          id={def.field}
          rows={def.rows}
          maxLength={def.maxLength}
          disabled={readOnly}
          value={value}
          onChange={(e) => setForm((p) => ({ ...p, [def.field]: e.target.value }))}
          placeholder={def.placeholder}
          className="journal-lined w-full rounded-2xl border-2 border-snow-mist px-3.5 py-2 text-base text-ink-navy placeholder:text-sm placeholder:text-ink-soft/60 focus:border-holly-green focus:outline-none disabled:opacity-70"
        />
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {chipList.map((chip) => {
            const used = value.includes(chip);
            return (
              <button
                key={chip}
                type="button"
                disabled={readOnly}
                onClick={() => applyChip(def, chip)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors disabled:opacity-60 ${
                  used
                    ? 'border-holly-green bg-holly-soft text-holly-deep'
                    : 'border-snow-mist bg-white text-ink-soft'
                }`}
              >
                {used ? '✓ ' : '+ '}
                {chip}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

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
            <p className="font-journal text-sm font-extrabold text-ink-navy">
              第 {step + 1} / {TOTAL_STEPS} 题
            </p>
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
          <div className="mt-3 grid grid-cols-10 gap-1">
            {STEPS.map((def, idx) => {
              const done = validateStep(def, form) === null && idx !== step;
              return (
                <button
                  key={def.field}
                  type="button"
                  onClick={() => goToStep(idx)}
                  className={`h-7 rounded-xl text-[11px] font-extrabold transition-all ${
                    idx === step
                      ? 'bg-santa-red text-white shadow-sm'
                      : done && idx < step
                        ? 'bg-holly-soft text-holly-deep'
                        : 'bg-snow-hill text-ink-soft'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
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
                      Q{step + 1} · {current.badge}
                    </span>
                    <h2 className="mt-1.5 font-journal text-lg font-extrabold text-ink-navy">
                      {current.title}
                    </h2>
                  </div>
                  <span className="text-2xl">{current.emoji}</span>
                </div>

                {renderStepBody(current)}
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
              下一题 ›
            </WaxSealButton>
          ) : !readOnly ? (
            <WaxSealButton type="submit" loading={submitting} variant="red">
              {submitting
                ? '正在生成匿名档案...'
                : meta.submitted
                  ? '更新许愿卡'
                  : '📮 寄出许愿卡'}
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
