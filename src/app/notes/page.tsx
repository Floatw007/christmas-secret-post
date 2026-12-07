'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LoadingEnvelope,
  MobileShell,
  StampCard,
  WaxSealButton,
} from '@/components/scrapbook/ScrapbookPrimitives';
import { GingerbreadSticker } from '@/components/scrapbook/Stickers';
import { burstGiftSparkle } from '@/lib/confetti';
import type { MeResponse, ReceivedNotesResponse } from '@/lib/client-types';

export default function ReceivedNotesPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [notes, setNotes] = useState<ReceivedNotesResponse['notes']>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const [meRes, notesRes] = await Promise.all([
      fetch('/api/me'),
      fetch('/api/notes/received'),
    ]);
    if (meRes.status === 401 || notesRes.status === 401) {
      router.replace('/login');
      return;
    }
    if (meRes.ok && notesRes.ok) {
      setMe((await meRes.json()) as MeResponse);
      const notesJson = (await notesRes.json()) as ReceivedNotesResponse;
      setNotes(notesJson.notes);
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

  const handleReply = async (noteId: string) => {
    const answerText = (drafts[noteId] || '').trim();
    if (!answerText) return;
    setError('');
    setReplyingId(noteId);
    try {
      const res = await fetch(`/api/notes/received/${noteId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answerText }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || '回复失败，请稍后重试。');
        return;
      }
      burstGiftSparkle(0.5, 0.65);
      await loadData();
    } catch {
      setError('网络波动，未能送达回信。');
    } finally {
      setReplyingId(null);
    }
  };

  if (loading || !me) {
    return (
      <MobileShell title="神秘小纸条" showNav={false}>
        <LoadingEnvelope />
      </MobileShell>
    );
  }

  return (
    <MobileShell
      title="收到的神秘小纸条"
      subtitle="来自你未知的神秘圣诞老人"
      isAdmin={me.user.role === 'admin'}
      unreadNotesCount={me.unreadReceivedNotesCount}
      recipientReady={me.recipientStatus === 'ready' && !me.user.hasOpenedLetter}
      rightSlot={
        <Link
          href="/"
          className="rounded-full border-2 border-white/50 bg-white/20 px-3.5 py-1.5 text-xs font-extrabold text-white backdrop-blur-md"
        >
          返回
        </Link>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-2xl border-2 border-berry-coral/40 bg-santa-red-soft px-3.5 py-2.5 text-xs font-bold text-santa-red">
            ⚠️ {error}
          </div>
        )}

        {notes.length === 0 ? (
          <StampCard tape="gold" tapeAlign="center" className="mt-4 py-8 text-center">
            <GingerbreadSticker className="mx-auto h-16 w-16" />
            <h2 className="mt-3 font-journal text-lg font-extrabold text-ink-navy">
              邮筒里还没有新纸条
            </h2>
            <p className="mx-auto mt-1.5 max-w-[260px] text-xs leading-relaxed text-ink-soft">
              如果你的神秘圣诞老人在挑选礼物时想向你确认细节，小纸条会悄悄躺在这里等你匿名回复哦~
            </p>
          </StampCard>
        ) : (
          notes.map((note) => (
            <StampCard key={note.id} tape="plaid" tapeAlign="left" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-star-gold-soft px-3 py-0.5 text-[11px] font-extrabold text-ink-navy">
                  🎅 来自神秘圣诞老人 · #{note.sequenceNo}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    note.answerText
                      ? 'bg-holly-soft text-holly-deep'
                      : 'bg-santa-red-soft text-santa-red'
                  }`}
                >
                  {note.answerText ? '✓ 已盖章回信' : '待你回复'}
                </span>
              </div>

              <p className="journal-lined rounded-2xl border-2 border-snow-mist px-3.5 py-2 text-sm font-medium text-ink-navy">
                “{note.questionText}”
              </p>

              {note.answerText ? (
                <div className="rounded-2xl bg-holly-soft px-3.5 py-2.5 text-xs font-medium leading-relaxed text-holly-deep">
                  <strong>我的匿名回信：</strong>
                  {note.answerText}
                </div>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-ink-soft">
                    <span>温馨提示：回复后不可修改，请勿写自己的真名</span>
                    <span>{(drafts[note.id] || '').length}/150</span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={150}
                    value={drafts[note.id] || ''}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [note.id]: e.target.value }))
                    }
                    placeholder="写下你的回复，帮神秘圣诞老人挑到超合心意的礼物~"
                    className="w-full rounded-2xl border-2 border-snow-mist bg-snow-hill/60 px-3.5 py-2.5 text-base text-ink-navy placeholder:text-xs placeholder:text-ink-soft/60 focus:border-holly-green focus:bg-white focus:outline-none"
                  />
                  <WaxSealButton
                    variant="pine"
                    loading={replyingId === note.id}
                    disabled={!(drafts[note.id] || '').trim()}
                    onClick={() => handleReply(note.id)}
                  >
                    📮 投递匿名回信
                  </WaxSealButton>
                </div>
              )}
            </StampCard>
          ))
        )}
      </div>
    </MobileShell>
  );
}
