import { useEffect, useState } from 'react';

/**
 * Whole seconds left until a time in epoch milliseconds, updated every second.
 * Remount the component (with `key`) to count down to a different time.
 */
export function useSecondsUntil(target: number): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= target) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [target]);

  return Math.max(0, Math.ceil((target - now) / 1000));
}
