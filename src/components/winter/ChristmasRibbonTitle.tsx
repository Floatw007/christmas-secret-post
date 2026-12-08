'use client';

import React, { useEffect, useRef } from 'react';

/**
 * 首页顶栏英文标题：文字沿一条与顶部彩灯电线同弧度的「花环丝带」曲线循环流动。
 * - 自动缓慢流动；页面滚动时额外推进一段（参考 Text Along Path 的滚动驱动效果）。
 * - 文本重复两遍并用 textLength 锁定为路径长度的 2 倍，startOffset 从 0 → -L 即可无缝循环。
 * - 系统开启「减少动态效果」时保持静止。
 */

const PHRASE = 'MERRY CHRISTMAS ✦ SECRET SANTA POST ✦ 2026 ✦ ';
const REPEAT = 3;
const VIEW_W = 390;
const VIEW_H = 84;
// 一段下垂的花环弧线，两端略高、中间下垂，呼应顶部彩灯电线；横向铺满手机屏短边
const RIBBON_PATH = 'M 0 26 Q 104 80, 196 56 T 390 28';
const FONT_SIZE = 21;
const SPEED_PX_PER_SEC = 18;
const SCROLL_PUSH = 0.35;

// 沿弧线点缀的小星星（取路径上的大致位置）
const RIBBON_STARS = [
  { cx: 46, cy: 36, r: 1.6, delay: '0s' },
  { cx: 196, cy: 68, r: 2, delay: '0.8s' },
  { cx: 346, cy: 26, r: 1.6, delay: '1.4s' },
];

export function ChristmasRibbonTitle({ className = '' }: { className?: string }) {
  const textRefs = useRef<Array<SVGTextPathElement | null>>([]);
  const textElRefs = useRef<Array<SVGTextElement | null>>([]);

  useEffect(() => {
    const measureEl = textElRefs.current[1];
    if (!measureEl) return;

    // 一遍短语的自然宽度（字体加载后会重新测量）
    let unit = measureEl.getComputedTextLength() / REPEAT;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        const next = measureEl.getComputedTextLength() / REPEAT;
        if (next > 0) unit = next;
      });
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const apply = (offset: number) => {
      textRefs.current.forEach((tp) => {
        if (tp) tp.setAttribute('startOffset', String(offset));
      });
    };
    if (reduced) {
      apply(0);
      return;
    }

    let offset = 0;
    let last = performance.now();
    let lastScrollY = window.scrollY;
    let raf = 0;

    const wrap = () => {
      if (unit <= 0) return;
      while (offset <= -unit) offset += unit;
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      offset -= SPEED_PX_PER_SEC * dt;
      wrap();
      apply(offset);
      raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const y = window.scrollY;
      offset -= Math.abs(y - lastScrollY) * SCROLL_PUSH;
      wrap();
      lastScrollY = y;
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const content = PHRASE.repeat(REPEAT);

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className={`block h-auto w-full overflow-visible ${className}`}
      role="img"
      aria-label="Merry Christmas · Secret Santa Post · 2026"
    >
      <defs>
        <path id="xmas-ribbon-path" d={RIBBON_PATH} fill="none" />
        <linearGradient id="xmas-ribbon-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="6%" stopColor="#fff" stopOpacity="1" />
          <stop offset="94%" stopColor="#fff" stopOpacity="1" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="xmas-ribbon-mask">
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#xmas-ribbon-fade)" />
        </mask>
      </defs>

      {/* 淡金色虚线花环，作为文字的“轨道” */}
      <path
        d={RIBBON_PATH}
        fill="none"
        stroke="#FFCA3A"
        strokeOpacity="0.35"
        strokeWidth="1.2"
        strokeDasharray="1.5 5"
        strokeLinecap="round"
        transform="translate(0 8)"
      />

      <g mask="url(#xmas-ribbon-mask)">
        {/* 圣诞红硬投影层 */}
        <text
          ref={(el) => {
            textElRefs.current[0] = el;
          }}
          className="font-festive"
          fontSize={FONT_SIZE}
          letterSpacing="0.6"
          fill="#B81F2D"
          stroke="#B81F2D"
          strokeWidth="1.2"
          strokeLinejoin="round"
          transform="translate(0 2.4)"
          aria-hidden="true"
        >
          <textPath
            ref={(el) => {
              textRefs.current[0] = el;
            }}
            href="#xmas-ribbon-path"
          >
            {content}
          </textPath>
        </text>
        {/* 主文字：雪白 */}
        <text
          ref={(el) => {
            textElRefs.current[1] = el;
          }}
          className="font-festive"
          fontSize={FONT_SIZE}
          letterSpacing="0.6"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="0.35"
          aria-hidden="true"
        >
          <textPath
            ref={(el) => {
              textRefs.current[1] = el;
            }}
            href="#xmas-ribbon-path"
          >
            {content}
          </textPath>
        </text>
      </g>

      {RIBBON_STARS.map((s) => (
        <circle
          key={`${s.cx}-${s.cy}`}
          cx={s.cx}
          cy={s.cy + 12}
          r={s.r}
          fill="#FFE08A"
          className="star-twinkle"
          style={{ animationDelay: s.delay, transformBox: 'fill-box', transformOrigin: 'center' }}
        />
      ))}
    </svg>
  );
}
