'use client';

import React, { useState } from 'react';
import { StampCard, WaxSealButton } from '@/components/scrapbook/ScrapbookPrimitives';
import { copyTextToClipboard } from '@/lib/clipboard';
import type { AdminParticipantDto, PartySettingsDto } from '@/lib/permissions/service';

interface InviteBanner {
  label: string;
  password: string;
  wechatInviteText: string;
}

export function MembersTab({
  currentUserId,
  settings,
  participants,
  onReload,
}: {
  currentUserId: string;
  settings: PartySettingsDto;
  participants: AdminParticipantDto[];
  onReload: () => Promise<void>;
}) {
  const [showSettings, setShowSettings] = useState(false);
  const [partyTitle, setPartyTitle] = useState(settings.partyTitle);
  const [partyDate, setPartyDate] = useState(settings.partyDate);
  const [budgetHint, setBudgetHint] = useState(settings.budgetHint);
  const [locked, setLocked] = useState(settings.questionnaireLocked);
  const [savingSettings, setSavingSettings] = useState(false);

  const [realName, setRealName] = useState('');
  const [username, setUsername] = useState('');
  const [codename, setCodename] = useState('');
  const [creating, setCreating] = useState(false);

  const [inviteBanner, setInviteBanner] = useState<InviteBanner | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setToast('');
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partyTitle,
          partyDate,
          budgetHint,
          questionnaireLocked: locked,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || '保存聚会设置失败。');
        return;
      }
      setToast('✅ 聚会设置已保存');
      await onReload();
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setToast('');
    setCreating(true);
    try {
      const res = await fetch('/api/admin/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          realName,
          username,
          codename: codename.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        participant?: AdminParticipantDto;
        initialPassword?: string;
        wechatInviteText?: string;
      };
      if (!res.ok || !data.participant || !data.initialPassword || !data.wechatInviteText) {
        setError(data.error || '创建成员失败。');
        return;
      }
      setInviteBanner({
        label: `${data.participant.realName}（代号：${data.participant.codename}）`,
        password: data.initialPassword,
        wechatInviteText: data.wechatInviteText,
      });
      setCopiedInvite(false);
      setRealName('');
      setUsername('');
      setCodename('');
      await onReload();
    } finally {
      setCreating(false);
    }
  };

  const handleResetPassword = async (p: AdminParticipantDto) => {
    if (!window.confirm(`确定要为「${p.realName}」重置口令吗？旧设备登录将立即失效。`)) return;
    setError('');
    const res = await fetch(`/api/admin/participants/${p.id}/reset-password`, {
      method: 'POST',
    });
    const data = (await res.json()) as {
      error?: string;
      newPassword?: string;
      wechatInviteText?: string;
    };
    if (!res.ok || !data.newPassword || !data.wechatInviteText) {
      setError(data.error || '重置口令失败。');
      return;
    }
    setInviteBanner({
      label: `${p.realName}（已重置口令）`,
      password: data.newPassword,
      wechatInviteText: data.wechatInviteText,
    });
    setCopiedInvite(false);
  };

  const handleDelete = async (p: AdminParticipantDto) => {
    if (!window.confirm(`确定删除成员「${p.realName}」吗？此操作不可恢复。`)) return;
    setError('');
    const res = await fetch(`/api/admin/participants/${p.id}`, { method: 'DELETE' });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || '删除失败。');
      return;
    }
    setToast(`已删除成员 ${p.realName}`);
    await onReload();
  };

  const copyInvite = async (text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-xmas-red/35 bg-xmas-red-soft px-3.5 py-2.5 text-xs font-medium text-xmas-red">
          ⚠️ {error}
        </div>
      )}
      {toast && (
        <div className="rounded-xl border border-pine-green/35 bg-pine-soft px-3.5 py-2.5 text-xs font-medium text-pine-green">
          {toast}
        </div>
      )}

      {/* Collapsible Party Settings */}
      <StampCard tape="gold" tapeAlign="left">
        <button
          type="button"
          onClick={() => setShowSettings((v) => !v)}
          className="flex w-full items-center justify-between text-left"
        >
          <div>
            <p className="font-journal text-base font-bold text-ink-brown">聚会全局配置</p>
            <p className="text-[11px] text-ink-muted">
              {settings.partyDate} · 预算 {settings.budgetHint} ·{' '}
              {settings.questionnaireLocked ? '🔒 问卷已锁' : '🔓 问卷开放中'}
            </p>
          </div>
          <span className="text-xs font-semibold text-pine-green">
            {showSettings ? '收起 ▲' : '编辑 ▼'}
          </span>
        </button>

        {showSettings && (
          <form onSubmit={handleSaveSettings} className="mt-4 space-y-3 border-t border-dashed border-ink-muted/25 pt-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-brown">邮局标题</label>
              <input
                type="text"
                value={partyTitle}
                onChange={(e) => setPartyTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-ink-muted/30 bg-white/85 px-3 py-2 text-base text-ink-brown"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-brown">聚会日期</label>
                <input
                  type="date"
                  value={partyDate}
                  onChange={(e) => setPartyDate(e.target.value)}
                  required
                  className="w-full rounded-xl border border-ink-muted/30 bg-white/85 px-3 py-2 text-base text-ink-brown"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-brown">参考预算</label>
                <input
                  type="text"
                  value={budgetHint}
                  onChange={(e) => setBudgetHint(e.target.value)}
                  required
                  className="w-full rounded-xl border border-ink-muted/30 bg-white/85 px-3 py-2 text-base text-ink-brown"
                />
              </div>
            </div>
            <label className="flex items-center justify-between rounded-xl bg-paper-kraft/50 px-3 py-2.5 text-xs font-semibold text-ink-brown">
              <span>全局锁定所有参与者许愿信（禁止继续修改）</span>
              <input
                type="checkbox"
                checked={locked}
                onChange={(e) => setLocked(e.target.checked)}
                className="h-4 w-4 accent-pine-green"
              />
            </label>
            <WaxSealButton type="submit" loading={savingSettings} variant="pine">
              保存聚会设置
            </WaxSealButton>
          </form>
        )}
      </StampCard>

      {/* One-Tap WeChat Invite Banner */}
      {inviteBanner && (
        <StampCard tape="plaid" tapeAlign="center" className="border-pine-green/40 bg-foil-gold-soft/75">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-pine-green">📨 {inviteBanner.label}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                初始口令（仅展示这一次）：<strong className="text-xmas-red">{inviteBanner.password}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInviteBanner(null)}
              className="text-xs text-ink-muted"
            >
              ✕
            </button>
          </div>
          <pre className="mt-2.5 whitespace-pre-wrap rounded-xl border border-foil-gold/50 bg-paper-cream p-3 text-xs leading-relaxed text-ink-brown">
            {inviteBanner.wechatInviteText}
          </pre>
          <button
            type="button"
            onClick={() => copyInvite(inviteBanner.wechatInviteText)}
            className="mt-2.5 w-full rounded-full bg-pine-green py-2.5 text-xs font-semibold text-paper-cream active:scale-95"
          >
            {copiedInvite ? '✓ 已复制！可直接去微信粘贴发送' : '📋 一键复制微信分发话术'}
          </button>
        </StampCard>
      )}

      {/* Create Participant Form */}
      <StampCard tape="pine" tapeAlign="right">
        <h2 className="font-journal text-base font-bold text-ink-brown">新增聚会成员（自动发号）</h2>
        <form onSubmit={handleCreate} className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={realName}
              onChange={(e) => setRealName(e.target.value)}
              placeholder="真实姓名（仅你可见）"
              className="w-full rounded-xl border border-ink-muted/30 bg-white/85 px-3 py-2.5 text-base text-ink-brown placeholder:text-xs"
            />
            <input
              type="text"
              required
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="登录用户名（英文/数字）"
              className="w-full rounded-xl border border-ink-muted/30 bg-white/85 px-3 py-2.5 text-base text-ink-brown placeholder:text-xs"
            />
          </div>
          <input
            type="text"
            value={codename}
            onChange={(e) => setCodename(e.target.value)}
            placeholder="自定义圣诞代号（留空则自动抽取可爱代号）"
            className="w-full rounded-xl border border-ink-muted/30 bg-white/85 px-3 py-2.5 text-base text-ink-brown placeholder:text-xs"
          />
          <WaxSealButton type="submit" loading={creating} variant="pine">
            建号并生成微信分发话术
          </WaxSealButton>
        </form>
      </StampCard>

      {/* Participant List */}
      <StampCard className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-journal text-base font-bold text-ink-brown">
            成员花名册（共 {participants.length} 人）
          </h2>
        </div>

        <div className="space-y-2.5">
          {participants.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-ink-muted/20 bg-white/80 p-3 shadow-scrapbook-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-ink-brown">
                    {p.realName}{' '}
                    <span className="font-normal text-xs text-ink-muted">(@{p.username})</span>
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-pine-green">
                    代号：{p.codename}
                    {p.role === 'admin' ? ' · 邮局长' : ''}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    p.profileStatus === 'published'
                      ? 'bg-pine-soft text-pine-green'
                      : p.profileStatus === 'pending_review'
                        ? 'bg-foil-gold-soft text-ink-brown'
                        : 'bg-paper-kraft text-ink-muted'
                  }`}
                >
                  {p.profileStatus === 'published'
                    ? '已派发'
                    : p.profileStatus === 'pending_review'
                      ? '待审阅'
                      : '未交卷'}
                </span>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleResetPassword(p)}
                  className="rounded-full border border-foil-gold/70 bg-foil-gold-soft px-3 py-1 text-[11px] font-semibold text-ink-brown active:scale-95"
                >
                  🔑 重置口令
                </button>
                {p.id !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="rounded-full border border-xmas-red/30 bg-xmas-red-soft px-3 py-1 text-[11px] font-semibold text-xmas-red active:scale-95"
                  >
                    删除
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </StampCard>
    </div>
  );
}
