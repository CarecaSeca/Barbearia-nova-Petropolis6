import type Lenis from "lenis";

/** Instância única do Lenis, para o menu poder pausar/retomar a rolagem. */
let instance: Lenis | null = null;
export const setLenis = (l: Lenis | null) => { instance = l; };
export const getLenis = () => instance;
