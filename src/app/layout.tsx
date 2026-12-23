import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Merriweather } from 'next/font/google';
import { AccountProvider } from '@/client/account';
import './globals.css';

const merriweather = Merriweather({
  subsets: ['latin', 'latin-ext'],
  weight: ['300', '400', '700', '900'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Democratix',
  description: 'Online verzia spoločenskej hry Democratix',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Rendered per request so that Next.js can put the CSP nonce (src/proxy.ts) on its scripts.
  await connection();
  return (
    <html lang="sk" className={merriweather.className}>
      <body>
        <AccountProvider>{children}</AccountProvider>
      </body>
    </html>
  );
}
