import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '圣诞秘密邮局 · 2026',
  description: '复古牛皮纸圣诞邮局手账 · 朋友聚会匿名送礼网站',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#1F3D2B',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="pine-desk-bg">{children}</body>
    </html>
  );
}
