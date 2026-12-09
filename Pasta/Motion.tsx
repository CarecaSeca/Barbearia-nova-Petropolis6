"use client";
import { useEffect } from "react";
import { registerGsap } from "@/lib/gsap";

/**
 * Orquestra todas as animações da página a partir de atributos de dados:
 *  [data-hero="..."]   abertura cinematográfica (uma vez, sem travar a rolagem)
 *  [data-split]        título revelado linha a linha (SplitText com máscara)
 *  [data-reveal]       entrada simples (fade + subida curta)
 *  [data-stagger]      filhos diretos entram em sequência
 *  [data-parallax]     parallax moderado (filho interno de um container com overflow oculto)
 * Só anima transform/opacity. Tudo é revertido no unmount (matchMedia.revert).
 */
export default function Motion() {
  useEffect(() => {
    const { gsap, ScrollTrigger, SplitText } = registerGsap();
    const root = document.documentElement;
    const mm = gsap.matchMedia();

    mm.add(
      { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)", wide: "(min-width: 1024px)" },
      (ctx) => {
        const { motion, wide } = ctx.conditions as { motion: boolean; reduce: boolean; wide: boolean };
        if (!motion) {
          root.setAttribute("data-hero-done", "1");
          gsap.set("[data-reveal], [data-split], [data-stagger] > *, [data-hero]", { opacity: 1 });
          return;
        }
        root.setAttribute("data-hero-done", "1");
        const q = <T extends Element = HTMLElement>(s: string) => gsap.utils.toArray<T>(s);

        /* ---------- Hero ---------- */
        const hero = document.querySelector<HTMLElement>("#inicio");
        if (hero) {
          const photo = hero.querySelector<HTMLElement>('[data-hero="photo"]');
          const cover = hero.querySelector<HTMLElement>('[data-hero="cover"]');
          const rule = hero.querySelector<HTMLElement>('[data-hero="rule"]');
          const lines = hero.querySelectorAll<HTMLElement>('[data-hero="line"]');
          const fades = hero.querySelectorAll<HTMLElement>('[data-hero="fade"]');
          const nav = document.querySelector<HTMLElement>("[data-nav]");

          gsap.set([photo, cover, rule, ...lines, ...fades].filter(Boolean), { opacity: 1 });
          const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
          tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.9, transformOrigin: "left center" }, 0)
            .fromTo(photo, { clipPath: "inset(0 0 100% 0)", scale: 1.25 }, { clipPath: "inset(0 0 0% 0)", scale: 1.08, duration: 1.7 }, 0.15)
            .to(cover, { opacity: 0, duration: 1.4, ease: "power2.out" }, 0.2)
            .fromTo(lines, { yPercent: 112 }, { yPercent: 0, duration: 1.25, stagger: 0.13 }, 0.75)
            .fromTo(fades, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.09 }, 1.1);
          if (nav) tl.fromTo(nav, { y: -24, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, 0.9);

          // Respiração lenta da foto e parallax ao rolar
          if (photo) {
            tl.to(photo, { scale: 1.14, duration: 22, ease: "none", yoyo: true, repeat: -1 }, 2);
            gsap.to(photo, {
              yPercent: wide ? 9 : 6,
              ease: "none",
              scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
            });
          }
          gsap.to("[data-hero-content]", {
            yPercent: wide ? -12 : -6, opacity: 0.2, ease: "none",
            scrollTrigger: { trigger: hero, start: "20% top", end: "bottom top", scrub: true },
          });
        }

        /* ---------- Títulos linha a linha ---------- */
        q("[data-split]").forEach((el) => {
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "split-line",
            autoSplit: true,
            onSplit(self) {
              gsap.set(el, { opacity: 1 });
              return gsap.from(self.lines, {
                yPercent: 115, duration: 1.2, ease: "expo.out", stagger: 0.09,
                scrollTrigger: { trigger: el, start: "top 88%", once: true },
              });
            },
          });
        });

        /* ---------- Entradas simples e sequências ---------- */
        q("[data-reveal]").forEach((el) => {
          gsap.fromTo(el, { opacity: 0, y: 36 }, {
            opacity: 1, y: 0, duration: 1.1,
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
          });
        });
        q("[data-stagger]").forEach((group) => {
          gsap.fromTo(group.children, { opacity: 0, y: 28 }, {
            opacity: 1, y: 0, duration: 1, stagger: 0.08,
            scrollTrigger: { trigger: group, start: "top 85%", once: true },
          });
        });

        /* ---------- Parallax moderado ---------- */
        q("[data-parallax]").forEach((el) => {
          const amount = Number(el.dataset.parallax) || 7;
          gsap.fromTo(el, { yPercent: -amount }, {
            yPercent: amount, ease: "none",
            scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
          });
        });
      },
    );

    /* Recalcula posições quando fontes/imagens/conteúdo dinâmico mudam a altura da página */
    let t: ReturnType<typeof setTimeout>;
    const refresh = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 200); };
    const ro = new ResizeObserver(refresh);
    ro.observe(document.body);
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);

    /* Rede de segurança: se algo falhar, nada fica invisível */
    const failsafe = setTimeout(() => {
      if (!document.querySelector("[data-hero-done]")) root.classList.add("reveal-failsafe");
    }, 5000);

    return () => {
      clearTimeout(failsafe);
      clearTimeout(t);
      ro.disconnect();
      window.removeEventListener("load", refresh);
      mm.revert();
    };
  }, []);
  return null;
}
