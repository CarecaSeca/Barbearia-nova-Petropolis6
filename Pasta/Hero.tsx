import Image from "next/image";
import { ArrowDownRight } from "lucide-react";
import { SITE } from "@/lib/site";

export default function Hero({ hours }: { hours: { days: string; time: string }[] }) {
  return (
    <section id="inicio" className="relative isolate min-h-[100svh] overflow-hidden bg-ink">
      {/* Fotografia real da barbearia: tela cheia no mobile, 60% à direita no desktop */}
      <div className="absolute inset-0 overflow-hidden lg:left-auto lg:w-[62%]">
        <div data-hero="photo" className="absolute inset-0 will-change-transform [clip-path:inset(0_0_0_0)]">
          <Image
            src="/images/hero.jpg"
            alt="Barbeiro aparando a barba de um cliente reclinado na Barbearia Nova Petrópolis"
            fill
            priority
            quality={85}
            sizes="(min-width: 1024px) 62vw, 100vw"
            className="object-cover object-[36%_32%] lg:object-[50%_32%]"
          />
        </div>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25 lg:bg-gradient-to-r lg:from-ink lg:via-ink/35 lg:to-ink/5" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink/80 to-transparent" />
        <div aria-hidden data-hero="cover" className="absolute inset-0 bg-ink" />
      </div>

      <div data-hero-content className="container-x relative z-10 flex min-h-[100svh] flex-col justify-end pb-32 pt-28 lg:justify-center lg:pb-36">
        <div data-hero="rule" className="mb-6 h-px w-24 bg-brass lg:mb-8" />
        <p data-hero="fade" className="label mb-5 text-brass lg:mb-7">
          Barbearia · {SITE.address.city}
        </p>

        <h1 aria-label="Nova Petrópolis" className="font-display font-light leading-[0.88] tracking-[-0.03em]">
          <span aria-hidden className="hero-mask block text-[clamp(3.6rem,17vw,6rem)] lg:text-[clamp(6.5rem,12.5vw,13.5rem)]">
            <span data-hero="line" className="block">Nova</span>
          </span>
          <span aria-hidden className="hero-mask block text-[clamp(3.6rem,17vw,6rem)] lg:ml-[9vw] lg:text-[clamp(6.5rem,12.5vw,13.5rem)]">
            <span data-hero="line" className="block italic text-cream">Petrópolis</span>
          </span>
        </h1>

        <p data-hero="fade" className="font-display mt-7 max-w-[22rem] text-[1.35rem] font-light leading-snug text-bone lg:mt-10 lg:max-w-md lg:text-2xl">
          Corte, barba e cuidados especiais.
        </p>

        <div data-hero="fade" className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 lg:mt-10">
          <a href="#agendar" className="btn btn-primary">
            Agendar horário <ArrowDownRight size={18} strokeWidth={1.75} />
          </a>
          <a href="#servicos" className="label link-u text-cream">Ver serviços e preços</a>
        </div>
      </div>

      {/* Faixa inferior: horários + indicador de rolagem */}
      <div data-hero="fade" className="absolute inset-x-0 bottom-0 z-10">
        <div className="container-x flex items-end justify-between gap-6 pb-6 lg:pb-8">
          <ul className="label flex flex-col gap-1 text-[0.72rem] text-bone sm:flex-row sm:gap-6 lg:text-[0.78rem]">
            {hours.map((g) => (
              <li key={g.days}>
                <span className="text-cream">{g.days}</span> {g.time}
              </li>
            ))}
          </ul>
          <a href="#sobre" aria-label="Rolar para a próxima seção" className="group flex items-center gap-3 text-bone">
            <span className="label hidden text-[0.7rem] sm:block">Role</span>
            <span aria-hidden className="scroll-cue relative block h-12 w-px overflow-hidden bg-white/20" />
          </a>
        </div>
      </div>
    </section>
  );
}
