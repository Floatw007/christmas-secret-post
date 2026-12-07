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
import type { MeResponse } from '@/lib/client-types';

export default function SettingsPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/me')
      .then(async (res) => {
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        if (res.ok && active) setMe((await res.json()) as MeResponse);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || '修改口令失败。');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setMessage('✅ 口令已更新，当前设备已自动续签 30 天登录态。');
    } catch {
      setError('网络波动，请稍后重试。');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  if (loading || !me) {
    return (
      <MobileShell title="个人账户" showNav={false}>
        <LoadingEnvelope />
      </MobileShell>
    );
  }

  return (
    <MobileShell
      title="我的邮票账户"
      subtitle="安全设置与登录管理"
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
        <StampCard tape="gold" tapeAlign="left">
          <p className="text-xs font-bold text-ink-soft">🎄 我的圣诞代号</p>
          <p className="mt-1 font-journal text-2xl font-extrabold text-holly-green">
            {me.user.codename}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-soft">登录用户名：{me.user.username}</p>
        </StampCard>

        <StampCard tape="pine" tapeAlign="right">
          <h2 className="font-journal text-base font-extrabold text-ink-navy">
            修改登录口令（可选）
          </h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            不修改也可一直使用初始口令；改密后其他设备需重新登录。
          </p>

          <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
            <div>
              <label htmlFor="cur-pwd" className="mb-1 block text-xs font-bold text-ink-navy">
                当前口令
              </label>
              <input
                id="cur-pwd"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-2xl border-2 border-snow-mist bg-snow-hill/60 px-3.5 py-2.5 text-base text-ink-navy focus:border-holly-green focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="new-pwd" className="mb-1 block text-xs font-bold text-ink-navy">
                新口令（至少 4 位）
              </label>
              <input
                id="new-pwd"
                type="password"
                minLength={4}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-2xl border-2 border-snow-mist bg-snow-hill/60 px-3.5 py-2.5 text-base text-ink-navy focus:border-holly-green focus:bg-white focus:outline-none"
              />
            </div>

            {error && <p className="text-xs font-bold text-santa-red">⚠️ {error}</p>}
            {message && <p className="text-xs font-bold text-holly-deep">{message}</p>}

            <WaxSealButton type="submit" loading={saving} variant="pine">
              保存新口令
            </WaxSealButton>
          </form>
        </StampCard>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full rounded-2xl border-2 border-white/80 bg-white/95 py-3.5 text-sm font-extrabold text-santa-red shadow-jelly-sm transition-transform active:scale-[0.98]"
        >
          退出当前账号
        </button>
      </div>
    </MobileShell>
  );
}
