import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Suggestion = { _id?: string; title: string; focus?: string; minutes?: number; difficulty?: string; reason: string };

const demoUserEmail = 'mona@example.com';

async function loadWorkouts() {
  const body = await getJson<{ suggestions?: Suggestion[] }>(`/api/workouts/suggestions/${encodeURIComponent(demoUserEmail)}`);
  return body.suggestions ?? [];
}

export default function Workouts() {
  return (
    <CapabilityCard<Suggestion>
      title="Workout suggestions"
      description={`Recommend workouts from activity patterns for ${demoUserEmail}.`}
      load={loadWorkouts}
      emptyText="No workout suggestions yet."
      renderItem={(suggestion) => <span><strong>{suggestion.title}</strong>{suggestion.focus ? ` (${suggestion.focus})` : ''}: {suggestion.reason}</span>}
    />
  );
}
