import {
  Engine,
  Scene,
  FreeCamera,
  Vector3 as V,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  MeshBuilder as M,
  TransformNode,
  StandardMaterial,
  PBRMaterial,
  Quaternion,
  Axis,
} from "@babylonjs/core";
const C = Color3.FromHexString;
export function stage(api) {
  if (!Engine.isSupported())
    throw Error(
      "3D needs WebGL. Enable hardware acceleration and reopen the player. Your saved game is still 3D.",
    );
  const canvas = document.createElement("canvas");
  document.getElementById("stage").appendChild(canvas);
  const look = api.look,
    engine = new Engine(canvas, !look.pixel, { alpha: true, stencil: true });
  const scene = new Scene(engine),
    cam = new FreeCamera("camera", new V(0, 3, -9), scene);
  cam.minZ = 0.05;
  cam.maxZ = 150;
  scene.clearColor = new Color4(0, 0, 0, 0);
  const light = new HemisphericLight("ambient", new V(0, 1, -0.2), scene);
  light.intensity = look.night ? 0.77 : look.toon ? 1.28 : 0.88;
  light.groundColor = C(look.floor);
  const key = new DirectionalLight("key", new V(0.55, -0.78, 0.46), scene);
  key.intensity = look.poster ? 0.55 : 0.83;
  const rim = new DirectionalLight("rim", new V(-0.65, -0.25, -0.8), scene);
  rim.diffuse = C(look.edge);
  rim.intensity = 0.76;
  function resize() {
    engine.setHardwareScalingLevel(
      look.pixel
        ? Math.max(2, innerWidth / 450)
        : Math.max(1, innerWidth / 1500),
    );
    engine.resize();
  }
  resize();
  window.addEventListener("resize", resize);
  const mats = new Map();
  function mat(color, glow = 0) {
    const id = color + "_" + glow;
    if (mats.has(id)) return mats.get(id);
    const m = look.real
      ? new PBRMaterial(id, scene)
      : new StandardMaterial(id, scene);
    if (look.real) {
      m.albedoColor = C(color);
      m.metallic = 0.17;
      m.roughness = 0.48;
    } else {
      m.diffuseColor = C(color);
      m.specularColor = C(
        look.facet || look.poster || look.toon ? "#000000" : "#232137",
      );
    }
    m.emissiveColor = C(color).scale(glow + (look.poster ? 0.22 : 0.04));
    mats.set(id, m);
    return m;
  }
  function node(name, parent) {
    const t = new TransformNode(name, scene);
    if (parent) t.parent = parent;
    return t;
  }
  function shape(kind, parent, material, x, y, z, w, h, d) {
    const block = kind === "box" || (look.pixel && kind !== "ring");
    const b = block
      ? M.CreateBox(kind, { size: 1 }, scene)
      : kind === "ring"
        ? M.CreateTorus(
            kind,
            {
              diameter: 1,
              thickness: 0.025,
              tessellation: look.facet ? 10 : 48,
            },
            scene,
          )
        : kind === "pole" || kind === "cone"
          ? M.CreateCylinder(
              kind,
              {
                height: 1,
                diameterTop: kind === "cone" ? 0.025 : 1,
                diameterBottom: 1,
                tessellation: look.facet ? 5 : 16,
              },
              scene,
            )
          : kind === "gem" || look.facet
            ? M.CreatePolyhedron(
                kind,
                { type: kind === "gem" ? 1 : 2, size: 0.43 },
                scene,
              )
            : M.CreateSphere(kind, { diameter: 1, segments: 9 }, scene);
    b.material = material;
    b.position.set(x, y, z);
    b.scaling.set(w, h, d);
    b.parent = parent || null;
    return b;
  }
  const box = (...args) => shape("box", ...args);
  const ball = (...args) => shape("orb", ...args);
  function shadow(parent, width, depth) {
    const shade = mat("#090921");
    shade.alpha = 0.54;
    return ball(parent, shade, 0, 0.015, 0, width, 0.032, depth);
  }
  function segment(parent, material, r) {
    const b = shape("pole", parent, material, 0, 0, 0, r, 1, r);
    const up = Axis.Y,
      vec = new V();
    b.rotationQuaternion = Quaternion.Identity();
    return (a, end) => {
      vec.copyFrom(end).subtractInPlace(a);
      b.scaling.y = Math.max(0.001, vec.length());
      b.position.copyFrom(a).addInPlace(end).scaleInPlace(0.5);
      Quaternion.FromUnitVectorsToRef(
        up,
        vec.normalize(),
        b.rotationQuaternion,
      );
    };
  }
  const stone = mat(look.rock),
    base = mat(look.floor),
    trim = mat(look.edge, 0.32),
    gold = mat("#ffbd47", 0.6),
    red = mat("#fb3958", 0.45);
  function decorate(x, y, z, size) {
    const group = node("setting");
    group.position.set(x, y, z);
    group.scaling.setAll(size);
    const k = api.c.world;
    if (k === "grove" || k === "sky") {
      shape("pole", group, mat("#663d32"), 0, 0.8, 0, 0.19, 1.7, 0.19);
      for (let j = 0; j < 3; j++) {
        const dia = 1.5 - j * 0.32;
        shape(
          k === "sky" || !look.toon ? "cone" : "orb",
          group,
          j === 2 ? mat(k === "grove" ? "#66aa52" : "#abd1df") : stone,
          0,
          1.22 + 0.41 * j,
          0,
          dia,
          1.4,
          dia,
        );
      }
    } else if (k === "neon") {
      box(group, base, 0, 1.55, 0, 1.2, 3.2, 1);
      box(group, trim, -0.44, 1.7, -0.51, 0.06, 3, 0.03);
      for (let j = 0; j < 5; j++)
        box(
          group,
          j % 2 ? mat("#ef52c7", 0.7) : stone,
          0.15,
          j * 0.53 + 0.55,
          -0.51,
          0.64,
          0.14,
          0.03,
        );
    } else if (k === "arena") {
      box(group, base, 0, 0.75, 0, 0.2, 1.5, 0.2);
      box(group, stone, 0, 1.3, 0, 0.9, 0.12, 0.8);
      ball(group, mat("#ff7948", 0.75), 0, 1.6, 0, 0.52, 0.66, 0.52);
      shape("cone", group, base, 0, 2.05, 0, 1, 0.46, 1);
    } else if (k === "reef") {
      for (let i = -1; i <= 1; i++) {
        const b = shape(
          "pole",
          group,
          mat(i ? "#f77689" : "#fba19a"),
          i * 0.27,
          0.7,
          0,
          0.15,
          1.42,
          0.15,
        );
        b.rotation.z = -i * 0.4;
        ball(group, trim, i * 0.54, 1.4, 0, 0.21, 0.21, 0.21);
      }
    } else {
      shape("pole", group, stone, 0, 1, 0, 0.9, 2, 0.9);
      shape("cone", group, trim, 0, 2.42, 0, 0.92, 0.9, 0.92);
      box(group, base, 0, 0.16, 0, 1.25, 0.33, 1.25);
    }
    if (look.fantasy)
      shape("gem", group, mat("#de8eff", 0.5), 0, 3.4, 0, 0.4, 0.74, 0.4);
    return group;
  }
  return {
    canvas,
    engine,
    scene,
    cam,
    node,
    shape,
    box,
    ball,
    mat,
    shadow,
    segment,
    decorate,
    stone,
    base,
    trim,
    gold,
    red,
  };
}

