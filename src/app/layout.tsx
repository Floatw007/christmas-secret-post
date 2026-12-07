import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '圣诞秘密邮局',
  description: '2026 圣诞朋友聚会匿名送礼手账网站',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
