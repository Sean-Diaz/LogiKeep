import { useEffect, useState } from 'react';

// Returns the value only after the user stops changing it for `delay` ms.
// This stops a request being sent on every single keystroke while searching.
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}