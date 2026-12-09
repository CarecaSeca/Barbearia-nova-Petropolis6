/**
 * Galeria. Para adicionar uma foto real:
 *  1. Coloque o arquivo em /public/galeria (ex.: /public/galeria/corte-01.jpg)
 *  2. Troque um item "reservado" por { src: "/galeria/corte-01.jpg", alt: "...", width: 1080, height: 1350 }
 * Itens sem `src` aparecem como espaços reservados — nenhuma imagem genérica é usada no lugar de trabalhos reais.
 */
export interface GalleryItem {
  id: string;
  src?: string;
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
}

export const GALLERY: GalleryItem[] = [
  {
    id: "atendimento",
    src: "/images/galeria-atendimento.jpg",
    alt: "Barbeiro finalizando a barba de um cliente reclinado na cadeira",
    caption: "Barba",
    width: 1080,
    height: 1350,
  },
  {
    id: "degrade",
    src: "/images/galeria-degrade.jpg",
    alt: "Corte degradê com barba, visto de perfil",
    caption: "Degradê",
    width: 1080,
    height: 1350,
  },
  { id: "reservado-1" },
  { id: "reservado-2" },
];
