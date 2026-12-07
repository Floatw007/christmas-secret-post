import type { Metadata, Viewport } from 'next';
import '@fontsource/patrick-hand';
import '@fontsource/long-cang';
import 'lxgw-wenkai-lite-webfont/lxgwwenkailite-regular.css';
import 'lxgw-wenkai-lite-webfont/lxgwwenkailite-bold.css';
import { MotionProvider } from '@/components/winter/MotionProvider';
import './globals.css';

export const metadata: Metadata = {
  title: '圣诞秘密邮局 · 2026',
  description: '明快雪夜灯火村 · 立体圣诞大信封与朋友聚会匿名送礼手账',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#163E82',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="winter-night-backdrop">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
