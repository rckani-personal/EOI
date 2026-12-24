import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import './revenue.css';
import './logo.css';
import { revenue } from '@/lib/revenue';
export const metadata: Metadata = { title: 'Expressions of India — Culture, seen closer', description: 'A living archive of the art, people and traditions shaping India.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        {revenue.adsenseClient && (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${revenue.adsenseClient}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
