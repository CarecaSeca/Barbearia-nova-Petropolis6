"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Loader2 } from "lucide-react";
import { formatPhone } from "@/lib/phone";
import { SITE, waLink } from "@/lib/site";

interface Svc { id: number; name: string; category: string; description: string; priceCents: number; durationMin: number }
interface Pro { id: number; name: string }
interface Day { date: string; count: number }
interface Slot { time: string; professionalId: number }
interface Result { code: string; serviceName: string; priceCents: number; durationMin: number; date: string; startMin: number; professionalName: string }

type Step = "service" | "professional" | "when" | "details";

const brl = (c: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(c / 100);
const dayParts = (date: string) => {
  const d = new Date(`${date}T12:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...o }).format(d).replace(".", "");
  return { wd: f({ weekday: "short" }), day: f({ day: "2-digit" }), mon: f({ month: "short" }), long: f({ weekday: "long", day: "numeric", month: "long" }) };
};
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export default function Booking({ services, professionals, unavailable }: { services: Svc[]; professionals: Pro[]; unavailable?: boolean }) {
  const multiPro = professionals.length > 1;
  const steps: Step[] = useMemo(() => ["service", ...(multiPro ? (["professional"] as Step[]) : []), "when", "details"], [multiPro]);

  const [step, setStep] = useState<Step>("service");
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [proId, setProId] = useState<"any" | number | null>(multiPro ? null : "any");
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [days, setDays] = useState<Day[] | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [availError, setAvailError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [trap, setTrap] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  const service = services.find((s) => s.id === serviceId) ?? null;
  const grouped = useMemo(() => {
    const m = new Map<string, Svc[]>();
    services.forEach((s) => m.set(s.category, [...(m.get(s.category) ?? []), s]));
    return [...m.entries()];
  }, [services]);

  const next = useCallback((from: Step) => setStep(steps[steps.indexOf(from) + 1] ?? "details"), [steps]);

  // Pré-seleção vinda da lista de serviços
  useEffect(() => {
    const onSelect = (e: Event) => {
      const id = (e as CustomEvent<number>).detail;
      if (!services.some((s) => s.id === id)) return;
      setResult(null);
      setServiceId(id);
      setDate(null);
      setSlot(null);
      setStep(multiPro ? "professional" : "when");
      if (multiPro) setProId(null);
    };
    window.addEventListener("booking:select", onSelect);
    return () => window.removeEventListener("booking:select", onSelect);
  }, [services, multiPro]);

  // Dias com horários livres
  useEffect(() => {
    if (step !== "when" || !serviceId || proId === null) return;
    const ctrl = new AbortController();
    setDays(null);
    setAvailError(null);
    fetch(`/api/availability?service=${serviceId}&professional=${proId}`, { signal: ctrl.signal })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Falha ao consultar horários.");
        setDays(j.days);
      })
      .catch((e) => e.name !== "AbortError" && setAvailError(e.message));
    return () => ctrl.abort();
  }, [step, serviceId, proId]);

  const loadSlots = useCallback(
    (d: string, signal?: AbortSignal) => {
      if (!serviceId || proId === null) return;
      setSlots(null);
      fetch(`/api/availability?service=${serviceId}&professional=${proId}&date=${d}`, { signal })
        .then(async (r) => {
          const j = await r.json();
          if (!r.ok) throw new Error(j.error ?? "Falha ao consultar horários.");
          setSlots(j.slots);
        })
        .catch((e) => e.name !== "AbortError" && setAvailError(e.message));
    },
    [serviceId, proId],
  );

  useEffect(() => {
    if (!date) return;
    const ctrl = new AbortController();
    loadSlots(date, ctrl.signal);
    return () => ctrl.abort();
  }, [date, loadSlots]);

  useEffect(() => { if (result) doneRef.current?.focus(); }, [result]);

  const reset = () => {
    setResult(null); setStep("service"); setServiceId(null); setDate(null); setSlot(null);
    setProId(multiPro ? null : "any"); setError(null);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!service || !date || !slot || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          professionalId: typeof proId === "number" ? proId : null,
          date, time: slot.time, name, phone, website: trap,
        }),
      });
      const j = await res.json();
      if (res.status === 201) { setResult(j.booking); return; }
      if (res.status === 409) {
        setSlot(null);
        setStep("when");
        loadSlots(date);
        setError({ message: "Esse horário acabou de ser reservado por outra pessoa. Escolha outro horário." });
      } else {
        setError({ message: j.error ?? "Não foi possível concluir a reserva.", field: j.field });
      }
    } catch {
      setError({ message: "Sem conexão com o servidor. Verifique a internet e tente novamente." });
    } finally {
      setSubmitting(false);
    }
  }

  const periods = useMemo(() => {
    const list = slots ?? [];
    return [
      ["Manhã", list.filter((s) => s.time < "12:00")],
      ["Tarde", list.filter((s) => s.time >= "12:00" && s.time < "18:00")],
      ["Noite", list.filter((s) => s.time >= "18:00")],
    ] as [string, Slot[]][];
  }, [slots]);

  /* ---------- Cabeçalho de cada etapa (resumo + "Alterar") ---------- */
  const summaries: Record<Step, string | null> = {
    service: service ? `${service.name} · ${brl(service.priceCents)} · ${service.durationMin} min` : null,
    professional: proId === null ? null : proId === "any" ? "Sem preferência" : professionals.find((p) => p.id === proId)?.name ?? null,
    when: date && slot ? `${dayParts(date).long} às ${slot.time}` : null,
    details: null,
  };
  const titles: Record<Step, string> = { service: "Serviço", professional: "Profissional", when: "Dia e horário", details: "Seus dados" };
  const reachable = (s: Step) => steps.indexOf(s) <= steps.indexOf(step) || summaries[s] !== null;

  const goTo = (s: Step) => {
    setError(null);
    if (s === "service") { setDate(null); setSlot(null); if (multiPro) setProId(null); }
    if (s === "professional") { setDate(null); setSlot(null); }
    setStep(s);
  };

  const inputCls = "mt-2 w-full border border-white/20 bg-transparent px-4 py-3.5 text-cream placeholder:text-bone/50 focus:border-brass focus:outline-none";

  return (
    <section id="agendar" className="relative border-t border-white/10 py-28 lg:py-44">
      <div className="container-x grid gap-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p data-reveal className="label mb-6 text-brass">04 — Agendamento</p>
            <h2 data-split className="font-display text-[clamp(2.6rem,6vw,5.2rem)] font-light leading-[1] tracking-[-0.02em]">
              Reserve o seu <em>horário.</em>
            </h2>
            <p data-reveal className="mt-8 max-w-sm text-bone">
              Escolha o serviço, o dia e um horário livre. A reserva é confirmada na hora e você recebe um código para guardar.
            </p>
            <ul data-reveal className="mt-8 space-y-2 text-sm text-bone">
              <li>O pagamento é feito na barbearia (aceitamos Pix).</li>
              <li>
                Para alterar ou cancelar, fale conosco no{" "}
                <a className="link-u text-cream" href={waLink("Olá! Preciso alterar ou cancelar um agendamento.")} target="_blank" rel="noopener noreferrer">
                  WhatsApp {SITE.phoneDisplay}
                </a>.
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7 lg:col-start-6" data-reveal>
          {unavailable ? (
            <div className="border border-white/15 p-8">
              <p className="font-display text-2xl">O agendamento online está indisponível no momento.</p>
              <p className="mt-3 text-bone">Chame a barbearia no WhatsApp para reservar seu horário.</p>
              <a href={waLink("Olá! Gostaria de agendar um horário.")} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">Chamar no WhatsApp</a>
            </div>
          ) : result ? (
            <div className="border border-brass/60 p-8 lg:p-12" role="status">
              <p className="label flex items-center gap-2 text-brass"><Check size={16} /> Reserva confirmada</p>
              <h3 ref={doneRef} tabIndex={-1} className="font-display mt-4 text-4xl font-light leading-tight outline-none lg:text-5xl">
                Até {dayParts(result.date).long}, <em>{hhmm(result.startMin)}.</em>
              </h3>
              <dl className="mt-10 divide-y divide-white/10 border-y border-white/10">
                {[
                  ["Código", result.code],
                  ["Serviço", `${result.serviceName} · ${result.durationMin} min`],
                  ["Valor", `${brl(result.priceCents)} (pago na barbearia)`],
                  ["Profissional", result.professionalName],
                  ["Endereço", `${SITE.address.street} — ${SITE.address.district}, ${SITE.address.city}`],
                ].map(([k, v]) => (
                  <div key={k} className="grid gap-1 py-3.5 sm:grid-cols-[9rem_1fr]">
                    <dt className="label text-brass">{k}</dt>
                    <dd className={k === "Código" ? "font-display text-3xl tracking-[0.2em]" : ""}>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-sm text-bone">Guarde o código. Para alterar ou cancelar, fale com a barbearia pelo WhatsApp informando-o.</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <a
                  className="btn btn-primary"
                  href={waLink(`Olá! Tenho uma reserva na Barbearia Nova Petrópolis, código ${result.code}, dia ${result.date.split("-").reverse().join("/")} às ${hhmm(result.startMin)}.`)}
                  target="_blank" rel="noopener noreferrer"
                >
                  Falar no WhatsApp
                </a>
                <button type="button" onClick={reset} className="btn btn-ghost">Nova reserva</button>
              </div>
            </div>
          ) : (
            <ol className="border-t border-white/15">
              {steps.map((s, i) => {
                const isOpen = step === s;
                const summary = summaries[s];
                return (
                  <li key={s} className="border-b border-white/15">
                    <h3>
                      <button
                        type="button"
                        onClick={() => reachable(s) && goTo(s)}
                        aria-expanded={isOpen}
                        disabled={!reachable(s)}
                        className="flex w-full items-center gap-5 py-6 text-left disabled:cursor-default"
                      >
                        <span className="label w-6 text-brass">0{i + 1}</span>
                        <span className="min-w-0 flex-1">
                          <span className={`font-display block text-2xl font-light lg:text-3xl ${isOpen || summary ? "text-cream" : "text-bone/60"}`}>{titles[s]}</span>
                          {!isOpen && summary && <span className="mt-1 block truncate text-sm text-bone">{summary}</span>}
                        </span>
                        {!isOpen && summary && <span className="label text-[0.72rem] text-brass">Alterar</span>}
                      </button>
                    </h3>

                    {isOpen && (
                      <div className="pb-10 pl-0 sm:pl-11">
                        {s === "service" && (
                          <div className="space-y-8">
                            {grouped.map(([cat, list]) => (
                              <fieldset key={cat}>
                                <legend className="label mb-2 text-[0.72rem] text-bone">{cat}</legend>
                                <div className="divide-y divide-white/[0.07]">
                                  {list.map((sv) => (
                                    <label key={sv.id} className="group flex cursor-pointer items-baseline gap-4 py-3.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brass">
                                      <input
                                        type="radio" name="servico" className="sr-only"
                                        checked={serviceId === sv.id}
                                        onChange={() => { setServiceId(sv.id); setDate(null); setSlot(null); next("service"); }}
                                      />
                                      <span className="flex-1">
                                        <span className="block text-lg transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1.5">{sv.name}</span>
                                        <span className="label block text-[0.7rem] text-bone">{sv.description ? `${sv.description} · ` : ""}{sv.durationMin} min</span>
                                      </span>
                                      <span className="font-label text-xl text-cream group-hover:text-brass">{brl(sv.priceCents)}</span>
                                      <ChevronRight size={16} className="text-brass opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                                    </label>
                                  ))}
                                </div>
                              </fieldset>
                            ))}
                          </div>
                        )}

                        {s === "professional" && (
                          <fieldset className="grid gap-3 sm:grid-cols-2">
                            <legend className="sr-only">Escolha o profissional</legend>
                            {[{ id: "any" as const, name: "Sem preferência" }, ...professionals].map((p) => (
                              <label key={p.id} className="flex min-h-14 cursor-pointer items-center border border-white/20 px-5 transition-colors hover:border-brass has-[:checked]:border-brass has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brass">
                                <input type="radio" name="profissional" className="sr-only" checked={proId === p.id}
                                  onChange={() => { setProId(p.id); setDate(null); setSlot(null); next("professional"); }} />
                                {p.name}
                              </label>
                            ))}
                          </fieldset>
                        )}

                        {s === "when" && (
                          <div>
                            {error && <p role="alert" className="mb-5 border border-ember/60 bg-ember/10 p-4 text-sm">{error.message}</p>}
                            {availError && <p role="alert" className="mb-5 text-sm text-ember">{availError}</p>}
                            <p className="label mb-3 text-[0.72rem] text-bone">Dia</p>
                            {!days ? (
                              <div className="flex gap-2" aria-busy="true" aria-label="Carregando dias">
                                {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 w-[4.5rem] shrink-0 animate-pulse bg-white/5" />)}
                              </div>
                            ) : (
                              <div role="group" aria-label="Escolha o dia" className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-3 sm:mx-0 sm:px-0 [scrollbar-width:thin]">
                                {days.map((d) => {
                                  const p = dayParts(d.date);
                                  const off = d.count === 0;
                                  const on = date === d.date;
                                  return (
                                    <button
                                      key={d.date} type="button" disabled={off} aria-pressed={on}
                                      aria-label={off ? `${p.long}, sem horários` : `${p.long}, ${d.count} horários`}
                                      onClick={() => { setDate(d.date); setSlot(null); setError(null); }}
                                      className={`flex h-24 w-[4.5rem] shrink-0 snap-start flex-col items-center justify-center border transition-colors ${
                                        on ? "border-cream bg-cream text-ink" : off ? "border-white/10 text-bone/30 line-through" : "border-white/20 hover:border-brass"
                                      }`}
                                    >
                                      <span className="label text-[0.7rem]">{p.wd}</span>
                                      <span className="font-display text-2xl leading-none">{p.day}</span>
                                      <span className="label text-[0.65rem] opacity-70">{p.mon}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {date && (
                              <div className="mt-8" aria-live="polite">
                                <p className="label mb-3 text-[0.72rem] text-bone">Horário — {dayParts(date).long}</p>
                                {!slots ? (
                                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-busy="true">
                                    {Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-12 animate-pulse bg-white/5" />)}
                                  </div>
                                ) : slots.length === 0 ? (
                                  <p className="text-bone">Sem horários livres neste dia. Escolha outra data.</p>
                                ) : (
                                  <div className="space-y-6">
                                    {periods.map(([label, list]) => list.length > 0 && (
                                      <div key={label}>
                                        <p className="label mb-2 text-[0.7rem] text-brass">{label}</p>
                                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                                          {list.map((sl) => (
                                            <button
                                              key={sl.time} type="button" aria-pressed={slot?.time === sl.time}
                                              onClick={() => { setSlot(sl); next("when"); }}
                                              className={`min-h-12 border font-label text-lg tracking-wide transition-colors ${
                                                slot?.time === sl.time ? "border-cream bg-cream text-ink" : "border-white/20 hover:border-brass hover:text-brass"
                                              }`}
                                            >
                                              {sl.time}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {s === "details" && (
                          <form onSubmit={submit} noValidate className="space-y-6">
                            {error && <p role="alert" className="border border-ember/60 bg-ember/10 p-4 text-sm">{error.message}</p>}
                            <div>
                              <label htmlFor="bk-name" className="label text-[0.72rem] text-bone">Nome</label>
                              <input id="bk-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={80}
                                aria-invalid={error?.field === "name"} placeholder="Como devemos te chamar" />
                            </div>
                            <div>
                              <label htmlFor="bk-phone" className="label text-[0.72rem] text-bone">Telefone / WhatsApp</label>
                              <input id="bk-phone" className={inputCls} value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} inputMode="tel" autoComplete="tel" required
                                aria-invalid={error?.field === "phone"} placeholder="(11) 90000-0000" />
                            </div>
                            {/* Campo isca: invisível para pessoas, robôs costumam preencher */}
                            <div aria-hidden className="absolute -left-[9999px]">
                              <label>Site<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
                            </div>
                            <p className="text-sm text-bone">
                              Usamos seu nome e telefone apenas para este agendamento. Eles ficam visíveis somente para a barbearia.
                            </p>
                            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={submitting || name.trim().length < 2 || phone.replace(/\D/g, "").length < 10}>
                              {submitting ? <><Loader2 size={18} className="animate-spin" /> Confirmando…</> : <>Confirmar agendamento <Check size={18} /></>}
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
