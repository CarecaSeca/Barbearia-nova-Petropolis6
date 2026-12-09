import "server-only";
import { randomInt } from "node:crypto";
import { getDb } from "./db";
import { freeStarts, loadSnapshot, MAX_ADVANCE_DAYS } from "./availability";
import { addDays, nowSP } from "./time";

export type BookingErrorCode = "slot_unavailable" | "invalid" | "not_found";
export class BookingError extends Error {
  constructor(public code: BookingErrorCode, message: string) {
    super(message);
  }
}

export interface BookingRow {
  id: number; code: string; serviceId: number; professionalId: number; professionalName?: string;
  serviceName: string; priceCents: number; durationMin: number; date: string; startMin: number; endMin: number;
  customerName: string; customerPhone: string; status: "confirmed" | "cancelled" | "completed" | "no_show";
  createdAt: string;
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const makeCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

const isBusy = (e: unknown) => /SQLITE_BUSY|database is locked/i.test(String((e as Error)?.message ?? e));
const isConstraint = (e: unknown, what: string) =>
  /constraint/i.test(String((e as Error)?.message ?? e)) && String((e as Error)?.message ?? e).includes(what);

async function beginWrite() {
  const db = await getDb();
  for (let i = 0; ; i++) {
    try {
      return await db.transaction("write");
    } catch (e) {
      if (!isBusy(e) || i >= 8) throw e;
      await new Promise((r) => setTimeout(r, 40 + Math.random() * 80));
    }
  }
}

interface CreateInput {
  serviceId: number;
  professionalId: number | null; // null = sem preferência
  date: string;
  startMin: number;
  customerName: string;
  customerPhone: string;
}

/**
 * Cria a reserva dentro de uma transação de escrita: o horário é revalidado no servidor
 * (expediente, bloqueios, sobreposição, antecedência) imediatamente antes do INSERT.
 */
export async function createBooking(input: CreateInput) {
  const now = nowSP();
  if (input.date < now.date || input.date > addDays(now.date, MAX_ADVANCE_DAYS)) {
    throw new BookingError("invalid", "Data fora do período de agendamento.");
  }
  const tx = await beginWrite();
  try {
    const sv = await tx.execute({ sql: `SELECT * FROM services WHERE id = ? AND active = 1`, args: [input.serviceId] });
    if (!sv.rows.length) throw new BookingError("invalid", "Serviço indisponível.");
    const service = sv.rows[0];
    const duration = Number(service.duration_min);

    const pr = await tx.execute(
      input.professionalId === null
        ? `SELECT id, name FROM professionals WHERE active = 1 ORDER BY sort_order, id`
        : { sql: `SELECT id, name FROM professionals WHERE active = 1 AND id = ?`, args: [input.professionalId] },
    );
    if (!pr.rows.length) throw new BookingError("invalid", "Profissional indisponível.");

    const snap = await loadSnapshot(tx, input.date, input.date);
    const chosen = pr.rows.find((p) => freeStarts(snap, input.date, duration, Number(p.id), now).includes(input.startMin));
    if (!chosen) throw new BookingError("slot_unavailable", "Esse horário acabou de ser ocupado.");

    let code = makeCode();
    for (let attempt = 0; ; attempt++) {
      try {
        await tx.execute({
          sql: `INSERT INTO bookings (code, service_id, professional_id, service_name, price_cents, duration_min,
                  date, start_min, end_min, customer_name, customer_phone)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [code, input.serviceId, Number(chosen.id), String(service.name), Number(service.price_cents), duration,
            input.date, input.startMin, input.startMin + duration, input.customerName, input.customerPhone],
        });
        break;
      } catch (e) {
        if (isConstraint(e, "bookings.code") && attempt < 5) { code = makeCode(); continue; }
        throw e;
      }
    }
    await tx.commit();
    return {
      code, serviceName: String(service.name), priceCents: Number(service.price_cents), durationMin: duration,
      date: input.date, startMin: input.startMin, professionalName: String(chosen.name),
    };
  } catch (e) {
    await tx.rollback().catch(() => {});
    if (e instanceof BookingError) throw e;
    if (isConstraint(e, "bookings.")) throw new BookingError("slot_unavailable", "Esse horário acabou de ser ocupado.");
    throw e;
  } finally {
    tx.close();
  }
}

/** Remarcação feita pelo responsável (ignora antecedência mínima, respeita todo o resto). */
export async function rescheduleBooking(id: number, date: string, startMin: number, professionalId: number) {
  const tx = await beginWrite();
  try {
    const b = await tx.execute({ sql: `SELECT * FROM bookings WHERE id = ?`, args: [id] });
    if (!b.rows.length) throw new BookingError("not_found", "Reserva não encontrada.");
    if (String(b.rows[0].status) === "cancelled") throw new BookingError("invalid", "Reserva cancelada não pode ser remarcada.");
    const duration = Number(b.rows[0].duration_min);
    const pr = await tx.execute({ sql: `SELECT id FROM professionals WHERE id = ? AND active = 1`, args: [professionalId] });
    if (!pr.rows.length) throw new BookingError("invalid", "Profissional indisponível.");
    const snap = await loadSnapshot(tx, date, date);
    if (!freeStarts(snap, date, duration, professionalId, null, id).includes(startMin)) {
      throw new BookingError("slot_unavailable", "Horário indisponível (fora do expediente, bloqueado ou ocupado).");
    }
    await tx.execute({
      sql: `UPDATE bookings SET date = ?, start_min = ?, end_min = ?, professional_id = ?, status = 'confirmed' WHERE id = ?`,
      args: [date, startMin, startMin + duration, professionalId, id],
    });
    await tx.commit();
  } catch (e) {
    await tx.rollback().catch(() => {});
    if (e instanceof BookingError) throw e;
    if (isConstraint(e, "bookings.")) throw new BookingError("slot_unavailable", "Horário já ocupado.");
    throw e;
  } finally {
    tx.close();
  }
}

export async function listBookingsByDate(date: string): Promise<BookingRow[]> {
  const db = await getDb();
  const rs = await db.execute({
    sql: `SELECT b.*, p.name AS professional_name FROM bookings b
          LEFT JOIN professionals p ON p.id = b.professional_id
          WHERE b.date = ? ORDER BY b.start_min, b.id`,
    args: [date],
  });
  return rs.rows.map((r) => ({
    id: Number(r.id), code: String(r.code), serviceId: Number(r.service_id), professionalId: Number(r.professional_id),
    professionalName: r.professional_name ? String(r.professional_name) : undefined,
    serviceName: String(r.service_name), priceCents: Number(r.price_cents), durationMin: Number(r.duration_min),
    date: String(r.date), startMin: Number(r.start_min), endMin: Number(r.end_min),
    customerName: String(r.customer_name), customerPhone: String(r.customer_phone),
    status: String(r.status) as BookingRow["status"], createdAt: String(r.created_at),
  }));
}

export async function setBookingStatus(id: number, status: BookingRow["status"]) {
  const db = await getDb();
  await db.execute({ sql: `UPDATE bookings SET status = ? WHERE id = ?`, args: [status, id] });
}

export async function countUpcoming(): Promise<{ today: number; next7: number }> {
  const db = await getDb();
  const now = nowSP();
  const t = await db.execute({
    sql: `SELECT COUNT(*) AS n FROM bookings WHERE date = ? AND status = 'confirmed'`, args: [now.date],
  });
  const w = await db.execute({
    sql: `SELECT COUNT(*) AS n FROM bookings WHERE date BETWEEN ? AND ? AND status = 'confirmed'`,
    args: [now.date, addDays(now.date, 7)],
  });
  return { today: Number(t.rows[0].n), next7: Number(w.rows[0].n) };
}
