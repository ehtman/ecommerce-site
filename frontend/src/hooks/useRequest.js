/**
 * src/hooks/useRequest.js – load data from the API when a page opens (and when filters change).
 *
 * WHAT: const { data, meta, loading, error, reload } = useRequest(request)
 *       `request` is a function that returns an API promise, e.g. () => adminApi.coupons().
 * WHY:  Every admin page does the same dance: start loading → show skeletons → store the
 *       answer (or the error) → load again after a change. One hook = one correct version.
 * HOW:  1) Wrap `request` in useCallback in the page, listing the filters it uses. When a filter
 *          changes, useCallback returns a NEW function, and this hook loads again.
 *       2) `loading` is DERIVED: the result we hold belongs to an older request → we are loading.
 *          No setLoading(true) inside the effect (React's rules discourage synchronous setState
 *          in effects because it renders twice for nothing).
 *       3) RACE CONDITIONS: typing "mu" then "mug" fires two requests. If the "mu" answer
 *          arrives LAST it must not overwrite the "mug" results. The clean-up function marks
 *          the old request as `ignore`d, so only the newest answer is stored.
 * USED BY: every page in pages/admin/.
 * SEE: docs/concepts/19-data-tables-admin-ux-charts.md
 */
import { useCallback, useEffect, useState } from 'react';

export default function useRequest(request) {
  // `version` lets reload() run the SAME request again (e.g. after deleting a row)
  const [version, setVersion] = useState(0);
  // What we got back, plus WHICH request/version it belongs to
  const [result, setResult] = useState({ request: null, version: -1, data: null, meta: null });

  useEffect(() => {
    let ignore = false; // set to true when this request is outdated
    request()
      .then((res) => {
        if (!ignore) setResult({ request, version, data: res.data, meta: res.meta, error: '' });
      })
      .catch((err) => {
        // Keep the old data on screen (if any) and remember the error message
        if (!ignore) setResult((old) => ({ ...old, request, version, error: err.message }));
      });
    // Clean-up: React runs this before the next effect (new filters) or when the page closes
    return () => {
      ignore = true;
    };
  }, [request, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const loading = result.request !== request || result.version !== version;

  return {
    data: result.data,
    meta: result.meta || { page: 1, pages: 1, total: 0 }, // safe default for <Pagination>
    loading,
    error: loading ? '' : result.error || '',
    reload,
  };
}
