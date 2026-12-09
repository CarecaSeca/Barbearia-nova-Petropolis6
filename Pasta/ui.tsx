export const inp =
  "w-full border border-white/20 bg-transparent px-3 py-2.5 text-cream placeholder:text-bone/50 focus:border-brass focus:outline-none";
export const btnA = "inline-flex min-h-10 items-center justify-center border border-white/25 px-4 text-sm transition-colors hover:border-brass hover:text-brass";
export const btnPrimary = "inline-flex min-h-10 items-center justify-center bg-cream px-5 text-sm font-medium text-ink transition-colors hover:bg-brass";

export type SP = Promise<Record<string, string | undefined>>;

export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (!ok && !err) return null;
  return (
    <p role={err ? "alert" : "status"} className={`mb-6 border p-4 text-sm ${err ? "border-ember/60 bg-ember/10" : "border-brass/50 bg-brass/10"}`}>
      {err ?? ok}
    </p>
  );
}

export function PageTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-3xl font-light lg:text-4xl">{children}</h1>
      {sub && <p className="mt-2 max-w-2xl text-sm text-bone">{sub}</p>}
    </div>
  );
}
