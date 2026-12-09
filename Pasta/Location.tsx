import { ArrowUpRight, Phone } from "lucide-react";
import { ADDRESS_LINE, MAPS_DIRECTIONS, MAPS_EMBED, MAPS_LINK, SITE, WA_GENERAL } from "@/lib/site";
import { WEEKDAYS } from "@/lib/time";
import { hoursGroups, type HoursInput } from "@/lib/hours-format";

export default function Location({ hours }: { hours: HoursInput[] }) {
  const groups = hoursGroups(hours);
  const full = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  const ordered = [1, 2, 3, 4, 5, 6, 0].map((d) => hours.find((h) => h.weekday === d)).filter(Boolean) as HoursInput[];

  return (
    <section id="localizacao" className="relative border-t border-white/10 bg-coal py-28 lg:py-44">
      <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <p data-reveal className="label mb-6 text-brass">05 — Localização</p>
          <h2 data-split className="font-display text-[clamp(2.6rem,6vw,5.2rem)] font-light leading-[1] tracking-[-0.02em]">
            Rua Dom Luís, <em>296.</em>
          </h2>
          <address data-reveal className="mt-8 not-italic text-bone">
            {SITE.address.district}<br />
            {SITE.address.city} — {SITE.address.state}
          </address>

          <div data-reveal className="mt-10 flex flex-wrap gap-4">
            <a href={MAPS_DIRECTIONS} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              Como chegar <ArrowUpRight size={18} strokeWidth={1.75} />
            </a>
            <a href={MAPS_LINK} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Abrir no Google Maps</a>
          </div>

          <dl data-stagger className="mt-14 divide-y divide-white/10 border-y border-white/10">
            <div className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr]">
              <dt className="label text-brass">Horários</dt>
              <dd>
                <ul>
                  {ordered.map((h) => (
                    <li key={h.weekday} className="flex justify-between gap-6 py-0.5 sm:max-w-xs">
                      <span className="text-bone">{WEEKDAYS[h.weekday]}</span>
                      <span>{h.isOpen ? `${full(h.openMin)}–${full(h.closeMin)}` : "Fechado"}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr]">
              <dt className="label text-brass">Contato</dt>
              <dd className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <a className="link-u inline-flex items-center gap-2 whitespace-nowrap" href={`tel:+${SITE.phoneDigits}`}><Phone size={15} /> {SITE.phoneDisplay}</a>
                <a className="link-u" href={WA_GENERAL} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr]">
              <dt className="label text-brass">Facilidades</dt>
              <dd>{SITE.amenities.join(" · ")}</dd>
            </div>
          </dl>
          <p className="sr-only">Funcionamento: {groups.map((g) => `${g.days} ${g.time}`).join(", ")}</p>
        </div>

        <div data-reveal className="lg:col-span-7">
          <div className="relative aspect-[4/5] w-full overflow-hidden border border-white/15 sm:aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-[34rem]">
            <iframe
              title={`Mapa: ${ADDRESS_LINE}`}
              src={MAPS_EMBED}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 size-full border-0 [filter:grayscale(1)_invert(0.92)_contrast(0.85)_sepia(0.25)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
