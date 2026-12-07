'use client';

import React, { useState } from 'react';
import { StampCard } from '@/components/scrapbook/ScrapbookPrimitives';
import type {
  AdminSecretNoteDto,
  DistributionRowDto,
} from '@/lib/permissions/admin-review-service';

export function DistributionTab({
  rows,
  notes,
}: {
  rows: DistributionRowDto[];
  notes: AdminSecretNoteDto[];
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="space-y-4">
      <StampCard tape="gold" tapeAlign="center" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-journal text-base font-bold text-ink-brown">
              线下礼物分发对照表
            </h2>
            <p className="text-[11px] text-ink-muted">
              默认打码遮罩防身旁朋友偷看 · 按代号分发礼物
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              revealed
                ? 'bg-xmas-red text-paper-cream'
                : 'bg-pine-green text-paper-cream'
            }`}
          >
            {revealed ? '🙈 立即遮罩' : '👁️ 显示真名'}
          </button>
        </div>

        <div className="space-y-2">
          {rows.map((row) => (
            <div
              key={row.id}
              className="flex items-center justify-between rounded-xl border border-ink-muted/20 bg-white/85 px-3.5 py-2.5"
            >
              <div>
                <p className="font-journal text-sm font-bold text-pine-green">🏷️ {row.codename}</p>
                <p className="text-[10px] text-ink-muted">
                  {row.hasAssignedGiver ? '有人送 TA' : '未配收礼'} ·{' '}
                  {row.hasAssignedReceiver ? 'TA 已配对' : '未配送礼'}
                </p>
              </div>
              <div
                className={`text-right transition-all ${
                  revealed ? '' : 'select-none blur-[6px]'
                }`}
              >
                <p className="text-sm font-bold text-ink-brown">{row.realName}</p>
                <p className="text-[11px] text-ink-muted">@{row.username}</p>
              </div>
            </div>
          ))}
        </div>
      </StampCard>

      <StampCard tape="pine" tapeAlign="right" className="space-y-3">
        <div>
          <h2 className="font-journal text-base font-bold text-ink-brown">
            匿名小纸条只读巡检（{notes.length} 条）
          </h2>
          <p className="text-[11px] text-ink-muted">仅用于极端情况检查防泄密</p>
        </div>

        {notes.length === 0 ? (
          <p className="text-xs text-ink-muted">目前还没有朋友寄出匿名小纸条。</p>
        ) : (
          <div className="space-y-2.5">
            {notes.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-foil-gold/40 bg-white/80 p-3 text-xs"
              >
                <p
                  className={`font-semibold text-pine-green ${
                    revealed ? '' : 'select-none blur-[5px]'
                  }`}
                >
                  {n.giverRealName} → {n.receiverRealName}（纸条 #{n.sequenceNo}）
                </p>
                <p className="mt-1 text-ink-brown">问：{n.questionText}</p>
                <p className="mt-1 text-ink-muted">
                  答：{n.answerText ?? '（暂未回复）'}
                </p>
              </div>
            ))}
          </div>
        )}
      </StampCard>
    </div>
  );
}
