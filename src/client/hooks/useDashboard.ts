import { useState, useEffect } from 'react';
import type { DashboardInitResponse } from '../../shared/api';

export function useDashboard() {
  const [data, setData] = useState<DashboardInitResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/init')
      .then((r) => r.json())
      .then((json) => {
        if (json.type === 'init') {
          setData(json as DashboardInitResponse);
        } else {
          setError(json.message ?? 'Failed to load');
        }
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}
