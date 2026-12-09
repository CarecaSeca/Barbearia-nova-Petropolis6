import "server-only";
import type { Client } from "@libsql/client";
import { addDays, weekday } from "./time";

/** Intervalo entre inícios possíveis de atendimento. */
export const SLOT_STEP = 30;
/** Antecedência mínima para reservar no mesmo dia. */
export const MIN_NOTICE_MIN = 30;
/** Quantos dias à frente o cliente pode reservar. */
export const MAX_ADVANCE_DAYS = 30;

type Executor = { execute: Client["execute"] };

export type Hours = Record<number, { open: number; close: number } | null>;
export interface Busy { id: number; professionalId: number; date: string; start: number; end: number }
export interface Block { professionalId: number | null; date: string; start: number | null; end: number | null }
export interface Snapshot { hours: Hours; bookings: Busy[]; blocks: Block[] }
export interface Now { date: string; minutes: number }

export async function loadSnapshot(db: Executor, from: string, to: string): Promise<Snapshot> {
  const [h, b, bl] = await Promise.all([
    db.execute(`SELECT weekday, is_open, open_min, close_min FROM business_hours`),
    db.execute({
      sql: `SELECT id, professional_id, date, start_min, end_min FROM bookings
            WHERE date BETWEEN ? AND ? AND status <> 'cancelled'`,
      args: [from, to],
    }),
    db.execute({
      sql: `SELECT professional_id, date, start_min, end_min FROM blocks WHERE date BETWEEN ? AND ?`,
      args: [from, to],
    }),
  ]);
  const hours: Hours = {};
  for (let i = 0; i < 7; i++) hours[i] = null;
  for (const r of h.rows) {
    hours[Number(r.weekday)] = Number(r.is_open) ? { open: Number(r.open_min), close: Number(r.close_min) } : null;
  }
  return {
    hours,
    bookings: b.rows.map((r) => ({
      id: Number(r.id),
      professionalId: Number(r.professional_id),
      date: String(r.date),
      start: Number(r.start_min),
      end: Number(r.end_min),
    })),
    blocks: bl.rows.map((r) => ({
      professionalId: r.professional_id === null ? null : Number(r.professional_id),
      date: String(r.date),
      start: r.start_min === null ? null : Number(r.start_min),
      end: r.end_min === null ? null : Number(r.end_min),
    })),
  };
}

/** Inícios (em minutos) livres para um profissional em uma data. */
export function freeStarts(
  s: Snapshot,
  date: string,
  duration: number,
  proId: number,
  now: Now | null,
  ignoreBookingId?: number,
): number[] {
  const h = s.hours[weekday(date)];
  if (!h) return [];
  if (now && date < now.date) return [];
  const busy = s.bookings.filter((b) => b.date === date && b.professionalId === proId && b.id !== ignoreBookingId);
  const blocks = s.blocks.filter((b) => b.date === date && (b.professionalId === null || b.professionalId === proId));
  const out: number[] = [];
  for (let t = h.open; t + duration <= h.close; t += SLOT_STEP) {
    if (now && date === now.date && t < now.minutes + MIN_NOTICE_MIN) continue;
    const end = t + duration;
    if (busy.some((b) => b.start < end && b.end > t)) continue;
    if (blocks.some((b) => b.start === null || b.end === null || (b.start < end && b.end > t))) continue;
    out.push(t);
  }
  return out;
}

/** Horários livres considerando vários profissionais (a primeira pessoa livre fica com o horário). */
export function freeSlots(
  s: Snapshot,
  date: string,
  duration: number,
  proIds: number[],
  now: Now | null,
): { start: number; professionalId: number }[] {
  const map = new Map<number, number>();
  for (const id of proIds) {
    for (const t of freeStarts(s, date, duration, id, now)) if (!map.has(t)) map.set(t, id);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([start, professionalId]) => ({ start, professionalId }));
}

export function daySummary(s: Snapshot, from: string, days: number, duration: number, proIds: number[], now: Now) {
  const out: { date: string; count: number }[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    out.push({ date, count: freeSlots(s, date, duration, proIds, now).length });
  }
  return out;
}
