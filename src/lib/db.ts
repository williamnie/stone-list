import Database from "@tauri-apps/plugin-sql";

let db: Database | null = null;

export async function getDb() {
  try {
    if (!db) {
      console.log("Loading database...");
      db = await Database.load("sqlite:todos.db");
      console.log("Database loaded.");
    }
    return db;
  } catch (error) {
    console.error("Failed to load database:", error);
    throw error;
  }
}

export async function initDb() {
  try {
    console.log("Initializing database tables...");
    const database = await getDb();

    // Create groups table
    await database.execute(`
      CREATE TABLE IF NOT EXISTS groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        "order" INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )
    `);

    // Create todos table
    await database.execute(`
      CREATE TABLE IF NOT EXISTS todos (
        id TEXT PRIMARY KEY,
        group_id TEXT NOT NULL,
        parent_id TEXT,
        "order" INTEGER NOT NULL,
        title TEXT NOT NULL,
        completed BOOLEAN NOT NULL DEFAULT 0,
        note TEXT DEFAULT '',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE
      )
    `);

    // Insert default group if none exists
    const groups = await database.select<any[]>("SELECT * FROM groups");
    console.log("Existing groups:", groups.length);
    if (groups.length === 0) {
      const id = window.crypto?.randomUUID?.() || Math.random().toString(36).substring(2);
      const now = Date.now();
      console.log("Creating default Inbox group...");
      await database.execute(
        "INSERT INTO groups (id, name, \"order\", created_at) VALUES (?, ?, ?, ?)",
        [id, "Inbox", 0, now]
      );
    }
    console.log("Database initialization complete.");
  } catch (error) {
    console.error("Database initialization failed:", error);
  }
}
