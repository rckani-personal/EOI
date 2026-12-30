import type { Metadata } from 'next';
import Script from 'next/script';
import { cookies } from 'next/headers';
import './globals.css';
import './revenue.css';
import './logo.css';
import './account.css';
import './fixes.css';
import { revenue } from '@/lib/revenue';
export const metadata: Metadata = { title: 'Expressions of India — Culture, seen closer', description: 'A living archive of the art, people and traditions shaping India.' };
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const jar = await cookies();
  const cookieTheme = jar.get('eoi-theme')?.value;
  const theme = cookieTheme === 'dark' || cookieTheme === 'light' || cookieTheme === 'system' ? cookieTheme : 'light';
  return (
    <html lang="en" data-theme={theme}>
      <body>
        {children}
        {theme === 'system' && (
          <Script
            id="eoi-theme-system"
            strategy="beforeInteractive"
            dangerouslySetInnerHTML={{
              __html: "try{if(window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.setAttribute('data-theme','dark')}}catch(e){}",
            }}
          />
        )}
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
