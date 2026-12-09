/**
 * Dados fixos da barbearia (confirmados pelo proprietário).
 * Serviços, preços, horários e profissionais NÃO ficam aqui: são editados no painel /admin.
 */
export const SITE = {
  name: "Barbearia Nova Petrópolis",
  shortName: "Nova Petrópolis",
  phoneDisplay: "(11) 94772-3515",
  phoneDigits: "5511947723515",
  address: {
    street: "Rua Dom Luís, 296",
    district: "Nova Petrópolis",
    city: "São Bernardo do Campo",
    state: "SP",
  },
  amenities: ["Aceitamos Pix", "Estacionamento na rua"],
} as const;

export const ADDRESS_LINE = `${SITE.address.street} — ${SITE.address.district}, ${SITE.address.city} — ${SITE.address.state}`;

const MAPS_QUERY = `${SITE.address.street}, ${SITE.address.district}, ${SITE.address.city} - ${SITE.address.state}`;
export const MAPS_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAPS_QUERY)}`;
export const MAPS_DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(MAPS_QUERY)}`;
export const MAPS_EMBED = `https://www.google.com/maps?q=${encodeURIComponent(MAPS_QUERY)}&output=embed`;

export function waLink(text: string) {
  return `https://wa.me/${SITE.phoneDigits}?text=${encodeURIComponent(text)}`;
}

export const WA_GENERAL = waLink("Olá! Vim pelo site da Barbearia Nova Petrópolis e gostaria de tirar uma dúvida.");

/**
 * Planos mensais (conforme material de divulgação da barbearia).
 * A contratação é feita pelo WhatsApp: não existe cobrança recorrente no site.
 */
export const PLANS = [
  { id: "solo-cabelo", name: "Solo cabelo", price: "R$ 100", detail: "4 cortes de cabelo por mês" },
  { id: "cabelo-e-barba", name: "Cabelo e barba", price: "R$ 150", detail: "4 cortes de cabelo e barba por mês" },
] as const;

export const NAV = [
  { id: "inicio", label: "Início" },
  { id: "sobre", label: "Sobre" },
  { id: "servicos", label: "Serviços" },
  { id: "galeria", label: "Galeria" },
  { id: "agendar", label: "Agendamento" },
  { id: "localizacao", label: "Localização" },
] as const;
