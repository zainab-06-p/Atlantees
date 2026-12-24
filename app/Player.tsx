import React, { useRef, useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { WebView } from "react-native-webview";
import { Asset } from "expo-asset";
import { File, Paths } from "expo-file-system";
import { PlayerProps, levelGoal } from "./model";

export default function Player({ game, index, onMessage, city }: PlayerProps) {
  const initialCity = useRef(city);
  const web = useRef<WebView<{}>>(null);
  const [path, setPath] = useState("");
  useEffect(() => {
    let live = true;
    async function prepare() {
      const asset = Asset.fromModule(require("../assets/runtime.html"));
      const file = new File(
        Paths.document,
        "runtime-" + (asset.hash || "1") + ".html",
      );
      if (!file.exists) {
        await asset.downloadAsync();
        if (!asset.localUri) throw Error("Missing player");
        new File(asset.localUri).copy(file);
      }
      if (live) setPath(file.uri);
    }
    prepare().catch(() => {
      if (live)
        onMessage({
          type: "error",
          message:
            "Couldn’t cache the game player. Reconnect to Expo and check available storage.",
        });
    });
    return () => {
      live = false;
    };
  }, []);
  if (!path) return <ActivityIndicator color="#60f5cf" />;
  return (
    <WebView<{}>
      ref={web}
      source={{ uri: path }}
      style={{ flex: 1, backgroundColor: "#08151a" }}
      originWhitelist={["file://*"]}
      allowFileAccess
      allowingReadAccessToURL={path}
      allowUniversalAccessFromFileURLs={false}
      scrollEnabled={false}
      onError={() =>
        onMessage({
          type: "error",
          message: "WebView couldn’t open the cached game player.",
        })
      }
      onMessage={(e) => {
        let msg;
        try {
          msg = JSON.parse(e.nativeEvent.data);
        } catch {
          return;
        }
        if (msg?.type === "ready")
          web.current?.postMessage(
            JSON.stringify({
              type: "start",
              game: {
                ...game,
                city: initialCity.current,
                goal: levelGoal(game, index),
              },
              index,
            }),
          );
        else if (
          ["started", "checkpoint", "result", "error", "exit"].includes(
            msg?.type,
          )
        )
          onMessage(msg);
      }}
    />
  );
}
