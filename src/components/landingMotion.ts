import { gsap } from 'gsap';

export function animateLoop(loop: HTMLElement, signal: AbortSignal) {
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
    const rotate = gsap.quickTo(loop, 'rotation', { duration: .8, ease: 'power3.out' });
    const move = gsap.quickTo(loop, 'y', { duration: .7, ease: 'power3.out' });
    function follow(event: PointerEvent) {
      rotate((event.clientX / window.innerWidth - .5) * 11);
      move((event.clientY / window.innerHeight - .5) * 24);
    }
    function rest() { rotate(0); move(0); }
    document.addEventListener('pointermove', follow);
    document.addEventListener('pointerleave', rest);
    return () => {
      document.removeEventListener('pointermove', follow);
      document.removeEventListener('pointerleave', rest);
    };
  });
  signal.addEventListener('abort', () => media.revert(), { once: true });
}
