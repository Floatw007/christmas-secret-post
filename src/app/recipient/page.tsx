'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { EnvelopeReveal } from '@/components/scrapbook/EnvelopeReveal';
import {
  LoadingEnvelope,
  MobileShell,
  StampCard,
  WaxSealButton,
} from '@/components/scrapbook/ScrapbookPrimitives';
import {
  PineSprigSticker,
  PostageStampBadge,
  PostmarkStamp,
  ReindeerPostmanSticker,
} from '@/components/scrapbook/Stickers';
import { copyTextToClipboard } from '@/lib/clipboard';
import { burstGiftSparkle } from '@/lib/confetti';
import type { MeResponse, RecipientResponse } from '@/lib/client-types';

export default function RecipientPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [data, setData] = useState<RecipientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [replaying, setReplaying] = useState(false);
  const [copied, setCopied] = useState(false);

  const [questionText, setQuestionText] = useState('');
  const [sendingNote, setSendingNote] = useState(false);
  const [noteError, setNoteError] = useState('');

  const loadData = async () => {
    const [meRes, recRes] = await Promise.all([fetch('/api/me'), fetch('/api/recipient')]);
    if (meRes.status === 401 || recRes.status === 401) {
      router.replace('/login');
      return;
    }
    if (meRes.ok && recRes.ok) {
      setMe((await meRes.json()) as MeResponse);
      setData((await recRes.json()) as RecipientResponse);
    }
  };

  useEffect(() => {
    let active = true;
    loadData().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenLetter = async () => {
    await fetch('/api/recipient/open', { method: 'POST' });
    setReplaying(false);
    await loadData();
  };

  const handleCopyCodename = async (codename: string) => {
    const ok = await copyTextToClipboard(codename);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoteError('');
    setSendingNote(true);
    try {
      const res = await fetch('/api/notes/sent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionText }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNoteError(json.error || '发送失败，请稍后重试。');
        return;
      }
      setQuestionText('');
      burstGiftSparkle(0.5, 0.72);
      await loadData();
    } catch {
      setNoteError('网络波动，小纸条未能寄出。');
    } finally {
      setSendingNote(false);
    }
  };

  if (loading || !me || !data) {
    return (
      <MobileShell title="神秘来信" showNav={false}>
        <LoadingEnvelope />
      </MobileShell>
    );
  }

  return (
    <MobileShell
      title="神秘收礼人密信"
      subtitle="全程双向匿名 · 仅你可见"
      isAdmin={me.user.role === 'admin'}
      unreadNotesCount={me.unreadReceivedNotesCount}
      recipientReady={data.status === 'ready' && !data.hasOpenedLetter}
    >
      {data.status !== 'ready' && (
        <StampCard tape="plaid" tapeAlign="center" className="mt-4 py-8 text-center">
          <ReindeerPostmanSticker className="mx-auto h-20 w-20" />
          <h2 className="mt-3 font-journal text-xl font-extrabold text-ink-navy">
            {data.status === 'unassigned'
              ? '邮局长正在安排圣诞配对'
              : data.status === 'waiting_questionnaire'
                ? '神秘收礼人正在写许愿卡~'
                : '密信已写好，邮局长正在把关中'}
          </h2>
          <p className="mx-auto mt-2 max-w-[270px] text-xs leading-relaxed text-ink-soft">
            {data.status === 'unassigned'
              ? '等邮局长把大家都配对好后，你的专属立体大信封就会出现在这里。'
              : data.status === 'waiting_questionnaire'
                ? '对方还没投递完 10 题圣诞许愿卡，稍后再来看看吧！'
                : '为了保证绝对匿名无泄密，邮局长审核通过后就会一键派发给你拆封~'}
          </p>
          <div className="mt-5 flex justify-center">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => loadData()}
              className="rounded-full border-2 border-star-gold bg-star-gold-soft px-4 py-2 text-xs font-extrabold text-ink-navy shadow-jelly-sm"
            >
              🔄 刷新邮筒状态
            </motion.button>
          </div>
        </StampCard>
      )}

      {data.status === 'ready' && (!data.hasOpenedLetter || replaying) && (
        <EnvelopeReveal
          recipientCodename={data.recipientCodename}
          onRevealed={handleOpenLetter}
        />
      )}

      {data.status === 'ready' && data.hasOpenedLetter && !replaying && (
        <div className="animate-letter-rise space-y-4">
          {/* Recipient Gift-Tag Postcard */}
          <StampCard tape="gold" tapeAlign="center" className="overflow-hidden">
            <PostmarkStamp
              label="GIFT TAG"
              dateLabel={me.partySettings.partyDate.replaceAll('-', '.')}
              className="pointer-events-none absolute -right-2 -top-2 h-20 w-20 rotate-12 opacity-40"
            />
            <p className="text-[11px] font-bold tracking-wider text-ink-soft">
              🎁 你的神秘收礼人圣诞代号
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <h2 className="font-journal text-2xl font-extrabold text-holly-green">
                {data.recipientCodename}
              </h2>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => handleCopyCodename(data.recipientCodename)}
                className="shrink-0 rounded-full border-2 border-holly-green/35 bg-holly-soft px-3.5 py-1.5 text-xs font-extrabold text-holly-deep"
              >
                {copied ? '✓ 已复制' : '复制代号'}
              </motion.button>
            </div>
            <div className="mt-3 rounded-2xl border-2 border-star-gold/70 bg-star-gold-soft px-3.5 py-2.5 text-[11px] leading-relaxed text-ink-navy">
              🏷️ <strong>线下贴标提醒：</strong>买好礼物后，请把「
              <strong>{data.recipientCodename}</strong>」写在礼物标签上交给邮局长统一分发（千万别写自己名字哦）。
            </div>
            <button
              type="button"
              onClick={() => setReplaying(true)}
              className="mt-2.5 text-[11px] font-bold text-night-mid underline underline-offset-2"
            >
              ✨ 再玩一次 3D 圣诞拆信动画
            </button>
          </StampCard>

          {/* AI Storybook Profile Postcard */}
          <StampCard tape="plaid" tapeAlign="left" className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-block rounded-full bg-santa-red px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
                  AI 圣诞手账档案
                </span>
                <h3 className="mt-1.5 font-journal text-xl font-extrabold text-ink-navy">
                  「{data.profile.persona_title}」
                </h3>
              </div>
              <PineSprigSticker className="h-7 w-14 shrink-0" />
            </div>

            <p className="journal-lined rounded-2xl border-2 border-snow-mist px-3.5 py-2 text-sm font-medium text-ink-navy">
              {data.profile.bio_summary}
            </p>

            <div className="flex flex-wrap gap-2">
              {data.profile.trait_stickers.map((sticker, idx) => (
                <span
                  key={`${sticker}-${idx}`}
                  className="rounded-full border-2 border-star-gold/70 bg-star-gold-soft px-3 py-1 text-xs font-extrabold text-ink-navy"
                >
                  #{sticker}
                </span>
              ))}
            </div>

            <div className="rounded-2xl border-2 border-berry-coral/40 bg-santa-red-soft p-3.5">
              <p className="text-xs font-extrabold text-santa-red">🚫 红色避雷警示（千万别送）</p>
              <p className="mt-1 text-xs font-medium leading-relaxed text-ink-navy">
                {data.profile.taboo_alert}
              </p>
            </div>

            <div>
              <h4 className="mb-2.5 font-journal text-base font-extrabold text-ink-navy">
                🎁 圣诞礼物灵感清单
              </h4>
              <div className="space-y-2.5">
                {data.profile.gift_ideas.map((idea, idx) => (
                  <div
                    key={`${idea.title}-${idx}`}
                    className="rounded-2xl border-2 border-snow-mist bg-snow-hill/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-extrabold text-ink-navy">
                        {idx + 1}. {idea.title}
                      </p>
                      <span className="shrink-0 rounded-full bg-holly-soft px-2.5 py-0.5 text-[10px] font-extrabold text-holly-deep">
                        {idea.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">{idea.reason}</p>
                    <p className="mt-1.5 text-[11px] font-extrabold text-night-mid">
                      参考价位：{idea.price_hint}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-holly-green/45 bg-holly-soft/75 px-3.5 py-2.5 text-xs font-medium text-holly-deep">
              🎀 <strong>包装小贴士：</strong>
              {data.profile.wrapping_tip}
            </div>
          </StampCard>

          {/* 2-Stamp Anonymous Follow-up Notes Card */}
          <StampCard tape="pine" tapeAlign="right" className="space-y-3.5">
            <div>
              <h3 className="font-journal text-base font-extrabold text-ink-navy">
                💌 匿名小纸条追问
              </h3>
              <p className="text-[11px] font-medium text-ink-soft">
                拿不准尺码或是否已有某物？可匿名寄出最多 2 张纸条
              </p>
            </div>

            <div className="flex items-center gap-2">
              <PostageStampBadge index={1} used={data.notes.length >= 1} />
              <PostageStampBadge index={2} used={data.notes.length >= 2} />
            </div>

            {data.notes.length > 0 && (
              <div className="space-y-3">
                {data.notes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-2xl border-2 border-snow-mist bg-snow-hill/60 p-3.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-extrabold text-holly-deep">
                        我寄出的纸条 #{note.sequenceNo}
                      </span>
                      <span className="font-bold text-ink-soft">
                        {note.answerText ? '✓ 对方已回信' : '⏳ 等待对方回信'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-ink-navy">{note.questionText}</p>
                    {note.answerText && (
                      <div className="mt-2.5 rounded-xl bg-star-gold-soft p-2.5 text-xs text-ink-navy">
                        <span className="font-extrabold text-santa-red">
                          {data.recipientCodename} 回复：
                        </span>
                        {note.answerText}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {data.remainingNoteStamps > 0 ? (
              <form onSubmit={handleSendNote} className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-ink-soft">
                  <span>贴 1 枚邮票寄出追问（切勿透露自己名字）</span>
                  <span>{questionText.length}/100</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={100}
                  required
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="例如：请问你家里已经有融蜡灯了吗？或者平时戴耳饰吗？"
                  className="w-full rounded-2xl border-2 border-snow-mist bg-snow-hill/60 px-3.5 py-2.5 text-base text-ink-navy placeholder:text-xs placeholder:text-ink-soft/60 focus:border-holly-green focus:bg-white focus:outline-none"
                />
                {noteError && (
                  <p className="text-xs font-bold text-santa-red">⚠️ {noteError}</p>
                )}
                <WaxSealButton type="submit" loading={sendingNote} variant="red">
                  📮 寄出匿名小纸条（剩余 {data.remainingNoteStamps} 枚邮票）
                </WaxSealButton>
              </form>
            ) : (
              <p className="rounded-2xl bg-snow-hill px-3 py-2.5 text-center text-xs font-bold text-ink-soft">
                2 枚匿名追问邮票已全部寄出啦~
              </p>
            )}
          </StampCard>
        </div>
      )}
    </MobileShell>
  );
}
