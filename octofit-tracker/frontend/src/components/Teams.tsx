import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then(({ teams }) => {
        if (active) setTeams(teams);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      });
    return () => {
      active = false;
    };
  }, []);

  return <CapabilityCard title="Teams" description="Manage teams and members.">
    {error !== null ? <p role="alert">Unable to load teams: {error}</p>
      : teams === null ? <p role="status">Loading teams...</p>
        : teams.length === 0 ? <p>No teams yet.</p>
          : <ul>{teams.map((team, index) => <li key={`${team.name}-${index}`}>{team.name}</li>)}</ul>}
  </CapabilityCard>;
}
