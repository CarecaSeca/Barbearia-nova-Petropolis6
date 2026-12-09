import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { daySummary, freeSlots, loadSnapshot, MAX_ADVANCE_DAYS } from "@/lib/availability";
import { addDays, isDate, nowSP, toHHMM } from "@/lib/time";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const query = z.object({
  service: z.coerce.number().int().positive(),
  professional: z.string().regex(/^(any|\d+)$/).default("any"),
  date: z.string().optional(),
});

/**
 * GET /api/availability?service=1&professional=any            -> { days: [{date,count}] }
 * GET /api/availability?service=1&professional=any&date=AAAA-MM-DD -> { slots: [{time, professionalId}] }
 * Só expõe horários livres: nenhum dado de cliente.
 */
export async function GET(req: Request) {
  if (!rateLimit(`av:${clientIp(req.headers)}`, 90, 60_000)) {
    return NextResponse.json({ error: "Muitas requisições. Aguarde um instante." }, { status: 429 });
  }
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  const { service, professional, date } = parsed.data;

  const db = await getDb();
  const sv = await db.execute({ sql: `SELECT duration_min FROM services WHERE id = ? AND active = 1`, args: [service] });
  if (!sv.rows.length) return NextResponse.json({ error: "Serviço indisponível." }, { status: 404 });
  const duration = Number(sv.rows[0].duration_min);

  const pr = await db.execute(
    professional === "any"
      ? `SELECT id FROM professionals WHERE active = 1 ORDER BY sort_order, id`
      : { sql: `SELECT id FROM professionals WHERE active = 1 AND id = ?`, args: [Number(professional)] },
  );
  const proIds = pr.rows.map((r) => Number(r.id));
  if (!proIds.length) return NextResponse.json({ error: "Profissional indisponível." }, { status: 404 });

  const now = nowSP();
  const last = addDays(now.date, MAX_ADVANCE_DAYS);

  if (date) {
    if (!isDate(date) || date < now.date || date > last) {
      return NextResponse.json({ error: "Data inválida." }, { status: 400 });
    }
    const snap = await loadSnapshot(db, date, date);
    const slots = freeSlots(snap, date, duration, proIds, now).map((s) => ({
      time: toHHMM(s.start),
      professionalId: s.professionalId,
    }));
    return NextResponse.json({ slots });
  }

  const snap = await loadSnapshot(db, now.date, last);
  return NextResponse.json({ days: daySummary(snap, now.date, MAX_ADVANCE_DAYS + 1, duration, proIds, now) });
}
