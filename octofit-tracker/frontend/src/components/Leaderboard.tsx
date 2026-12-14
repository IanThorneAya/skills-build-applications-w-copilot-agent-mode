import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

async function loadLeaderboard() {
  const body = await getJson<{ leaderboard?: Entry[] }>('/api/leaderboard');
  return body.leaderboard ?? [];
}

export default function Leaderboard() {
  return (
    <CapabilityCard<Entry>
      title="Leaderboard"
      description="Compare team point totals."
      load={loadLeaderboard}
      emptyText="No rankings yet. Log an activity to get on the board."
      renderItem={(entry) => <span>#{entry.rank} {entry.teamName} — {entry.totalPoints} points</span>}
    />
  );
}
