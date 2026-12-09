"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { registerGsap } from "@/lib/gsap";
import { setLenis } from "@/lib/lenis";

/**
 * Lenis conduzido pelo ticker do GSAP (um único requestAnimationFrame) e sincronizado
 * com o ScrollTrigger. Em touch usamos a rolagem nativa (syncTouch desligado por padrão),
 * o que evita travadas no mobile. Desativado com prefers-reduced-motion.
 */
export default function SmoothScroll() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    const { gsap, ScrollTrigger } = registerGsap();
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.1,
      smoothWheel: true,
      anchors: { offset: -72 },
    });
    setLenis(lenis);

    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.off("scroll", onScroll);
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      setLenis(null);
    };
  }, []);
  return null;
}
