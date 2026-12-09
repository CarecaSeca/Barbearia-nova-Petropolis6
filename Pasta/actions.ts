"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { createSession, destroySession, requireAdmin, verifyPassword, adminConfigured } from "@/lib/auth";
import { BookingError, rescheduleBooking, setBookingStatus } from "@/lib/bookings";
import { setMeta } from "@/lib/queries";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { addDays, isDate, parseHHMM } from "@/lib/time";

const back = (path: string, kind: "ok" | "err", msg: string): never =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(str(f, k));

function parseMoney(v: string): number | null {
  const n = Number(v.replace(/\s/g, "").replace(/R\$/i, "").replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > 100000) return null;
  return Math.round(n * 100);
}

/* ---------- Sessão ---------- */
export async function login(formData: FormData) {
  if (!adminConfigured()) back("/admin/login", "err", "Painel não configurado no servidor.");
  const ip = clientIp(await headers());
  if (!rateLimit(`login:${ip}`, 5, 15 * 60_000)) back("/admin/login", "err", "Muitas tentativas. Aguarde 15 minutos.");
  const ok = verifyPassword(str(formData, "password"));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600));
    back("/admin/login", "err", "Senha incorreta.");
  }
  await createSession();
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

/* ---------- Reservas ---------- */
export async function updateBookingStatus(formData: FormData) {
  await requireAdmin();
  const id = num(formData, "id");
  const status = str(formData, "status");
  const date = str(formData, "returnDate");
  const path = `/admin?date=${date}`;
  if (!["cancelled", "completed", "no_show"].includes(status) || !id) back(path, "err", "Ação inválida.");
  await setBookingStatus(id, status as "cancelled" | "completed" | "no_show");
  revalidatePath("/admin");
  back(path, "ok", "Reserva atualizada.");
}

export async function reactivateBooking(formData: FormData) {
  await requireAdmin();
  const id = num(formData, "id");
  const returnDate = str(formData, "returnDate");
  const db = await getDb();
  const rs = await db.execute({ sql: `SELECT date, start_min, professional_id FROM bookings WHERE id = ?`, args: [id] });
  if (!rs.rows.length) back(`/admin?date=${returnDate}`, "err", "Reserva não encontrada.");
  const r = rs.rows[0];
  try {
    await rescheduleBooking(id, String(r.date), Number(r.start_min), Number(r.professional_id));
  } catch (e) {
    if (e instanceof BookingError) back(`/admin?date=${returnDate}`, "err", e.message);
    throw e;
  }
  back(`/admin?date=${returnDate}`, "ok", "Reserva reativada.");
}

export async function reschedule(formData: FormData) {
  await requireAdmin();
  const id = num(formData, "id");
  const date = str(formData, "date");
  const start = parseHHMM(str(formData, "time"));
  const pro = num(formData, "professionalId");
  const returnDate = str(formData, "returnDate");
  if (!id || !isDate(date) || start === null || !pro) back(`/admin?date=${returnDate}`, "err", "Informe data e horário válidos.");
  try {
    await rescheduleBooking(id, date, start!, pro);
  } catch (e) {
    if (e instanceof BookingError) back(`/admin?date=${returnDate}`, "err", e.message);
    throw e;
  }
  revalidatePath("/admin");
  back(`/admin?date=${date}`, "ok", "Reserva remarcada.");
}

/* ---------- Serviços ---------- */
const serviceSchema = z.object({
  name: z.string().min(2).max(80),
  category: z.string().min(2).max(40),
  description: z.string().max(80),
  duration: z.number().int().min(5).max(480),
  sort: z.number().int().min(0).max(9999),
});

export async function saveService(formData: FormData) {
  await requireAdmin();
  const id = num(formData, "id");
  const price = parseMoney(str(formData, "price"));
  const parsed = serviceSchema.safeParse({
    name: str(formData, "name"), category: str(formData, "category"), description: str(formData, "description"),
    duration: num(formData, "duration"), sort: num(formData, "sort") || 0,
  });
  if (!parsed.success || price === null) back("/admin/servicos", "err", "Confira nome, categoria, preço (ex.: 40,00) e duração (5 a 480 min).");
  const p = parsed.data!;
  const active = formData.get("active") ? 1 : 0;
  const db = await getDb();
  if (id) {
    await db.execute({
      sql: `UPDATE services SET name=?, category=?, description=?, price_cents=?, duration_min=?, active=?, sort_order=? WHERE id=?`,
      args: [p.name, p.category, p.description, price!, p.duration, active, p.sort, id],
    });
  } else {
    await db.execute({
      sql: `INSERT INTO services (name, category, description, price_cents, duration_min, active, sort_order) VALUES (?,?,?,?,?,?,?)`,
      args: [p.name, p.category, p.description, price!, p.duration, active, p.sort],
    });
  }
  revalidatePath("/");
  back("/admin/servicos", "ok", id ? `“${p.name}” atualizado.` : `“${p.name}” cadastrado.`);
}

