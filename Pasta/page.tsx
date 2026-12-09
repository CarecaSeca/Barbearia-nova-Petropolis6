import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Services from "@/components/Services";
import Gallery from "@/components/Gallery";
import Booking from "@/components/Booking";
import Location from "@/components/Location";
import Footer from "@/components/Footer";
import Motion from "@/components/Motion";
import SmoothScroll from "@/components/SmoothScroll";
import { listHours, listProfessionals, listServices, type HoursRow, type Professional, type Service } from "@/lib/queries";
import { hoursGroups } from "@/lib/hours-format";
import { ADDRESS_LINE, SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

const FALLBACK_HOURS: HoursRow[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday, isOpen: true, openMin: 9 * 60, closeMin: weekday === 0 ? 16 * 60 : 19 * 60,
}));

export default async function Home() {
  let dbDown = false;
  const [services, professionals, hours] = await Promise.all([listServices(), listProfessionals(), listHours()]).catch((e) => {
    console.error("Falha ao ler o banco de dados", e);
    dbDown = true;
    return [[], [], FALLBACK_HOURS] as [Service[], Professional[], HoursRow[]];
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BarberShop",
    name: SITE.name,
    telephone: `+${SITE.phoneDigits}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.city,
      addressRegion: SITE.address.state,
      addressCountry: "BR",
    },
    description: `Corte, barba e cuidados especiais. ${ADDRESS_LINE}`,
    paymentAccepted: "Pix",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-cream focus:px-4 focus:py-2 focus:text-ink">
        Ir para o conteúdo
      </a>
      <SmoothScroll />
      <Nav />
      <main id="conteudo">
        <Hero hours={hoursGroups(hours)} />
        <About />
        {!dbDown && <Services services={services} />}
        <Gallery />
        <Booking
          services={services.map(({ id, name, category, description, priceCents, durationMin }) => ({ id, name, category, description, priceCents, durationMin }))}
          professionals={professionals.map(({ id, name }) => ({ id, name }))}
          unavailable={dbDown || services.length === 0 || professionals.length === 0}
        />
        <Location hours={hours} />
      </main>
      <Footer />
      <Motion />
    </>
  );
}
