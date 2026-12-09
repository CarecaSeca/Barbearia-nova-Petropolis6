import Image from "next/image";
import Link from "next/link";
import { ADDRESS_LINE, SITE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 py-14">
      <div className="container-x flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
        <div className="flex items-center gap-5">
          <Image src="/images/emblema.png" alt="" width={330} height={167} className="h-12 w-auto" />
          <div>
            <p className="font-display text-xl">{SITE.name}</p>
            <p className="mt-1 text-sm text-bone">{ADDRESS_LINE}</p>
          </div>
        </div>
        <div className="label flex flex-wrap gap-x-8 gap-y-3 text-[0.75rem] text-bone">
          <a className="link-u hover:text-cream" href={`tel:+${SITE.phoneDigits}`}>{SITE.phoneDisplay}</a>
          <Link className="link-u hover:text-cream" href="/admin">Área do responsável</Link>
        </div>
      </div>
      <p className="container-x mt-10 text-xs text-bone/70">© {new Date().getFullYear()} {SITE.name}. Todos os direitos reservados.</p>
    </footer>
  );
}
