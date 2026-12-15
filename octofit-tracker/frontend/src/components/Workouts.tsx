import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Workout = { title: string; reason?: string; focus?: string; minutes?: number; difficulty?: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const email = 'mona@example.com';
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${encodeURIComponent(email)}`)
      .then((data) => { if (active) setSuggestions(data.suggestions); })
      .catch(() => { if (active) setError('Unable to load workout suggestions'); });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." loading={suggestions === null && !error} error={error}>
      {suggestions?.length ? (
        <ul className="list-group list-group-flush">
          {suggestions.map((workout) => (
            <li className="list-group-item" key={workout.title}>
              <strong>{workout.title}</strong>
              {workout.reason ? <p className="mb-0">{workout.reason}</p> : null}
            </li>
          ))}
        </ul>
      ) : suggestions ? <p>No workout suggestions yet.</p> : null}
    </CapabilityCard>
  );
}
