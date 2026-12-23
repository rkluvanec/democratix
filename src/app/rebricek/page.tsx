import type { Metadata } from 'next';
import { Leaderboard } from '@/client/Leaderboard';

export const metadata: Metadata = {
  title: 'Rebríček · Democratix',
  description: 'Poradie hráčov hodnotených hier podľa ELO',
};

export default function LeaderboardPage() {
  return <Leaderboard />;
}
