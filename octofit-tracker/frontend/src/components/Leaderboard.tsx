import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => { if (active) setLeaderboard(data.leaderboard); })
      .catch(() => { if (active) setError('Unable to load leaderboard'); });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals." loading={leaderboard === null && !error} error={error}>
      {leaderboard?.length ? (
        <ol className="list-group list-group-numbered">
          {leaderboard.map((entry) => (
            <li className="list-group-item d-flex justify-content-between" key={entry.teamName}>
              <span>{entry.teamName}</span><span>{entry.totalPoints} points</span>
            </li>
          ))}
        </ol>
      ) : leaderboard ? <p>No leaderboard rankings yet.</p> : null}
    </CapabilityCard>
  );
}
