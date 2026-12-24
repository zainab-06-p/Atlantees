import { Save, key } from "./model";
import * as SQLite from "expo-sqlite";
const db = SQLite.openDatabaseAsync("studio.db").then(async (d) => {
  await d.execAsync(
    "CREATE TABLE IF NOT EXISTS storage (id TEXT PRIMARY KEY, value TEXT NOT NULL)",
  );
  return d;
});
export async function load() {
  const rows = await (
    await db
  ).getAllAsync<{ id: string; value: string }>("SELECT * FROM storage");
  return {
    url: rows.find((r) => r.id === key)?.value || "",
    saves: rows
      .filter((r) => r.id !== key)
      .map((r) => JSON.parse(r.value) as Save),
  };
}
export async function save(val: Save | string) {
  await (
    await db
  ).runAsync(
    "INSERT OR REPLACE INTO storage VALUES (?,?)",
    typeof val === "string" ? key : val.game.id,
    typeof val === "string" ? val : JSON.stringify(val),
  );
}
