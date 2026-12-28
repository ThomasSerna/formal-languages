import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
let suspended = false;

export function animateCover(root: HTMLElement, signal: AbortSignal) {
  if (suspended) ScrollTrigger.enable();
  suspended = false;
  const media = gsap.matchMedia();
  const cover = root.querySelector<HTMLElement>('.cover')!;
  const art = root.querySelector<HTMLElement>('.plate-tilt')!;
  const models = root.querySelector<HTMLElement>('#explorar')!;

  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.plate', {
      rotation: 19, yPercent: 16, ease: 'none',
      scrollTrigger: { trigger: cover, start: 'top top', end: 'bottom top', scrub: true },
    });
    gsap.from('.model-art', {
      clipPath: 'inset(0 100% 0 0)', rotation: -14, ease: 'none',
      scrollTrigger: { trigger: models, start: 'top 85%', end: 'clamp(top 18%)', scrub: true },
    });
    gsap.from('.model-row', {
      y: 36, stagger: .06, duration: .68, ease: 'power3.out',
      scrollTrigger: { trigger: models, start: 'top 85%', once: true },
    });
  }, root);

  media.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
    const rotate = gsap.quickTo(art, 'rotation', { duration: .85, ease: 'power3.out' });
    const move = gsap.quickTo(art, 'y', { duration: .75, ease: 'power3.out' });
    function follow(event: PointerEvent) {
      const bounds = cover.getBoundingClientRect();
      rotate(((event.clientX - bounds.left) / bounds.width - .5) * 17);
      move(((event.clientY - bounds.top) / bounds.height - .5) * 36);
    }
    function rest() { rotate(0); move(0); }
    cover.addEventListener('pointermove', follow);
    cover.addEventListener('pointerleave', rest);
    return () => {
      cover.removeEventListener('pointermove', follow);
      cover.removeEventListener('pointerleave', rest);
    };
  });
  signal.addEventListener('abort', () => {
    media.revert();
    // Only the landing page uses ScrollTrigger. Stop its global scroll polling.
    ScrollTrigger.disable();
    suspended = true;
  }, { once: true });
}
