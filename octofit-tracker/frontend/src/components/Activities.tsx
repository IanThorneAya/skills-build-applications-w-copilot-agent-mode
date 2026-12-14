import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { _id?: string; type: string; minutes: number; points: number; occurredAt?: string };

async function loadActivities() {
  const body = await getJson<{ activities?: Activity[] }>('/api/activities');
  return body.activities ?? [];
}

export default function Activities() {
  return (
    <CapabilityCard<Activity>
      title="Activities"
      description="Track student activity minutes and points."
      load={loadActivities}
      emptyText="No activities recorded yet."
      renderItem={(activity) => <span>{activity.type} — {activity.minutes} minutes, {activity.points} points</span>}
    />
  );
}
