/**
 * src/hooks/useDebounce.js – our first CUSTOM HOOK: "give me this value, but only once it
 * has stopped changing for a moment".
 *
 * WHAT: const debounced = useDebounce(value, 400)
 *       `debounced` follows `value`, but only after `value` stayed the same for 400 ms.
 * WHY:  Typing "shoes" fires 5 changes (s, sh, sho, shoe, shoes). Searching on every key
 *       press would send 5 requests and make the results flicker. DEBOUNCING waits until
 *       the user pauses, then sends ONE request for "shoes".
 * HOW:  Every time `value` changes, the effect starts a timer. If `value` changes again
 *       before the timer fires, React runs the CLEANUP function first, which cancels the old
 *       timer. So only the LAST timer survives and updates `debounced`.
 * CUSTOM HOOK? A plain function whose name starts with "use" and that calls other hooks.
 *       It lets several components share stateful logic (here: ShopPage's search box and the
 *       price inputs of FilterSidebar).
 * USED BY: pages/public/ShopPage.jsx, components/product/FilterSidebar.jsx.
 * SEE: docs/concepts/12-url-state-and-debouncing.md
 */
import { useEffect, useState } from 'react';

export default function useDebounce(value, delay = 400) {
  // Starts equal to `value`, so the first render needs no waiting
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    // Copy the latest value into `debounced` after `delay` ms of quiet…
    const id = setTimeout(() => setDebounced(value), delay);
    // …unless `value` (or `delay`) changes first: then this cleanup cancels the timer
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

/**
 * A text box whose value lives in the URL, but which only WRITES to the URL once the user
 * pauses typing. Returns [draft, setDraft] to use like useState in an <input>.
 *
 *   const [search, setSearch] = useDebouncedParam(params.get('keyword') || '',
 *     (value) => setParam('keyword', value));
 *
 * Two values are involved:
 *   - urlValue: the value in the URL (the "truth" the products are loaded with)
 *   - draft:    what is in the box right now (changes on every key press)
 * 1) Typing changes only `draft`. After `delay` ms of quiet, `commit(draft)` writes it to
 *    the URL, which makes the page load new results.
 * 2) When the URL changes from OUTSIDE (the "Clear filters" button, the browser's Back
 *    button), the box must show the new URL value. We remember the last URL value we saw
 *    and, when it differs, update `draft` right away DURING RENDER. React allows this
 *    "adjust state when a prop changes" pattern: it throws the half-finished render away
 *    and renders again with the new state, before anything reaches the screen.
 *
 * USED BY: pages/public/ShopPage.jsx (search box), components/product/FilterSidebar.jsx (prices).
 */
export function useDebouncedParam(urlValue, commit, delay = 400) {
  const [draft, setDraft] = useState(urlValue);
  const [lastUrlValue, setLastUrlValue] = useState(urlValue);
  if (urlValue !== lastUrlValue) {
    setLastUrlValue(urlValue); // the URL moved on its own…
    setDraft(urlValue); // …so the box follows it
  }

  const debounced = useDebounce(draft, delay);

  useEffect(() => {
    // Commit only when the debounced value has CAUGHT UP with the box (the user paused) and
    // it is really new. The first check also stops an OLD debounced value from being written
    // back right after the URL was cleared from outside.
    if (debounced === draft && debounced !== urlValue) commit(debounced);
  }, [debounced, draft, urlValue, commit]);

  return [draft, setDraft];
}
