import { useEffect, useRef, useState } from 'react';
import { capabilities, type CapabilityId } from '../content';
import Scene from './Scene';

/** The text scrolls normally; the model beside it changes to match whichever area is being read. */
export default function CapabilityShowcase() {
  const [active, setActive] = useState<CapabilityId>('marine');
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // On phones the model covers the top half, so the reading line sits lower.
    const phone = matchMedia('(max-width: 1023px)');
    let watch: IntersectionObserver;
    const start = () => {
      watch?.disconnect();
      watch = new IntersectionObserver((entries) => entries.forEach((e) => {
        if (e.isIntersecting) setActive((e.target as HTMLElement).dataset.capability as CapabilityId);
      }), { rootMargin: phone.matches ? '-74% 0px -25% 0px' : '-50% 0px -49% 0px' });
      list.current!.querySelectorAll('[data-capability]').forEach((a) => watch.observe(a));
    };
    start();
    phone.addEventListener('change', start);
    return () => { watch.disconnect(); phone.removeEventListener('change', start); };
  }, []);

  return (
    <div className="relative lg:grid lg:grid-cols-[5fr_7fr]">
      <div data-stage data-capability-stage={active} className="sticky top-20 z-10 h-[46svh] bg-midnight lg:order-2 lg:h-[calc(100svh-5rem)]">
        {capabilities.map((c) => (
          <img key={c.id} src={`/stills/cap-${c.id}.webp`} alt={c.alt} aria-hidden={active !== c.id} loading="lazy" width="1260" height="1350"
            className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${active === c.id ? 'still' : 'opacity-0'}`} />
        ))}
        <Scene name="capability" active={active} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full h-10 bg-linear-to-b from-midnight to-transparent lg:hidden" />
      </div>
      <div ref={list} className="px-edge lg:order-1 lg:pr-0">
        {capabilities.map((c) => (
          <article key={c.id} data-capability={c.id} className="flex min-h-[52svh] flex-col justify-center py-10 lg:min-h-[88vh]">
            <div className={`transition-opacity duration-500 ${active === c.id ? '' : 'lg:opacity-40'}`}>
              <h3 className="text-[clamp(2rem,3.6vw,3.6rem)] leading-none font-semibold tracking-[-0.04em]">{c.name}</h3>
              <p className="mt-5 max-w-[27rem] text-lg leading-relaxed text-titanium">{c.text}</p>
              <a href={c.link.href} className="link link-marked mt-3 font-semibold">{c.link.label}</a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