export async function confirmDurations() {
  await requireAdmin();
  await setMeta("durations_confirmed", "1");
  back("/admin/servicos", "ok", "Durações confirmadas.");
}

/* ---------- Profissionais ---------- */
export async function saveProfessional(formData: FormData) {
  await requireAdmin();
  const id = num(formData, "id");
  const name = str(formData, "name");
  if (name.length < 2 || name.length > 60) back("/admin/profissionais", "err", "Informe um nome (2 a 60 caracteres).");
  const active = formData.get("active") ? 1 : 0;
  const db = await getDb();
  if (id) {
    if (!active) {
      const left = await db.execute({ sql: `SELECT COUNT(*) AS n FROM professionals WHERE active = 1 AND id <> ?`, args: [id] });
      if (Number(left.rows[0].n) === 0) back("/admin/profissionais", "err", "Mantenha ao menos um profissional ativo.");
    }
    await db.execute({ sql: `UPDATE professionals SET name=?, active=? WHERE id=?`, args: [name, active, id] });
  } else {
    await db.execute({ sql: `INSERT INTO professionals (name, sort_order) VALUES (?, (SELECT COALESCE(MAX(sort_order),0)+1 FROM professionals))`, args: [name] });
  }
  revalidatePath("/");
  back("/admin/profissionais", "ok", "Profissional salvo.");
}

/* ---------- Horário de funcionamento ---------- */
export async function saveHours(formData: FormData) {
  await requireAdmin();
  const db = await getDb();
  const stmts = [];
  for (let wd = 0; wd <= 6; wd++) {
    const open = parseHHMM(str(formData, `open_${wd}`));
    const close = parseHHMM(str(formData, `close_${wd}`));
    const isOpen = formData.get(`is_open_${wd}`) ? 1 : 0;
    if (open === null || close === null || close <= open) back("/admin/horarios", "err", "Em cada dia, o fechamento deve ser depois da abertura.");
    stmts.push({ sql: `UPDATE business_hours SET is_open=?, open_min=?, close_min=? WHERE weekday=?`, args: [isOpen, open!, close!, wd] });
  }
  await db.batch(stmts, "write");
  revalidatePath("/");
  back("/admin/horarios", "ok", "Horários salvos. Reservas já feitas não são alteradas.");
}

/* ---------- Bloqueios ---------- */
export async function createBlocks(formData: FormData) {
  await requireAdmin();
  const from = str(formData, "from");
  const to = str(formData, "to") || from;
  const start = str(formData, "start") ? parseHHMM(str(formData, "start")) : null;
  const end = str(formData, "end") ? parseHHMM(str(formData, "end")) : null;
  const proRaw = str(formData, "professionalId");
  const pro = proRaw ? Number(proRaw) : null;
  const reason = str(formData, "reason").slice(0, 120);
  if (!isDate(from) || !isDate(to) || to < from) back("/admin/bloqueios", "err", "Informe datas válidas.");
  if ((start === null) !== (end === null) || (start !== null && end! <= start)) back("/admin/bloqueios", "err", "Informe início e fim do horário (ou deixe ambos vazios para bloquear o dia todo).");
  const days: string[] = [];
  for (let d = from; d <= to && days.length < 90; d = addDays(d, 1)) days.push(d);
  const db = await getDb();
  await db.batch(
    days.map((date) => ({
      sql: `INSERT INTO blocks (professional_id, date, start_min, end_min, reason) VALUES (?,?,?,?,?)`,
      args: [pro, date, start, end, reason],
    })),
    "write",
  );
  const conflicts = await db.execute({
    sql: `SELECT COUNT(*) AS n FROM bookings WHERE status <> 'cancelled' AND date BETWEEN ? AND ?
          AND (? IS NULL OR professional_id = ?)
          AND (? IS NULL OR (start_min < ? AND end_min > ?))`,
    args: [days[0], days[days.length - 1], pro, pro, start, end, start],
  });
  const n = Number(conflicts.rows[0].n);
  back("/admin/bloqueios", "ok", n
    ? `Bloqueio criado. Atenção: ${n} reserva(s) já existente(s) nesse período — cancele ou remarque na Agenda.`
    : "Bloqueio criado.");
}

export async function deleteBlock(formData: FormData) {
  await requireAdmin();
  const db = await getDb();
  await db.execute({ sql: `DELETE FROM blocks WHERE id = ?`, args: [num(formData, "id")] });
  back("/admin/bloqueios", "ok", "Bloqueio removido.");
}
