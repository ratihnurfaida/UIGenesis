export function attachHeroParallax(
  sectionEl: HTMLElement | null,
  bgEl: HTMLElement | null,
  cardEl: HTMLElement | null,
): () => void {
  if (!sectionEl || !bgEl || !cardEl) {
    return () => {};
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    bgEl.style.transform = '';
    cardEl.style.transform = '';
    return () => {};
  }

  let rafId = 0;

  const updatePositions = () => {
    rafId = 0;
    const rect = sectionEl.getBoundingClientRect();
    const scrolledPastTop = Math.max(0, -rect.top);
    const maxScroll = Math.max(0, sectionEl.offsetHeight - 80);
    const clampedScroll = Math.min(scrolledPastTop, maxScroll);

    // Counter-translate the background image downward at 1:1 scroll speed
    // so it stays completely stationary while the purple hero box moves up.
    bgEl.style.transform = `translate3d(0, ${clampedScroll}px, 0)`;

    // Give the purple hero card a smooth upward glide as the user scrolls down
    cardEl.style.transform = `translate3d(0, ${-clampedScroll * 0.14}px, 0)`;
  };

  const onScroll = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(updatePositions);
    }
  };

  updatePositions();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
    }
    bgEl.style.transform = '';
    cardEl.style.transform = '';
  };
}
