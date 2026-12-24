const sheets = import.meta.glob("../assets/scenes/*.jpg", {
  eager: true,
  import: "default",
  query: "?inline",
});
const codes = {
  Realistic: "real",
  Cartoon: "toon",
  "Low poly": "low",
  "Pixel art": "pixel",
  Fantasy: "fantasy",
  Stylized: "stylized",
};
const grounds = {
  arena: ["#633342", "#a75b45", "#ffc67e", "#e58e5d"],
  grove: ["#123d3b", "#32795a", "#bef271", "#7eb977"],
  neon: ["#231846", "#58439e", "#26eaff", "#565dc0"],
  reef: ["#0a3956", "#136e8c", "#54fee6", "#53b8ca"],
  dunes: ["#884334", "#bd6441", "#ffdc75", "#ffaf6f"],
  sky: ["#25456b", "#6097b7", "#c9f3ff", "#9dcdec"],
};
export function look(game, c, l, back, base) {
  const style =
    game.style === "Custom" ? game.artBase || "Cinematic" : game.style;
  const id = codes[style];
  const url = id
    ? sheets["../assets/scenes/" + id + "-" + c.world + ".jpg"]
    : base;
  if (!url)
    throw Error(
      "The selected environment artwork is unavailable. Please update the player.",
    );
  const [floor, rock, edge, fog] = grounds[c.world];
  const night = c.weather === "night" || c.weather === "storm";
  const tint = game.palette || "natural";
  const filters = {
    mono: "grayscale(1)",
    gold: "sepia(.73) saturate(1.25)",
    ice: "hue-rotate(25deg) saturate(.86)",
    pink: "hue-rotate(300deg) saturate(1.25)",
  };
  if (tint !== "natural")
    document.querySelector("#stage").style.filter = filters[tint] || "none";
  const variant = (l.seed >>> 0) % 7;
  back.style.backgroundImage = "url(" + url + ")";
  back.style.backgroundPosition =
    30 + variant * 7 + "% " + (38 + variant * 3) + "%";
  back.style.transform = "scale(" + (1.02 + variant * 0.014) + ")";
  back.style.filter =
    (filters[tint] || "") +
    " brightness(" +
    (night
      ? 0.6
      : game.pitch.mode === "pulse"
        ? 0.64
        : game.pitch.mode === "vault"
          ? 0.76
          : 0.96) +
    ")";
  const pixel = style === "Pixel art";
  if (pixel) {
    back.style.imageRendering = "pixelated";
    document.querySelector("#stage").style.imageRendering = "pixelated";
  }
  return {
    floor,
    rock,
    edge,
    fog,
    style,
    pixel,
    night,
    variant,
    facet: style === "Low poly",
    toon: style === "Cartoon",
    real: style === "Realistic",
    fantasy: style === "Fantasy",
    poster: style === "Stylized",
  };
}
