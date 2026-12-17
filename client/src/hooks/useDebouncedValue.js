import { useEffect, useState } from 'react';

/**
 * Delays updating the returned value until `delayMs` has passed
 * without new input changes (prevents firing an API call per keystroke).
 */
export function useDebouncedValue(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
