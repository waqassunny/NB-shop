import { useEffect, useRef, useState } from 'react';

/**
 * Tracks whether a section is currently near/inside the viewport AND the tab is visible.
 * Used to pause background timers/auto-sliders so scrolling and initial load stay fast.
 */
export function useInViewport<T extends HTMLElement = HTMLElement>(rootMargin = '300px') {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const marginPx = Number.parseInt(rootMargin, 10) || 300;
    const rect = el.getBoundingClientRect();
    let isIntersecting =
      rect.bottom >= -marginPx && rect.top <= window.innerHeight + marginPx;

    const sync = () => {
      setInView(isIntersecting && !document.hidden);
    };

    sync();

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isIntersecting = entry.isIntersecting;
        sync();
      },
      { rootMargin, threshold: 0 }
    );

    observer.observe(el);
    document.addEventListener('visibilitychange', sync);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [rootMargin]);

  return { ref, inView };
}
