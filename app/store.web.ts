import { Save, key } from "./model";
export async function load() {
  return {
    url: localStorage.getItem(key) || "",
    saves: Object.keys(localStorage)
      .filter((k) => k.startsWith(key + "-"))
      .map((k) => JSON.parse(localStorage.getItem(k)!) as Save),
  };
}
export async function save(val: Save | string) {
  if (typeof val === "string") localStorage.setItem(key, val);
  else localStorage.setItem(key + "-" + val.game.id, JSON.stringify(val));
}
