import { animate, inView, scroll, stagger } from 'motion';

/** Interface motion: hero headline, section titles, the statement in About, and the closing picture. */
if (document.documentElement.dataset.motion === 'full') {
  const settle = [0.2, 0.7, 0.1, 1] as const;

  if (scrollY < innerHeight / 2) {
    animate('[data-hero-line]', { transform: ['translateY(105%)', 'translateY(0%)'] }, { duration: 1.1, delay: stagger(0.12), ease: settle });
    animate('[data-hero-rest]', { opacity: [0, 1] }, { duration: 0.9, delay: 0.7 });
  }

  const text = document.querySelector<HTMLElement>('[data-lines]');
  if (text) {
    const words = text.textContent!.trim().split(/\s+/);
    text.innerHTML = `<span class="sr-only">${words.join(' ')}</span><span aria-hidden="true">${words.map((w) => `<span data-word>${w}</span>`).join(' ')}</span>`;
    const parts = text.querySelectorAll<HTMLElement>('[data-word]');
    parts.forEach((p) => { p.style.opacity = '0.18'; });
    inView(text, () => { animate(parts, { opacity: 1 }, { duration: 0.5, delay: stagger(0.045) }); }, { amount: 0.6 });
  }

  document.querySelectorAll<HTMLElement>('[data-rise]').forEach((title) => {
    const lines = title.querySelectorAll<HTMLElement>('.line > span');
    lines.forEach((l) => { l.style.transform = 'translateY(110%)'; });
    inView(title, () => { animate(lines, { transform: ['translateY(110%)', 'translateY(0%)'] }, { duration: 0.95, delay: stagger(0.1), ease: settle }); }, { amount: 0.3 });
  });

  const drift = (box: Element | null, img: Element | null, from: string, to: string) => {
    if (box && img) scroll(animate(img, { transform: [from, to] }, { ease: 'linear' }), { target: box, offset: ['start end', 'end start'] });
  };
  const closing = document.querySelector('[data-closing]');
  drift(closing?.parentElement ?? null, closing, 'scale(1.18) translateY(-4%)', 'scale(1.04) translateY(2%)');
}
