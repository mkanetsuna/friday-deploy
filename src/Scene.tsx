import { useEffect, useRef } from "react";
import { random } from "./game";
import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  CanvasTexture,
  NearestFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  BoxGeometry,
} from "three";

const W = 360,
  H = 132;
function layer() {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  function box(x: number, y: number, w: number, h: number, col: string) {
    c.fillStyle = col;
    c.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  return { canvas, c, box };
}
function sky() {
  const { canvas, c, box } = layer(),
    rng = random(21);
  const gradient = c.createLinearGradient(0, 0, 0, 100);
  ["#282461", "#6341a3", "#b45abc", "#ff849e", "#ffbc88"].forEach((v, i) =>
    gradient.addColorStop(i / 4, v),
  );
  c.fillStyle = gradient;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 110; i++) box(rng() * W, rng() * 52, 1, 1, "#ffeaff99");
  for (let y = -19; y <= 19; y++) {
    let r = Math.round(Math.sqrt(361 - y * y));
    if (y < 5 || y % 4) box(89 - r, 54 + y, r * 2, 1, "#ffdfa0");
  }
  for (let i = 0; i < 36; i++)
    box(rng() * W, 32 + rng() * 40, Math.round(rng() * 50), 1, "#ffbad538");
  for (let j = 0; j < 3; j++) {
    for (let x = 0; x < W;) {
      let width = 6 + Math.floor(rng() * 15),
        y = Math.round(53 + j * 18 + rng() * 32),
        color = ["#8553a3", "#523e8b", "#282956"][j];
      box(x, y, width, 110, color);
      box(x + 2, y - 3, 4, 3, color);
      box(x + 4, y - 8, 1, 8, color);
      for (let i = x + 2; i < x + width - 1; i += 3)
        for (let k = y + 3; k < 110; k += 4)
          if (rng() > 0.48)
            box(
              i,
              k,
              2,
              2,
              ["#ffbb95", "#a993ff", "#fc86bc", "#67cadd"][
                Math.floor(rng() * 4)
              ],
            );
      x += width + 1;
    }
  }
  for (let y = 25; y < 100; y++) {
    const w = Math.floor((y - 25) ** 2 / 330);
    for (const d of [-1, 1])
      box(280 + d * w, y, 2, 1, y % 13 < 6 ? "#ff815f" : "#ffe0cb");
    if (y % 6 === 0) box(280 - w, y, w * 2, 1, "#ff8678");
  }
  box(278, 43, 7, 4, "#ffb985");
  box(274, 62, 14, 5, "#ff806e");
  box(275, 63, 12, 2, "#fff4cb");
  return canvas;
}
const cat = [
  "   ###          ###   ",
  "   #oo##      ##ww#   ",
  "   #oppo######wppw#   ",
  "   #oppowwwwgggppw#   ",
  "  #ooowwwwwwwgggwww#  ",
  "  #oowwwwwwwwwggwww#  ",
  " #wwwwwwwwwwwwwwwwww# ",
  " #wwww##wwwwww##wwww# ",
  " #wwww##wwppww##wwww# ",
  " #wwppwww#ww#wwwppww# ",
  "  #wwwwwww##wwwwwww#  ",
  "   #sswwwwwwwwwwss#   ",
  "    #sswwwwwwwwss#    ",
  "    #wwwwwwwwwwww#    ",
  "   #wwwwwwwwwwwwww#   ",
  "   #wwwwwwwwwwwwww#   ",
  "   #wwwwwwwwwwwwww#   ",
  "   #wwwwwwwwwwwwww#   ",
];
function office(
  l: ReturnType<typeof layer>,
  t: number,
  tap: number,
  danger: boolean,
) {
  const { c, box: b } = l;
  c.clearRect(0, 0, W, H);
  const ink = "#191831",
    mint = "#59edd8";
  for (let i = 0; i < 58; i++) {
    let y = (t / 30 + i * 17) % 110;
    b((i * 97 - y * 0.25 + W) % W, y, 1, 4, "#e8dfff44");
  }
  for (const x of [27, 118, 307]) {
    b(x, 0, 5, 111, ink);
    b(x + 5, 0, 1, 111, "#aa6ab0");
  }
  b(0, 103, 360, 10, ink);
  b(0, 111, 360, 22, "#533660");
  b(0, 111, 360, 2, "#e28199");
  for (let i = 0; i < 25; i++)
    b((i * 37) % 360, 115 + ((i * 7) % 17), 24, 1, "#36274f");
  for (let i = 0; i < 6; i++) {
    b(0, 56 + i * 7, 16 + i * 3, 4, "#285365");
    b(10 + i * 4, 51 + i * 6, 5, 43, "#2c686a");
    b(35 - i * 4, 64 + i * 4, 5, 37, "#418d86");
  }
  b(4, 92, 34, 8, ink);
  b(7, 99, 28, 18, "#ba6588");
  b(9, 99, 6, 18, "#ed92a3");
  const bounce = t - tap < 95 ? 2 : Math.round(Math.sin(t / 450));
  const palette: Record<string, string> = {
    "#": ink,
    w: "#fff1d6",
    o: "#ffab57",
    g: "#64567d",
    p: "#ff888f",
    s: "#d7b5bc",
  };
  cat.forEach((row, y) =>
    [...row].forEach((v, x) => {
      if (v !== " ")
        b(
          131 + x * 4,
          41 + y * 4 + bounce,
          4,
          4,
          v === "#" && y === 7 && t % 3700 < 160 ? palette.w : palette[v],
        );
    }),
  );
  for (let x = 0; x < 66; x++) {
    const y = 34 + Math.floor((x - 33) ** 2 / 65) + bounce;
    b(142 + x, y, 1, 6, ink);
    b(142 + x, y + 2, 1, 3, mint);
  }
  for (let x of [129, 207]) {
    b(x, 61 + bounce, 14, 21, ink);
    b(x + 2, 63 + bounce, 10, 16, mint);
    b(x + 4, 66 + bounce, 6, 11, "#367b9a");
  }
  b(112, 112, 111, 7, ink);
  b(117, 112, 72, 3, "#aa91ef");
  for (let x of [148, 176]) {
    b(x, 105 + bounce, 17, 9, ink);
    b(x + 2, 106 + bounce, 13, 6, "#fff2da");
  }
  for (let i = 0; i < 40; i++) {
    b(186 + Math.floor((40 - i) / 6), 76 + i, 65, 1, ink);
    if (i > 1 && i < 37)
      b(188 + Math.floor((40 - i) / 6), 76 + i, 61, 1, "#494273");
  }
  b(188, 77, 68, 2, "#ac94e2");
  b(216, 95, 11, 8, mint);
  b(216, 92, 3, 4, mint);
  b(224, 92, 3, 4, mint);
  b(218, 97, 2, 2, ink);
  b(222, 97, 2, 2, ink);
  b(82, 98, 12, 12, ink);
  b(85, 101, 7, 6, "#ca85aa");
  b(65, 94, 21, 23, ink);
  b(67, 96, 17, 18, "#ff9d57");
  b(69, 98, 13, 2, "#8c435d");
  for (let i = 0; i < 8; i++)
    b(74 + Math.sin(i + t / 320) * 2, 90 - i * 2, 2, 2, "#fffddd99");
  b(307, 76, 42, 42, ink);
  for (let i = 0; i < 4; i++) {
    b(310, 79 + i * 9, 36, 7, "#413962");
    b(313, 81 + i * 9, 4, 3, danger ? "#ff485e" : mint);
    b(320, 81 + i * 9, 13, 2, "#15152a");
  }
  if (danger) b(0, 0, W, H, "#ff233724");
}
export function SceneView({ tap, danger }: { tap: number; danger: boolean }) {
  const ref = useRef<HTMLDivElement>(null),
    state = useRef({ tap, danger });
  state.current = { tap, danger };
  useEffect(() => {
    const host = ref.current!,
      bg = sky(),
      fg = layer(),
      scene = new Scene(),
      cam = new OrthographicCamera(-180, 180, 66, -66, 1, 600);
    cam.position.z = 300;
    let renderer: WebGLRenderer | undefined;
    const fallback = layer();
    const surface = document.createElement("canvas");
    if (surface.getContext("webgl2")) {
      renderer = new WebGLRenderer({
        canvas: surface,
        preserveDrawingBuffer: true,
      });
      renderer.setSize(W, H, false);
    }
    host.append(renderer?.domElement ?? fallback.canvas);
    function panel(canvas: HTMLCanvasElement, z: number) {
      const map = new CanvasTexture(canvas);
      map.colorSpace = SRGBColorSpace;
      map.magFilter = map.minFilter = NearestFilter;
      map.generateMipmaps = false;
      const mesh = new Mesh(
        new PlaneGeometry(W, H),
        new MeshBasicMaterial({ map, transparent: true }),
      );
      mesh.position.z = z;
      scene.add(mesh);
      return map;
    }
    panel(bg, 0);
    // Place the nearest buildings between the city backdrop and the office.
    const towers = new BoxGeometry(1, 1, 1);
    for (const [x, h, w] of [
      [48, 51, 15],
      [103, 43, 12],
      [257, 57, 14],
      [335, 48, 19],
    ]) {
      const cube = new Mesh(
        towers,
        new MeshBasicMaterial({ color: "#373263" }),
      );
      cube.position.set(x - 180, h / 2 - 66, 24);
      cube.scale.set(w, h, 14);
      cube.rotation.y = 0.28;
      scene.add(cube);
      for (let j = 0; j < 4; j++) {
        const windows = new Mesh(
          towers,
          new MeshBasicMaterial({ color: j % 2 ? "#c686ee" : "#ffb880" }),
        );
        windows.position.set(x - 180, h - 70 - j * 5, 35);
        windows.scale.set(w - 5, 1, 1);
        scene.add(windows);
      }
    }
    const front = panel(fg.canvas, 60);
    const blocks = Array.from({ length: 15 }, (_, i) => {
      const mesh = new Mesh(
        new BoxGeometry(3, 3, 3),
        new MeshBasicMaterial({
          color: i % 2 ? "#ffd990" : "#ab8aff",
          wireframe: true,
        }),
      );
      mesh.position.set(i * 24 - 170, 40 + Math.sin(i * 7) * 18, 72);
      scene.add(mesh);
      return mesh;
    });
    let frame = 0,
      last = -100;
    function paint(t: number) {
      frame = requestAnimationFrame(paint);
      if (t - last < 50) return;
      last = t;
      office(fg, t, state.current.tap, state.current.danger);
      if (renderer) {
        front.needsUpdate = true;
        blocks.forEach((b, i) => {
          b.rotation.set(t / 770 + i, t / 950, 0);
          b.visible = t - state.current.tap < 380;
          b.position.y = 18 + (i % 4) * 7 + (t - state.current.tap) / 14;
        });
        cam.position.x = Math.sin(t / 3600) * 6;
        cam.lookAt(0, 0, 60);
        renderer.render(scene, cam);
      } else {
        fallback.c.drawImage(bg, 0, 0);
        fallback.c.drawImage(fg.canvas, 0, 0);
      }
    }
    paint(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      host.replaceChildren();
      for (const m of scene.children as Mesh<
        PlaneGeometry,
        MeshBasicMaterial
      >[]) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
      renderer?.dispose();
    };
  }, []);
  return (
    <div
      ref={ref}
      className="scene"
      role="img"
      aria-label="夕焼けの東京でデプロイする三毛猫"
    />
  );
}
