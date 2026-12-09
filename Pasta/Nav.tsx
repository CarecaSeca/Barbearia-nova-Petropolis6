"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { NAV } from "@/lib/site";
import { getLenis } from "@/lib/lenis";

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [active, setActive] = useState<string>("inicio");

  // Fundo sólido após sair do topo
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 48);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Seção atual
  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Menu móvel: trava a rolagem, ESC fecha
  useEffect(() => {
    const lenis = getLenis();
    if (open) {
      lenis?.stop();
      document.body.style.overflow = "hidden";
    } else {
      lenis?.start();
      document.body.style.overflow = "";
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      getLenis()?.start();
    };
  }, [open]);

  const close = () => {
    getLenis()?.start();
    document.body.style.overflow = "";
    setOpen(false);
  };

  return (
    <>
      <header
        data-nav
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter,border-color] duration-500 border-b ${
          solid || open ? "bg-ink/85 backdrop-blur-md border-white/10" : "bg-transparent border-transparent"
        }`}
      >
        <nav aria-label="Principal" className="container-x flex h-16 items-center justify-between lg:h-20">
          <a href="#inicio" onClick={close} className="flex items-center gap-3" aria-label="Barbearia Nova Petrópolis — início">
            <Image src="/images/emblema.png" alt="" width={330} height={167} priority className="h-8 w-auto lg:h-9" />
            <span className="label hidden text-cream sm:block">
              Nova Petrópolis
            </span>
          </a>

          <ul className="hidden items-center gap-9 lg:flex">
            {NAV.filter((n) => n.id !== "inicio" && n.id !== "agendar").map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} className="label link-u text-bone transition-colors hover:text-cream" aria-current={active === n.id ? "true" : undefined}
                  style={active === n.id ? { color: "var(--color-cream)" } : undefined}>
                  {n.label}
                </a>
              </li>
            ))}
            <li>
              <a href="#agendar" className="btn btn-ghost !min-h-10 !px-5 !text-[0.8rem]">Agendar</a>
            </li>
          </ul>

          <button
            type="button"
            className="-mr-2 grid size-12 place-items-center lg:hidden"
            aria-expanded={open}
            aria-controls="menu-movel"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={26} strokeWidth={1.5} /> : <Menu size={26} strokeWidth={1.5} />}
          </button>
        </nav>
      </header>

      {/* Menu móvel */}
      <div
        id="menu-movel"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-0 z-40 bg-ink pt-24 transition-[clip-path] duration-700 ease-[var(--ease-out-expo)] lg:hidden ${
          open ? "[clip-path:inset(0_0_0_0)]" : "[clip-path:inset(0_0_100%_0)]"
        }`}
      >
        <ul className="container-x flex h-full flex-col justify-center gap-1 pb-24">
          {NAV.map((n, i) => (
            <li key={n.id} className="overflow-hidden">
              <a
                href={`#${n.id}`}
                onClick={close}
                style={{ transitionDelay: open ? `${150 + i * 55}ms` : "0ms" }}
                className={`font-display flex items-baseline gap-4 py-2 text-[2.4rem] leading-tight transition-all duration-700 ease-[var(--ease-out-expo)] ${
                  open ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
                } ${active === n.id ? "text-cream" : "text-bone"}`}
              >
                <span className="label !text-[0.7rem] text-brass">0{i + 1}</span>
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
