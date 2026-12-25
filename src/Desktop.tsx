import {
  Component,
  useState,
  useRef,
  useEffect,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import {
  Gamepad2,
  Activity,
  MessagesSquare,
  IdCard,
  SquareTerminal,
  GitPullRequest,
  ClipboardList,
  CalendarDays,
  Wallet,
  Boxes,
  Server,
  ChartColumnBig,
  CodeXml,
  BrainCircuit,
  Radio,
  Globe,
  Cat,
  Volume2,
  VolumeX,
  Minus,
  X,
  Square,
  LayoutGrid,
  Wifi,
  BatteryFull,
  RotateCcw,
} from "lucide-react";
import { useDesk, names, labels, launch, hide, reset } from "./windows";
import { useGame, tone, stop } from "./store";
import { useOffice } from "./company";
import { useCluster } from "./cluster";
import { Apps } from "./Apps";
import "./desktop.css";
const icons = [
  Gamepad2,
  Activity,
  MessagesSquare,
  IdCard,
  SquareTerminal,
  GitPullRequest,
  ClipboardList,
  CalendarDays,
  Wallet,
  Boxes,
  Server,
  ChartColumnBig,
  CodeXml,
  BrainCircuit,
  Radio,
  Globe,
];
const colors = [
  "#ffac80",
  "#74e0bc",
  "#ffc4db",
  "#ffdf80",
  "#bbc5ff",
  "#ff9b89",
  "#b3caff",
  "#ffaac3",
  "#9de3ac",
  "#b8a4ff",
  "#7cddea",
  "#f9cd73",
  "#92bcff",
  "#dca6ff",
  "#ff9e7f",
  "#86ddfa",
];
const heavy = [
  lazy(() => import("./Room")),
  lazy(() => import("./Analytics")),
  lazy(() => import("./Editor")),
  lazy(() => import("./AI")),
  lazy(() => import("./Link")),
];
class AppBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p className="pad">
        アプリを起動できません。通信環境を確認して、ウィンドウを閉じて開き直してください。
      </p>
    ) : (
      this.props.children
    );
  }
}
function Content({ id }: { id: number }) {
  const Tool = heavy[id - 10];
  return Tool ? (
    <Suspense fallback={<p className="pad">起動中…</p>}>
      <Tool />
    </Suspense>
  ) : (
    <Apps id={id} />
  );
}
export function Icon({ id }: { id: number }) {
  const Glyph = icons[id];
  return (
    <span className="icon" style={{ background: colors[id] }}>
      <Glyph strokeWidth={2.2} />
    </span>
  );
}
function Window({ id, children }: { id: number; children: ReactNode }) {
  const order = useDesk((s) => s.order),
    focused = order.at(-1) === id;
  const win = useRef<HTMLDivElement>(null);
  const [full, max] = useState(false);
  const drag = useRef<number[]>([]);
  const active = useGame((s) => s.phase === "play" || s.phase === "replay");
  const title = names[id];
  return (
    <div
      role="region"
      aria-label={title}
      ref={win}
      className={
        "window w" + id + (full ? " full" : "") + (focused ? " front" : "")
      }
      hidden={!order.includes(id)}
      style={{ zIndex: order.indexOf(id) + 2 }}
      onPointerDown={() => {
        if (!focused) launch(id);
      }}
    >
      <div
        className="titlebar"
        style={{ background: colors[id] }}
        onDoubleClick={() => max(!full)}
        onPointerDown={(e) => {
          if (
            full ||
            innerWidth < 901 ||
            (e.target as HTMLElement).closest("button")
          )
            return;
          const b = win.current!.getBoundingClientRect();
          drag.current = [e.clientX - b.x, e.clientY - b.y];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (
            !e.currentTarget.hasPointerCapture(e.pointerId) ||
            !drag.current.length
          )
            return;
          const a = win.current!,
            [x, y] = drag.current;
          a.style.left =
            Math.max(0, Math.min(innerWidth - a.offsetWidth, e.clientX - x)) +
            "px";
          a.style.top =
            Math.max(0, Math.min(innerHeight - 155, e.clientY - y - 43)) + "px";
          a.style.transform = "none";
        }}
        onLostPointerCapture={() => (drag.current = [])}
      >
        <Icon id={id} />
        <b>{id === 0 ? "FRIDAY DEPLOY" : title}</b>
        <span className="grip" />
        <button title="最小化" onClick={() => hide(id)}>
          <Minus />
        </button>
        <button title="最大化・復元" onClick={() => max(!full)}>
          <Square />
        </button>
        <button
          title="閉じる"
          onClick={() => {
            if (!id && active) stop();
            hide(id, true);
          }}
        >
          <X />
        </button>
      </div>
      <div className="pane">{children}</div>
    </div>
  );
}
function Wallpaper() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current!.getContext("2d")!,
      g = c.createLinearGradient(0, 0, 0, 260);
    ["#504daf", "#9682e7", "#e2a9ed", "#ffabb3", "#ffdb9d"].forEach((v, i) =>
      g.addColorStop(i / 4, v),
    );
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 320);
    let seed = 328;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function b(x: number, y: number, w: number, h: number, col: string) {
      c.fillStyle = col;
      c.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    }
    for (let i = 0; i < 140; i++) {
      let x = random() * 512,
        y = random() * 155;
      b(x, y, 1, 1, "#fff5ec");
      if (i % 10 === 0) {
        b(x - 1, y, 3, 1, "#fff");
        b(x, y - 1, 1, 3, "#fff");
      }
    }
    for (let j = 0; j < 18; j++) {
      let x = random() * 570 - 55,
        y = 20 + random() * 196;
      for (let i = 0; i < 10; i++) {
        let h = 2 + random() * 9;
        b(x + i * 6, y - h, 10, h, "#ffccdd88");
        b(x + i * 6, y - h, 10, 1, "#fff5dd99");
      }
    }
    for (let y = -25; y <= 25; y++) {
      let r = Math.sqrt(625 - y * y);
      if (y < 3 || y % 5 !== 0) b(433 - r, 212 + y, 2 * r, 1, "#ffebaf");
    }
    for (let j = 0; j < 3; j++)
      for (let x = 0; x < 512; x++) {
        const y =
          225 +
          17 * j +
          Math.sin(x / 23 + j * 4) * 14 +
          Math.sin(x / 7) * 4 +
          random() * 2;
        b(x, y, 1, 100, ["#ae71b8", "#81599d", "#554381"][j]);
      }
    for (let x = 0; x < 512;) {
      let w = 5 + random() * 16,
        y = 247 + random() * 44;
      b(x, y, w, 100, "#36325d");
      b(x + 2, y - 3, 4, 3, "#36325d");
      b(x + 3, y - 10, 1, 10, "#36325d");
      for (let i = 1; i < w - 2; i += 4)
        for (let k = y + 2; k < 320; k += 5)
          if (random() > 0.43)
            b(x + i, k, 2, 2, random() > 0.5 ? "#e598ac" : "#9980cb");
      x += w + 1;
    }
  }, []);
  return <canvas ref={canvas} width={512} height={320} className="wallpaper" />;
}
export function Desktop({
  children,
  tabs,
}: {
  children: ReactNode;
  tabs: string[];
}) {
  const { order, open, menu, version } = useDesk(),
    audio = useGame((s) => s.audio),
    active = useGame((s) => s.phase === "play" || s.phase === "replay"),
    days = useOffice((s) => s.days),
    fault = useCluster((s) => s.chaos > 0 || s.m.down > 0);
  const top = order.at(-1);
  useEffect(
    () =>
      useGame.subscribe((s, p) => {
        if (s.phase !== p.phase && ["play", "replay", "end"].includes(s.phase))
          launch(0);
      }),
    [],
  );
  return (
    <>
      <Wallpaper />
      <div className="topline">
        <button onClick={() => useDesk.setState({ menu: !menu })}>
          <Cat fill="#ffd881" /> CatOS <span>▾</span>
        </button>
        <span className="osname">FRIDAY DEPLOY OS</span>
        {tabs.map((t) => (
          <button
            key={t}
            disabled={active}
            onClick={() => useGame.setState({ tab: t })}
          >
            {t}
          </button>
        ))}
        <div className="grow" />
        <span className="osname">{fault ? "🔴 INCIDENT" : "● ONLINE"}</span>
        <button
          title="効果音"
          onClick={() => {
            useGame.setState({ audio: !audio });
            tone();
          }}
        >
          {audio ? <Volume2 /> : <VolumeX />}
        </button>
        <Wifi />
        <BatteryFull />
        <b>DAY {days + 1}　17:59</b>
      </div>
      <div
        className="desk"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) useDesk.setState({ menu: false });
        }}
      >
        {open.map((id) => (
          <Window key={id + "-" + version} id={id}>
            {!id ? (
              children
            ) : (
              <AppBoundary>
                <Content id={id} />
              </AppBoundary>
            )}
          </Window>
        ))}
      </div>
      {menu && (
        <div className="launcher">
          {names.map((n, i) => (
            <button key={n} onClick={() => launch(i)}>
              <Icon id={i} />
              <span>
                {n}
                <small>{labels[i]}</small>
              </span>
            </button>
          ))}
          <button onClick={reset}>
            <RotateCcw />
            配置をリセット
          </button>
        </div>
      )}
      <div className="dock">
        <button
          aria-label="アプリ一覧"
          onClick={() => useDesk.setState({ menu: !menu })}
        >
          <LayoutGrid />
        </button>
        {names.map((n, i) => (
          <button
            key={n}
            aria-label={n}
            data-label={labels[i]}
            className={
              top === i ? "current" : open.includes(i) ? "running" : ""
            }
            onClick={() => (top === i ? hide(i) : launch(i))}
          >
            <Icon id={i} />
          </button>
        ))}
      </div>
    </>
  );
}
