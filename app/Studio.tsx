import React, { useState } from "react";
import {
  View,
  Image,
  ScrollView,
  TextInput,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Dices,
  Layers3,
  Minus,
  Plus,
  Sparkles,
  SquareStack,
  WandSparkles,
  ArrowUpRight,
} from "lucide-react-native";
import {
  T,
  Btn,
  Tap,
  Shade,
  Tick,
  row,
  box,
  mint,
  ink,
  muted,
  line,
  white,
  fill,
  space,
  field,
} from "./ui";
import { styles, worlds, scenery, modes as genres } from "./model";
import { settings, Setting } from "./scenes";
export type Spec = {
  prompt: string;
  dimension: string;
  gameplay?: keyof typeof genres | null;
  count: number;
  style: keyof typeof styles;
  environment: Setting | null;
};
export const initial: Spec = {
  prompt: "",
  dimension: "2D",
  count: 3,
  style: "Cinematic",
  environment: null,
};
function previewStyle(spec: Spec): Spec["style"] {
  if (spec.style !== "Custom") return spec.style;
  const p = spec.prompt;
  if (/pixel|8.bit|16.bit/i.test(p)) return "Pixel art";
  if (/low.poly|faceted/i.test(p)) return "Low poly";
  if (/toon|anime|cel.shad/i.test(p)) return "Cartoon";
  if (/photo|realistic/i.test(p)) return "Realistic";
  if (/magic|fantasy|enchanted/i.test(p)) return "Fantasy";
  return "Stylized";
}
const ideas = [
  {
    title: "Sunfall Duel",
    image: worlds.arena,
    prompt:
      "A side-view martial arts duel between silhouette fighters at a sunset temple. Give me sword strikes, kicks, blocks and combos. Each rival guards a secret about my lost mentor. Make the last fight hard.",
  },
  {
    title: "City Charter",
    image: scenery("Low poly", "neon"),
    prompt:
      "Create my own city. Let me place homes, shops, parks and roads, earn business income, complete tasks for promotions and unlock more land and enterprises every level.",
  },
  {
    title: "Midnight Rush",
    image: worlds.neon,
    prompt:
      "Race a hovercraft through a neon city in the rain. Jump barriers and steal back the memories of the last human pilot.",
  },
  {
    title: "Bloom Keeper",
    image: worlds.grove,
    prompt:
      "A fox platformer in a sunlit forest. Jump between ancient trees collecting seeds before the last lantern fades.",
  },
  {
    title: "The Sunken Key",
    image: worlds.reef,
    prompt:
      "A treasure puzzle in an underwater kingdom. Find the numbered pearls to unlock the gate. Add a secret passage in level 2.",
  },
  {
    title: "Sands of Time",
    image: worlds.dunes,
    prompt:
      "Defend a desert city. Fight waves of sand spirits as a wandering mage trying to save her brother.",
  },
] as const;
export function Studio({
  spec,
  update,
  generate,
  top,
}: {
  spec: Spec;
  update: (v: Spec) => void;
  generate: (surprise: boolean) => void;
  top: () => void;
}) {
  const width = useWindowDimensions().width,
    small = width < 740,
    compact = width < 470;
  const [advanced, expand] = useState(false);
  const [focused, focus] = useState(false);
  const patch = (o: Partial<Spec>) => update({ ...spec, ...o });
  const modes = (
    <View
      style={[
        row,
        { padding: 4, gap: 2, backgroundColor: "#090f14", borderRadius: 13 },
      ]}
    >
      {["2D", "3D"].map((name, i) => {
        const on = spec.dimension === name,
          Icon = i ? Box : SquareStack;
        return (
          <Tap
            key={name}
            label={name}
            go={() => patch({ dimension: name })}
            style={[
              row,
              {
                gap: 6,
                paddingHorizontal: compact ? 10 : 14,
                height: 35,
                backgroundColor: on ? "#233933" : "transparent",
                borderRadius: 10,
              },
            ]}
          >
            <Icon size={16} color={on ? mint : muted} />
            <T size={14} color={on ? mint : muted} bold>
              {name}
            </T>
          </Tap>
        );
      })}
    </View>
  );
  const level = (
    <View style={[row, { gap: compact ? 6 : 12 }]}>
      <Tap
        go={() => expand(!advanced)}
        style={[row, { gap: 5 }]}
        label="Level options"
      >
        <Layers3 size={16} color={muted} />
        <T size={14} color={muted}>
          Levels
        </T>
        {advanced ? (
          <ChevronUp size={13} color={muted} />
        ) : (
          <ChevronDown size={13} color={muted} />
        )}
      </Tap>
      <View
        style={[
          row,
          { gap: 1, backgroundColor: "#0b1116", borderRadius: 11, height: 38 },
        ]}
      >
        {[Minus, Plus].map((Icon, i) => (
          <React.Fragment key={i}>
            {i === 1 && (
              <T bold size={15} style={{ minWidth: 19, textAlign: "center" }}>
                {spec.count}
              </T>
            )}
            <Tap
              label={i ? "More levels" : "Fewer levels"}
              disabled={i ? spec.count === 8 : spec.count === 1}
              go={() => patch({ count: spec.count + (i ? 1 : -1) })}
              style={{ padding: compact ? 7 : 10 }}
            >
              <Icon size={16} color={white} />
            </Tap>
          </React.Fragment>
        ))}
      </View>
    </View>
  );
  return (
    <View style={{ gap: small ? 23 : 28 }}>
      <View>
        <View
          style={{
            height: small ? 219 : 322,
            borderRadius: small ? 22 : 28,
            overflow: "hidden",
            justifyContent: "center",
            paddingLeft: small ? 21 : 52,
            paddingBottom: small ? 27 : 58,
          }}
        >
          <Image
            source={scenery(previewStyle(spec), spec.environment || "sky")}
            style={[fill, { width: "100%", height: "100%" }]}
            resizeMode="cover"
          />
          <LinearGradient
            style={fill}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            colors={["#041012dc", "#07131788", "transparent"]}
            locations={[0, 0.32, 0.7]}
          />
          <T
            size={small ? 40 : 66}
            display
            style={{ lineHeight: small ? 40 : 66 }}
          >
            Dream it.
          </T>
          <T
            size={small ? 40 : 66}
            display
            color={mint}
            style={{ lineHeight: small ? 43 : 69 }}
          >
            Play it.
          </T>
          <T
            size={small ? 13 : 17}
            color="#e0edeb"
            style={{ marginTop: small ? 7 : 12, maxWidth: compact ? 178 : 480 }}
          >
            Turn your ideas into playable games.
          </T>
        </View>
        <View
          style={[
            box,
            {
              marginTop: small ? -25 : -60,
              marginHorizontal: small ? 0 : 34,
              padding: small ? 15 : 22,
              borderRadius: 21,
              borderColor: focused ? mint : "#344149",
              backgroundColor: "#141b21",
              gap: small ? 12 : 17,
              boxShadow: "0 14px 32px #0004",
            },
          ]}
        >
          <View style={[row, { alignItems: "flex-start" }]}>
            <Sparkles color={mint} size={21} style={{ marginTop: 4 }} />
            <TextInput
              multiline
              maxLength={1400}
              accessibilityLabel="Game description"
              value={spec.prompt}
              onChangeText={(prompt) => patch({ prompt })}
              onFocus={() => focus(true)}
              onBlur={() => focus(false)}
              style={[
                space,
                {
                  padding: 0,
                  color: white,
                  fontFamily: "Medium",
                  fontSize: small ? 16 : 19,
                  lineHeight: small ? 23 : 28,
                  textAlignVertical: "top",
                  height: small ? 86 : 78,
                  outlineWidth: 0,
                },
              ]}
              placeholderTextColor="#93a0ac"
              placeholder="Describe your game, its world, characters and challenges…"
            />
            {!compact && (
              <T size={12} color={muted}>
                {spec.prompt.length} / 1400
              </T>
            )}
          </View>
          {advanced && (
            <View style={{ gap: 9 }}>
              <T size={13} color={muted}>
                Add a theme, difficulty, enemies or rewards for each level.
              </T>
              <Btn
                title="Insert level outline"
                icon={Layers3}
                go={() =>
                  patch({
                    prompt: (
                      spec.prompt.trim() +
                      "\n" +
                      Array.from(
                        { length: spec.count },
                        (_, i) => "Level " + (i + 1) + " — ",
                      ).join("\n")
                    )
                      .trimStart()
                      .slice(0, 1400),
                  })
                }
              />
            </View>
          )}
          <View style={{ height: 1, backgroundColor: line }} />
          <View
            style={[
              row,
              {
                flexWrap: "wrap",
                justifyContent: "space-between",
                gap: small ? 12 : 16,
              },
            ]}
          >
            <View
              style={[
                row,
                {
                  gap: small ? 6 : 21,
                  justifyContent: "space-between",
                  ...(small ? { width: "100%" } : {}),
                },
              ]}
            >
              {modes}
              {level}
            </View>
            <View
              style={[
                row,
                {
                  gap: small ? 9 : 20,
                  justifyContent: "space-between",
                  ...(small ? { width: "100%" } : {}),
                },
              ]}
            >
              <Btn
                flat
                title="Surprise me"
                icon={Dices}
                go={() => generate(true)}
              />
              <Btn
                primary
                title="Generate game"
                icon={WandSparkles}
                go={() => generate(false)}
                style={{
                  minHeight: 48,
                  paddingHorizontal: small ? 13 : 23,
                  ...(compact ? space : {}),
                }}
              />
            </View>
          </View>
        </View>
      </View>
      <View style={{ gap: 12 }}>
        <View style={row}>
          <T display size={22}>
            Gameplay
          </T>
          <T color={mint} size={13}>
            {spec.gameplay
              ? "Locked to " + genres[spec.gameplay]
              : "From prompt"}
          </T>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, flexGrow: 1 }}
        >
          {(
            [null, ...Object.keys(genres)] as (keyof typeof genres | null)[]
          ).map((key) => {
            const chosen = (spec.gameplay ?? null) === key;
            const title = key ? genres[key] : "Auto";
            return (
              <Tap
                key={title}
                label={key ? title : "Auto gameplay"}
                go={() => patch({ gameplay: key })}
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  paddingVertical: 11,
                  paddingHorizontal: 15,
                  flexGrow: 1,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: chosen ? mint : line,
                  backgroundColor: chosen ? "#18382f" : "#141b21",
                }}
              >
                <T size={14} bold color={chosen ? mint : white}>
                  {title}
                </T>
              </Tap>
            );
          })}
        </ScrollView>
      </View>
      <VisualPicker spec={spec} update={update} />
      <View style={{ gap: 14 }}>
        <T display size={23}>
          Try a prompt
        </T>
        <View style={[row, { flexWrap: "wrap", gap: 12 }]}>
          {ideas.map((o) => (
            <Tap
              key={o.title}
              go={() => {
                patch({ prompt: o.prompt });
                top();
              }}
              style={{
                flexBasis: small ? "46%" : "15%",
                flexGrow: 1,
                borderRadius: 17,
                height: small ? 130 : 154,
                padding: 14,
                justifyContent: "flex-end",
                overflow: "hidden",
              }}
            >
              <Image
                source={o.image}
                style={[fill, { width: "100%", height: "100%" }]}
              />
              <Shade />
              <View style={row}>
                <T display size={small ? 17 : 20} style={space}>
                  {o.title}
                </T>
                <ArrowUpRight color={white} size={17} />
              </View>
            </Tap>
          ))}
        </View>
      </View>
    </View>
  );
}
export function VisualPicker({
  spec,
  update,
}: {
  spec: Spec;
  update: (value: Spec) => void;
}) {
  const small = useWindowDimensions().width < 740;
  const patch = (o: Partial<Spec>) => update({ ...spec, ...o });
  return (
    <>
      <View style={{ gap: 14 }}>
        <View style={row}>
          <T display size={23}>
            Visual style
          </T>
          {small && (
            <T size={13} color={mint}>
              {spec.style}
            </T>
          )}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: small ? 10 : 13, flexGrow: 1 }}
        >
          {(Object.keys(styles) as (keyof typeof styles)[]).map((name) => {
            const on = spec.style === name;
            return (
              <Tap
                go={() => patch({ style: name })}
                key={name}
                label={name}
                style={{
                  flexGrow: 1,
                  width: small ? 101 : 90,
                  height: small ? 112 : 125,
                  borderRadius: 16,
                  overflow: "hidden",
                  borderWidth: 2,
                  borderColor: on ? mint : "#202a31",
                  padding: 9,
                  justifyContent: "flex-end",
                }}
              >
                {name === "Custom" ? (
                  <>
                    <LinearGradient
                      colors={["#344778", "#427464", "#996094"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={fill}
                    />
                    <WandSparkles
                      color={white}
                      size={28}
                      style={{ alignSelf: "center", marginBottom: 23 }}
                    />
                  </>
                ) : (
                  <Image
                    source={
                      spec.environment
                        ? scenery(name, spec.environment)
                        : styles[name]
                    }
                    style={[fill, { height: "100%", width: "100%" }]}
                  />
                )}
                <Shade />
                {on && <Tick />}
                <T size={14} bold color={on ? mint : white}>
                  {name}
                </T>
              </Tap>
            );
          })}
        </ScrollView>
        {spec.style === "Custom" && (
          <T color={muted} size={14}>
            Name an art style and a palette in your prompt. Try monochrome pixel
            art, warm gold fantasy, icy cartoon or pink low poly.
          </T>
        )}
      </View>
      <View style={{ gap: 13 }}>
        <View style={row}>
          <T display size={22}>
            Environment
          </T>
          <T size={13} color={mint}>
            {spec.environment ? settings[spec.environment] : "From prompt"}
          </T>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, flexGrow: 1 }}
        >
          {([null, ...Object.keys(settings)] as (Setting | null)[]).map(
            (world) => {
              const on = world === spec.environment;
              const title = world ? settings[world] : "Auto";
              return (
                <Tap
                  key={title}
                  label={title}
                  go={() => patch({ environment: world })}
                  style={{
                    flexGrow: 1,
                    width: small ? 102 : 104,
                    height: small ? 77 : 92,
                    backgroundColor: "#152129",
                    overflow: "hidden",
                    borderRadius: 14,
                    padding: 10,
                    justifyContent: "flex-end",
                    borderWidth: 2,
                    borderColor: on ? mint : line,
                  }}
                >
                  {world ? (
                    <>
                      <Image
                        source={scenery(previewStyle(spec), world)}
                        style={[fill, { height: "100%", width: "100%" }]}
                      />
                      <Shade />
                    </>
                  ) : (
                    <Sparkles
                      color={mint}
                      size={21}
                      style={{ marginBottom: 7 }}
                    />
                  )}
                  {on && <Tick />}
                  <T size={14} color={on ? mint : white} bold>
                    {title}
                  </T>
                </Tap>
              );
            },
          )}
        </ScrollView>
      </View>
    </>
  );
}
