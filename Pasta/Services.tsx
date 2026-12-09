import { ArrowUpRight } from "lucide-react";
import type { Service } from "@/lib/queries";
import { formatBRL } from "@/lib/time";
import { PLANS, SITE, waLink } from "@/lib/site";
import ServiceLink from "./ServiceLink";

export default function Services({ services }: { services: Service[] }) {
  const groups = services.reduce<Record<string, Service[]>>((acc, s) => {
    (acc[s.category] ??= []).push(s);
    return acc;
  }, {});

  return (
    <section id="servicos" className="relative border-t border-white/10 bg-coal py-28 lg:py-44">
      <div className="container-x grid gap-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p data-reveal className="label mb-6 text-brass">02 — Serviços</p>
            <h2 data-split className="font-display text-[clamp(2.6rem,6vw,5.2rem)] font-light leading-[1] tracking-[-0.02em]">
              A tabela <em>da casa.</em>
            </h2>
            <p data-reveal className="mt-8 max-w-xs text-bone">
              Escolha um serviço para seguir direto ao agendamento. Os valores são os praticados na barbearia.
            </p>
          </div>
        </div>

        <div className="lg:col-span-8 lg:col-start-5">
          {Object.entries(groups).map(([category, list]) => (
            <div key={category} className="mb-16 last:mb-0">
              <h3 data-reveal className="label mb-2 flex items-center gap-4 text-brass">
                {category}
                <span aria-hidden className="h-px flex-1 bg-white/10" />
              </h3>
              <ul data-stagger className="divide-y divide-white/[0.07]">
                {list.map((s) => (
                  <li key={s.id}>
                    <ServiceLink id={s.id} label={`Agendar ${s.name}, ${formatBRL(s.priceCents)}`}>
                      <span className="flex items-baseline gap-4">
                        <span className="font-display text-[1.45rem] font-light leading-tight transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2 sm:text-[1.9rem]">
                          {s.name}
                        </span>
                        <span aria-hidden className="leader" />
                        <span className="font-label text-2xl font-medium tracking-wide text-cream transition-colors group-hover:text-brass sm:text-[1.7rem]">
                          {formatBRL(s.priceCents)}
                        </span>
                        <ArrowUpRight aria-hidden size={18} className="hidden -translate-x-2 self-center text-brass opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100 sm:block" />
                      </span>
                      <span className="label mt-1 block text-[0.72rem] text-bone transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2">
                        {s.description ? `${s.description} · ` : ""}
                        {s.durationMin} min
                      </span>
                    </ServiceLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Planos mensais */}
      <div className="container-x mt-28 lg:mt-40">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p data-reveal className="label mb-4 text-brass">Planos mensais</p>
            <h3 data-split className="font-display text-[clamp(2rem,4.5vw,3.6rem)] font-light leading-none tracking-[-0.02em]">
              Para quem corta <em>todo mês.</em>
            </h3>
          </div>
          <p data-reveal className="max-w-xs text-sm text-bone">
            A contratação dos planos é combinada pelo WhatsApp {SITE.phoneDisplay}. Não há cobrança automática pelo site.
          </p>
        </div>
        <ul data-stagger className="grid border border-white/15 md:grid-cols-2 md:divide-x md:divide-white/15">
          {PLANS.map((p) => (
            <li key={p.id} className="flex flex-col justify-between gap-10 border-b border-white/15 p-8 last:border-b-0 md:border-b-0 lg:p-12">
              <div>
                <p className="label text-bone">{p.name}</p>
                <p className="font-display mt-4 text-[clamp(3.6rem,8vw,6.5rem)] font-light leading-none tracking-[-0.03em]">{p.price}</p>
                <p className="mt-3 text-bone">{p.detail}</p>
              </div>
              <a
                href={waLink(`Olá! Tenho interesse no plano mensal "${p.name}" (${p.price}). Pode me explicar como funciona?`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost self-start"
              >
                Quero este plano <ArrowUpRight size={18} strokeWidth={1.75} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
