/**
 * Tests for src/hooks/useDebounce.js.
 *
 * FAKE TIMERS: vi.useFakeTimers() replaces setTimeout with a fake clock that only moves
 * when WE say so (vi.advanceTimersByTime(ms)). A 400 ms debounce is then tested instantly
 * and exactly: "nothing at 399 ms, the new value at 400 ms".
 * renderHook() runs a hook inside a tiny test component; `rerender(newProps)` simulates
 * the component rendering again with new values. act() makes React finish its updates.
 */
import { act, renderHook } from '@testing-library/react';
import useDebounce, { useDebouncedParam } from '../../src/hooks/useDebounce';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useDebounce', () => {
  it('returns the first value immediately', () => {
    const { result } = renderHook(() => useDebounce('a', 400));
    expect(result.current).toBe('a');
  });

  it('updates only after the value stopped changing for `delay` ms', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 400), {
      initialProps: { value: 's' },
    });
    rerender({ value: 'sh' });
    act(() => vi.advanceTimersByTime(300));
    rerender({ value: 'sho' }); // typed again before 400 ms → the timer starts over
    act(() => vi.advanceTimersByTime(399));
    expect(result.current).toBe('s'); // still the old value
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe('sho'); // 400 ms of quiet → updated, 'sh' was skipped
  });

  it('uses 400 ms by default', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value), {
      initialProps: { value: 1 },
    });
    rerender({ value: 2 });
    act(() => vi.advanceTimersByTime(400));
    expect(result.current).toBe(2);
  });
});

describe('useDebouncedParam', () => {
  // Renders the hook with a URL value and a commit spy
  const setup = (urlValue = '') => {
    const commit = vi.fn();
    const hook = renderHook(({ url }) => useDebouncedParam(url, commit, 400), {
      initialProps: { url: urlValue },
    });
    return { commit, ...hook };
  };

  it('starts with the URL value and does not commit it again', () => {
    const { result, commit } = setup('shoes');
    expect(result.current[0]).toBe('shoes');
    act(() => vi.advanceTimersByTime(1000));
    expect(commit).not.toHaveBeenCalled();
  });

  it('commits ONCE, after the user paused typing', () => {
    const { result, commit } = setup();
    act(() => result.current[1]('s'));
    act(() => result.current[1]('sh'));
    act(() => vi.advanceTimersByTime(200));
    act(() => result.current[1]('shoe'));
    expect(result.current[0]).toBe('shoe'); // the box shows every key press at once
    act(() => vi.advanceTimersByTime(400));
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledWith('shoe');
  });

  it('follows the URL when it changes from outside, without writing the old text back', () => {
    const { result, commit, rerender } = setup();
    act(() => result.current[1]('500'));
    act(() => vi.advanceTimersByTime(400));
    expect(commit).toHaveBeenCalledWith('500');
    rerender({ url: '500' }); // the URL now holds the committed value

    rerender({ url: '' }); // "Clear filters" / Back button
    expect(result.current[0]).toBe('');
    act(() => vi.advanceTimersByTime(1000));
    expect(commit).toHaveBeenCalledTimes(1); // '500' was NOT written back
  });
});
