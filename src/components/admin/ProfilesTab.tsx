'use client';

import React, { useState } from 'react';
import { StampCard, WaxSealButton } from '@/components/scrapbook/ScrapbookPrimitives';
import type { AiProfile } from '@/lib/ai/profile';
import type { AdminProfileReviewDto } from '@/lib/permissions/admin-review-service';

type FilterMode = 'all' | 'none' | 'pending_review' | 'published';

export function ProfilesTab({
  profiles,
  onReload,
}: {
  profiles: AdminProfileReviewDto[];
  onReload: () => Promise<void>;
}) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState<AiProfile | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const filtered = profiles.filter((p) => (filter === 'all' ? true : p.profileStatus === filter));

  const startExpand = (item: AdminProfileReviewDto) => {
    if (expandedId === item.participantId) {
      setExpandedId(null);
      setEditingProfile(null);
      return;
    }
    setExpandedId(item.participantId);
    setEditingProfile(item.profile ? structuredClone(item.profile) : null);
  };

  const handlePublishAll = async () => {
    if (!window.confirm('确定一键派发所有待审阅且无实名告警的密信吗？')) return;
    setError('');
    setMessage('');
    setBatchLoading(true);
    try {
      const res = await fetch('/api/admin/profiles/publish-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ includeWarned: false }),
      });
      const data = (await res.json()) as {
        error?: string;
        publishedCount?: number;
        skippedPiiWarningCount?: number;
        skippedParticipantCodenames?: string[];
      };
      if (!res.ok) {
        setError(data.error || '批量派发失败。');
        return;
      }
      const skipTip =
        (data.skippedPiiWarningCount ?? 0) > 0
          ? `；已跳过 ${data.skippedPiiWarningCount} 份含实名告警的档案（${data.skippedParticipantCodenames?.join('、')}）`
          : '';
      setMessage(`✨ 已成功派发 ${data.publishedCount ?? 0} 份密信${skipTip}`);
      await onReload();
    } finally {
      setBatchLoading(false);
    }
  };

  const handleSaveEdit = async (participantId: string) => {
    if (!editingProfile) return;
    setError('');
    setMessage('');
    setBusyId(participantId);
    try {
      const res = await fetch(`/api/admin/profiles/${participantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: editingProfile }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || '保存修改失败。');
        return;
      }
      setMessage('✅ 已保存画像修改并重新完成实名扫描');
      await onReload();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (
    participantId: string,
    nextStatus: 'published' | 'pending_review',
  ) => {
    setError('');
    setMessage('');
    setBusyId(participantId);
    try {
      const res = await fetch(`/api/admin/profiles/${participantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || '切换状态失败。');
        return;
      }
      setMessage(nextStatus === 'published' ? '✅ 已派发该成员的密信' : '已撤回至待审阅');
      await onReload();
    } finally {
      setBusyId(null);
    }
  };

  const handleRegenerate = async (participantId: string) => {
    setError('');
    setMessage('');
    setBusyId(participantId);
    try {
      const res = await fetch(`/api/admin/profiles/${participantId}/regenerate`, {
        method: 'POST',
      });
      const data = (await res.json()) as {
        error?: string;
        profile?: AdminProfileReviewDto;
      };
      if (!res.ok) {
        setError(data.error || '重新生成画像失败。');
        return;
      }
      if (expandedId === participantId && data.profile?.profile) {
        setEditingProfile(structuredClone(data.profile.profile));
      }
      setMessage('🔄 已重新调用 AI 生成档案并置为待审阅');
      await onReload();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <StampCard tape="plaid" tapeAlign="center" className="space-y-3">
        <WaxSealButton onClick={handlePublishAll} loading={batchLoading} variant="red">
          📮 一键派发全部无告警密信
        </WaxSealButton>

        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ['all', '全部'],
              ['none', '未交卷'],
              ['pending_review', '待审阅'],
              ['published', '已派发'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full py-1.5 text-xs font-semibold transition-colors ${
                filter === key
                  ? 'bg-pine-green text-paper-cream'
                  : 'bg-paper-kraft/70 text-ink-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </StampCard>

      {error && (
        <div className="rounded-xl border border-xmas-red/35 bg-xmas-red-soft px-3.5 py-2.5 text-xs font-medium text-xmas-red">
          ⚠️ {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-pine-green/35 bg-pine-soft px-3.5 py-2.5 text-xs font-medium text-pine-green">
          {message}
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((item) => {
          const isOpen = expandedId === item.participantId;
          return (
            <StampCard key={item.participantId} className="space-y-3 p-4">
              <button
                type="button"
                onClick={() => startExpand(item)}
                className="flex w-full items-start justify-between gap-2 text-left"
              >
                <div>
                  <p className="text-sm font-bold text-ink-brown">
                    {item.realName}{' '}
                    <span className="text-xs font-semibold text-pine-green">
                      · {item.codename}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {item.hasQuestionnaire ? `已交卷（修改 ${item.editCount}/3 次）` : '尚未提交许愿信'}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.profileStatus === 'published'
                        ? 'bg-pine-soft text-pine-green'
                        : item.profileStatus === 'pending_review'
                          ? 'bg-foil-gold-soft text-ink-brown'
                          : 'bg-paper-kraft text-ink-muted'
                    }`}
                  >
                    {item.profileStatus === 'published'
                      ? '已派发'
                      : item.profileStatus === 'pending_review'
                        ? '待审阅'
                        : '无画像'}
                  </span>
                  {item.piiWarning && (
                    <span className="rounded-full bg-xmas-red px-2 py-0.5 text-[10px] font-bold text-paper-cream">
                      ⚠️ 实名告警
                    </span>
                  )}
                </div>
              </button>

              {isOpen && item.profile && editingProfile && (
                <div className="space-y-3 border-t border-dashed border-ink-muted/25 pt-3">
                  {item.piiWarning && (
                    <div className="rounded-xl bg-xmas-red-soft p-2.5 text-xs font-semibold text-xmas-red">
                      🚨 检测到可能暴露身份的词：{item.piiMatches.join('、') || '请核查正文'}，请删改后再派发！
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink-muted">
                      人格称号
                    </label>
                    <input
                      type="text"
                      value={editingProfile.persona_title}
                      onChange={(e) =>
                        setEditingProfile({ ...editingProfile, persona_title: e.target.value })
                      }
                      className="w-full rounded-lg border border-ink-muted/30 bg-white/90 px-3 py-2 text-base text-ink-brown"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink-muted">
                      手账人物小传
                    </label>
                    <textarea
                      rows={4}
                      value={editingProfile.bio_summary}
                      onChange={(e) =>
                        setEditingProfile({ ...editingProfile, bio_summary: e.target.value })
                      }
                      className="w-full rounded-lg border border-ink-muted/30 bg-white/90 px-3 py-2 text-sm text-ink-brown"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-xmas-red">
                      避雷警示
                    </label>
                    <textarea
                      rows={2}
                      value={editingProfile.taboo_alert}
                      onChange={(e) =>
                        setEditingProfile({ ...editingProfile, taboo_alert: e.target.value })
                      }
                      className="w-full rounded-lg border border-xmas-red/30 bg-white/90 px-3 py-2 text-sm text-ink-brown"
                    />
                  </div>

                  <div className="rounded-xl bg-paper-kraft/45 p-3 text-xs text-ink-brown">
                    <p className="font-bold">礼物灵感预览（{editingProfile.gift_ideas.length} 条）：</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-ink-muted">
                      {editingProfile.gift_ideas.map((g, i) => (
                        <li key={i}>
                          <strong className="text-ink-brown">{g.title}</strong>（{g.price_hint}）—{' '}
                          {g.reason}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.participantId}
                      onClick={() => handleSaveEdit(item.participantId)}
                      className="rounded-full border border-foil-gold bg-foil-gold-soft py-2 text-xs font-semibold text-ink-brown"
                    >
                      💾 保存去敏修改
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.participantId}
                      onClick={() => handleRegenerate(item.participantId)}
                      className="rounded-full border border-ink-muted/30 bg-white py-2 text-xs font-semibold text-ink-brown"
                    >
                      🔄 重跑 AI 生成
                    </button>
                  </div>

                  <WaxSealButton
                    variant={item.profileStatus === 'published' ? 'red' : 'pine'}
                    loading={busyId === item.participantId}
                    onClick={() =>
                      handleToggleStatus(
                        item.participantId,
                        item.profileStatus === 'published' ? 'pending_review' : 'published',
                      )
                    }
                  >
                    {item.profileStatus === 'published' ? '撤回至待审阅' : '✓ 确认无误并派发密信'}
                  </WaxSealButton>
                </div>
              )}
            </StampCard>
          );
        })}
      </div>
    </div>
  );
}
