import {
  Color3,
  Vector3,
  MeshBuilder,
  TransformNode,
  GlowLayer,
} from "@babylonjs/core";
import { stage } from "./stage";
export default function three(api) {
  const { c, l, pressed, rng, look } = api;
  const { engine, scene, cam, mat, decorate } = stage(api);
  const V = Vector3;
  scene.fogMode = 3;
  scene.fogStart = 48;
  scene.fogEnd = 140;
  scene.fogColor = Color3.FromHexString(look.fog);
  const hull = mat(look.toon ? "#fff4ac" : "#e1edff"),
    dark = mat("#17263e"),
    glass = mat("#0a223a", 0.12),
    pavement = mat(look.floor),
    stripe = mat(api.color, 0.7),
    neon = mat(look.edge, 1),
    warn = mat("#ff204d", 1.15),
    ruby = mat("#aa1033", 0.32),
    gold = mat("#ffc52e", 1);
  const pixel = look.pixel,
    lite = pixel || look.facet;
  const glow =
    lite || look.toon || look.poster
      ? null
      : new GlowLayer("bloom", scene, {
          mainTextureFixedSize: 384,
          blurKernelSize: 32,
        });
  if (glow) glow.intensity = look.fantasy ? 0.76 : 0.39;
  function box(name, x, y, z, w, h, d, material, parent) {
    const b = MeshBuilder.CreateBox(
      name,
      { width: w, height: h, depth: d },
      scene,
    );
    b.material = material;
    b.position.set(x, y, z);
    if (parent) b.parent = parent;
    return b;
  }
  const ship = new TransformNode("rider", scene);
  box("chassis", 0, 0, 0, 1.62, 0.39, 3.1, dark, ship);
  const nose = box("prow", 0, 0.13, 0.93, 1.52, 0.3, 1.83, hull, ship);
  nose.rotation.x = 0.13;
  const canopy = MeshBuilder.CreateSphere(
    "canopy",
    {
      diameterX: 1.37,
      diameterY: 0.9,
      diameterZ: 2.18,
      segments: lite ? 3 : 12,
    },
    scene,
  );
  canopy.material = glass;
  canopy.position.y = 0.32;
  canopy.parent = ship;
  const jets = [];
  for (let s of [-1, 1]) {
    const wing = box(
      "swept wing",
      s * 1.01,
      0,
      -0.29,
      0.49,
      0.24,
      2.76,
      hull,
      ship,
    );
    wing.rotation.y = -s * 0.26;
    wing.rotation.z = s * 0.28;
    const flap = box(
      "stabilizer",
      s * 0.95,
      0.39,
      -1.02,
      0.15,
      0.69,
      1.06,
      stripe,
      ship,
    );
    flap.rotation.z = -s * 0.42;
    box("thruster", s * 0.71, 0.02, -1.45, 0.58, 0.4, 0.55, dark, ship);
    box("arc", s * 0.71, 0.04, -1.75, 0.48, 0.26, 0.08, neon, ship);
    const flame = box(
      "ion trail",
      s * 0.71,
      0.04,
      -2.24,
      0.19,
      0.12,
      1.15,
      stripe,
      ship,
    );
    jets.push(flame);
  }
  box("brake light", 0, 0.12, -1.58, 0.84, 0.12, 0.06, warn, ship);
  const shade = MeshBuilder.CreateDisc("contact", { radius: 1.25 }, scene);
  shade.rotation.x = Math.PI / 2;
  shade.scaling.y = 1.5;
  shade.material = mat("#00051c");
  shade.material.alpha = 0.56;
  const length = l.gates.at(-1)[0] + 32;
  box("road", 0, -0.26, length / 2, 12, 0.52, length + 60, pavement);
  for (const x of [-6, 6, -1.85, 1.85]) {
    box(
      "rail",
      x,
      0.015,
      length / 2,
      0.07,
      0.03,
      length + 60,
      Math.abs(x) > 5 ? neon : hull,
    );
    if (Math.abs(x) > 5)
      box("edge", x, 0.17, length / 2, 0.35, 0.24, length + 60, dark);
  }
  const structures = [];
  for (let i = 0; i < 24; i++) {
    const z = i * 6;
    for (let s of [-1, 1]) {
      if (i % 2 === 0) {
        const height = 2.1 + rng() * 2.6;
        const building = decorate(s * (9 + rng() * 3), -1.0, z, height);
        structures.push(building);
      }
      const marker = box("light", s * 5.77, 0.03, z, 0.18, 0.05, 2.6, stripe);
      structures.push(marker);
      if (i % 3 === 0) {
        const rib = box("rib", s * 6.45, 1.5, z, 0.48, 4, 0.52, dark);
        rib.rotation.z = -s * 0.29;
        box("trim", 0, 0.1, -0.27, 0.16, 3.65, 0.04, stripe, rib);
        structures.push(rib);
      }
    }
  }
  const gates = l.gates.map(([z, lane, ...blocks]) => {
    const root = new TransformNode("checkpoint", scene);
    root.position.z = z;
    for (let b of blocks) {
      box("barrier", b * 3.7, 0.74, 0, 3.38, 1.48, 0.76, ruby, root);
      for (let k of [-0.6, 0.6])
        box(
          "danger",
          b * 3.7,
          0.77,
          -0.4,
          0.18,
          1.66,
          0.06,
          warn,
          root,
        ).rotation.z = k;
      box("rim", b * 3.7, 1.49, 0, 3.4, 0.12, 0.81, warn, root);
    }
    const jewel = MeshBuilder.CreatePolyhedron(
      "relic",
      { type: 1, size: 0.64 },
      scene,
    );
    jewel.position.set(lane * 3.7, 1.16, 0);
    jewel.material = gold;
    jewel.parent = root;
    const halo = MeshBuilder.CreateTorus(
      "halo",
      { diameter: 1.95, thickness: 0.08, tessellation: 24 },
      scene,
    );
    halo.parent = root;
    halo.material = gold;
    halo.position.copyFrom(jewel.position);
    halo.rotation.x = Math.PI / 2;
    return { z, lane, blocks, root, jewel, halo, done: false };
  });
  for (const s of [-1, 1]) box("finish", s * 5.8, 3, length, 0.4, 6, 0.5, neon);
  box("finish", 0, 6, length, 12, 0.42, 0.5, neon);
  let x = 0,
    z = 0,
    y = 0,
    lane = 0,
    v = 0,
    frames = 0,
    boost = 0;
  function resize() {
    engine.setHardwareScalingLevel(
      pixel ? Math.max(2, innerWidth / 450) : Math.max(1, innerWidth / 1450),
    );
    engine.resize();
    cam.fov = innerWidth < innerHeight ? 1.22 : 0.87;
  }
  resize();
  window.addEventListener("resize", resize);
  engine.runRenderLoop(() => {
    api.tick(engine.getDeltaTime() / 1000, (dt) => {
      if (pressed.left) lane = Math.max(-1, lane - 1);
      if (pressed.right) lane = Math.min(1, lane + 1);
      if ((pressed.act || pressed.up) && y <= 0) v = 10;
      v -= 23 * dt;
      y = Math.max(0, y + dt * v);
      const dx = lane * 3.7 - x;
      x += dx * Math.min(1, dt * 12);
      z += dt * 18 * l.speed;
      ship.position.set(x, y + 0.73 + 0.07 * Math.sin(api.time * 5), z);
      ship.rotation.z = -dx * 0.12;
      ship.rotation.x = -0.05 - Math.max(-0.14, v * 0.016);
      ship.rotation.y = dx * 0.047;
      shade.position.set(x, 0.04, z);
      for (let j of jets) j.scaling.z = 0.88 + rng() * 0.4 + boost;
      boost = Math.max(0, boost - 4 * dt);
      cam.position.set(x * 0.68, 4.1 + y * 0.29, z - 9);
      cam.setTarget(new V(x * 0.34, 1.11, z + 6));
      for (const b of structures)
        if (b.position.z < z - 12) b.position.z += 144;
      for (const g of gates) {
        const dz = g.z - z;
        g.root.setEnabled(dz < 135 && dz > -14);
        if (dz > 135 || g.done) continue;
        g.jewel.rotation.y += dt * 3;
        if (dz <= 0) {
          g.done = true;
          if (g.blocks.some((b) => Math.abs(x - 3.7 * b) < 2) && y < 1.46)
            api.damage();
          if (Math.abs(x - g.lane * 3.7) < 1.78 && y < 1.85) {
            api.pickup();
            boost = 1.35;
            g.jewel.setEnabled(false);
            g.halo.setEnabled(false);
          }
        }
      }
      if (c.secret && frames === 10) api.bonus();
      if (z >= length) api.finish(api.count >= l.goal);
      if (++frames === 90 && engine.getFps() < 31) {
        if (glow) glow.isEnabled = false;
        engine.setHardwareScalingLevel(
          Math.max(engine.getHardwareScalingLevel(), 1.6),
        );
      }
      scene.render();
    });
  });
}
