import type { Metadata } from 'next';
import { Tutorial } from '@/client/Tutorial';

export const metadata: Metadata = {
  title: 'Tutoriál · Democratix',
  description: 'Naučte sa hrať Democratix na ukážkovej hre proti trom ľahkým súperom',
};

export default function TutorialPage() {
  return <Tutorial />;
}
