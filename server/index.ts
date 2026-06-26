import "dotenv/config";
import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { db, type EventRow, publicEvent, seedDatabase, setupDatabase } from "./db.js";
import { createTicketCode, csvEscape } from "./registration.js";

const app = express();
setupDatabase();
seedDatabase();
app.use(cors());
app.use(express.json());

const eventQuery = `
  SELECT e.*, COUNT(r.id) AS registration_count
  FROM events e
  LEFT JOIN registrations r ON r.event_id = e.id
`;

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.get("/api/events", (_req, res) => {
  const rows = db.prepare(`${eventQuery} GROUP BY e.id ORDER BY e.starts_at ASC`).all() as EventRow[];
  res.json(rows.map(publicEvent));
});

app.post("/api/registrations", (req, res) => {
  const parsed = z.object({
    eventId: z.coerce.number().int().positive(),
    teamName: z.string().trim().max(80).optional(),
    leaderName: z.string().trim().min(2).max(80),
    registrationNumber: z.string().trim().regex(/^(AP|RA)[0-9]{8,}$/i),
    email: z.string().email(),
    phone: z.string().regex(/^[+\d][\d\s-]{8,15}$/),
    university: z.string().trim().min(2).max(120),
    department: z.string().trim().min(2).max(80),
    year: z.string().trim().min(1).max(30),
    stream: z.string().trim().max(60).optional(),
    memberNames: z.array(z.string().trim().min(2).max(80)).max(5).default([])
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const event = db.prepare(`${eventQuery} WHERE e.id = ? GROUP BY e.id`).get(
    parsed.data.eventId
  ) as EventRow | undefined;
  if (!event) return res.status(404).json({ error: "Event not found" });
  if (event.registration_count >= event.capacity) {
    return res.status(409).json({ error: "This event has reached capacity" });
  }
  if (parsed.data.memberNames.length > Math.max(event.team_size - 1, 0)) {
    return res.status(400).json({ error: `This event allows ${event.team_size} participant(s) per team` });
  }

  const existing = db.prepare(
    "SELECT id FROM registrations WHERE event_id = ? AND lower(email) = lower(?)"
  ).get(event.id, parsed.data.email);
  if (existing) {
    return res.status(409).json({ error: "This email is already registered for the selected event" });
  }

  const insert = db.prepare(`
    INSERT INTO registrations (
      ticket_code, event_id, team_name, leader_name, registration_number,
      email, phone, university, department, year, stream, member_names
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  let ticketCode = createTicketCode(event.slug, Date.now() % 10000);
  while (db.prepare("SELECT id FROM registrations WHERE ticket_code = ?").get(ticketCode)) {
    ticketCode = createTicketCode(event.slug, Math.floor(Math.random() * 10000));
  }
  const result = insert.run(
    ticketCode,
    event.id,
    parsed.data.teamName || null,
    parsed.data.leaderName,
    parsed.data.registrationNumber.toUpperCase(),
    parsed.data.email.toLowerCase(),
    parsed.data.phone,
    parsed.data.university,
    parsed.data.department,
    parsed.data.year,
    parsed.data.stream || null,
    parsed.data.memberNames.join(", ") || null
  );
  res.status(201).json({
    id: Number(result.lastInsertRowid),
    ticketCode,
    leaderName: parsed.data.leaderName,
    event: publicEvent(event)
  });
});

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (req.headers["x-admin-key"] !== (process.env.ADMIN_KEY || "development-admin")) {
    return res.status(401).json({ error: "Invalid admin key" });
  }
  next();
}

app.get("/api/admin/summary", requireAdmin, (_req, res) => {
  const events = db.prepare(`${eventQuery} GROUP BY e.id ORDER BY e.name ASC`).all() as EventRow[];
  res.json({
    totalRegistrations: events.reduce((sum, event) => sum + event.registration_count, 0),
    events: events.map(publicEvent)
  });
});

app.get("/api/admin/registrations.csv", requireAdmin, (_req, res) => {
  const registrations = db.prepare(`
    SELECT r.*, e.name AS event_name
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    ORDER BY r.created_at DESC
  `).all() as Array<Record<string, unknown>>;
  const rows = [
    ["Ticket", "Event", "Stream", "Team", "Leader", "Registration Number", "Email", "Phone", "University", "Department", "Year", "Members", "Created"],
    ...registrations.map(item => [
      item.ticket_code, item.event_name, item.stream, item.team_name, item.leader_name,
      item.registration_number, item.email, item.phone, item.university,
      item.department, item.year, item.member_names, item.created_at
    ])
  ];
  res.type("text/csv").send(rows.map(row => row.map(csvEscape).join(",")).join("\n"));
});

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const webBuild = path.resolve(currentDirectory, "../dist");
if (fs.existsSync(webBuild)) {
  app.use(express.static(webBuild));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(webBuild, "index.html")));
}

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ error: "Unexpected server error" });
});

const port = Number(process.env.PORT || 4100);
app.listen(port, () => console.log(`QBITRON API listening on http://localhost:${port}`));
