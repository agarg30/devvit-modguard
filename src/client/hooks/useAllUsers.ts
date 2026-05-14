import { useState, useEffect } from 'react';
import type { AllUsersResponse } from '../../shared/api';

export function useAllUsers() {
  const [data, setData] = useState<AllUsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/users')
      .then((r) => r.json())
      .then((json) => {
        if (json.type === 'all-users') {
          setData(json as AllUsersResponse);
        } else {
          setError(json.message ?? 'Failed to load users');
        }
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}
