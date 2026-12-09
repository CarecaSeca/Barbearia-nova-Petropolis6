import Image from "next/image";

const FACTS: [string, string][] = [
  ["Atendimento", "Corte, barba, sobrancelha e coloração"],
  ["Serviços premium", "Design e aerógrafo · Vapor e massagem"],
  ["Planos", "Mensais, com 4 cortes por mês"],
  ["Pagamento", "Pix aceito"],
  ["Estacionamento", "Na rua"],
];

export default function About() {
  return (
    <section id="sobre" className="relative border-t border-white/10 py-28 lg:py-44">
      <div className="container-x grid gap-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <div className="relative aspect-[4/5] w-full max-w-md overflow-hidden bg-graphite lg:max-w-none">
              <div data-parallax="6" className="absolute -inset-y-[8%] inset-x-0">
                <Image
                  src="/images/sobre.jpg"
                  alt="Corte degradê finalizado, de perfil, em frente ao espelho da barbearia"
                  fill
                  sizes="(min-width: 1024px) 40vw, 90vw"
                  className="object-cover"
                />
              </div>
              <div aria-hidden className="absolute inset-0 ring-1 ring-inset ring-white/10" />
            </div>
            <p className="label mt-4 text-[0.72rem] text-bone">Rua Dom Luís, 296 · Nova Petrópolis</p>
          </div>
        </div>

        <div className="lg:col-span-6 lg:col-start-7 lg:pt-24">
          <p data-reveal className="label mb-6 text-brass">01 — A barbearia</p>
          <h2 data-split className="font-display text-[clamp(2.4rem,6vw,5rem)] font-light leading-[1.02] tracking-[-0.02em]">
            Corte, barba e cuidados <em className="text-cream">especiais.</em>
          </h2>
          <p data-reveal className="mt-10 max-w-xl text-bone">
            A Barbearia Nova Petrópolis atende na Rua Dom Luís, em São Bernardo do Campo. Do corte à barba, da
            sobrancelha à coloração, o horário é reservado direto pelo site e o atendimento acontece no seu tempo.
          </p>
          <blockquote data-reveal className="font-display mt-14 border-l border-brass pl-6 text-[1.7rem] font-light italic leading-snug text-cream lg:text-3xl">
            Venha ter uma experiência completamente diferente.
          </blockquote>

          <dl data-stagger className="mt-16 divide-y divide-white/10 border-y border-white/10">
            {FACTS.map(([k, v]) => (
              <div key={k} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
                <dt className="label text-brass">{k}</dt>
                <dd className="text-cream">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
