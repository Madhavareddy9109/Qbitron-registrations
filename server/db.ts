import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const databasePath = path.resolve(process.env.DATABASE_PATH || "./data/qbitron.db");
fs.mkdirSync(path.dirname(databasePath), { recursive: true });

export const db = new Database(databasePath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

export function setupDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      summary TEXT NOT NULL,
      venue TEXT NOT NULL,
      starts_at TEXT NOT NULL,
      capacity INTEGER NOT NULL CHECK(capacity > 0),
      team_size INTEGER NOT NULL DEFAULT 1 CHECK(team_size > 0),
      fee INTEGER NOT NULL DEFAULT 0 CHECK(fee >= 0)
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_code TEXT NOT NULL UNIQUE,
      event_id INTEGER NOT NULL REFERENCES events(id),
      team_name TEXT,
      leader_name TEXT NOT NULL,
      registration_number TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      university TEXT NOT NULL,
      department TEXT NOT NULL,
      year TEXT NOT NULL,
      stream TEXT,
      member_names TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(event_id, email)
    );
  `);
}

const seedEvents = [
  ["hackathon", "36-Hour Hackathon", "Build a working solution for a real campus or community problem.", "Innovation Lab", 120, 4, 499],
  ["circuit-debugging", "Circuit Debugging", "Diagnose and repair increasingly difficult electronic circuits.", "ECE Lab 2", 60, 4, 149],
  ["circuit-making", "Circuit Making", "Design and assemble a circuit against functional requirements.", "ECE Lab 1", 50, 4, 149],
  ["tech-quiz", "Tech Quiz", "Rapid-fire computing, electronics and emerging technology challenge.", "APJ Auditorium", 160, 4, 99],
  ["iot-workshop", "Technology Workshops", "Hands-on VLSI, embedded systems, IoT and communication workshops.", "Classroom 501", 80, 1, 199]
] as const;

export function seedDatabase() {
  const insert = db.prepare(`
    INSERT INTO events (slug, name, summary, venue, starts_at, capacity, team_size, fee)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      summary = excluded.summary,
      venue = excluded.venue,
      capacity = excluded.capacity,
      team_size = excluded.team_size,
      fee = excluded.fee
  `);
  const seed = db.transaction(() => {
    for (const event of seedEvents) {
      insert.run(...event.slice(0, 4), "2026-09-18T09:00:00+05:30", ...event.slice(4));
    }
  });
  seed();
}

export type EventRow = {
  id: number;
  slug: string;
  name: string;
  summary: string;
  venue: string;
  starts_at: string;
  capacity: number;
  team_size: number;
  fee: number;
  registration_count: number;
};

export function publicEvent(row: EventRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    venue: row.venue,
    startsAt: row.starts_at,
    capacity: row.capacity,
    teamSize: row.team_size,
    fee: row.fee,
    seatsLeft: Math.max(row.capacity - row.registration_count, 0),
    _count: { registrations: row.registration_count }
  };
}
