import { useEffect, useRef, type RefObject } from 'react';

export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  onClose: () => void,
  enabled = true,
) {
  const saved = useRef(onClose);
  saved.current = onClose;

  useEffect(() => {
    if (!enabled) return;
    function handle(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) saved.current();
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [enabled]);
}
