import React, { useLayoutEffect, useRef } from "react";
import { PlayerProps, levelGoal } from "./model";
export default function Player({ game, index, onMessage, city }: PlayerProps) {
  const initialCity = useRef(city);
  const ref = useRef<HTMLIFrameElement>(null);
  const handler = useRef(onMessage);
  useLayoutEffect(() => {
    handler.current = onMessage;
  }, [onMessage]);
  useLayoutEffect(() => {
    const timer = window.setTimeout(
      () =>
        handler.current({
          type: "error",
          message:
            "The game player didn’t load. Refresh the preview to get the latest player.",
        }),
      25000,
    );
    function receive(e: MessageEvent) {
      if (e.source !== ref.current?.contentWindow || typeof e.data !== "string")
        return;
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (msg?.type === "ready") {
        ref.current?.contentWindow?.postMessage(
          JSON.stringify({
            type: "start",
            game: {
              ...game,
              city: initialCity.current,
              goal: levelGoal(game, index),
            },
            index,
          }),
          "*",
        );
        ref.current?.focus();
      } else if (
        ["started", "checkpoint", "result", "error", "exit"].includes(msg?.type)
      ) {
        window.clearTimeout(timer);
        handler.current(msg);
      }
    }
    window.addEventListener("message", receive);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [game, index]);
  return (
    <iframe
      ref={ref}
      title="Game"
      style={{ width: "100%", height: "100%", flex: 1, border: 0 }}
      src="/runtime.html?v=city-1"
      sandbox="allow-scripts"
    />
  );
}
