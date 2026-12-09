import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "./globals.css";
import { SITE } from "@/lib/site";

const siteUrl = process.env.SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${SITE.name} — Corte, barba e cuidados especiais em São Bernardo do Campo`, template: `%s — ${SITE.name}` },
  description:
    "Barbearia Nova Petrópolis, na Rua Dom Luís, 296, em São Bernardo do Campo. Corte, barba, sobrancelha e coloração. Agende seu horário online.",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: SITE.name,
    title: `${SITE.name} — São Bernardo do Campo`,
    description: "Corte, barba e cuidados especiais. Agende seu horário online.",
    images: [{ url: "/images/hero.jpg", width: 1080, height: 1350 }],
  },
};

export const viewport: Viewport = { themeColor: "#0a0908", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Marca o documento como "com JS" antes da pintura, para esconder o estado inicial das animações sem piscar */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
