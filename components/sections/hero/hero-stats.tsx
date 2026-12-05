import { Star } from "lucide-react";

const Dot = () => (
  <li aria-hidden="true" className="hidden text-ink/40 sm:list-item">
    ·
  </li>
);

export function HeroStats() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] tracking-[0.18em] text-ink/75 uppercase">
      <li className="flex items-center gap-3">
        <span className="flex gap-0.5 text-gold" aria-label="5 star rating">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="size-3 fill-current" strokeWidth={0} />
          ))}
        </span>
        <span className="font-semibold text-ink">4.9/5 rating</span>
      </li>
      <Dot />
      <li>15,000+ comparisons</li>
      <Dot />
      <li className="rounded-full bg-ink/8 px-3 py-1 font-semibold text-ink ring-1 ring-ink/10">
        Top 100 US providers
      </li>
    </ul>
  );
}
