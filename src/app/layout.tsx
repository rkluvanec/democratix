import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Merriweather } from 'next/font/google';
import { LangProvider } from '@/client/lang';
import { requestLang, serverText } from '@/i18n/server';
import './globals.css';

const merriweather = Merriweather({
  subsets: ['latin', 'latin-ext'],
  weight: 'variable',
  display: 'swap',
});
/** Only for quotes and mottos on translated cards. */
const italic = Merriweather({
  subsets: ['latin', 'latin-ext'],
  weight: 'variable',
  style: 'italic',
  display: 'swap',
  preload: false,
  variable: '--font-italic',
});

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Democratix', description: await serverText('Online verzia spoločenskej hry Democratix') };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Rendered per request so that Next.js can put the CSP nonce (src/proxy.ts) on its scripts.
  await connection();
  const lang = await requestLang();
  return (
    <html lang={lang} className={`${merriweather.className} ${italic.variable}`}>
      <body>
        <LangProvider initial={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
