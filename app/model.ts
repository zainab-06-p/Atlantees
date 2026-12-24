import { covers, Setting } from "./scenes";
export const worlds = {
  arena: require("../assets/arena.jpg"),
  grove: require("../assets/grove.jpg"),
  dunes: require("../assets/dunes.jpg"),
  sky: require("../assets/sky.jpg"),
  reef: require("../assets/reef.jpg"),
  neon: require("../assets/neon.jpg"),
};
export const styles = {
  Cinematic: worlds.sky,
  Realistic: require("../assets/real.jpg"),
  Cartoon: require("../assets/toon.jpg"),
  "Pixel art": require("../assets/pixel.jpg"),
  "Low poly": require("../assets/low.jpg"),
  Fantasy: worlds.grove,
  Stylized: worlds.neon,
  Custom: worlds.reef,
};
export const modes = {
  city: "City builder",
  duel: "Fighting duel",
  vault: "Relic hunt",
  leap: "Platformer",
  pulse: "Arena",
  race: "Hover race",
};
export type Game = {
  id: string;
  version: number;
  parent: string;
  dimension: string;
  style: keyof typeof styles;
  environment?: Setting | null;
  artBase?: keyof typeof styles;
  palette?: string;
  provider: string;
  warning: string;
  goal: string;
  controls: string;
  loss: string;
  surprise: boolean;
  pitch: {
    title: string;
    premise: string;
    ending: string;
    hero: string;
    relic: string;
    art: string;
    mode: keyof typeof modes;
    chapters: {
      name: string;
      beat: string;
      world: keyof typeof worlds;
      difficulty: string;
      weather: string;
      modifier: string;
      enemy: string;
      reward: string;
      secret: boolean;
      variation?: boolean;
    }[];
  };
  layouts: {
    goal: number;
    hp: number;
    seconds: number;
    blade?: boolean;
    targets?: { residents: number; business: number; parks: number };
    rank?: string;
    plots?: number;
    expansion?: number;
    grant?: number;
  }[];
};
export type CityState = {
  plots: Record<string, string>;
  day: number;
  cash: number;
  rank: number;
};
export type Save = {
  city?: CityState;
  game: Game;
  unlocked: number;
  current: number;
  best: Record<number, number>;
  updated: number;
};
export type PlayerProps = {
  city?: CityState;
  game: Game;
  index: number;
  onMessage: (msg: {
    type: string;
    city?: CityState;
    win?: boolean;
    score?: number;
    message?: string;
  }) => void;
};
export const key = "atlantees-v1";
export function scenery(style: keyof typeof styles, world: Setting) {
  if (style === "Cinematic") return worlds[world];
  return covers[style === "Custom" ? "Stylized" : style][world];
}
export function cover(g: Game, i: number) {
  return scenery(g.artBase || g.style, g.pitch.chapters[i].world);
}
export function levelGoal(game: Game, index: number) {
  const c = game.pitch.chapters[index];
  const level = game.layouts[index];
  if (game.pitch.mode === "city" && level.targets) {
    const { residents, business, parks } = level.targets;
    return `Reach ${residents} residents, ${business} ${business === 1 ? "business" : "businesses"} and ${parks} ${parks === 1 ? "park" : "parks"} to become ${level.rank}.`;
  }
  const variations = {
    city: game.goal,
    duel: "Your rival attacks faster. Block on ! and counter with a short combo.",
    vault:
      "Gather the relics in any order and enter the portal. Dodge red pulses.",
    leap: "Sprint to the portal. Relics are optional and earn bonus points.",
    race:
      "Precision run. Pick up " +
      game.layouts[index].goal +
      " relics and cross the finish line.",
    pulse: "Fire a spread of five shots at once. Keep moving between volleys.",
  };
  return c.variation ? variations[game.pitch.mode] : game.goal;
}
