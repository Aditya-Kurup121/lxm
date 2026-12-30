import { useState } from 'react';
import { platforms, type PlatformId } from '../content';
import Scene from './Scene';

export default function MaterialShowcase() {
  const [platform, setPlatform] = useState<PlatformId>('metal');
  return (
    <>
      <div data-stage data-material-stage className="relative mt-8 h-[50vh] min-h-72 lg:h-[74vh]">
        <img key={platform} src={`/stills/finish-${platform}.webp`} alt="" loading="lazy" width="2160" height="999" className="still absolute inset-0 h-full w-full object-contain" />
        <Scene name="material" finish={platform} />
      </div>
      <fieldset className="mt-4 grid gap-4 px-edge pb-16 md:pb-24 lg:grid-cols-2 lg:gap-6">
        <legend className="sr-only">Choose a material platform</legend>
        {platforms.map((p) => (
          <label key={p.id} className="group relative isolate cursor-pointer overflow-hidden rounded-card border border-graphite/35 px-6 py-8 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-graphite md:px-9 lg:py-11">
            <input type="radio" name="platform" value={p.id} checked={platform === p.id} onChange={() => setPlatform(p.id)} aria-describedby={`platform-${p.id}`} className="peer sr-only" />
            <span aria-hidden="true" className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-midnight transition-transform duration-500 ease-settle peer-checked:scale-y-100" />
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-ember transition-transform delay-150 duration-700 ease-settle peer-checked:scale-x-100" />
            <span className="font-display block text-[clamp(1.6rem,2.8vw,2.8rem)] leading-tight font-semibold tracking-[-0.035em] transition-colors duration-500 peer-checked:text-offwhite">{p.name}</span>
            <span id={`platform-${p.id}`} className="mt-3 block max-w-[34rem] leading-relaxed text-graphite transition-colors duration-500 peer-checked:text-titanium">{p.text}</span>
          </label>
        ))}
      </fieldset>
    </>
  );
}
