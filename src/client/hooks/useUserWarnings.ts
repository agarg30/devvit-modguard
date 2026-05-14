import { useState, useEffect } from 'react';
import type { UserWarningsResponse } from '../../shared/api';

export function useUserWarnings(username: string) {
  const [data, setData] = useState<UserWarningsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWarnings = () => {
    setLoading(true);
    fetch(`/api/user/${encodeURIComponent(username)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.type === 'user-warnings') {
          setData(json as UserWarningsResponse);
        } else {
          setError(json.message ?? 'Failed to load warnings');
        }
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (username) fetchWarnings();
  }, [username]);

  const removeWarning = async (warningId: string) => {
    try {
      const res = await fetch(
        `/api/user/${encodeURIComponent(username)}/warning/${encodeURIComponent(warningId)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        fetchWarnings();
      }
    } catch (e) {
      console.error('Failed to remove warning:', e);
    }
  };

  return { data, loading, error, removeWarning };
}
