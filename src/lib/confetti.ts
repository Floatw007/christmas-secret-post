'use client';

import confetti from 'canvas-confetti';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function burstEnvelopeCelebration(originY = 0.52): void {
  if (prefersReducedMotion()) return;
  const colors = ['#FFCA3A', '#E63946', '#16A36E', '#FFFFFF', '#8CCBFF'];

  confetti({
    particleCount: 46,
    spread: 76,
    startVelocity: 32,
    ticks: 130,
    scalar: 0.92,
    origin: { x: 0.5, y: originY },
    colors,
  });

  setTimeout(() => {
    confetti({
      particleCount: 22,
      spread: 105,
      startVelocity: 22,
      ticks: 110,
      scalar: 0.78,
      origin: { x: 0.5, y: Math.max(0.25, originY - 0.08) },
      colors: ['#FFCA3A', '#FFFFFF', '#8CCBFF'],
    });
  }, 160);
}

export function burstSnowFlurry(): void {
  if (prefersReducedMotion()) return;
  confetti({
    particleCount: 32,
    spread: 115,
    startVelocity: 16,
    gravity: 0.55,
    ticks: 150,
    scalar: 0.85,
    origin: { x: 0.5, y: 0.08 },
    colors: ['#FFFFFF', '#D6EBFF', '#FFCA3A'],
  });
}

export function burstGiftSparkle(originX = 0.5, originY = 0.35): void {
  if (prefersReducedMotion()) return;
  confetti({
    particleCount: 16,
    spread: 58,
    startVelocity: 22,
    gravity: 0.8,
    ticks: 85,
    scalar: 0.75,
    origin: {
      x: Math.min(0.92, Math.max(0.08, originX)),
      y: Math.min(0.9, Math.max(0.1, originY)),
    },
    colors: ['#FFCA3A', '#E63946', '#16A36E', '#FFFFFF'],
  });
}

export function burstSnowballChip(originX = 0.5, originY = 0.5): void {
  if (prefersReducedMotion()) return;
  confetti({
    particleCount: 8,
    spread: 90,
    startVelocity: 14,
    gravity: 0.65,
    ticks: 70,
    scalar: 0.65,
    shapes: ['circle'],
    origin: {
      x: Math.min(0.95, Math.max(0.05, originX)),
      y: Math.min(0.95, Math.max(0.05, originY)),
    },
    colors: ['#FFFFFF', '#E6F3FF', '#8CCBFF'],
  });
}

export function burstSnowballExplosion(originX = 0.5, originY = 0.5): void {
  if (prefersReducedMotion()) return;
  const x = Math.min(0.95, Math.max(0.05, originX));
  const y = Math.min(0.95, Math.max(0.05, originY));

  confetti({
    particleCount: 38,
    spread: 360,
    startVelocity: 24,
    gravity: 0.55,
    ticks: 135,
    scalar: 0.9,
    shapes: ['circle'],
    origin: { x, y },
    colors: ['#FFFFFF', '#E6F3FF', '#CBE5FF', '#8CCBFF'],
  });

  setTimeout(() => {
    confetti({
      particleCount: 20,
      spread: 360,
      startVelocity: 12,
      gravity: 0.35,
      ticks: 165,
      scalar: 1.15,
      shapes: ['circle'],
      origin: { x, y },
      colors: ['#FFFFFF', '#EFF7FF', '#FFCA3A'],
    });
  }, 110);
}