export function fighterStage(api) {
  const {
    scene,
    cam,
    node,
    shape,
    box,
    ball,
    mat,
    shadow,
    segment,
    decorate,
    stone,
    base,
    trim,
  } = stage(api);
  const look = api.look;
  const floor = node("arena");
  shape("pole", floor, base, 0, -0.2, 0, 14, 0.37, 9);
  const grid = api.c.world === "neon" || look.pixel;
  shape(
    grid ? "box" : "pole",
    floor,
    grid || look.night ? base : stone,
    0,
    -0.06,
    0,
    13,
    0.1,
    8.5,
  );
  if (grid) {
    for (let i = -6; i <= 6; i++) {
      box(floor, trim, i, 0, 0, 0.016, 0.008, 8.5);
      if (Math.abs(i) <= 4) box(floor, trim, 0, 0, i, 13, 0.008, 0.016);
    }
  } else {
    for (const d of [3.44, 3.66, 6.8])
      shape("ring", floor, trim, 0, 0.001, 0, d, 0.36, d * 0.8);
    if (look.fantasy || look.facet) {
      const n = look.fantasy ? 24 : 10;
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n;
        const mark = box(
          floor,
          trim,
          2.55 * Math.sin(a),
          0,
          2.04 * Math.cos(a),
          0.07,
          0.01,
          i % 2 ? 0.21 : 0.56,
        );
        mark.rotation.y = a;
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      decorate(
        side * (2.5 + i * 1.13),
        0,
        2.1 + 0.32 * i,
        0.75 + ((api.l.seed + i * 7) % 5) * 0.19,
      );
    box(floor, base, side * 3.45, 0.44, 2.8, 4.5, 0.1, 0.12);
    for (let i = 0; i < 5; i++)
      box(floor, stone, side * (1.3 + i), 0.2, 2.8, 0.09, 0.65, 0.09);
  }
  const label = document.createElement("div");
  Object.assign(label.style, {
    position: "absolute",
    top: "21%",
    width: "100%",
    textAlign: "center",
    font: "900 clamp(15px,3vw,30px) system-ui",
    color: "#fff3e3",
    textShadow: "0 3px 12px #18102c",
  });
  document.getElementById("stage").appendChild(label);
  function rig(enemy) {
    const root = node(enemy ? "opponent" : "player");
    const cloth = mat(enemy ? "#661c32" : "#183056"),
      armor = mat(enemy ? "#321527" : "#101a2a");
    const sash = mat(
      enemy ? "#ff5541" : api.p.accent === "rose" ? "#61efff" : api.color,
      0.38,
    );
    const face = mat("#111727"),
      steel = mat("#e2f6ff", 0.22);
    const torso = segment(root, cloth, 0.42),
      belt = ball(root, sash, 0, 0, 0, 0.44, 0.11, 0.38);
    const head = node("mask", root);
    ball(head, armor, 0, 0, 0, 0.35, 0.4, 0.35);
    ball(head, face, 0.095, -0.025, 0, 0.235, 0.23, 0.35);
    box(head, sash, 0.187, 0.008, 0, 0.054, 0.043, 0.263);
    shape("pole", head, sash, 0, 0.07, 0, 0.37, 0.046, 0.37);
    if (enemy) shape("cone", head, cloth, 0, 0.18, 0, 0.69, 0.245, 0.69);
    else ball(head, cloth, -0.108, 0.18, 0, 0.17, 0.17, 0.17);
    const scarf = segment(root, sash, 0.085);
    const limbs = [-1, 1].map((side) => {
      const leg = segment(root, cloth, 0.19),
        shin = segment(root, armor, 0.155),
        foot = ball(root, armor, 0, 0, 0, 0.275, 0.14, 0.16);
      const arm = segment(root, cloth, 0.16),
        forearm = segment(root, armor, 0.15),
        fist = ball(root, sash, 0, 0, 0, 0.17, 0.17, 0.17);
      const pauldron = ball(root, armor, 0, 0, 0, 0.266, 0.21, 0.22);
      const joint = ball(root, armor, 0, 0, 0, 0.173, 0.18, 0.18);
      return (hip, neck, knee, ankle, elbow, hand) => {
        const z = side * 0.125;
        const point = (a, depth) => new V(a[0] * 0.01, -a[1] * 0.01, depth);
        const h = point(hip, z * 0.65),
          k = point(knee, z),
          a = point(ankle, z * 1.38);
        leg(h, k);
        shin(k, a);
        foot.position.copyFrom(a);
        foot.position.x += 0.06;
        joint.position.copyFrom(k);
        const shoulder = point(
            [neck[0] + (side < 0 ? -8 : 9), neck[1] + 9],
            z * 1.4,
          ),
          e = point(elbow, z * 2),
          w = point(hand, z * 1.5);
        arm(shoulder, e);
        forearm(e, w);
        fist.position.copyFrom(w);
        pauldron.position.copyFrom(shoulder);
        return w;
      };
    });
    const blade = api.l.blade ? segment(root, steel, 0.055) : null;
    const guard = shape("ring", root, sash, 0.45, 1.1, 0, 1.14, 1.25, 1.14);
    guard.rotation.z = Math.PI / 2;
    shadow(root, 1.55, 0.69);
    return (f, pose) => {
      const {
        hip,
        neck,
        head: skull,
        knees,
        feet,
        hands,
        elbows,
        punch,
        prep,
      } = pose;
      const v = (p) => new V(p[0] / 100, -p[1] / 100, 0);
      root.position.x = f.x * 0.01;
      root.rotation.y = enemy ? Math.PI + 0.14 : -0.14;
      torso(v(hip), v(neck));
      belt.position.copyFrom(v(hip));
      head.position.copyFrom(v(skull));
      scarf(
        v(neck),
        v([neck[0] - 70, neck[1] + 12 + Math.sin(api.time * 8) * 7]),
      );
      const hand = limbs[0](hip, neck, knees[0], feet[0], elbows[0], hands[0]);
      limbs[1](hip, neck, knees[1], feet[1], elbows[1], hands[1]);
      if (blade)
        blade(
          hand,
          hand.add(new V(0.38 + 0.47 * punch, 0.72 - 0.79 * punch, -0.09)),
        );
      guard.setEnabled(!!f.guard);
      if (enemy && prep > 0.16) label.textContent = "! BLOCK";
    };
  }
  const rigs = [rig(false), rig(true)];
  const particles = Array.from({ length: 24 }, () =>
    ball(null, trim, 0, 0, 0, 0.068, 0.068, 0.068),
  );
  return {
    begin(message) {
      label.textContent = message;
    },
    fighter(f, pose) {
      rigs[f.side === 1 ? 0 : 1](f, pose);
    },
    draw(hero, rival, sparks, shake) {
      const middle = (hero.x + rival.x) / 200;
      const width = Math.max(4.9, (rival.x - hero.x) / 100 + 2.45);
      const distance = Math.max(
        5.05,
        (width * 0.97 * innerHeight) / innerWidth,
      );
      cam.fov = 1.01;
      cam.position.set(
        middle + 0.65 * Math.sin(api.time * 0.44) + shake * 0.01,
        1.94 + distance * 0.075,
        -distance,
      );
      cam.setTarget(new V(middle, 1.04 + shake * 0.004, 0));
      particles.forEach((p, i) => {
        const s = sparks[i];
        p.setEnabled(!!s);
        if (s) p.position.set(s.x / 100, -s.y / 100, -0.3);
      });
      scene.render();
    },
  };
}
