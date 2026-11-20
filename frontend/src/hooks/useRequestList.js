import { useCallback, useEffect, useState } from 'react';
import { fetchAdminRequests } from '../services/adminApi';
import { errorMessage } from '../services/inventoryApi';
import { useToast } from './useToast';

const EMPTY = { data: [], total: 0 };

// Loads a page of admin requests and reloads when a filter changes.
export function useRequestList({ status, search, course, item, from, to, page, limit = 10 }) {
  const toast = useToast();
  const [result, setResult] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [key, setKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchAdminRequests({ status, search, course, item, from, to, page, limit })
      .then((res) => { if (!cancelled) setResult(res); })
      .catch((err) => {
        if (cancelled) return;
        setResult(EMPTY);
        toast.error(errorMessage(err, 'Could not load the requests.'));
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [status, search, course, item, from, to, page, limit, key, toast]);

  const reload = useCallback(() => setKey((k) => k + 1), []);
  return { result, loading, reload };
}