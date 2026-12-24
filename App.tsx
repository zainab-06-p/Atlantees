import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import Constants from "expo-constants";
import { useFonts } from "expo-font";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Dices,
  Gamepad2,
  LibraryBig,
  Lock,
  PenLine,
  Play,
  Settings2,
  Sparkles,
  Trophy,
  WandSparkles,
  X,
} from "lucide-react-native";
import {
  Brand,
  T,
  Btn,
  Tap,
  Shade,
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
} from "./app/ui";
import { Game, Save, modes, cover, levelGoal } from "./app/model";
import { Studio, initial, VisualPicker, Spec } from "./app/Studio";
import { settings } from "./app/scenes";
import { load, save } from "./app/store";
import Player from "./app/Player";
const host =
  Platform.OS === "web"
    ? location.hostname
    : Constants.expoConfig?.hostUri?.split(":")[0] ||
      (Platform.OS === "android" ? "10.0.2.2" : "localhost");
const defaultURL =
  Platform.OS === "web"
    ? process.env.EXPO_PUBLIC_API_URL ||
      (location.port === "8081" ? "http://" + host + ":8000" : location.origin)
    : "http://" + host + ":8000";
type Page = "create" | "library" | "settings" | "detail" | "play" | "result";
function clientId() {
  return (
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2) +
    "-" +
    Math.random().toString(36).slice(2)
  );
}
function AppBody() {
  const [ready, fontError] = useFonts({
    Title: require("@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf"),
    Medium: require("@expo-google-fonts/manrope/500Medium/Manrope_500Medium.ttf"),
    Bold: require("@expo-google-fonts/manrope/800ExtraBold/Manrope_800ExtraBold.ttf"),
  });
  const [page, setPage] = useState<Page>("create"),
    [url, setUrl] = useState(defaultURL),
    [draft, setDraft] = useState(""),
    [status, setStatus] = useState("Connecting");
  const [spec, update] = useState(initial),
    [visuals, setVisuals] = useState<Spec | null>(null),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [items, setItems] = useState<Save[]>([]),
    [id, select] = useState(""),
    [edit, editing] = useState(false),
    [change, setChange] = useState(""),
    [loaded, setLoaded] = useState(false);
  const [result, setResult] = useState({ win: false, score: 0, index: 0 });
  const ref = useRef<React.ElementRef<typeof ScrollView>>(null),
    pending = useRef<AbortController | null>(null);
  const { width } = useWindowDimensions(),
    mobile = width < 740;
  const current = items.find((i) => i.game.id === id),
    g = current?.game,
    p = g?.pitch;
  const top = () => ref.current?.scrollTo({ y: 0, animated: false });
  function go(next: Page) {
    if (busy) return;
    setPage(next);
    setError("");
    editing(false);
    setChange("");
    setVisuals(null);
    top();
  }
  function persist(s: Save) {
    setItems((old) => [s, ...old.filter((x) => x.game.id !== s.game.id)]);
    save(s).catch(() =>
      setError("Storage failed. This session may not be saved."),
    );
  }
  useEffect(() => {
    load()
      .then((v) => {
        setItems(v.saves.sort((a, b) => b.updated - a.updated));
        if (v.url) setUrl(v.url);
      })
      .catch(() => setError("Could not open your local library."))
      .finally(() => setLoaded(true));
  }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    setStatus("Connecting");
    fetch(url + "/health", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((v) =>
        setStatus(
          v.provider === "local"
            ? "Local"
            : v.provider === "groq"
              ? "Groq"
              : v.provider || "Offline",
        ),
      )
      .catch(() => setStatus("Offline"))
      .finally(() => clearTimeout(timer));
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [url, loaded]);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page === "create" && !busy) return false;
      if (!busy)
        go(
          page === "play" || page === "result"
            ? "detail"
            : page === "detail"
              ? "library"
              : "create",
        );
      return true;
    });
    return () => sub.remove();
  });
  async function generate(action: string) {
    if (pending.current) return;
    const selection = action === "restyle" && visuals ? visuals : spec;
    const prompt =
      action === "edit"
        ? change
        : action === "create" || action === "restyle"
          ? selection.prompt
          : "";
    if ((action === "edit" || action === "create") && !prompt.trim()) {
      setError("Describe your idea first, or choose Surprise me.");
      top();
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    const timer = setTimeout(() => controller.abort(), 180000);
    setError("");
    setBusy(
      action === "extend"
        ? "Building a secret chapter…"
        : action === "edit"
          ? "Creating a new version…"
          : "Designing your game…",
    );
    try {
      const fork =
        action === "edit" || action === "extend" || action === "restyle";
      const res = await fetch(url + "/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...selection,
          gameplay: fork ? undefined : selection.gameplay,
          action,
          prompt,
          parent: fork ? id : "",
          requestId: clientId(),
        }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok)
        throw Error(
          typeof data.detail === "string"
            ? data.detail
            : "The designer could not use these settings.",
        );
      const game = data as Game;
      if (!fork && selection.gameplay && game.pitch.mode !== selection.gameplay)
        throw Error(
          "The designer returned different gameplay. Update the designer server and try again.",
        );
      if (
        (!fork || action === "restyle") &&
        (game.style !== selection.style ||
          game.dimension !== selection.dimension ||
          (selection.environment &&
            game.pitch.chapters.some((c) => c.world !== selection.environment)))
      ) {
        throw Error(
          "The server returned different visual settings. Update the designer server and try again.",
        );
      }
      const keep =
        fork && current && current.game.pitch.mode === game.pitch.mode;
      const unlocked = keep ? current.unlocked : 0;
      const city =
        keep && game.pitch.mode === "city" ? current.city : undefined;
      const value = {
        game,
        city,
        current:
          game.pitch.mode === "city"
            ? Math.min(city?.rank || 0, game.layouts.length - 1)
            : action === "extend"
              ? game.pitch.chapters.length - 1
              : keep
                ? current.current
                : 0,
        unlocked:
          game.pitch.mode === "city"
            ? Math.min(city?.rank || 0, game.layouts.length - 1)
            : action === "extend"
              ? game.pitch.chapters.length - 1
              : unlocked,
        best:
          (action === "extend" || action === "restyle" || city) && current
            ? current.best
            : {},
        updated: Date.now(),
      };
      persist(value);
      select(game.id);
      setVisuals(null);
      editing(false);
      setChange("");
      setPage("detail");
      top();
    } catch (e) {
      if (controller.signal.aborted)
        setError("Generation stopped. Your saved games are unchanged.");
      else
        setError(
          e instanceof TypeError || e instanceof SyntaxError
            ? "Can’t reach the designer. Start the server and check its address in Settings."
            : (e as Error).message,
        );
      top();
    } finally {
      clearTimeout(timer);
      pending.current = null;
      setBusy("");
    }
  }
  function play(index: number) {
    if (!current) return;
    persist({ ...current, current: index, updated: Date.now() });
    go("play");
  }
  if (!loaded || (!ready && !fontError))
    return <ActivityIndicator style={space} color={mint} />;
  if (page === "play" && current && g)
    return (
      <View style={space}>
        <Player
          index={current.current}
          game={g}
          city={current.city}
          onMessage={(m) => {
            if (
              (m.type === "checkpoint" || m.type === "exit") &&
              g.pitch.mode === "city" &&
              m.city
            ) {
              persist({ ...current, city: m.city, updated: Date.now() });
            }
            if (m.type === "exit") go("detail");
            if (m.type === "error") {
              go("detail");
              setError(
                m.message ||
                  "The player couldn’t load this level. Try reopening it from your library.",
              );
            }
            if (m.type !== "result") return;
            const win = !!m.win,
              score = m.score || 0,
              index = current.current,
              next = win
                ? Math.min(g.pitch.chapters.length - 1, index + 1)
                : index;
            persist({
              ...current,
              city: m.city || current.city,
              current: next,
              best: win
                ? {
                    ...current.best,
                    [index]: Math.max(current.best[index] || 0, score),
                  }
                : current.best,
              unlocked: Math.max(current.unlocked, next),
              updated: Date.now(),
            });
            setResult({ win, score, index });
            go("result");
          }}
        />
      </View>
    );
  const tab = (name: Page, title: string, Icon: typeof Sparkles) => {
    const active =
      page === name ||
      (name === "library" && ["detail", "result"].includes(page));
    return (
      <Tap
        key={name}
        go={() => go(name)}
        label={title}
        style={[
          row,
          {
            justifyContent: "center",
            paddingHorizontal: 19,
            height: 42,
            borderRadius: 13,
            backgroundColor: active ? "#18302b" : "transparent",
          },
          mobile && space,
        ]}
      >
        <Icon size={18} color={active ? mint : muted} />
        <T size={14} color={active ? mint : muted} bold>
          {title}
        </T>
      </Tap>
    );
  };
  const tabs = (
    <View
      style={[
        row,
        mobile && {
          paddingHorizontal: 15,
          paddingVertical: 8,
          borderTopWidth: 1,
          borderColor: line,
        },
      ]}
    >
      {tab("create", "Create", Sparkles)}
      {tab("library", "Library", LibraryBig)}
    </View>
  );
  const container = {
    width: "100%" as const,
    maxWidth: 1160,
    alignSelf: "center" as const,
    paddingHorizontal: mobile ? 16 : 28,
  };
  const active = current?.current || 0,
    chapter = p?.chapters[active],
    last = (p?.chapters.length || 1) - 1;
  const sealed =
    p?.mode !== "city" &&
    !!g?.surprise &&
    active === last &&
    current?.best[last] === undefined;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={space}
    >
      <View
        style={[
          container,
          row,
          { height: mobile ? 70 : 86, justifyContent: "space-between" },
        ]}
      >
        <Tap go={() => go("create")}>
          <Brand />
        </Tap>
        {!mobile && tabs}
        <Tap
          label="Settings"
          go={() => {
            setDraft(url);
            go("settings");
          }}
          style={[row, { gap: 11 }]}
        >
          <View style={[row, { gap: 6 }]}>
            <View
              style={{
                backgroundColor: status === "Offline" ? "#f4a368" : mint,
                width: 7,
                height: 7,
                borderRadius: 5,
              }}
            />
            <T size={13} color={muted}>
              {status}
            </T>
          </View>
          <View
            style={{
              backgroundColor: "#161d23",
              borderRadius: 13,
              padding: 10,
            }}
          >
            <Settings2 size={19} color={white} />
          </View>
        </Tap>
      </View>
      <ScrollView
        style={space}
        ref={ref}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          entering={FadeInDown.duration(300)}
          key={page + id}
          style={[
            container,
            { gap: 18, paddingBottom: 38 },
            !["library", "create"].includes(page) && { maxWidth: 820 },
          ]}
        >
          {!!error && (
            <Tap
              go={() => setError("")}
              style={[
                row,
                { padding: 15, borderRadius: 14, backgroundColor: "#41252d" },
              ]}
            >
              <T color="#ffc3ce" style={space}>
                {error}
              </T>
              <X color={white} size={18} />
            </Tap>
          )}
          {page === "create" && (
            <Studio
              spec={spec}
              update={update}
              generate={(surprise) =>
                generate(surprise ? "surprise" : "create")
              }
              top={top}
            />
          )}
          {page === "settings" && (
            <>
              <T display size={36}>
                Settings
              </T>
              <View style={box}>
                <T display size={23}>
                  Designer server
                </T>
                <T color={muted}>
                  Use your computer’s address on the same trusted Wi-Fi. Keep
                  API keys in the server’s .env file.
                </T>
                <TextInput
                  style={field}
                  accessibilityLabel="Server address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={draft}
                  onChangeText={setDraft}
                />
                <Btn
                  primary
                  title="Save address"
                  icon={Check}
                  go={() => {
                    const v = draft.trim().replace(/\/+$/, "");
                    if (!/^https?:\/\/[\w.-]+(:\d+)?$/.test(v)) {
                      setError("Enter the server URL with http or https.");
                      return;
                    }
                    setUrl(v);
                    save(v).catch(() =>
                      setError("Address could not be saved."),
                    );
                    go("create");
                  }}
                />
                <Btn
                  title="Use detected address"
                  go={() => setDraft(defaultURL)}
                />
              </View>
              <T color={muted}>
                Play all six modes in 2D or 3D, including city building. Choose
                Auto for environments based on your prompt, or pick one for the
                entire game. The built-in designer recognizes keywords. Groq can
                write custom plots and interpret more detailed requests within
                these modes.
              </T>
            </>
          )}
          {page === "library" && (
            <>
              <T display size={36}>
                Your library
              </T>
              {!items.length && (
                <View
                  style={[box, { alignItems: "center", paddingVertical: 60 }]}
                >
                  <Gamepad2 color={mint} size={48} />
                  <T display size={24}>
                    No games yet
                  </T>
                  <Btn
                    primary
                    title="Create a game"
                    icon={Sparkles}
                    go={() => go("create")}
                  />
                </View>
              )}
              <View
                style={[
                  row,
                  { flexWrap: "wrap", alignItems: "stretch", gap: 16 },
                ]}
              >
                {items.map(({ game: a, current: i, best }) => (
                  <Tap
                    key={a.id}
                    go={() => {
                      select(a.id);
                      go("detail");
                    }}
                    style={[
                      box,
                      {
                        padding: 0,
                        gap: 0,
                        overflow: "hidden",
                        width: mobile ? "100%" : width > 1020 ? "32%" : "48%",
                      },
                    ]}
                  >
                    <Image
                      source={cover(a, 0)}
                      style={{ height: 170, width: "100%" }}
                    />
                    <View style={{ padding: 18, gap: 7 }}>
                      <T size={12} bold color={mint}>
                        {modes[a.pitch.mode]} / {a.dimension} / v{a.version}
                      </T>
                      <T display size={23}>
                        {a.pitch.title}
                      </T>
                      <T color={muted}>
                        Level {i + 1} of {a.pitch.chapters.length} ·{" "}
                        {Object.values(best).reduce((s, b) => s + b, 0)} pts
                      </T>
                    </View>
                  </Tap>
                ))}
              </View>
            </>
          )}
          {page === "detail" && current && g && p && chapter && (
            <>
              <View style={[row, { justifyContent: "space-between" }]}>
                <Btn
                  flat
                  icon={ArrowLeft}
                  title="Library"
                  go={() => go("library")}
                />
                <T color={muted} size={13}>
                  {g.provider === "local" ? "Built-in" : g.provider} · Version{" "}
                  {g.version}
                </T>
              </View>
              {!!g.warning && <T color="#ffcc87">{g.warning}</T>}
              <View
                style={{
                  minHeight: 228,
                  overflow: "hidden",
                  borderRadius: 22,
                  padding: 22,
                  justifyContent: "flex-end",
                  gap: 7,
                }}
              >
                <Image
                  source={cover(g, sealed ? 0 : active)}
                  style={[fill, { width: "100%", height: "100%" }]}
                />
                <Shade />
                <T bold size={13} color={mint}>
                  {modes[p.mode]} / {g.dimension} / {g.style}
                  {!sealed ? " / " + settings[chapter.world] : ""}
                </T>
                <T display size={mobile ? 31 : 42}>
                  {p.title}
                </T>
              </View>
              <T size={16}>{p.premise}</T>
              <View style={box}>
                <T size={13} color={mint} bold>
                  LEVEL {active + 1} OF {last + 1}
                </T>
                <T display size={25}>
                  {sealed ? "Surprise chapter" : chapter.name}
                </T>
                {!sealed && (
                  <>
                    <T>{chapter.beat}</T>
                    {p.mode === "city" ? (
                      <>
                        <T color={muted} size={14}>
                          {current.city?.rank === g.layouts.length
                            ? "Free build · Keep expanding your skyline."
                            : levelGoal(g, active)}{" "}
                          {g.controls}
                        </T>
                        <T size={13} color={mint}>
                          {current.city?.rank === g.layouts.length
                            ? "All promotions earned"
                            : chapter.reward}{" "}
                          · Day {current.city?.day || 1} · $
                          {current.city?.cash ?? 400}
                        </T>
                      </>
                    ) : (
                      <>
                        <T color={muted} size={14}>
                          {chapter.difficulty} · {chapter.modifier} ·{" "}
                          {chapter.weather} · {g.layouts[active].hp}{" "}
                          {p.mode === "duel" ? "HP" : "hearts"}
                        </T>
                        <T color={muted} size={14}>
                          {levelGoal(g, active)} {g.controls}
                        </T>
                        <T size={13} color={mint}>
                          {p.mode === "duel"
                            ? `${p.hero} vs ${chapter.enemy} · ${g.layouts[active].blade ? "Sword" : "Unarmed"}`
                            : `${p.hero} / ${p.mode === "pulse" ? chapter.enemy : p.relic}`}{" "}
                          / {chapter.reward}
                        </T>
                      </>
                    )}
                  </>
                )}
                <Btn
                  primary
                  title={sealed ? "Reveal & play" : "Play level"}
                  icon={Play}
                  go={() => play(active)}
                />
              </View>
              <T display size={23}>
                Chapters
              </T>
              {p.chapters.map((v, i) => (
                <Tap
                  key={i}
                  disabled={
                    i > current.unlocked || (p.mode === "city" && i !== active)
                  }
                  go={() => {
                    persist({ ...current, current: i, updated: Date.now() });
                    top();
                  }}
                  style={[
                    row,
                    {
                      padding: 15,
                      borderRadius: 14,
                      backgroundColor: i === active ? "#19372f" : "#141b21",
                    },
                  ]}
                >
                  <T color={mint} bold>
                    {String(i + 1).padStart(2, "0")}
                  </T>
                  <T style={space} bold>
                    {p.mode !== "city" &&
                    g.surprise &&
                    i === last &&
                    !current.best[i]
                      ? "Surprise chapter"
                      : v.name}
                  </T>
                  {current.best[i] !== undefined && (
                    <T size={12} color={mint}>
                      {current.best[i]} pts
                    </T>
                  )}
                  {i > current.unlocked ? (
                    <Lock size={16} color={muted} />
                  ) : (
                    <ChevronRight size={18} color={white} />
                  )}
                </Tap>
              ))}
              <Btn
                title="Change visuals"
                icon={Sparkles}
                go={() => {
                  editing(false);
                  setVisuals(
                    visuals
                      ? null
                      : {
                          ...initial,
                          dimension: g.dimension,
                          style: g.style,
                          environment: g.environment || null,
                        },
                  );
                }}
              />
              {visuals && (
                <View style={box}>
                  <T color={muted}>
                    Save a new version with the same levels and progress. Auto
                    keeps each chapter’s current setting.
                  </T>
                  <View style={row}>
                    {["2D", "3D"].map((d) => (
                      <Btn
                        key={d}
                        title={d}
                        primary={visuals.dimension === d}
                        go={() => setVisuals({ ...visuals, dimension: d })}
                      />
                    ))}
                  </View>
                  <VisualPicker spec={visuals} update={setVisuals} />
                  {visuals.style === "Custom" && (
                    <TextInput
                      style={field}
                      accessibilityLabel="Custom art direction"
                      placeholder="Monochrome pixel art, warm gold…"
                      placeholderTextColor={muted}
                      value={visuals.prompt}
                      maxLength={300}
                      onChangeText={(prompt) =>
                        setVisuals({ ...visuals, prompt })
                      }
                    />
                  )}
                  <Btn
                    primary
                    title="Save visual version"
                    go={() => generate("restyle")}
                  />
                </View>
              )}
              <Btn
                icon={PenLine}
                title="Edit game"
                go={() => {
                  setVisuals(null);
                  editing(!edit);
                }}
              />
              {edit && (
                <View style={box}>
                  <T>Changes are saved as a new version.</T>
                  <TextInput
                    style={[field, { minHeight: 94, textAlignVertical: "top" }]}
                    accessibilityLabel="Changes"
                    value={change}
                    onChangeText={setChange}
                    maxLength={1400}
                    multiline
                    placeholder="Make level 2 harder and add a rainy night…"
                    placeholderTextColor={muted}
                  />
                  <Btn
                    primary
                    title="Create version"
                    icon={WandSparkles}
                    go={() => generate("edit")}
                  />
                </View>
              )}
              {last < 11 && (
                <Btn
                  title="Add surprise level"
                  icon={Dices}
                  go={() => generate("extend")}
                />
              )}
            </>
          )}
          {page === "result" && current && p && (
            <View style={[box, { paddingVertical: 36 }]}>
              <Trophy size={40} color={mint} />
              <T display size={36}>
                {p.mode === "city"
                  ? "Promoted to " + current.game.layouts[result.index].rank
                  : result.win
                    ? result.index === last
                      ? "Journey complete"
                      : "Level complete"
                    : "Try again"}
              </T>
              <T bold color={mint}>
                {result.score} pts{" "}
                {result.win ? " · " + p.chapters[result.index].reward : ""}
              </T>
              <T>
                {result.win
                  ? result.index === last
                    ? p.ending
                    : p.mode !== "city" &&
                        g?.surprise &&
                        result.index + 1 === last
                      ? "A hidden chapter awaits."
                      : p.chapters[result.index + 1].beat
                  : levelGoal(current.game, result.index)}
              </T>
              <Btn
                primary
                icon={Play}
                title={
                  result.win && result.index < last
                    ? "Next level"
                    : p.mode === "city"
                      ? "Continue building"
                      : "Replay level"
                }
                go={() =>
                  play(
                    result.win && result.index < last
                      ? result.index + 1
                      : result.index,
                  )
                }
              />
              <Btn title="Back to game" go={() => go("detail")} />
            </View>
          )}
        </Animated.View>
      </ScrollView>
      {mobile && tabs}
      {!!busy && (
        <View
          style={[
            fill,
            {
              backgroundColor: "#040c12f4",
              alignItems: "center",
              justifyContent: "center",
              gap: 18,
            },
          ]}
        >
          <ActivityIndicator color={mint} size="large" />
          <T display size={24}>
            {busy}
          </T>
          <Btn flat title="Cancel" go={() => pending.current?.abort()} />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
export default function App() {
  return (
    <GestureHandlerRootView style={[space, { backgroundColor: ink }]}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <SafeAreaView style={space}>
          <AppBody />
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
