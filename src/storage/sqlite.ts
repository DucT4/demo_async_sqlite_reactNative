import * as SQLite from "expo-sqlite";

export type Todo = {
  id: number;
  title: string;
  is_done: number;
  created_at: string;
};

const db = SQLite.openDatabaseSync("todo-demo.db");

export async function initDatabase(): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      is_done INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);
}

export async function getTodos(): Promise<Todo[]> {
  return db.getAllAsync<Todo>(
    "SELECT id, title, is_done, created_at FROM todos ORDER BY id DESC"
  );
}

export async function createTodo(title: string): Promise<void> {
  await db.runAsync(
    "INSERT INTO todos (title, created_at) VALUES (?, ?)",
    title,
    new Date().toISOString()
  );
}

export async function updateTodo(id: number, title: string): Promise<void> {
  await db.runAsync("UPDATE todos SET title = ? WHERE id = ?", title, id);
}

export async function toggleTodo(id: number, isDone: boolean): Promise<void> {
  await db.runAsync(
    "UPDATE todos SET is_done = ? WHERE id = ?",
    isDone ? 1 : 0,
    id
  );
}

export async function deleteTodo(id: number): Promise<void> {
  await db.runAsync("DELETE FROM todos WHERE id = ?", id);
}
