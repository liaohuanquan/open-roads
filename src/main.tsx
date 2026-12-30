import { Dial, RouteMap } from "./Instruments";
import { useRef, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  parse,
  bestKey,
  speedReadout,
  encode,
  options,
  start,
  type Config,
  type Key,
} from "./core.ts";
import { drive } from "./runtime";
import "./style.css";
const pad = (n: number) => String(n).padStart(2, "0");
const clock = (n: number) =>
  pad(Math.floor(n / 60)) +
  ":" +
  pad(Math.floor(n % 60)) +
  "." +
  (Math.floor(n * 10) % 10);
const mapping: Record<string, string> = {
  ArrowUp: "KeyW",
  ArrowDown: "KeyS",
  ArrowLeft: "KeyA",
  ArrowRight: "KeyD",
  Escape: "KeyP",
};
function saved() {
  try {
    return localStorage.getItem("roads") || "";
  } catch {
    return "";
  }
}
function pref(k: string) {
  try {
    return localStorage.getItem(k) !== "off";
  } catch {
    return true;
  }
}
function savePref(k: string, on: boolean) {
  try {
    localStorage.setItem(k, on ? "on" : "off");
  } catch {}
}
function App() {
  const [full, setFull] = useState(() => pref("instruments"));
  const [natural, setNatural] = useState(() => pref("natural"));
  const style = useRef({ natural });
  function toggleStyle() {
    const next = !style.current.natural;
    style.current.natural = next;
    setNatural(next);
    savePref("natural", next);
    game.current?.action("style");
  }

  const [c, set] = useState(() =>
    parse(
      new URLSearchParams(location.search).has("seed")
        ? location.search
        : saved(),
    ),
  );
  const [draft, edit] = useState<Config | null>(null),
    [s, show] = useState(start),
    [copied, copy] = useState("");
  const [best, record] = useState(0);
  useEffect(() => {
    if (!s.done) return;
    try {
      const id = bestKey(c);
      const prev = Number(localStorage.getItem(id));
      const next =
        Number.isFinite(prev) && prev > 0
          ? Math.min(prev, s.elapsed)
          : s.elapsed;
      localStorage.setItem(id, String(next));
      record(next);
    } catch {
      record(0);
    }
  }, [s.done, c]);
  const backup = useRef<HTMLCanvasElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    game = useRef<ReturnType<typeof drive> | null>(null);
  function persist(config: Config) {
    const q = encode(config);
    try {
      history.replaceState(null, "", "?" + q + location.hash);
    } catch {}
    try {
      localStorage.setItem("roads", q);
    } catch {}
  }
  const [view, change] = useState(c.view);
  function act(k: string) {
    if (k === "KeyC") {
      c.view = (c.view + 1) % 3;
      game.current?.action(k);
      change(c.view);
      persist(c);
    } else game.current?.action(k);
  }
  useEffect(() => {
    persist(c);
    show(start());
    record(0);
    change(c.view);
    const g = drive(canvas.current!, backup.current!, c, show, style.current);
    game.current = g;
    return () => g.stop();
  }, [c]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const k = mapping[e.code] || e.code;
      if (e.type === "keyup") {
        game.current?.keys.release(e.code);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (draft) {
        if (e.code === "Escape") edit(null);
        return;
      }
      if (
        ![
          "KeyW",
          "KeyS",
          "KeyA",
          "KeyD",
          "Space",
          "KeyP",
          "KeyR",
          "KeyC",
          "KeyF",
        ].includes(k)
      )
        return;
      e.preventDefault();
      if (!e.repeat) {
        if (["KeyW", "KeyA", "KeyS", "KeyD", "Space"].includes(k))
          game.current?.keys.press(e.code, k);
        else act(k);
      }
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [draft]);
  function menu() {
    game.current?.keys.clear();
    if (!s.paused && !s.done) act("KeyP");
    edit({ ...c });
    copy("");
  }
  function touch(k: string, label: string) {
    const release = (e: { pointerId: number }) =>
      game.current?.keys.release("pointer" + e.pointerId);
    return (
      <button
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          game.current?.keys.press("pointer" + e.pointerId, k);
        }}
        onLostPointerCapture={release}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {label}
      </button>
    );
  }
  return (
    <>
      <canvas ref={canvas} />
      <canvas ref={backup} hidden />
      <header>
        <div>
          <b>
            <svg width="33" height="21" viewBox="0 0 36 22">
              <path
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                d="M2 20L14 3l5 8 5-6 10 15H13l5-7"
              />
            </svg>{" "}
            OPEN ROADS
          </b>
          <small>
            {options.region[c.region]}　/　{options.mode[c.mode]}
          </small>
        </div>
        <nav>
          {!c.mode ? (
            <button className={s.auto ? "on" : ""} onClick={() => act("KeyF")}>
              {s.auto ? "巡航中" : "自动驾驶"}
            </button>
          ) : null}
          <button onClick={() => act("KeyC")}>{options.view[view]}</button>
          <button onClick={menu}>路线</button>
          <button
            aria-label="暂停或继续"
            disabled={s.done}
            onClick={() => act("KeyP")}
          >
            {s.paused ? "▶" : "Ⅱ"}
          </button>
        </nav>
      </header>
      <div className="display">
        <button onClick={toggleStyle} title="切换画风">
          {natural ? "画风 · 自然" : "画风 · 低多边形"}
        </button>
        <button
          aria-pressed={full}
          onClick={() => {
            setFull(!full);
            savePref("instruments", !full);
          }}
        >
          {full ? "收起仪表" : "仪表地图"}
        </button>
      </div>
      <footer className={full ? "expanded" : ""}>
        {full ? (
          <Dial t={s} />
        ) : (
          <div className="speed">
            <strong>{speedReadout(s.v)}</strong> km/h
          </div>
        )}
        <aside>
          WASD 驾驶　空格 手刹　C 视角　P 暂停　R 重置
          {!c.mode ? "　F 巡航" : ""}
        </aside>
        <div className="distance">
          {full && <RouteMap t={s} c={c} />}
          {((c.mode ? Math.floor(s.d) : s.d) / 1000).toFixed(3)} km
          <small>{clock(s.elapsed)}</small>
        </div>
      </footer>
      {!!c.mode && <progress value={s.d} max="1000" />}
      <section>
        <div>
          {touch("KeyA", "左")}
          {touch("KeyD", "右")}
        </div>
        <div>
          {touch("Space", "手刹")}
          {touch("KeyS", "刹车")}
          {touch("KeyW", "油门")}
        </div>
      </section>
      {(s.paused || s.done || draft) && (
        <main>
          <article>
            {draft ? (
              <>
                <h2>规划路线</h2>
                {(Object.keys(options) as Key[]).map((k) => (
                  <div className="row" key={k}>
                    {options[k].map((val, i) => (
                      <button
                        key={val}
                        className={draft[k] === i ? "on" : ""}
                        onClick={() => {
                          edit({ ...draft, [k]: i });
                          copy("");
                        }}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                ))}
                <div className="row">
                  <input
                    aria-label="地图种子"
                    placeholder="地图种子"
                    maxLength={32}
                    value={draft.seed}
                    onChange={(e) => {
                      edit({ ...draft, v: 2, seed: e.target.value });
                      copy("");
                    }}
                  />
                  <button
                    onClick={() => {
                      edit({
                        ...draft,
                        v: 2,
                        seed: Math.random().toString(36).slice(2, 10),
                      });
                      copy("");
                    }}
                  >
                    随机
                  </button>
                  <button
                    onClick={async () => {
                      const url =
                        location.origin +
                        location.pathname +
                        "?" +
                        encode(parse(encode(draft)));
                      try {
                        await navigator.clipboard.writeText(url);
                        copy("已复制");
                      } catch {
                        copy(url);
                      }
                    }}
                  >
                    {copied === "已复制" ? copied : "复制链接"}
                  </button>
                </div>
                {copied.startsWith("http") && (
                  <input
                    readOnly
                    value={copied}
                    onFocus={(e) => e.target.select()}
                  />
                )}
                <div className="row">
                  <button onClick={() => edit(null)}>返回</button>
                  <button
                    className="on"
                    onClick={() => {
                      show(start());
                      record(0);
                      set(parse(encode(draft)));
                      edit(null);
                    }}
                  >
                    出发
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2>{s.done ? "抵达终点" : "驾驶已暂停"}</h2>
                <p>
                  {(s.d / 1000).toFixed(3)} km　·　{clock(s.elapsed)}
                </p>
                {s.done && best > 0 && <p>本机路线最佳　{clock(best)}</p>}
                <div className="row">
                  <button onClick={menu}>路线</button>
                  <button onClick={() => act("KeyR")}>重新出发</button>
                  {!s.done && (
                    <button className="on" onClick={() => act("KeyP")}>
                      继续
                    </button>
                  )}
                </div>
              </>
            )}
          </article>
        </main>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
