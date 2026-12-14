import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; mascot?: string; members?: string[] };

async function loadTeams() {
  const body = await getJson<{ teams?: Team[] }>('/api/teams');
  return body.teams ?? [];
}

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      load={loadTeams}
      emptyText="No teams created yet."
      renderItem={(team) => <span>{team.name}{team.mascot ? ` (${team.mascot})` : ''} — {team.members?.length ?? 0} member{(team.members?.length ?? 0) === 1 ? '' : 's'}</span>}
    />
  );
}
