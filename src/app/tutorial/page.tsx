import type { Metadata } from 'next';
import { Tutorial } from '@/client/Tutorial';
import { serverText } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `${await serverText('Tutoriál')} · Democratix`,
    description: await serverText('Naučte sa hrať Democratix na ukážkovej hre proti trom ľahkým súperom'),
  };
}

export default function TutorialPage() {
  return <Tutorial />;
}
