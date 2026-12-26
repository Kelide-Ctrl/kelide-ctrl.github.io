"use strict";

/*
 * The name as a container yard. Each block is a container with a restart
 * policy: crash one and a replacement drops into its slot. As in Docker, one
 * that keeps crashing waits longer each time.
 */
(() => {
  const GLYPHS = {
    E: ["1111", "1000", "1000", "1110", "1000", "1000", "1111"],
    M: ["11111", "10101", "10101", "10101", "10101", "10001", "10001"],
    A: ["0110", "1001", "1001", "1111", "1001", "1001", "1001"],
    N: ["10001", "11001", "11101", "10111", "10011", "10001", "10001"],
    U: ["1001", "1001", "1001", "1001", "1001", "1001", "0110"],
    L: ["1000", "1000", "1000", "1000", "1000", "1000", "1111"],
    O: ["0110", "1001", "1001", "1001", "1001", "1001", "0110"],
    D: ["1110", "1001", "1001", "1001", "1001", "1001", "1110"],
    W: ["10001", "10001", "10101", "10101", "10101", "10101", "11111"],
  };
  const TALL_ROWS = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6];
  const ROWS = [0, 1, 2, 3, 4, 5, 6];
  const LINE_GAP = 2;
  const HEIGHT = 1.05;
  const GRAVITY = 46;
  const VERSIONS = 3;
  const FLOATS = 13;
  const UPDATE_INTERVAL = 10000; // Rest between completed rollouts, rather than running the GPU continuously.

  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  const canvas = document.querySelector("#yard");
  const heading = document.querySelector("#name");
  const controls = document.querySelector("#controls");
  const note = document.querySelector("#yard-note");
  const running = document.querySelector("#running");
  const autoButton = document.querySelector("#auto-deploy");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");

  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return;

  const VERTEX = `#version 300 es
    layout(location=0) in vec3 corner;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 at;
    layout(location=3) in vec3 size;
    layout(location=4) in vec3 turn;
    layout(location=5) in vec4 tint;
    uniform mat4 camera;
    uniform vec2 shift;
    uniform highp int pass;
    out vec3 local;
    out vec3 face;
    out float drop;
    flat out vec3 world;
    flat out vec3 box;
    flat out vec4 colour;
    mat3 rotation(vec3 r) {
      vec3 s = sin(r), c = cos(r);
      return mat3(c.y,0.,-s.y, 0.,1.,0., s.y,0.,c.y)
           * mat3(1.,0.,0., 0.,c.x,s.x, 0.,-s.x,c.x)
           * mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.);
    }
    void main() {
      mat3 turned = rotation(turn);
      vec3 p = turned * (corner * size) + at;
      if (pass == 1) p.y = -p.y;  /* the reflection in the floor */
      drop = abs(p.y);
      if (pass == 2) p = vec3(corner.x * size.x + at.x, .006, corner.z * size.z + at.z);
      local = corner * size;
      box = size;
      face = normal;
      world = turned * normal;
      colour = tint;
      gl_Position = camera * vec4(p, 1.);
      gl_Position.xy += shift * gl_Position.w;
    }`;

  const FRAGMENT = `#version 300 es
    precision highp float;
    in vec3 local;
    in vec3 face;
    in float drop;
    flat in vec3 world;
    flat in vec3 box;
    flat in vec4 colour;
    uniform highp int pass;
    uniform vec3 floorColour;
    uniform vec3 paint;
    out vec4 result;
    float line(float d, float width) {
      float soft = fwidth(d);
      return 1. - smoothstep(width - soft, width + soft, d);
    }
    void main() {
      vec3 edge = box * .5 - abs(local);
      if (pass == 2) {
        if (min(edge.x, edge.z) > .07) discard;
        result = vec4(paint, 1.);
        return;
      }
      bool top = abs(face.y) > .5;
      bool lengthwise = box.x >= box.z;
      float along = lengthwise ? local.x : local.z;
      bool end = lengthwise ? abs(face.x) > .5 : abs(face.z) > .5;
      /* distance to the nearest edge of this face */
      float rim = top ? min(edge.x, edge.z) : min(edge.y, abs(face.x) > .5 ? edge.z : edge.x);
      float light = .2 + .8 * max(dot(world, normalize(vec3(-.35, .86, .3))), 0.);
      light += .16 * max(world.y, 0.);
      vec3 c = colour.rgb * light;
      float inside = 1. - line(rim, .075);
      float detail = 1. - smoothstep(.06, .2, fwidth(along));
      if (end && !top) {
        float across = lengthwise ? local.z : local.x;
        float bars = line(abs(abs(across) - .2), .022) + line(abs(across), .016);
        c *= 1. - .3 * clamp(bars, 0., 1.) * inside * detail;
      } else {
        float ribs = sin(along * 29.);
        c *= 1. + ribs * (top ? .035 : .12) * inside * detail;
      }
      c = mix(c * 1.07, c, inside);
      c = mix(c, vec3(1.), .35 * colour.a);
      if (pass == 1) c = mix(floorColour, c, .26 * exp(-drop * 1.1));
      result = vec4(c, 1.);
    }`;

  function build() {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    return program;
  }

  function cube() {
    const data = [];
    for (let axis = 0; axis < 3; axis += 1) {
      for (const sign of [-1, 1]) {
        const normal = [0, 0, 0];
        normal[axis] = sign;
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
          const corner = [0, 0, 0];
          corner[axis] = sign / 2;
          corner[(axis + 1) % 3] = a / 2;
          corner[(axis + 2) % 3] = b / 2;
          data.push(...corner, ...normal);
        }
      }
    }
    return new Float32Array(data);
  }

  let program;
  try {
    program = build();
  } catch (error) {
    console.warn("The container yard could not start.", error);
    return;
  }
  const uniform = Object.fromEntries(["camera", "shift", "pass", "floorColour", "paint"].map((name) => [name, gl.getUniformLocation(program, name)]));

  const mesh = gl.createBuffer();
  const boxBuffer = gl.createBuffer();
  const slotBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
  gl.bufferData(gl.ARRAY_BUFFER, cube(), gl.STATIC_DRAW);

  function arrayFor(buffer) {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    for (const [index, offset] of [[0, 0], [1, 12]]) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, 3, gl.FLOAT, false, 24, offset);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    let offset = 0;
    for (const [index, length] of [[2, 3], [3, 3], [4, 3], [5, 4]]) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, length, gl.FLOAT, false, FLOATS * 4, offset);
      gl.vertexAttribDivisor(index, 1);
      offset += length * 4;
    }
    return array;
  }
  const boxArray = arrayFor(boxBuffer);
  const slotArray = arrayFor(slotBuffer);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);

  /* ---------- The yard ---------- */

  let containers = [];
  let bounds = { width: 1, depth: 1 };
  let tall = null;
  let version = 1;
  let autoEnabled = !still.matches;
  let autoTimer = 0;
  let rolloutActive = false;
  let instances = new Float32Array(0);

  // Same yard on every visit.
  function seeded(seed) {
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }

  function layOut() {
    const random = seeded(4242);
    const rows = tall ? TALL_ROWS : ROWS;
    const lines = [...heading.querySelectorAll("span")].map((line) => line.textContent.trim().toUpperCase());
    const widths = lines.map((line) => [...line].reduce((sum, letter) => sum + GLYPHS[letter][0].length + 1, -1));
    bounds = { width: Math.max(...widths), depth: lines.length * rows.length + (lines.length - 1) * LINE_GAP };
    const left = -bounds.width / 2;
    const back = -bounds.depth / 2;
    containers = [];

    lines.forEach((line, lineIndex) => {
      let column = 0;
      const startRow = lineIndex * (rows.length + LINE_GAP);
      for (const letter of line) {
        const cells = rows.map((row) => [...GLYPHS[letter][row]].map(Number));
        const take = (x, z, across, down) => {
          for (let dz = 0; dz < down; dz += 1) for (let dx = 0; dx < across; dx += 1) cells[z + dz][x + dx] = 0;
          containers.push({
            homeX: left + column + x + across / 2,
            homeZ: back + startRow + z + down / 2,
            sizeX: across - 0.09,
            sizeZ: down - 0.09,
            accent: random() < 0.1,
            tone: random(),
          });
        };
        // Long runs lie across, then the uprights, then whatever single cells are left.
        cells.forEach((row, z) => {
          for (let x = 0; x < row.length; x += 1) {
            let run = 0;
            while (row[x + run]) run += 1;
            if (run > 1) {
              take(x, z, run > 3 ? 2 : run, 1);
              if (run > 3) take(x + 2, z, run - 2, 1);
              x += run;
            }
          }
        });
        for (let x = 0; x < cells[0].length; x += 1) {
          for (let z = 0; z < cells.length; z += 1) {
            let run = 0;
            while (z + run < cells.length && cells[z + run][x]) run += 1;
            while (run > 0) {
              const down = run === 3 ? 3 : Math.min(run, 2);
              take(x, z, 1, down);
              z += down;
              run -= down;
            }
          }
        }
        column += cells[0].length + 1;
      }
    });

    for (const box of containers) {
      Object.assign(box, { x: box.homeX, y: 0, z: box.homeZ, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, spin: [0, 0, 0], scale: 1, state: "up", wait: 0, crashes: 0, landedAt: -1e9, flash: 0, lift: 0, version });
    }
    instances = new Float32Array(containers.length * FLOATS);
    const slots = new Float32Array(containers.length * FLOATS);
    containers.forEach((box, index) => slots.set([box.homeX, 0, box.homeZ, box.sizeX, 1, box.sizeZ], index * FLOATS));
    gl.bindBuffer(gl.ARRAY_BUFFER, slotBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, slots, gl.STATIC_DRAW);
  }

  /* ---------- Colours, read from the stylesheet so page and yard always match ---------- */

  const palette = {};
  let coloursUntil = 0;
  function parse(value) {
    const probe = value.trim();
    if (probe.startsWith("#")) return [1, 3, 5].map((index) => parseInt(probe.slice(index, index + 2), 16) / 255);
    return probe.match(/[\d.]+/g).slice(0, 3).map((part) => part / 255);
  }
  function readColours() {
    const style = getComputedStyle(root);
    for (const name of ["ground", "ink"]) palette[name] = parse(style.getPropertyValue(`--${name}`));
    for (let index = 1; index <= VERSIONS; index += 1) {
      palette[`main${index}`] ??= parse(style.getPropertyValue(`--main-${index}`));
      palette[`accent${index}`] ??= parse(style.getPropertyValue(`--accent-${index}`));
    }
  }
  const mix = (a, b, t) => a.map((value, index) => value + (b[index] - value) * t);

  function tint(box) {
    const main = palette[`main${box.version}`];
    if (box.accent) return palette[`accent${box.version}`];
    return box.tone < 0.6 ? mix(main, [1, 1, 1], box.tone * 0.22) : mix(main, [0, 0, 0], (box.tone - 0.6) * 0.45);
  }

  /* ---------- Camera ---------- */

  const look = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };
  const FOCAL = 1 / Math.tan((26 * Math.PI) / 360);
  let view = { width: 0, height: 0, distance: 60, shiftX: 0, shiftY: 0, pitch: 1 };
  let camera = new Float32Array(16);

  function cameraFor(distance, yaw, pitch) {
    const aspect = view.width / view.height;
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const near = Math.max(1, distance * 0.15);
    const far = distance * 3;
    const depth = (far + near) / (near - far);
    const across = [cy, 0, -sy];
    const up = [-sy * sp, cp, -cy * sp];
    const behind = [sy * cp, sp, cy * cp];
    const m = new Float32Array(16);
    for (let i = 0; i < 3; i += 1) {
      m[i * 4] = (across[i] * FOCAL) / aspect;
      m[i * 4 + 1] = up[i] * FOCAL;
      m[i * 4 + 2] = behind[i] * depth;
      m[i * 4 + 3] = -behind[i];
    }
    m[14] = -distance * depth + (2 * far * near) / (near - far);
    m[15] = distance;
    return m;
  }

  function project(m, x, y, z) {
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w];
  }

  function extent(m) {
    const points = [];
    for (const box of containers) {
      for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) for (const y of [0, HEIGHT]) points.push(project(m, box.homeX + x * box.sizeX, y, box.homeZ + z * box.sizeZ));
    }
    const xs = points.map((point) => point[0]);
    const ys = points.map((point) => point[1]);
    return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) };
  }

  /* Stand back just far enough for the name to fill the space the heading takes up. */
  function frameName() {
    const area = canvas.getBoundingClientRect();
    const space = heading.getBoundingClientRect();
    const gutter = parseFloat(getComputedStyle(heading.parentElement).paddingLeft);
    const inner = heading.parentElement.getBoundingClientRect();
    const wide = (2 * (inner.width - gutter * 2)) / area.width;
    const high = (2 * space.height) / area.height;
    let [low, far] = [5, 900];
    for (let step = 0; step < 40; step += 1) {
      const middle = (low + far) / 2;
      const size = extent(cameraFor(middle, 0, view.pitch));
      if (size.right - size.left > wide || size.top - size.bottom > high) low = middle;
      else far = middle;
    }
    view.distance = far;
    const size = extent(cameraFor(far, 0, view.pitch));
    view.shiftX = (2 * (inner.left + gutter - area.left)) / area.width - 1 - size.left + (wide - (size.right - size.left)) / 2;
    view.shiftY = 1 - (2 * (space.top - area.top)) / area.height - size.top - (high - (size.top - size.bottom)) / 2;
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    view.width = width;
    view.height = height;
    const nowTall = width < 620;
    if (nowTall !== tall) {
      tall = nowTall;
      layOut();
      updateCount();
    }
    view.pitch = tall ? 1.12 : 1.0;
    frameName();
    wake();
  }

  /* ---------- Containers coming and going ---------- */

  const now = () => performance.now() / 1000;
  // One queued for replacement keeps running until its turn comes.
  const isUp = (box) => box.state === "up" || box.state === "settling" || (box.state === "leaving" && box.wait > 0);

  function updateCount() {
    const up = containers.filter(isUp).length;
    const text = `${up}/${containers.length} up`;
    if (running.textContent !== text) running.textContent = text;
  }

  function crash(box, fromX, fromZ, force = 1) {
    if (!isUp(box)) return;
    const time = now();
    // Docker forgets earlier crashes after ten healthy seconds.
    box.crashes = time - box.landedAt < 10 ? box.crashes + 1 : 1;
    const dx = box.homeX - fromX;
    const dz = box.homeZ - fromZ;
    const away = Math.hypot(dx, dz) || 1;
    const push = (3 + Math.random() * 5) * force;
    box.vx = (dx / away) * push + (Math.random() - 0.5) * 3;
    box.vz = (dz / away) * push + (Math.random() - 0.5) * 3;
    box.vy = (13 + Math.random() * 8) * force;
    box.spin = [0, 0, 0].map(() => (Math.random() - 0.5) * 13);
    box.state = still.matches ? "waiting" : "crashed";
    box.age = 0;
    box.wait = Math.min(0.7 * 2 ** (box.crashes - 1), 6) + (still.matches ? 0.8 : 0);
    updateCount();
    wake();
  }

  function dropIn(box) {
    Object.assign(box, { x: box.homeX, z: box.homeZ, y: still.matches ? 0 : 17, vx: 0, vz: 0, vy: -8, rx: 0, ry: 0, rz: 0, scale: 1, lift: 0, flash: 1, landedAt: now(), version: box.next || box.version, next: 0 });
    box.state = still.matches ? "up" : "dropping";
    if (still.matches) box.flash = 0;
  }

  function shake(from) {
    for (const box of containers) {
      if (box === from || box.state !== "up") continue;
      const near = Math.hypot(box.x - from.x, box.z - from.z);
      if (near > 3.2) continue;
      box.vy = (3.2 - near) * 1.1;
      box.state = "settling";
    }
  }

  function step(box, delta) {
    box.flash = Math.max(0, box.flash - delta * 1.6);
    const lifted = box === hovered && box.state === "up" && !still.matches ? 0.45 : 0;
    box.lift += (lifted - box.lift) * (1 - Math.exp(-14 * delta));
    if (Math.abs(lifted - box.lift) < 0.002) box.lift = lifted;

    // One that was still falling when a new version was deployed gets its turn after landing.
    if (box.state === "up" && box.next) Object.assign(box, { state: "leaving", vy: 0, wait: 0.1 });
    if (box.state === "up") return box.flash > 0 || box.lift !== lifted;
    if (box.state === "waiting") {
      box.wait -= delta;
      if (box.wait <= 0) dropIn(box);
      updateCount();
      return true;
    }
    if (box.state === "leaving") {
      box.wait -= delta;
      if (box.wait > 0) return true;
      box.vy += 70 * delta;
      box.y += box.vy * delta;
      if (box.y > 19 || still.matches) dropIn(box);
      updateCount();
      return true;
    }

    box.vy -= GRAVITY * delta;
    box.y += box.vy * delta;
    if (box.state === "crashed") {
      box.age += delta;
      box.x += box.vx * delta;
      box.z += box.vz * delta;
      box.rx += box.spin[0] * delta;
      box.ry += box.spin[1] * delta;
      box.rz += box.spin[2] * delta;
      if (box.y < 0.2 && box.vy < 0) {
        box.y = 0.2;
        box.vy *= -0.42;
        box.spin = box.spin.map((value) => value * 0.6);
      }
      box.scale = Math.max(0, Math.min(1, (1.35 - box.age) / 0.35));
      if (!box.scale) box.state = "waiting";
    } else if (box.y <= 0) {
      box.y = 0;
      if (box.state === "dropping") {
        box.state = "settling";
        box.landedAt = now();
        box.vy *= -0.16;
        shake(box);
        updateCount();
      } else if (Math.abs(box.vy) < 1.6) {
        box.vy = 0;
        box.state = "up";
      } else box.vy *= -0.25;
    }
    return true;
  }

  /* ---------- Drawing ---------- */

  let frameId = 0;
  let last = 0;
  let visible = true;
  let hovered = null;

  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    const { ground, ink } = palette;
    gl.clearColor(...ground, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    camera = cameraFor(view.distance, look.yaw, view.pitch + look.pitch);

    let count = 0;
    for (const box of containers) {
      if (box.state === "waiting" || !box.scale) continue;
      const s = box.scale;
      instances.set([box.x, box.y + box.lift + (HEIGHT * s) / 2, box.z, box.sizeX * s, HEIGHT * s, box.sizeZ * s, box.rx, box.ry, box.rz, ...tint(box), box.flash], count * FLOATS);
      count += 1;
    }
    gl.useProgram(program);
    gl.uniformMatrix4fv(uniform.camera, false, camera);
    gl.uniform2f(uniform.shift, view.shiftX, view.shiftY);
    gl.uniform3fv(uniform.floorColour, ground);
    gl.uniform3fv(uniform.paint, mix(ground, ink, 0.14));
    gl.bindVertexArray(slotArray);
    gl.uniform1i(uniform.pass, 2);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, containers.length);
    if (!count) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, boxBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, instances.subarray(0, count * FLOATS), gl.DYNAMIC_DRAW);
    gl.bindVertexArray(boxArray);
    for (const pass of [1, 0]) {
      gl.uniform1i(uniform.pass, pass);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
    }
  }

  /* Draws only while something moves, so an idle page costs nothing. */
  function frame(time) {
    frameId = 0;
    if (!visible || document.hidden || gl.isContextLost()) return;
    const delta = Math.min((time - last) / 1000, 1 / 24) || 1 / 60;
    last = time;
    let busy = false;
    for (const box of containers) busy = step(box, delta) || busy;
    if (rolloutActive && containers.every((box) => !box.next && box.version === version && isUp(box))) {
      rolloutActive = false;
      autoSay(autoEnabled ? `v${version} running. Next update shortly.` : `v${version} running. Updates paused.`);
      scheduleAuto();
    }
    const ease = 1 - Math.exp(-5 * delta);
    look.yaw += (look.targetYaw - look.yaw) * ease;
    look.pitch += (look.targetPitch - look.pitch) * ease;
    if (Math.abs(look.targetYaw - look.yaw) + Math.abs(look.targetPitch - look.pitch) > 0.0005) busy = true;
    if (time < coloursUntil) {
      readColours();
      busy = true;
    }
    draw();
    if (busy) frameId = requestAnimationFrame(frame);
  }
  function wake() {
    if (frameId || !visible || document.hidden) return;
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  }

  /* ---------- Visitors ---------- */

  function groundAt(event) {
    const area = canvas.getBoundingClientRect();
    const goalX = (2 * (event.clientX - area.left)) / area.width - 1 - view.shiftX;
    const goalY = 1 - (2 * (event.clientY - area.top)) / area.height - view.shiftY;
    // Solve the projection for x and z on the plane through the container tops.
    const m = camera;
    const y = HEIGHT * 0.8;
    const a = m[0] - goalX * m[3];
    const b = m[8] - goalX * m[11];
    const c = goalX * (m[7] * y + m[15]) - m[4] * y - m[12];
    const d = m[1] - goalY * m[3];
    const e = m[9] - goalY * m[11];
    const f = goalY * (m[7] * y + m[15]) - m[5] * y - m[13];
    const det = a * e - b * d;
    return [(c * e - b * f) / det, (a * f - c * d) / det];
  }

  function containerAt([x, z], slack) {
    let best = null;
    let nearest = slack;
    for (const box of containers) {
      if (!isUp(box)) continue;
      const dx = Math.max(0, Math.abs(x - box.homeX) - box.sizeX / 2);
      const dz = Math.max(0, Math.abs(z - box.homeZ) - box.sizeZ / 2);
      const gap = Math.hypot(dx, dz);
      if (gap < nearest) [best, nearest] = [box, gap];
    }
    return best;
  }

  let touched = false;
  function say(text) {
    touched = true;
    note.setAttribute("aria-live", "polite");
    note.textContent = text;
  }

  function crashOne(box, x, z) {
    touched = true;
    crash(box, x, z);
    if (box.crashes >= 3) say(`That one has crashed ${box.crashes} times, so it waits longer before it restarts. Docker does the same.`);
    else if (box.crashes === 2) say("The same one crashed again. Its next restart takes twice as long.");
    else say("Container down. Its restart policy is already bringing up a replacement.");
    scheduleAuto();
  }

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || still.matches) return;
    look.targetYaw = ((event.clientX / window.innerWidth) - 0.5) * 0.22;
    look.targetPitch = ((event.clientY / window.innerHeight) - 0.5) * 0.12;
    hovered = containerAt(groundAt(event), 0.25);
    canvas.style.cursor = hovered ? "pointer" : "";
    wake();
  });
  canvas.addEventListener("pointerleave", () => {
    hovered = null;
    look.targetYaw = look.targetPitch = 0;
    wake();
  });
  canvas.addEventListener("click", (event) => {
    const point = groundAt(event);
    const box = containerAt(point, event.pointerType === "mouse" ? 0.3 : 1.6);
    if (box) crashOne(box, ...point);
  });

  document.querySelector("#crash-one").addEventListener("click", () => {
    const up = containers.filter(isUp);
    if (!up.length) return say("No containers are ready yet. Wait for a restart.");
    const box = up[Math.floor(Math.random() * up.length)];
    crashOne(box, box.homeX - 0.3, box.homeZ - 0.3);
  });

  document.querySelector("#crash-all").addEventListener("click", () => {
    say("Simulated outage. Watch the containers restart automatically.");
    for (const box of containers) {
      if (box.next) continue;
      crash(box, 0, 1, 0.8 + Math.random() * 0.5);
      if (!still.matches) box.wait = 0.2 + ((box.homeX / bounds.width) + 0.5) * 1.8 + Math.random() * 0.5;
    }
    scheduleAuto();
  });

  /* Automatic rolling updates. Pause when offscreen or in another tab; only
   * start a new version once all replicas from the last rollout are healthy. */
  function autoSay(text) {
    note.setAttribute("aria-live", "off");
    note.textContent = text;
  }

  function stopAutoTimer() {
    clearTimeout(autoTimer);
    autoTimer = 0;
  }

  function scheduleAuto() {
    stopAutoTimer();
    if (!autoEnabled || still.matches || !visible || document.hidden || rolloutActive || gl.isContextLost()) return;
    autoTimer = setTimeout(() => {
      autoTimer = 0;
      if (!autoEnabled || still.matches || !visible || document.hidden || gl.isContextLost()) return;
      if (rolloutActive || containers.some((box) => box.state !== "up" || box.next)) {
        scheduleAuto();
        return;
      }
      rollVersion();
    }, UPDATE_INTERVAL);
  }

  function rollVersion() {
    if (rolloutActive || !autoEnabled || still.matches || !visible || document.hidden) return;
    stopAutoTimer();
    rolloutActive = true;
    touched = true;
    version = (version % VERSIONS) + 1;
    autoSay(`Rolling update to v${version}. Replacing a few containers at a time.`);
    root.dataset.version = version;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--ground-target").trim();
    coloursUntil = performance.now() + 5600;
    for (const box of containers) {
      box.next = version;
      if (!isUp(box)) continue;
      box.state = "leaving";
      box.vy = 0;
      box.wait = ((box.homeX / bounds.width) + 0.5) * 5 + Math.random() * 0.3;
    }
    wake();
  }

  function updateAutoButton() {
    autoButton.hidden = still.matches;
    autoButton.textContent = autoEnabled ? "pause updates" : "resume updates";
  }

  autoButton.addEventListener("click", () => {
    if (still.matches) return;
    autoEnabled = !autoEnabled;
    updateAutoButton();
    say(autoEnabled ? "Automatic rolling updates resumed." : "Automatic updates paused. Any current rollout will finish.");
    scheduleAuto();
  });

  still.addEventListener("change", () => {
    if (still.matches) autoEnabled = false;
    updateAutoButton();
    scheduleAuto();
    wake();
  });

  document.addEventListener("visibilitychange", () => {
    scheduleAuto();
    if (!document.hidden) wake();
  });

  /* ---------- Start ---------- */

  canvas.addEventListener("webglcontextlost", () => {
    stopAutoTimer();
    hero.classList.remove("alive");
    controls.hidden = true;
  });

  window.addEventListener("themechange", () => {
    for (const name of Object.keys(palette)) delete palette[name];
    readColours();
    coloursUntil = Math.max(coloursUntil, performance.now() + 700);
    wake();
  });

  root.dataset.version = version;
  readColours();
  hero.classList.add("alive");
  controls.hidden = false;
  updateAutoButton();
  autoSay(autoEnabled ? "Automatic rolling updates on." : "Tap a container to see it restart.");
  resize();
  if (!still.matches) {
    for (const box of containers) {
      box.state = "waiting";
      box.wait = 0.15 + ((box.homeX / bounds.width) + 0.5) * 1.3 + Math.random() * 0.45;
    }
    updateCount();
  }
  // With no instructions on the page, one container crashing by itself shows what the name can do.
  if (!still.matches) {
    setTimeout(() => {
      if (touched || !visible || document.hidden) return;
      const box = containers[Math.floor(containers.length * 0.42)];
      crash(box, box.homeX - 0.3, box.homeZ - 0.3);
    }, 6500);
  }
  new ResizeObserver(resize).observe(canvas);
  document.fonts.ready.then(resize);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scheduleAuto();
    wake();
  }).observe(canvas);
  scheduleAuto();
  wake();
})();
