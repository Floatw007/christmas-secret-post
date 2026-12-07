'use client';

import React, { useEffect, useState } from 'react';
import { StampCard, WaxSealButton } from '@/components/scrapbook/ScrapbookPrimitives';
import type {
  AdminParticipantDto,
  PairingDiagnosticsDto,
  PairingEntryDto,
} from '@/lib/permissions/service';

export function PairingsTab({
  participants,
  pairings,
  diagnostics,
  onReload,
}: {
  participants: AdminParticipantDto[];
  pairings: PairingEntryDto[];
  diagnostics: PairingDiagnosticsDto;
  onReload: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const pair of pairings) {
      next[pair.giverId] = pair.receiverId;
    }
    setDraft(next);
  }, [pairings]);

  const receiverCounts = new Map<string, number>();
  Object.values(draft).forEach((rid) => {
    if (!rid) return;
    receiverCounts.set(rid, (receiverCounts.get(rid) ?? 0) + 1);
  });

  const handleSave = async () => {
    setError('');
    setToast('');
    setSaving(true);
    try {
      const entries = Object.entries(draft)
        .filter(([, receiverId]) => Boolean(receiverId))
        .map(([giverId, receiverId]) => ({ giverId, receiverId }));

      const res = await fetch('/api/admin/pairings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pairings: entries }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || '保存配对失败，请检查是否有自配或重复收礼人。');
        return;
      }
      setToast('✅ 配对关系已原子保存！');
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <StampCard tape="gold" tapeAlign="center">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-journal text-base font-bold text-ink-brown">
              {diagnostics.isCompleteLoop ? '✅ 全员配对闭环已就绪' : '⏳ 配对尚未闭环'}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              已配对 {diagnostics.assignedCount} / {diagnostics.totalParticipants} 人（禁止自配与重复收礼人）
            </p>
          </div>
        </div>
        {!diagnostics.isCompleteLoop && diagnostics.unassignedReceivers.length > 0 && (
          <p className="mt-2 rounded-lg bg-xmas-red-soft px-3 py-1.5 text-[11px] text-xmas-red">
            尚无送礼人的收礼者：
            {diagnostics.unassignedReceivers.map((u) => u.realName).join('、')}
          </p>
        )}
      </StampCard>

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

      <StampCard tape="pine" tapeAlign="left" className="space-y-3">
        <h2 className="font-journal text-base font-bold text-ink-brown">送礼人 → 收礼人 指定表</h2>

        {participants.length < 2 ? (
          <p className="text-xs text-ink-muted">请先在「发号」页创建至少 2 位成员后再配对。</p>
        ) : (
          <div className="space-y-2.5">
            {participants.map((giver) => {
              const selectedReceiver = draft[giver.id] || '';
              const isDuplicateReceiver =
                Boolean(selectedReceiver) && (receiverCounts.get(selectedReceiver) ?? 0) > 1;

              return (
                <div
                  key={giver.id}
                  className={`rounded-xl border p-3 ${
                    isDuplicateReceiver
                      ? 'border-xmas-red bg-xmas-red-soft/60'
                      : 'border-ink-muted/20 bg-white/80'
                  }`}
                >
                  <p className="text-xs font-bold text-ink-brown">
                    🎁 {giver.realName}{' '}
                    <span className="font-normal text-ink-muted">({giver.codename}) 送给：</span>
                  </p>
                  <select
                    value={selectedReceiver}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, [giver.id]: e.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-ink-muted/30 bg-paper-cream px-3 py-2 text-base text-ink-brown focus:border-pine-green focus:outline-none"
                  >
                    <option value="">— 暂未指定 —</option>
                    {participants
                      .filter((candidate) => candidate.id !== giver.id)
                      .map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                          {candidate.realName}（代号：{candidate.codename}）
                        </option>
                      ))}
                  </select>
                  {isDuplicateReceiver && (
                    <p className="mt-1 text-[11px] font-medium text-xmas-red">
                      ⚠️ 该收礼人被重复指定给了多位送礼人
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="pt-2">
          <WaxSealButton onClick={handleSave} loading={saving} variant="pine">
            保存全员配对关系
          </WaxSealButton>
        </div>
      </StampCard>
    </div>
  );
}
