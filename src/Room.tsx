import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { useEffect, useRef, useState } from "react";
import { useCluster, control } from "./cluster";
let ready: Promise<void> | undefined;
export default function Room() {
  const ref = useRef<HTMLDivElement>(null),
    keys = useRef(new Set<string>()),
    [error, set] = useState(false),
    c = useCluster();
  useEffect(() => {
    const el = ref.current!,
      held = keys.current;
    let destroyed = false,
      dispose = () => {};
    async function init() {
      await (ready ??= R.init());
      if (destroyed) return;
      const renderer = new T.WebGLRenderer({ antialias: true }),
        scene = new T.Scene(),
        cam = new T.PerspectiveCamera(65, 1, 0.05, 65);
      el.append(renderer.domElement);
      scene.background = new T.Color("#13162e");
      scene.fog = new T.FogExp2("#181338", 0.047);
      const world = new R.World({ x: 0, y: 0, z: 0 });
      const player = world.createRigidBody(
        R.RigidBodyDesc.dynamic().setTranslation(0, 1.3, 6).lockRotations(),
      );
      world.createCollider(R.ColliderDesc.ball(0.26), player);
      const cube = new T.BoxGeometry();
      function box(
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        color: string,
        lit = false,
        parent: T.Object3D = scene,
      ) {
        const obj = new T.Mesh(
          cube,
          lit
            ? new T.MeshBasicMaterial({ color })
            : new T.MeshStandardMaterial({
                color,
                metalness: 0.35,
                roughness: 0.52,
              }),
        );
        obj.scale.set(w, h, d);
        obj.position.set(x, y, z);
        parent.add(obj);
        return obj;
      }
      function solid(x: number, z: number, w: number, d: number) {
        world.createCollider(
          R.ColliderDesc.cuboid(w / 2, 2, d / 2).setTranslation(x, 1, z),
        );
      }
      scene.add(new T.HemisphereLight(0xd3eaff, 0x7a439d, 2));
      const light = new T.PointLight(0x80dfff, 65);
      light.position.set(0, 3, 3);
      scene.add(light);
      box(0, -0.1, 0, 12, 0.2, 22, "#302c54");
      scene.add(new T.GridHelper(22, 22, 0x8172cd, 0x555178));
      for (const a of [-1, 1]) {
        solid(6 * a, 0, 0.1, 22);
        solid(0, 10 * a, 12, 0.1);
        box(6 * a, 2, 0, 0.1, 4, 22, "#292440");
        box(0, 2, 10 * a, 12, 4, 0.1, "#35254c");
        box(a, 0.02, 0, 0.04, 0.01, 20, "#77f9eb", true);
        box(a, 3.5, 0, 0.12, 0.08, 20, "#e0d7ff", true);
      }
      const racks = Array.from({ length: 16 }, (_, i) => {
        const side = i % 2 ? 1 : -1,
          x = side * 2,
          z = 4 - Math.floor(i / 2) * 1.7;
        const root = new T.Group();
        scene.add(root);
        root.position.set(x, 0, z);
        const collider = world.createCollider(
          R.ColliderDesc.cuboid(0.5, 1.4, 0.7).setTranslation(x, 1.4, z),
        );
        box(0, 1.4, 0, 1, 2.8, 1.4, "#15192d", false, root);
        const leds = [];
        for (let j = 0; j < 10; j++) {
          box(
            -side * 0.51,
            0.25 + j * 0.25,
            0,
            0.04,
            0.2,
            1.22,
            "#413962",
            false,
            root,
          );
          leds.push(
            box(
              -side * 0.54,
              0.25 + j * 0.25,
              0.36,
              0.04,
              0.05,
              0.2,
              "#4effb0",
              true,
              root,
            ),
          );
        }
        const smoke = box(0, 3, 0, 0.3, 0.3, 0.3, "#c1b3df", false, root);
        smoke.material.transparent = true;
        return { root, leds, smoke, collider };
      });
      const packets = Array.from({ length: 48 }, () =>
        box(0, 0, 0, 0.045, 0.045, 0.15, "#ffb572", true),
      );
      const cat = new T.Group();
      scene.add(cat);
      box(0, 0.32, 0, 0.43, 0.39, 0.6, "#ffb550", false, cat);
      box(0, 0.58, 0.25, 0.49, 0.42, 0.38, "#ffe3a9", false, cat);
      for (const side of [-1, 1]) {
        box(side * 0.16, 0.84, 0.25, 0.11, 0.13, 0.15, "#ffb550", false, cat);
        box(side * 0.12, 0.61, 0.455, 0.05, 0.08, 0.03, "#120b17", false, cat);
        for (const z of [-0.2, 0.2])
          box(side * 0.14, 0.12, z, 0.1, 0.24, 0.12, "#fff3cb", false, cat);
      }
      box(0, 0.45, -0.35, 0.08, 0.46, 0.08, "#ffb550", false, cat);
      let yaw = 0,
        frame = 0;
      function down(e: KeyboardEvent) {
        if (el.closest(".front")) held.add(e.key.toLowerCase());
      }
      function up(e: KeyboardEvent) {
        held.delete(e.key.toLowerCase());
      }
      function blur() {
        held.clear();
      }
      window.addEventListener("keydown", down);
      window.addEventListener("keyup", up);
      window.addEventListener("blur", blur);
      const axis = (a: string, b: string) =>
        Number(held.has(a)) - Number(held.has(b));
      function draw(ms: number) {
        frame = requestAnimationFrame(draw);
        if (!el.clientWidth) return;
        const t = ms / 1000,
          s = useCluster.getState();
        yaw += axis("a", "d") * 0.035;
        const speed = axis("w", "s") * 3;
        player.setLinvel(
          { x: -Math.sin(yaw) * speed, y: 0, z: -Math.cos(yaw) * speed },
          true,
        );
        world.step();
        const p = player.translation();
        cam.position.set(p.x, p.y, p.z);
        cam.rotation.set(-0.12, yaw, 0, "YXZ");
        cat.position.set(
          0.58 * Math.sin(t),
          0.03 * Math.abs(Math.sin(6 * t)),
          2.5 * Math.sin(0.6 * t) + 1,
        );
        cat.rotation.y = Math.cos(t * 0.6) < 0 ? Math.PI : 0;
        racks.forEach(({ root, leds, smoke, collider }, i) => {
          const row = s.rows[i];
          root.visible = !!row;
          collider.setEnabled(!!row);
          if (!row) return;
          const hot = row.status !== "Running" || s.m.down > i;
          leds.forEach((l, j) =>
            l.material.color.set(
              hot
                ? "#ff4231"
                : Math.sin(t * (1 + row.cpu / 12) + j) > 0
                  ? "#56ffbf"
                  : "#325884",
            ),
          );
          smoke.visible = hot;
          smoke.position.y = 2.8 + ((t + i * 0.4) % 1);
          smoke.material.opacity = 1 - ((t + i * 0.4) % 1);
          smoke.rotation.y = t;
        });
        packets.forEach((b, i) =>
          b.position.set(
            (i % 2 ? 1 : -1) * 1.15,
            0.17 + (i % 4) * 0.17,
            8 - ((t * (3 + s.m.cpu / 20) + i * 1.62) % 16),
          ),
        );
        renderer.render(scene, cam);
      }
      const resize = new ResizeObserver(() => {
        if (el.clientHeight) {
          cam.aspect = el.clientWidth / el.clientHeight;
          cam.updateProjectionMatrix();
          renderer.setSize(el.clientWidth, el.clientHeight);
        }
      });
      resize.observe(el);
      draw(0);
      dispose = () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        window.removeEventListener("keydown", down);
        window.removeEventListener("keyup", up);
        window.removeEventListener("blur", blur);
        world.free();
        scene.traverse((o) => {
          if (o instanceof T.Mesh || o instanceof T.LineSegments) {
            o.geometry.dispose();
            o.material.dispose();
          }
        });
        renderer.dispose();
        el.replaceChildren();
      };
    }
    init().catch((err) => {
      console.warn(String(err));
      set(true);
    });
    return () => {
      destroyed = true;
      dispose();
    };
  }, []);
  return (
    <div className="tool">
      <div className="split">
        <b>Tokyo DC　{c.replicas} racks</b>
        <button onClick={() => control("chaos", c.chaos ? 0 : 12)}>
          {c.chaos ? "復旧" : "障害注入"}
        </button>
      </div>
      {error && <p>3D 探索には WebGL 2 が必要です。</p>}
      <div ref={ref} style={{ height: "min(43vh,340px)" }} />
      {["a", "w", "s", "d"].map((k, i) => (
        <button
          key={k}
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            keys.current.add(k);
          }}
          onLostPointerCapture={() => keys.current.delete(k)}
        >
          {["↶ A", "↑ W", "↓ S", "D ↷"][i]}
        </button>
      ))}{" "}
      長押しで旋回・前後移動
    </div>
  );
}
