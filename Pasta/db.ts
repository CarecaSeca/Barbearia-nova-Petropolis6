import "server-only";
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client, type InStatement } from "@libsql/client";

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Serviços',
    description TEXT NOT NULL DEFAULT '',
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    duration_min INTEGER NOT NULL CHECK (duration_min BETWEEN 5 AND 480),
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS professionals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS business_hours (
    weekday INTEGER PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),
    is_open INTEGER NOT NULL DEFAULT 1,
    open_min INTEGER NOT NULL,
    close_min INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    professional_id INTEGER,
    date TEXT NOT NULL,
    start_min INTEGER,
    end_min INTEGER,
    reason TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE INDEX IF NOT EXISTS idx_blocks_date ON blocks (date)`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    service_id INTEGER NOT NULL,
    professional_id INTEGER NOT NULL,
    service_name TEXT NOT NULL,
    price_cents INTEGER NOT NULL,
    duration_min INTEGER NOT NULL,
    date TEXT NOT NULL,
    start_min INTEGER NOT NULL,
    end_min INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled','completed','no_show')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings (date, professional_id)`,
  // Última barreira contra duplicidade exata, mesmo que a lógica da aplicação falhe.
  `CREATE UNIQUE INDEX IF NOT EXISTS uq_bookings_slot
     ON bookings (professional_id, date, start_min) WHERE status <> 'cancelled'`,
];

/**
 * Configuração inicial (executada uma única vez, em banco vazio).
 * Serviços e preços vêm da tabela de preços enviada pelo proprietário.
 * DURAÇÕES SÃO PROVISÓRIAS: o proprietário precisa confirmar no painel (aviso exibido até lá).
 * Horário de funcionamento vem da descrição do perfil do WhatsApp (Seg–Sáb 9h–19h, Dom 9h–16h).
 */
const SEED_SERVICES: [string, string, string, number, number][] = [
  // nome, categoria, descrição, preço (centavos), duração provisória (min)
  ["Corte", "Serviços", "", 4000, 30],
  ["Barba", "Serviços", "", 3000, 30],
  ["Corte + Barba", "Serviços", "", 6000, 60],
  ["Sobrancelhas", "Serviços", "", 1500, 30],
  ["Corte + Barba + Sobrancelhas", "Serviços", "", 7000, 60],
  ["Corte PRO", "Serviços Premium", "Design + Aerógrafo", 4500, 60],
  ["Barba PRO", "Serviços Premium", "Vapor + Massagem", 4500, 60],
  ["Combo PRO Completo", "Serviços Premium", "", 8000, 90],
  ["Luzes", "Coloração", "", 12000, 120],
  ["Platinado", "Coloração", "", 12000, 120],
  ["Tinte Preto", "Coloração", "", 3000, 30],
  ["Progressiva", "Coloração", "", 8000, 60],
];

async function seed(client: Client) {
  const done = await client.execute(`SELECT value FROM meta WHERE key = 'seeded'`);
  if (done.rows.length) return;
  const stmts: InStatement[] = [];
  SEED_SERVICES.forEach(([name, category, description, price, duration], i) => {
    stmts.push({
      sql: `INSERT INTO services (name, category, description, price_cents, duration_min, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
      args: [name, category, description, price, duration, i],
    });
  });
  stmts.push({ sql: `INSERT INTO professionals (name, sort_order) VALUES (?, 0)`, args: ["Equipe Nova Petrópolis"] });
  for (let wd = 0; wd <= 6; wd++) {
    const sunday = wd === 0;
    stmts.push({
      sql: `INSERT INTO business_hours (weekday, is_open, open_min, close_min) VALUES (?, 1, ?, ?)`,
      args: [wd, 9 * 60, sunday ? 16 * 60 : 19 * 60],
    });
  }
  stmts.push({ sql: `INSERT INTO meta (key, value) VALUES ('durations_confirmed', '0')`, args: [] });
  stmts.push({ sql: `INSERT INTO meta (key, value) VALUES ('seeded', '1')`, args: [] });
  await client.batch(stmts, "write");
}

async function init(): Promise<Client> {
  const url = process.env.DATABASE_URL || "file:./data/barbearia.db";
  if (url.startsWith("file:")) {
    fs.mkdirSync(path.dirname(path.resolve(url.slice("file:".length))), { recursive: true });
  }
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  await client.batch(SCHEMA, "write");
  await seed(client);
  return client;
}

const g = globalThis as unknown as { __barbeariaDb?: Promise<Client> };

/** Conexão única por processo (sobrevive ao hot reload em desenvolvimento). */
export function getDb(): Promise<Client> {
  if (!g.__barbeariaDb) {
    g.__barbeariaDb = init().catch((e) => {
      g.__barbeariaDb = undefined;
      throw e;
    });
  }
  return g.__barbeariaDb;
}
