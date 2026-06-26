# QBITRON Registration Portal

A complete registration system for the NXTronix Club technical fest at SRM
University AP.

## Deployed 2025 portal

The original portal designed and deployed by Madhava Reddy is live at:

https://qubitronregistrations.netlify.app/

That version uses a responsive multi-step HTML/CSS/JavaScript form, Google Apps
Script and Google Sheets. It supports participant details, branch/year data,
registration-number validation, multi-event selection, workshop/hackathon
streams, team-member capture, live availability checks and registration
confirmation.

This repository is the maintainable full-stack successor: the static form and
spreadsheet script are replaced by a typed React client, validated Express API
and relational SQLite database.

## Features

- Responsive event catalogue and registration workflow
- Per-event capacity and team-size enforcement
- Duplicate email protection for each event
- Human-readable ticket confirmation codes
- Organizer summary endpoint and CSV export
- Server-side Zod validation and SQLite persistence
- Seeded hackathon, workshop, quiz and circuit events

## Run

```bash
cp .env.example .env
npm install
npm run db:setup
npm run dev
```

- Website: `http://localhost:3100`
- API: `http://localhost:4100`

For a single-service production deployment, run `npm run build` followed by
`npm start`; Express serves both the generated React application and `/api`
routes.

## Organizer endpoints

Send the `x-admin-key` header configured in `.env`:

- `GET /api/admin/summary`
- `GET /api/admin/registrations.csv`

## Check

```bash
npm test
npm run build
```

## Stack

React, TypeScript, Vite, Express, SQLite and Zod.
