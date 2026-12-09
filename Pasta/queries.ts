import "server-only";
import { getDb } from "./db";

export interface Service {
  id: number; name: string; category: string; description: string;
  priceCents: number; durationMin: number; active: boolean; sortOrder: number;
}
export interface Professional { id: number; name: string; active: boolean; sortOrder: number }
export interface HoursRow { weekday: number; isOpen: boolean; openMin: number; closeMin: number }

const toService = (r: Record<string, unknown>): Service => ({
  id: Number(r.id), name: String(r.name), category: String(r.category), description: String(r.description),
  priceCents: Number(r.price_cents), durationMin: Number(r.duration_min),
  active: Number(r.active) === 1, sortOrder: Number(r.sort_order),
});

export async function listServices(onlyActive = true): Promise<Service[]> {
  const db = await getDb();
  const rs = await db.execute(
    `SELECT * FROM services ${onlyActive ? "WHERE active = 1" : ""} ORDER BY sort_order, id`,
  );
  return rs.rows.map((r) => toService(r as unknown as Record<string, unknown>));
}

export async function listProfessionals(onlyActive = true): Promise<Professional[]> {
  const db = await getDb();
  const rs = await db.execute(
    `SELECT * FROM professionals ${onlyActive ? "WHERE active = 1" : ""} ORDER BY sort_order, id`,
  );
  return rs.rows.map((r) => ({
    id: Number(r.id), name: String(r.name), active: Number(r.active) === 1, sortOrder: Number(r.sort_order),
  }));
}

export async function listHours(): Promise<HoursRow[]> {
  const db = await getDb();
  const rs = await db.execute(`SELECT * FROM business_hours ORDER BY weekday`);
  return rs.rows.map((r) => ({
    weekday: Number(r.weekday), isOpen: Number(r.is_open) === 1,
    openMin: Number(r.open_min), closeMin: Number(r.close_min),
  }));
}

export async function getMeta(key: string): Promise<string | null> {
  const db = await getDb();
  const rs = await db.execute({ sql: `SELECT value FROM meta WHERE key = ?`, args: [key] });
  return rs.rows.length ? String(rs.rows[0].value) : null;
}

export async function setMeta(key: string, value: string) {
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    args: [key, value],
  });
}
