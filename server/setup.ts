import { seedDatabase, setupDatabase } from "./db.js";

setupDatabase();
seedDatabase();
console.log("QBITRON SQLite database is ready.");
