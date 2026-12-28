import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './tokens.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hinghoihome Admin',
  description: 'ระบบหลังบ้าน Admin HHH — ภาพรวม และประวัติการแก้ไข',
  icons: { icon: '/hinghoihome-logo.svg' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
