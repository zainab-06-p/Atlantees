// Static asset references let Metro include every cover offline.
export const settings = {
  arena: "Temple",
  grove: "Forest",
  neon: "Neon city",
  reef: "Reef",
  dunes: "Desert",
  sky: "Mountains",
};
export type Setting = keyof typeof settings;
export const covers = {
  Realistic: {
    arena: require("../assets/scenes/real-arena.jpg"),
    grove: require("../assets/scenes/real-grove.jpg"),
    neon: require("../assets/scenes/real-neon.jpg"),
    reef: require("../assets/scenes/real-reef.jpg"),
    dunes: require("../assets/scenes/real-dunes.jpg"),
    sky: require("../assets/scenes/real-sky.jpg"),
  },
  Cartoon: {
    arena: require("../assets/scenes/toon-arena.jpg"),
    grove: require("../assets/scenes/toon-grove.jpg"),
    neon: require("../assets/scenes/toon-neon.jpg"),
    reef: require("../assets/scenes/toon-reef.jpg"),
    dunes: require("../assets/scenes/toon-dunes.jpg"),
    sky: require("../assets/scenes/toon-sky.jpg"),
  },
  "Pixel art": {
    arena: require("../assets/scenes/pixel-arena.jpg"),
    grove: require("../assets/scenes/pixel-grove.jpg"),
    neon: require("../assets/scenes/pixel-neon.jpg"),
    reef: require("../assets/scenes/pixel-reef.jpg"),
    dunes: require("../assets/scenes/pixel-dunes.jpg"),
    sky: require("../assets/scenes/pixel-sky.jpg"),
  },
  "Low poly": {
    arena: require("../assets/scenes/low-arena.jpg"),
    grove: require("../assets/scenes/low-grove.jpg"),
    neon: require("../assets/scenes/low-neon.jpg"),
    reef: require("../assets/scenes/low-reef.jpg"),
    dunes: require("../assets/scenes/low-dunes.jpg"),
    sky: require("../assets/scenes/low-sky.jpg"),
  },
  Fantasy: {
    arena: require("../assets/scenes/fantasy-arena.jpg"),
    grove: require("../assets/scenes/fantasy-grove.jpg"),
    neon: require("../assets/scenes/fantasy-neon.jpg"),
    reef: require("../assets/scenes/fantasy-reef.jpg"),
    dunes: require("../assets/scenes/fantasy-dunes.jpg"),
    sky: require("../assets/scenes/fantasy-sky.jpg"),
  },
  Stylized: {
    arena: require("../assets/scenes/stylized-arena.jpg"),
    grove: require("../assets/scenes/stylized-grove.jpg"),
    neon: require("../assets/scenes/stylized-neon.jpg"),
    reef: require("../assets/scenes/stylized-reef.jpg"),
    dunes: require("../assets/scenes/stylized-dunes.jpg"),
    sky: require("../assets/scenes/stylized-sky.jpg"),
  },
};
