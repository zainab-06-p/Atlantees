export default function race2d(api) {
  const { l, look, pressed } = api;
  const canvas = document.createElement("canvas");
  document.querySelector("#stage").appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let w,
    h,
    road,
    lane = 0,
    x = 0,
    z = 0,
    y = 0,
    v = 0,
    gate = 0;
  function resize() {
    w = innerWidth;
    h = innerHeight;
    const r = look.pixel ? 0.5 : Math.min(devicePixelRatio, 2);
    canvas.width = w * r;
    canvas.height = h * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    road = Math.min(0.82 * w, h * 0.72);
  }
  resize();
  addEventListener("resize", resize);
  function draw(dt) {
    if (pressed.left) lane = Math.max(-1, lane - 1);
    if (pressed.right) lane = Math.min(1, lane + 1);
    if ((pressed.act || pressed.up) && y === 0) v = 10;
    v -= 23 * dt;
    y = Math.max(0, y + v * dt);
    x += (lane - x) * Math.min(1, dt * 12);
    z += dt * 18 * l.speed;
    const row = l.gates[gate];
    if (row && z >= row[0]) {
      if (row.slice(2).some((b) => Math.abs(b - x) < 0.54) && y < 1.46)
        api.damage();
      if (Math.abs(x - row[1]) < 0.48 && y < 1.85) api.pickup();
      gate++;
    }
    if (z >= l.gates.at(-1)[0] + 32) api.finish(api.count >= l.goal);
    ctx.clearRect(0, 0, w, h);
    const laneWidth = road / 3,
      carY = h * 0.7;
    const cx = (i) => w / 2 + laneWidth * i;
    function rect(color, x, y, w, h) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    rect(look.floor + "e0", cx(-1.5), 0, road, h);
    for (let i of [-1.5, 1.5]) rect(look.edge, cx(i) - 2, 0, 4, h);
    for (let i of [-0.5, 0.5])
      for (let j = -1; j < 20; j++)
        rect("#ffffff70", cx(i), (h * (j + ((z / 5) % 1))) / 17, 2, h * 0.026);
    for (const [distance, token, ...hazards] of l.gates) {
      const py = carY - ((distance - z) * h) / 67;
      if (py < 0 || py > h) continue;
      for (const a of hazards) {
        rect(
          "#cf3252",
          cx(a) - laneWidth * 0.43,
          py - 15,
          laneWidth * 0.86,
          30,
        );
        rect("#ffb0a5", cx(a) - laneWidth * 0.43, py - 15, laneWidth * 0.86, 4);
      }
      if (distance < z) continue;
      ctx.save();
      ctx.translate(cx(token), py);
      ctx.rotate(Math.PI / 4);
      rect("#ffb634", -12, -12, 24, 24);
      rect("#ffef95", -8, -8, 16, 16);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(cx(x), carY);
    const size = Math.min(1.4, laneWidth / 96);
    ctx.scale(size, size);
    rect("#04081790", -23, -27, 46, 57);
    ctx.translate(0, -y * 15);
    ctx.scale(1 + y * 0.18, 1 + y * 0.18);
    ctx.fillStyle = api.immune ? "#ff5478" : "#f0ffff";
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(28, 26);
    ctx.lineTo(0, 17);
    ctx.lineTo(-28, 26);
    ctx.closePath();
    ctx.fill();
    rect(api.color, -5, -16, 10, 40);
    rect(look.edge, -4, 24, 8, 16 + 8 * Math.sin(z));
    ctx.restore();
  }
  let last = performance.now();
  function frame(now) {
    api.tick((now - last) / 1000, draw);
    last = now;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
