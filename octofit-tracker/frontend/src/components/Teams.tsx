import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => { if (active) setTeams(data.teams); })
      .catch(() => { if (active) setError('Unable to load teams'); });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members." loading={teams === null && !error} error={error}>
      {teams?.length ? (
        <ul className="list-group list-group-flush">
          {teams.map((team) => (
            <li className="list-group-item" key={team.name}>
              {team.name}{team.mascot ? ` - ${team.mascot}` : ''}
              {team.members?.length ? ` (${team.members.length} members)` : ''}
            </li>
          ))}
        </ul>
      ) : teams ? <p>No teams yet.</p> : null}
    </CapabilityCard>
  );
}
