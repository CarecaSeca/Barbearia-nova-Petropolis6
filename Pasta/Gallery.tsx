"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Plus, X } from "lucide-react";
import { GALLERY, type GalleryItem } from "@/content/gallery";

/** Posição e proporção de cada tile no desktop (composição assimétrica, ritmo irregular). */
const LAYOUT = [
  "lg:col-span-6 lg:col-start-1 aspect-[4/5]",
  "lg:col-span-5 lg:col-start-8 lg:mt-40 aspect-[4/5]",
  "lg:col-span-4 lg:col-start-2 lg:mt-20 aspect-[4/3]",
  "lg:col-span-4 lg:col-start-8 lg:mt-48 aspect-[4/3]",
];

export default function Gallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<GalleryItem | null>(null);

  const open = (item: GalleryItem) => {
    setCurrent(item);
    dialog.current?.showModal();
  };

  return (
    <section id="galeria" className="relative overflow-hidden border-t border-white/10 py-28 lg:py-44">
      <div aria-hidden className="font-display pointer-events-none absolute -right-6 top-16 select-none text-[22vw] font-light italic leading-none text-white/[0.025]">
        Galeria
      </div>
      <div className="container-x relative">
        <div className="mb-16 max-w-2xl lg:mb-24">
          <p data-reveal className="label mb-6 text-brass">03 — Galeria</p>
          <h2 data-split className="font-display text-[clamp(2.6rem,6vw,5.2rem)] font-light leading-[1] tracking-[-0.02em]">
            O trabalho, <em>de perto.</em>
          </h2>
        </div>

        <ul className="grid gap-6 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-0">
          {GALLERY.map((item, i) => (
            <li key={item.id} data-reveal className={LAYOUT[i % LAYOUT.length]}>
              {item.src ? (
                <button
                  type="button"
                  onClick={() => open(item)}
                  aria-label={`Ampliar foto: ${item.alt}`}
                  className="group relative block size-full cursor-zoom-in overflow-hidden bg-graphite"
                >
                  <div data-parallax="5" className="absolute -inset-y-[6%] inset-x-0">
                    <Image
                      src={item.src}
                      alt={item.alt ?? ""}
                      fill
                      sizes="(min-width: 1024px) 45vw, 92vw"
                      className="object-cover transition-transform duration-[1400ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
                    />
                  </div>
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
                  <span className="label absolute bottom-4 left-4 flex translate-y-3 items-center gap-2 text-[0.75rem] text-cream opacity-0 transition-all duration-700 ease-[var(--ease-out-expo)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                    <Plus size={14} /> {item.caption}
                  </span>
                </button>
              ) : (
                <div
                  role="img"
                  aria-label="Espaço reservado para uma nova foto da barbearia"
                  className="relative grid size-full place-items-center border border-dashed border-white/20 bg-white/[0.02]"
                >
                  <span aria-hidden className="absolute left-3 top-3 size-3 border-l border-t border-brass" />
                  <span aria-hidden className="absolute bottom-3 right-3 size-3 border-b border-r border-brass" />
                  <span className="label text-center text-[0.72rem] text-bone">Novos registros<br />em breve</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      <dialog
        ref={dialog}
        onClose={() => setCurrent(null)}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        aria-label="Foto ampliada"
        className="m-auto max-h-[92svh] max-w-[min(92vw,60svh)] bg-transparent p-0 text-cream backdrop:bg-black/90"
      >
        {current?.src && (
          <div className="relative">
            <Image src={current.src} alt={current.alt ?? ""} width={current.width ?? 1080} height={current.height ?? 1350} sizes="92vw" className="max-h-[88svh] w-auto object-contain" />
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Fechar foto"
              className="absolute right-2 top-2 grid size-11 place-items-center bg-ink/80 backdrop-blur"
            >
              <X size={22} strokeWidth={1.5} />
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}
