'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * 可在屏幕上自由拖动的圆形悬浮按钮。
 * - 轻点（移动距离 < 6px）触发 onTap；拖动时不触发。
 * - 位置限制在视口内，并按 storageKey 记在 localStorage，刷新或切页后保持原位。
 * - initial 接收视口宽高，返回默认坐标（左上角）。
 */

const EDGE_PAD = 10;

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

export function DraggableBubble({
  storageKey,
  size = 44,
  initial,
  onTap,
  ariaLabel,
  children,
}: {
  storageKey: string;
  size?: number;
  initial: (vw: number, vh: number) => { x: number; y: number };
  onTap: () => void;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [tapKey, setTapKey] = useState(0);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  // initial 每次渲染都是新函数，只在挂载时读取一次
  const initialRef = useRef(initial);

  useEffect(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let start = initialRef.current(vw, vh);
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: unknown; y?: unknown };
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          start = { x: parsed.x, y: parsed.y };
        }
      }
    } catch {
      // ignore broken storage
    }
    setPos({
      x: clamp(start.x, EDGE_PAD, vw - size - EDGE_PAD),
      y: clamp(start.y, EDGE_PAD, vh - size - EDGE_PAD),
    });

    const onResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      setPos((prev) =>
        prev
          ? {
              x: clamp(prev.x, EDGE_PAD, nw - size - EDGE_PAD),
              y: clamp(prev.y, EDGE_PAD, nh - size - EDGE_PAD),
            }
          : prev,
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [storageKey, size]);

  if (!pos) return null;

  const persist = (p: { x: number; y: number }) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(p));
    } catch {
      // ignore quota / private mode
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: pos.x,
      startY: pos.y,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setDragging(true);
    }
    if (drag.moved) {
      setPos({
        x: clamp(drag.startX + dx, EDGE_PAD, window.innerWidth - size - EDGE_PAD),
        y: clamp(drag.startY + dy, EDGE_PAD, window.innerHeight - size - EDGE_PAD),
      });
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
    if (drag.moved) {
      persist(pos);
      return;
    }
    if (!cancelled) {
      setTapKey((k) => k + 1);
      onTap();
    }
  };

  return (
    <div
      className="pointer-events-none fixed z-40"
      style={{ left: pos.x, top: pos.y, width: size, height: size }}
    >
      <motion.button
        type="button"
        aria-label={ariaLabel}
        title={ariaLabel}
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, false)}
        onPointerCancel={(e) => endPointer(e, true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTap();
          }
        }}
        animate={{ scale: dragging ? 1.12 : 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 22 }}
        className={`pointer-events-auto flex h-full w-full select-none items-center justify-center rounded-full border-2 border-white/60 bg-night-deep/45 text-lg text-white shadow-jelly-sm backdrop-blur-md focus:outline-none focus-visible:ring-2 focus-visible:ring-star-gold ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <motion.span
          key={tapKey}
          animate={tapKey > 0 ? { rotate: [0, 25, -10, 0], scale: [1, 0.86, 1.08, 1] } : undefined}
          transition={{ duration: 0.35 }}
          className="block leading-none"
        >
          {children}
        </motion.span>
      </motion.button>
    </div>
  );
}
