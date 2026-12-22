import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function createCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createStarShape(outerR, innerR, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic recursive-backtracker maze with an open 2x2 center goal (micromouse style)
function generateMaze(n, seed) {
  const rand = mulberry32(seed);
  const cells = Array.from({ length: n * n }, () => ({ n: true, e: true, s: true, w: true, visited: false }));
  const at = (c, r) => cells[r * n + c];
  const stack = [[0, n - 1]];
  at(0, n - 1).visited = true;
  while (stack.length) {
    const [c, r] = stack[stack.length - 1];
    const options = [];
    if (r > 0 && !at(c, r - 1).visited) options.push([c, r - 1, 'n', 's']);
    if (r < n - 1 && !at(c, r + 1).visited) options.push([c, r + 1, 's', 'n']);
    if (c > 0 && !at(c - 1, r).visited) options.push([c - 1, r, 'w', 'e']);
    if (c < n - 1 && !at(c + 1, r).visited) options.push([c + 1, r, 'e', 'w']);
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nc, nr, dir, opp] = options[Math.floor(rand() * options.length)];
    at(c, r)[dir] = false;
    at(nc, nr)[opp] = false;
    at(nc, nr).visited = true;
    stack.push([nc, nr]);
  }
  const m = n / 2;
  at(m - 1, m - 1).e = at(m, m - 1).w = false;
  at(m - 1, m).e = at(m, m).w = false;
  at(m - 1, m - 1).s = at(m - 1, m).n = false;
  at(m, m - 1).s = at(m, m).n = false;
  return cells;
}

function solveMaze(cells, n, start) {
  const m = n / 2;
  const isGoal = (c, r) => (c === m - 1 || c === m) && (r === m - 1 || r === m);
  const key = (c, r) => r * n + c;
  const prev = new Map([[key(...start), null]]);
  const queue = [start];
  let end = null;
  while (queue.length) {
    const [c, r] = queue.shift();
    if (isGoal(c, r)) {
      end = [c, r];
      break;
    }
    const cell = cells[key(c, r)];
    const moves = [];
    if (!cell.n) moves.push([c, r - 1]);
    if (!cell.s) moves.push([c, r + 1]);
    if (!cell.w) moves.push([c - 1, r]);
    if (!cell.e) moves.push([c + 1, r]);
    moves.forEach(([nc, nr]) => {
      const k = key(nc, nr);
      if (!prev.has(k)) {
        prev.set(k, [c, r]);
        queue.push([nc, nr]);
      }
    });
  }
  const path = [];
  for (let p = end; p; p = prev.get(key(...p))) path.unshift(p);
  return path;
}

function makeTextBadgeSprite(text, bg = '#0b1f4b', fg = '#ffffff') {
  const tex = createCanvasTexture(256, 84, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(6, 10, w - 12, h - 20, 20);
    ctx.fill();
    ctx.strokeStyle = '#00d2ff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = 'bold 34px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);
  });
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.92, 0.3, 1);
  return sprite;
}

function makeHotspotMarker(label, colorHex) {
  const tex = createCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 52, 0, Math.PI * 2);
    ctx.fillStyle = colorHex;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 48px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 2);
  });
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.36, 0.36, 1);
  sprite.renderOrder = 15;
  return sprite;
}

export function initBoothScene({ container, tooltipEl, fallbackEl, presets, onSelectPreset }) {
  // Check WebGL availability
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    if (fallbackEl) fallbackEl.style.display = 'block';
    return null;
  }

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 480;
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dceeff');
  scene.fog = new THREE.Fog('#dceeff', 18, 42);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
  camera.position.set(...presets.overview.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enableZoom = false; // Prevent hijacking page scroll; zoom via +/- buttons
  controls.enablePan = true;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minPolarAngle = 0.12;
  controls.minDistance = 2.6;
  controls.maxDistance = 15.5;
  controls.target.set(...presets.overview.target);
  controls.update();

  // Daylight Stadium Lighting
  const hemiLight = new THREE.HemisphereLight('#f0f9ff', '#4d7c4f', 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff8eb', 2.0);
  sunLight.position.set(7.5, 11.5, 6.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 28;
  sunLight.shadow.camera.left = -7.5;
  sunLight.shadow.camera.right = 7.5;
  sunLight.shadow.camera.top = 7.5;
  sunLight.shadow.camera.bottom = -7.5;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#bae6fd', 0.55);
  fillLight.position.set(-6, 5, -4);
  scene.add(fillLight);

  // =========================================================
  // 1. STADIUM ARTIFICIAL TURF & CONTEXT TENTS
  // =========================================================
  const grassTex = createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4f9a58';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(0, i * (h / 8), w, h / 8);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, w - 24, h - 24);
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(8, 8);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 54),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Subtle neighboring festival tents (for realistic stadium scale)
  const ghostTentMat = new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.85, transparent: true, opacity: 0.72 });
  [-7.2, 7.2].forEach((tx) => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.5, 2.8), ghostTentMat);
    box.position.y = 1.25;
    const top = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.0, 4), ghostTentMat);
    top.position.y = 3.0;
    top.rotation.y = Math.PI / 4;
    g.add(box, top);
    g.position.set(tx, 0, -0.4);
    scene.add(g);
  });

  // =========================================================
  // 2. BOOTH STRUCTURE (5.0m W x 3.0m D x 3.6m H)
  // =========================================================
  const boothGroup = new THREE.Group();
  scene.add(boothGroup);

  // Navy Floor Carpet (5.0m x 3.0m)
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(5.04, 0.03, 3.04),
    new THREE.MeshStandardMaterial({ color: '#0f2557', roughness: 0.9 })
  );
  carpet.position.set(0, 0.015, 0);
  carpet.receiveShadow = true;
  boothGroup.add(carpet);

  // Cyan Trim Border around floor
  const floorTrim = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.015, 3.1),
    new THREE.MeshStandardMaterial({ color: '#00d2ff', roughness: 0.5 })
  );
  floorTrim.position.set(0, 0.008, 0);
  boothGroup.add(floorTrim);

  // White Aluminum Frame Posts (4 corners + mid-back)
  const poleMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', metalness: 0.35, roughness: 0.35 });
  const polePositions = [
    [-2.46, 1.46],
    [2.46, 1.46],
    [-2.46, -1.46],
    [2.46, -1.46]
  ];
  polePositions.forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.78, 12), poleMat);
    pole.position.set(px, 1.39, pz);
    pole.castShadow = true;
    boothGroup.add(pole);
  });

  // Top horizontal frame bars at y = 2.76
  const barFront = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.07, 0.07), poleMat);
  barFront.position.set(0, 2.76, 1.46);
  const barBack = barFront.clone();
  barBack.position.set(0, 2.76, -1.46);
  const barLeft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 3.0), poleMat);
  barLeft.position.set(-2.46, 2.76, 0);
  const barRight = barLeft.clone();
  barRight.position.set(2.46, 2.76, 0);
  boothGroup.add(barFront, barBack, barLeft, barRight);

  // Pitched Canopy Roof (toggleable cutaway!)
  const roofGroup = new THREE.Group();
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.65,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94
  });
  const roofLeftSlope = new THREE.Mesh(new THREE.BoxGeometry(5.12, 0.05, 1.72), roofMat);
  roofLeftSlope.position.set(0, 3.16, -0.78);
  roofLeftSlope.rotation.x = -0.46;
  roofLeftSlope.castShadow = true;
  const roofRightSlope = new THREE.Mesh(new THREE.BoxGeometry(5.12, 0.05, 1.72), roofMat);
  roofRightSlope.position.set(0, 3.16, 0.78);
  roofRightSlope.rotation.x = 0.46;
  roofRightSlope.castShadow = true;
  roofGroup.add(roofLeftSlope, roofRightSlope);
  roofGroup.visible = false;

  // Side privacy half-curtains (left & right back half)
  const sidePanelMat = new THREE.MeshStandardMaterial({ color: '#0b1f4b', roughness: 0.85, side: THREE.DoubleSide });
  const sideLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.72, 1.55), sidePanelMat);
  sideLeft.position.set(-2.46, 1.38, -0.72);
  const sideRight = sideLeft.clone();
  sideRight.position.set(2.46, 1.38, -0.72);
  boothGroup.add(sideLeft, sideRight);

  // =========================================================
  // 3. 3D CNC FOAMEX ARCH CROWN (y = 2.72 to 3.62, width = 5.16m)
  // =========================================================
  const archGroup = new THREE.Group();
  const archTex = createCanvasTexture(1024, 220, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#071433');
    grad.addColorStop(0.5, '#14357a');
    grad.addColorStop(1, '#071433');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle tech circuit lines
    ctx.strokeStyle = 'rgba(0,210,255,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, 120);
    ctx.lineTo(150, 120);
    ctx.lineTo(185, 75);
    ctx.moveTo(w - 30, 120);
    ctx.lineTo(w - 150, 120);
    ctx.lineTo(w - 185, 75);
    ctx.stroke();

    // Circuit nodes
    ctx.fillStyle = '#00d2ff';
    [
      [185, 75],
      [w - 185, 75],
      [75, 120],
      [w - 75, 120]
    ].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    // Border glow
    ctx.strokeStyle = '#00d2ff';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    // Main title
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 58px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UET S-TECH STATION', w / 2, 108);

    // Subtitle
    ctx.fillStyle = '#ffc82c';
    ctx.font = '700 30px "Be Vietnam Pro", sans-serif';
    ctx.fillText('5SS × RC × uetX  •  5 CÁNH SAO CÔNG NGHỆ', w / 2, 168);
  });

  const archSlab = new THREE.Mesh(
    new THREE.BoxGeometry(5.16, 0.86, 0.14),
    [
      new THREE.MeshStandardMaterial({ color: '#00d2ff' }),
      new THREE.MeshStandardMaterial({ color: '#00d2ff' }),
      new THREE.MeshStandardMaterial({ color: '#0b1f4b' }),
      new THREE.MeshStandardMaterial({ color: '#0b1f4b' }),
      new THREE.MeshStandardMaterial({ map: archTex, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: '#0b1f4b' })
    ]
  );
  archSlab.position.set(0, 3.16, 1.52);
  archSlab.castShadow = true;
  archGroup.add(archSlab);

  // 3D Extruded Golden 5-Point Star on top center
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.32, 0.135, 5), {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2
  });
  const starMesh = new THREE.Mesh(
    starGeo,
    new THREE.MeshStandardMaterial({ color: '#ffc82c', metalness: 0.45, roughness: 0.28, emissive: '#92400e', emissiveIntensity: 0.25 })
  );
  starMesh.position.set(0, 3.68, 1.55);
  starMesh.castShadow = true;
  archGroup.add(starMesh);

  // Stylized White Dove Wings flanking the star (77th Student Day motif)
  const wingMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, emissive: '#38bdf8', emissiveIntensity: 0.15 });
  [-1, 1].forEach((dir) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.05), wingMat);
    wing.position.set(dir * 0.46, 3.65, 1.56);
    wing.rotation.z = dir * 0.24;
    archGroup.add(wing);
  });
  boothGroup.add(archGroup);

  // =========================================================
  // 4. CENTER BACKDROP: CIRCUIT TREE (STATION 4 - ECO-TECH)
  // =========================================================
  const backdropTex = createCanvasTexture(1024, 640, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#091a42');
    grad.addColorStop(1, '#102b66');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle starfield dots
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc((i * 137) % w, (i * 89) % (h * 0.75), (i % 3) + 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Circuit traces radiating from a central 5-point star (tree now stands outside the booth)
    ctx.strokeStyle = 'rgba(56,189,248,0.55)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    [
      [w / 2 - 120, 300, 180, 300, 140, 240],
      [w / 2 + 120, 300, w - 180, 300, w - 140, 240],
      [w / 2 - 100, 380, 220, 460, 140, 460],
      [w / 2 + 100, 380, w - 220, 460, w - 140, 460]
    ].forEach(([x1, y1, x2, y2, x3, y3]) => {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
    });
    ctx.stroke();
    ctx.fillStyle = '#00d2ff';
    [[140, 240], [w - 140, 240], [140, 460], [w - 140, 460]].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#ffc82c';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 120 : 50;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = w / 2 + Math.cos(a) * r;
      const y = 330 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Header & Footer text
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRẠM VŨ TRỤ 5 TỐT • UET S-TECH STATION', w / 2, 62);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 22px "Be Vietnam Pro", sans-serif';
    ctx.fillText('ĐẠO ĐỨC  •  HỌC TẬP  •  THỂ LỰC  •  TÌNH NGUYỆN  •  HỘI NHẬP', w / 2, h - 24);
  });

  const backdropMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.88, 2.7, 0.08),
    new THREE.MeshStandardMaterial({ map: backdropTex, roughness: 0.7 })
  );
  backdropMesh.position.set(0, 1.38, -1.42);
  backdropMesh.receiveShadow = true;
  boothGroup.add(backdropMesh);

  // Helper to build neat draped festival tables
  function makeDrapedTable(w, h, d, clothColor = '#17367a') {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.85 })
    );
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.03, 0.03, d + 0.03),
      new THREE.MeshStandardMaterial({ color: '#1e40af', roughness: 0.65 })
    );
    top.position.y = h + 0.015;
    top.receiveShadow = true;
    g.add(body, top);
    return g;
  }

  // =========================================================
  // 5. STATION 1 (LEFT, uetX): MICROMOUSE MAZE + DRONE
  // =========================================================
  // Compact back-corner table (drone + tuning laptop) to free the floor for the maze
  const st1Table = makeDrapedTable(0.85, 0.76, 0.55, '#17367a');
  st1Table.position.set(-1.85, 0.03, -1.05);
  boothGroup.add(st1Table);

  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(-1.62, 0.81, -1.02);
  laptopGroup.rotation.y = 0.35;
  const laptopBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.015, 0.22),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5, roughness: 0.35 })
  );
  const laptopScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.2, 0.012),
    new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#0284c7', emissiveIntensity: 0.35 })
  );
  laptopScreen.position.set(0, 0.1, -0.11);
  laptopScreen.rotation.x = -0.25;
  laptopGroup.add(laptopBase, laptopScreen);
  boothGroup.add(laptopGroup);

  // Floor-level Micromouse maze (standard 18cm cells, 8x8 = 1.44m)
  const MAZE_N = 8;
  const CELL = 0.18;
  const HALF = (MAZE_N * CELL) / 2;
  const mazeCells = generateMaze(MAZE_N, 9012027);
  const mazeGroup = new THREE.Group();
  mazeGroup.position.set(-1.68, 0.03, 0.56);

  const mazeBase = new THREE.Mesh(
    new THREE.BoxGeometry(MAZE_N * CELL + 0.06, 0.02, MAZE_N * CELL + 0.06),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 })
  );
  mazeBase.position.y = 0.01;
  mazeBase.receiveShadow = true;
  mazeGroup.add(mazeBase);

  const WALL_H = 0.05;
  const WALL_T = 0.012;
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });
  const hWallGeo = new THREE.BoxGeometry(CELL, WALL_H, WALL_T);
  const vWallGeo = new THREE.BoxGeometry(WALL_T, WALL_H, CELL);
  const postGeo = new THREE.BoxGeometry(WALL_T * 1.6, WALL_H + 0.004, WALL_T * 1.6);
  const wallY = 0.02 + WALL_H / 2;

  function addWall(geo, x, z) {
    const m = new THREE.Mesh(geo, wallMat);
    m.position.set(x, wallY, z);
    m.castShadow = true;
    mazeGroup.add(m);
  }

  for (let r = 0; r < MAZE_N; r++) {
    for (let c = 0; c < MAZE_N; c++) {
      const cell = mazeCells[r * MAZE_N + c];
      const cx = -HALF + CELL * (c + 0.5);
      const cz = -HALF + CELL * (r + 0.5);
      if (cell.n) addWall(hWallGeo, cx, cz - CELL / 2);
      if (cell.w) addWall(vWallGeo, cx - CELL / 2, cz);
      if (r === MAZE_N - 1 && cell.s) addWall(hWallGeo, cx, cz + CELL / 2);
      if (c === MAZE_N - 1 && cell.e) addWall(vWallGeo, cx + CELL / 2, cz);
    }
  }
  for (let r = 0; r <= MAZE_N; r++) {
    for (let c = 0; c <= MAZE_N; c++) {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(-HALF + c * CELL, wallY, -HALF + r * CELL);
      mazeGroup.add(p);
    }
  }

  // Goal square marker in the 2x2 center
  const goalPad = new THREE.Mesh(
    new THREE.BoxGeometry(CELL * 2 - 0.03, 0.004, CELL * 2 - 0.03),
    new THREE.MeshStandardMaterial({ color: '#ffc82c', emissive: '#f59e0b', emissiveIntensity: 0.35 })
  );
  goalPad.position.set(0, 0.022, 0);
  mazeGroup.add(goalPad);

  // Animated Micromouse robot following the solved path
  const mouseBot = new THREE.Group();
  const mouseBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.03, 0.1),
    new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.35 })
  );
  const mouseNose = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.02, 0.02),
    new THREE.MeshStandardMaterial({ color: '#00d2ff', emissive: '#0284c7', emissiveIntensity: 0.6 })
  );
  mouseNose.position.set(0, 0.008, -0.055);
  mouseBot.add(mouseBody, mouseNose);
  mazeGroup.add(mouseBot);
  boothGroup.add(mazeGroup);

  const mousePath = solveMaze(mazeCells, MAZE_N, [0, MAZE_N - 1]).map(
    ([c, r]) => new THREE.Vector3(-HALF + CELL * (c + 0.5), 0.037, -HALF + CELL * (r + 0.5))
  );
  mouseBot.position.copy(mousePath[0]);

  // Quadcopter Drone on display stand (uetX)
  const droneGroup = new THREE.Group();
  droneGroup.position.set(-2.02, 1.08, -1.08);
  const droneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.06, 0.16),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.5, roughness: 0.3 })
  );
  droneGroup.add(droneBody);
  const droneProps = [];
  [
    [-0.18, -0.18],
    [0.18, -0.18],
    [-0.18, 0.18],
    [0.18, 0.18]
  ].forEach(([dx, dz]) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.025), new THREE.MeshStandardMaterial({ color: '#00d2ff' }));
    arm.position.set(dx * 0.55, 0, dz * 0.55);
    arm.rotation.y = dx * dz > 0 ? -Math.PI / 4 : Math.PI / 4;
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.008, 0.02), new THREE.MeshStandardMaterial({ color: '#facc15' }));
    prop.position.set(dx, 0.035, dz);
    droneProps.push(prop);
    droneGroup.add(arm, prop);
  });
  boothGroup.add(droneGroup);

  // =========================================================
  // 6. STATION 4 (CENTER-BACK, uetX + 5SS): IoT SPROUT DOME + ROVER
  // =========================================================
  const st4Table = makeDrapedTable(1.65, 0.76, 0.68, '#134e4a');
  st4Table.position.set(0, 0.03, -0.92);
  boothGroup.add(st4Table);

  // Transparent Acrylic Seedling Incubator Dome with Real Green Sprouts
  const domeGroup = new THREE.Group();
  domeGroup.position.set(0.08, 0.81, -0.9);
  const domeBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.28, 0.09, 24),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 })
  );
  domeBase.position.y = 0.045;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.03, 20),
    new THREE.MeshStandardMaterial({ color: '#3f2e21', roughness: 0.95 })
  );
  soil.position.y = 0.095;
  domeGroup.add(domeBase, soil);

  // Procedural lush green sprouts inside dome
  const sproutMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.65 });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 * 2.4;
    const rad = 0.04 + (i / 24) * 0.16;
    const stem = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 5), sproutMat);
    stem.position.set(Math.cos(angle) * rad, 0.145, Math.sin(angle) * rad);
    domeGroup.add(stem);
  }

  const glassDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: '#ecfeff',
      transparent: true,
      opacity: 0.36,
      roughness: 0.1,
      metalness: 0.05
    })
  );
  glassDome.position.y = 0.09;
  domeGroup.add(glassDome);

  // Mini OLED Display ("24C | 78%")
  const oledTex = createCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('24C|78%', w / 2, h / 2);
  });
  const oledMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.02),
    new THREE.MeshStandardMaterial({ map: oledTex, emissive: '#0284c7', emissiveIntensity: 0.3 })
  );
  oledMesh.position.set(0.02, 0.06, 0.29);
  oledMesh.rotation.x = -0.35;
  domeGroup.add(oledMesh);
  boothGroup.add(domeGroup);

  // Small 4-wheel educational Rover next to dome
  const roverGroup = new THREE.Group();
  roverGroup.position.set(-0.48, 0.85, -0.88);
  const roverBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.08, 0.18),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45 })
  );
  roverGroup.add(roverBody);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 });
  [
    [-0.1, 0.1],
    [0.1, 0.1],
    [-0.1, -0.1],
    [0.1, -0.1]
  ].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 14), wheelMat);
    wh.rotation.x = Math.PI / 2;
    wh.position.set(wx, -0.02, wz);
    roverGroup.add(wh);
  });
  boothGroup.add(roverGroup);

  // Basket of Eco Kraft Seed Packets
  const seedBasket = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.09, 0.18),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.9 })
  );
  seedBasket.position.set(0.54, 0.85, -0.88);
  boothGroup.add(seedBasket);

  // Freestanding 3D "Cây Công Nghệ 5 Tốt" placed OUTSIDE the booth (right side)
  const techTree = new THREE.Group();
  techTree.position.set(3.55, 0, 0.45);
  techTree.rotation.y = -0.55;

  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.28, 0.38, 24),
    new THREE.MeshStandardMaterial({ color: '#0b1f4b', roughness: 0.6 })
  );
  planter.position.y = 0.19;
  planter.castShadow = true;
  const planterRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.02, 8, 32),
    new THREE.MeshStandardMaterial({ color: '#00d2ff', roughness: 0.4 })
  );
  planterRim.rotation.x = Math.PI / 2;
  planterRim.position.y = 0.38;
  techTree.add(planter, planterRim);

  const circuitMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.4, metalness: 0.4, roughness: 0.35 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 1.55, 10), circuitMat);
  trunk.position.y = 0.38 + 0.775;
  trunk.castShadow = true;
  techTree.add(trunk);

  const branchSpecs = [
    [1.05, 0, 0.9], [1.05, Math.PI, 0.9],
    [1.35, Math.PI / 2, 0.8], [1.35, -Math.PI / 2, 0.8],
    [1.6, Math.PI / 4, 0.7], [1.6, (5 * Math.PI) / 4, 0.7],
    [1.75, (3 * Math.PI) / 4, 0.6], [1.75, -Math.PI / 4, 0.6]
  ];
  branchSpecs.forEach(([by, yaw, tilt]) => {
    const len = 0.5;
    const pivot = new THREE.Group();
    pivot.position.y = by;
    pivot.rotation.y = yaw;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, len, 6), circuitMat);
    branch.position.set(Math.sin(tilt) * (len / 2), Math.cos(tilt) * (len / 2), 0);
    branch.rotation.z = -tilt;
    branch.castShadow = true;
    pivot.add(branch);
    techTree.add(pivot);
  });

  const leafColors = ['#4ade80', '#86efac', '#facc15', '#22c55e', '#fde047'];
  const leafGeo = new THREE.SphereGeometry(0.06, 8, 6);
  const leafMats = leafColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
  const leafRand = mulberry32(512);
  for (let i = 0; i < 70; i++) {
    const theta = leafRand() * Math.PI * 2;
    const phi = Math.acos(1 - leafRand() * 1.6);
    const rad = 0.35 + leafRand() * 0.3;
    const leaf = new THREE.Mesh(leafGeo, leafMats[i % leafMats.length]);
    leaf.position.set(
      Math.sin(phi) * Math.cos(theta) * rad,
      1.85 + Math.cos(phi) * rad * 0.75,
      Math.sin(phi) * Math.sin(theta) * rad
    );
    leaf.scale.set(1, 0.45, 0.7);
    leaf.rotation.set(leafRand() * Math.PI, leafRand() * Math.PI, 0);
    leaf.castShadow = true;
    techTree.add(leaf);
  }

  const treeStar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createStarShape(0.14, 0.06, 5), { depth: 0.04, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: '#ffc82c', metalness: 0.45, roughness: 0.28, emissive: '#92400e', emissiveIntensity: 0.3 })
  );
  treeStar.position.set(0, 2.55, -0.02);
  techTree.add(treeStar);

  const treeSignTex = createCanvasTexture(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0b1f4b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CÂY CÔNG NGHỆ 5 TỐT', w / 2, 68);
    ctx.fillStyle = '#86efac';
    ctx.font = '700 26px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Dán lá cam kết • Mầm Xanh Số 9/1', w / 2, 118);
  });
  const treeSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.2, 0.02),
    new THREE.MeshStandardMaterial({ map: treeSignTex, roughness: 0.45 })
  );
  treeSign.position.set(0, 0.2, 0.33);
  techTree.add(treeSign);
  boothGroup.add(techTree);

  // =========================================================
  // 7. STATION 2 (RIGHT-BACK, RC): WIRE BUZZ + RUBIK + ROBOTIC ARM
  // =========================================================
  const st23Table = makeDrapedTable(0.85, 0.76, 1.85, '#17367a');
  st23Table.position.set(1.85, 0.03, 0.12);
  boothGroup.add(st23Table);

  // Steady-hand Wire Buzz Game + Glowing Red LED
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.85, 0.82, -0.72),
    new THREE.Vector3(1.78, 1.15, -0.58),
    new THREE.Vector3(1.94, 1.0, -0.42),
    new THREE.Vector3(1.82, 1.18, -0.28),
    new THREE.Vector3(1.85, 0.82, -0.14)
  ]);
  const wireMesh = new THREE.Mesh(
    new THREE.TubeGeometry(wireCurve, 28, 0.012, 8, false),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.7, roughness: 0.25 })
  );
  boothGroup.add(wireMesh);

  const buzzLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.9 })
  );
  buzzLed.position.set(1.62, 0.86, -0.42);
  boothGroup.add(buzzLed);

  // Articulated 3D-printed Robotic Arm (gently animated)
  const armBaseGroup = new THREE.Group();
  armBaseGroup.position.set(1.88, 0.81, -0.02);
  const armPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 })
  );
  armPedestal.position.y = 0.04;
  armBaseGroup.add(armPedestal);

  const armJoint1 = new THREE.Group();
  armJoint1.position.y = 0.08;
  const link1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.28, 0.055),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 })
  );
  link1.position.y = 0.14;
  armJoint1.add(link1);

  const armJoint2 = new THREE.Group();
  armJoint2.position.y = 0.28;
  const link2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.24, 0.045),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 })
  );
  link2.position.set(0, 0.1, 0.05);
  link2.rotation.x = 0.65;
  const claw = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.03, 0.07),
    new THREE.MeshStandardMaterial({ color: '#00d2ff', metalness: 0.4 })
  );
  claw.position.set(0, 0.19, 0.14);
  armJoint2.add(link2, claw);
  armJoint1.add(armJoint2);
  armBaseGroup.add(armJoint1);
  boothGroup.add(armBaseGroup);

  // =========================================================
  // 8. STATION 3 (RIGHT-FRONT, 5SS): 8-LANGUAGE SPIN WHEEL + CODE BOARD
  // =========================================================
  const wheelTex = createCanvasTexture(512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = 240;
    const slices = [
      { label: 'EN', color: '#1d4ed8' },
      { label: 'JP', color: '#ef4444' },
      { label: 'KR', color: '#0ea5e9' },
      { label: 'CN', color: '#dc2626' },
      { label: 'FR', color: '#2563eb' },
      { label: 'DE', color: '#eab308' },
      { label: 'ES', color: '#f97316' },
      { label: 'RU', color: '#6366f1' }
    ];
    slices.forEach((s, i) => {
      const a0 = (i / slices.length) * Math.PI * 2;
      const a1 = ((i + 1) / slices.length) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((a0 + a1) / 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 38px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label, r * 0.65, 0);
      ctx.restore();
    });
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#0b1f4b';
    ctx.fill();
    ctx.strokeStyle = '#ffc82c';
    ctx.lineWidth = 6;
    ctx.stroke();
  });

  const spinWheelStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.22, 0.14),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 })
  );
  spinWheelStand.position.set(1.75, 0.91, 0.62);
  boothGroup.add(spinWheelStand);

  const spinWheelMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.035, 32),
    [
      new THREE.MeshStandardMaterial({ color: '#facc15' }),
      new THREE.MeshStandardMaterial({ map: wheelTex }),
      new THREE.MeshStandardMaterial({ map: wheelTex })
    ]
  );
  spinWheelMesh.rotation.z = Math.PI / 2;
  spinWheelMesh.rotation.y = Math.PI / 2;
  spinWheelMesh.position.set(1.75, 1.12, 0.62);
  spinWheelMesh.castShadow = true;
  boothGroup.add(spinWheelMesh);

  // Upright "Hello, World! x Code" Board
  const codeBoardTex = createCanvasTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0b1f4b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#0b1f4b';
    ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HELLO, WORLD!', w / 2, 60);
    ctx.font = '700 20px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#0284c7';
    ctx.fillText('Bonjour • こんにちは', w / 2, 118);
    ctx.fillStyle = '#16a34a';
    ctx.fillText('Never Give Up', w / 2, 178);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 18px monospace';
    ctx.fillText('print("Hello 9/1")', w / 2, 240);
  });
  const codeBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.42, 0.34),
    new THREE.MeshStandardMaterial({ map: codeBoardTex, roughness: 0.4 })
  );
  codeBoard.position.set(2.08, 1.02, 0.85);
  codeBoard.rotation.y = -0.35;
  boothGroup.add(codeBoard);

  // =========================================================
  // 9. STATION 5 & OUTSIDE FRONT MAGNETS (SPIDER ROBOT, STANDEES)
  // =========================================================
  // Compact Exit / Mystery Prize Desk inside front-center-right
  const exitDesk = makeDrapedTable(0.95, 0.74, 0.48, '#0b1f4b');
  exitDesk.position.set(0.35, 0.03, 1.05);
  boothGroup.add(exitDesk);

  const prizeBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.24, 0.28),
    new THREE.MeshStandardMaterial({ color: '#ffc82c', roughness: 0.35 })
  );
  prizeBox.position.set(0.35, 0.9, 1.05);
  prizeBox.castShadow = true;
  boothGroup.add(prizeBox);

  // Front Floor Racing Mat (extends outside in front of booth!)
  const matTex = createCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#00d2ff';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.setLineDash([20, 14]);
    ctx.strokeStyle = '#ffc82c';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.setLineDash([]);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROBOT ZONE • UET', w / 2, h / 2 + 12);
  });
  const frontMat = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.02, 1.3),
    new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.8 })
  );
  frontMat.position.set(-0.35, 0.01, 2.35);
  frontMat.receiveShadow = true;
  boothGroup.add(frontMat);

  // Animated 4-legged Quadruped Spider Robot on Front Mat
  const spiderGroup = new THREE.Group();
  spiderGroup.position.set(-0.55, 0.14, 2.3);
  const spiderBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.15, 0.07, 8),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35, metalness: 0.25 })
  );
  spiderBody.castShadow = true;
  spiderGroup.add(spiderBody);
  const spiderLegs = [];
  [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1]
  ].forEach(([sx, sz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sx * 0.12, 0, sz * 0.12);
    const femur = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.025, 0.025),
      new THREE.MeshStandardMaterial({ color: '#111827' })
    );
    femur.position.set(sx * 0.08, -0.02, 0);
    femur.rotation.z = -sx * 0.35;
    const tibia = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.13, 0.025),
      new THREE.MeshStandardMaterial({ color: '#00d2ff' })
    );
    tibia.position.set(sx * 0.15, -0.08, 0);
    legPivot.add(femur, tibia);
    spiderLegs.push({ pivot: legPivot, phase: sx * sz > 0 ? 0 : Math.PI });
    spiderGroup.add(legPivot);
  });
  boothGroup.add(spiderGroup);

  // Left Outside: Astronaut Student Standee (1.7m tall)
  const astroTex = createCanvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(12, 12, w - 24, h - 24, 30);
    ctx.fill();
    ctx.strokeStyle = '#0b1f4b';
    ctx.lineWidth = 10;
    ctx.stroke();

    // Cute astronaut illustration
    ctx.fillStyle = '#0b1f4b';
    ctx.beginPath();
    ctx.arc(w / 2, 130, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(w / 2, 132, 46, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(68, 200, 120, 155, 28);
    ctx.fill();
    // Gold Star badge
    ctx.fillStyle = '#ffc82c';
    ctx.beginPath();
    ctx.arc(w / 2, 265, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1f4b';
    ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('5 TỐT', w / 2, 274);
    ctx.fillText('CHECK-IN UET', w / 2, 425);
    ctx.fillStyle = '#0284c7';
    ctx.font = '700 20px "Be Vietnam Pro", sans-serif';
    ctx.fillText('77 NĂM 09/01', w / 2, 462);
  });
  const astroStandee = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.7, 0.05),
    new THREE.MeshStandardMaterial({ map: astroTex, roughness: 0.45 })
  );
  astroStandee.position.set(-2.98, 0.85, 1.48);
  astroStandee.rotation.y = 0.28;
  astroStandee.castShadow = true;
  boothGroup.add(astroStandee);

  // Left Outside: Gift table (lollipops, keychains, UET shirts)
  const giftTable = new THREE.Group();
  giftTable.position.set(-3.55, 0, -0.2);
  giftTable.rotation.y = Math.PI / 2;
  const giftTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.05, 0.7),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 })
  );
  giftTop.position.y = 0.78;
  giftTop.castShadow = true;
  giftTable.add(giftTop);
  const giftCloth = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 0.5, 0.04),
    new THREE.MeshStandardMaterial({ color: '#0b1f4b', roughness: 0.85 })
  );
  giftCloth.position.set(0, 0.52, 0.34);
  giftTable.add(giftCloth);
  const giftLegMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.4, roughness: 0.4 });
  [[-0.74, -0.3], [0.74, -0.3], [-0.74, 0.3], [0.74, 0.3]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), giftLegMat);
    leg.position.set(lx, 0.39, lz);
    giftTable.add(leg);
  });

  // Lollipops in a holder (left)
  const holder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.08, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.5 })
  );
  holder.position.set(-0.55, 0.855, 0);
  giftTable.add(holder);
  const popColors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#a855f7'];
  popColors.forEach((c, i) => {
    const ang = (i / popColors.length) * Math.PI * 2;
    const tilt = 0.28;
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.26, 6),
      new THREE.MeshStandardMaterial({ color: '#f8fafc' })
    );
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 14, 12),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 })
    );
    const pop = new THREE.Group();
    stick.position.y = 0.13;
    head.position.y = 0.28;
    pop.add(stick, head);
    pop.position.set(-0.55, 0.9, 0);
    pop.rotation.set(Math.sin(ang) * tilt, 0, Math.cos(ang) * tilt);
    giftTable.add(pop);
  });

  // Keychains (middle)
  const keyColors = ['#ffc82c', '#00d2ff', '#ef4444', '#ffffff'];
  keyColors.forEach((c, i) => {
    const tag = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.008, 0.1),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })
    );
    tag.position.set(-0.12 + (i % 2) * 0.14, 0.808, -0.12 + Math.floor(i / 2) * 0.2);
    tag.rotation.y = i * 0.5;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.02, 0.004, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(tag.position.x, 0.81, tag.position.z - 0.06);
    giftTable.add(tag, ring);
  });

  // UET shirts folded in stacks (right)
  const shirtColors = ['#0b1f4b', '#ffffff', '#0284c7'];
  shirtColors.forEach((c, i) => {
    for (let s = 0; s < 3; s += 1) {
      const shirt = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.04, 0.34),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })
      );
      shirt.position.set(0.32 + i * 0.34 - 0.2, 0.825 + s * 0.042, 0.02);
      shirt.rotation.y = (s - 1) * 0.06;
      shirt.castShadow = true;
      giftTable.add(shirt);
    }
  });
  const giftSignTex = createCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0b1f4b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffc82c';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#ffc82c';
    ctx.font = '800 44px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BÀN QUÀ TẶNG', w / 2, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 26px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Kẹo mút • Móc khóa • Áo UET', w / 2, 100);
  });
  const giftSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.3, 0.03),
    new THREE.MeshStandardMaterial({ map: giftSignTex, roughness: 0.5 })
  );
  giftSign.position.set(0, 1.18, -0.3);
  giftTable.add(giftSign);
  [-0.55, 0.55].forEach((sx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8), giftLegMat);
    post.position.set(sx, 0.98, -0.3);
    giftTable.add(post);
  });
  boothGroup.add(giftTable);

  // Right Outside: A1 QR Vote Standee
  const qrTex = createCanvasTexture(256, 420, (ctx, w, h) => {
    ctx.fillStyle = '#0b1f4b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffc82c';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#ffc82c';
    ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QUÉT QR VOTE', w / 2, 55);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(38, 82, 180, 180);
    ctx.fillStyle = '#0b1f4b';
    // Stylized QR blocks
    const blocks = [
      [50, 94, 42, 42], [164, 94, 42, 42], [50, 208, 42, 42],
      [110, 110, 20, 20], [110, 146, 36, 36], [164, 160, 28, 28],
      [112, 208, 26, 26], [156, 212, 40, 32]
    ];
    blocks.forEach(([x, y, bw, bh]) => ctx.fillRect(x, y, bw, bh));

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
    ctx.fillText('GIAN TRẠI UET', w / 2, 315);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px "Be Vietnam Pro", sans-serif';
    ctx.fillText('CHƠI 60s • NHẬN QUÀ', w / 2, 355);
  });
  const qrStandee = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.5, 0.05),
    new THREE.MeshStandardMaterial({ map: qrTex, roughness: 0.4 })
  );
  qrStandee.position.set(2.96, 0.78, 1.52);
  qrStandee.rotation.y = -0.26;
  qrStandee.castShadow = true;
  boothGroup.add(qrStandee);

  // =========================================================
  // 10. ANIMATED 90s VISITOR FLOW RIBBON (TOGGLEABLE)
  // =========================================================
  const flowGroup = new THREE.Group();
  const flowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.3, 0.14, 3.05),
    new THREE.Vector3(-0.7, 0.14, 2.2),
    new THREE.Vector3(-0.72, 0.14, 0.6),
    new THREE.Vector3(-0.55, 0.14, -0.3),
    new THREE.Vector3(0.6, 0.14, -0.25),
    new THREE.Vector3(1.15, 0.14, 0.45),
    new THREE.Vector3(0.75, 0.14, 1.6),
    new THREE.Vector3(1.85, 0.14, 2.35)
  ]);
  const flowRibbon = new THREE.Mesh(
    new THREE.TubeGeometry(flowCurve, 64, 0.035, 8, false),
    new THREE.MeshStandardMaterial({ color: '#00d2ff', emissive: '#0284c7', emissiveIntensity: 0.6, transparent: true, opacity: 0.85 })
  );
  flowGroup.add(flowRibbon);

  const flowDots = [];
  for (let i = 0; i < 8; i++) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#ffc82c', emissive: '#f59e0b', emissiveIntensity: 0.8 })
    );
    flowGroup.add(dot);
    flowDots.push({ mesh: dot, offset: i / 8 });
  }
  scene.add(flowGroup);

  // =========================================================
  // 11. 3D ARCHITECTURAL DIMENSION LINES (5.0m x 3.0m x 3.6m)
  // =========================================================
  const dimsGroup = new THREE.Group();
  const dimLineMat = new THREE.LineBasicMaterial({ color: '#0b1f4b' });

  function addDimLine(p1, p2, labelText, labelPos) {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...p1), new THREE.Vector3(...p2)]);
    dimsGroup.add(new THREE.Line(geo, dimLineMat));
    const badge = makeTextBadgeSprite(labelText);
    badge.position.set(...labelPos);
    dimsGroup.add(badge);
  }

  addDimLine([-2.5, 0.08, 3.25], [2.5, 0.08, 3.25], '5,0m NGANG', [0, 0.28, 3.3]);
  addDimLine([-3.55, 0.08, -1.5], [-3.55, 0.08, 1.5], '3,0m SÂU', [-3.85, 0.32, 0]);
  addDimLine([2.95, 0, -1.5], [2.95, 3.6, -1.5], '3,6m CAO', [3.48, 2.05, -1.5]);
  scene.add(dimsGroup);

  // =========================================================
  // 12. INTERACTIVE HOTSPOTS & RAYCASTING
  // =========================================================
  const hotspotData = [
    { id: 'station1', label: '1', name: 'Trạm 1: Học tập (Micromouse • uetX)', pos: [-1.68, 0.75, 0.56], color: '#0284c7' },
    { id: 'station2', label: '2', name: 'Trạm 2: Thể lực (Luồn dây & Robot • RC)', pos: [1.85, 1.6, -0.35], color: '#d97706' },
    { id: 'station3', label: '3', name: 'Trạm 3: Hội nhập (Visa 8 ngôn ngữ • 5SS)', pos: [1.85, 1.65, 0.72], color: '#4f46e5' },
    { id: 'station4', label: '4', name: 'Trạm 4: Tình nguyện (Lồng ươm IoT & Cây 5 Tốt)', pos: [0, 1.68, -0.88], color: '#16a34a' },
    { id: 'station5', label: '5', name: 'Trạm 5: Robot Nhện, Hộ chiếu & QR Vote', pos: [-0.25, 0.85, 2.05], color: '#0b1f4b' }
  ];

  const hotspotSprites = [];
  hotspotData.forEach((h) => {
    const sp = makeHotspotMarker(h.label, h.color);
    sp.position.set(...h.pos);
    sp.userData = { presetId: h.id, name: h.name, baseY: h.pos[1] };
    scene.add(sp);
    hotspotSprites.push(sp);
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  function updatePointer(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    return rect;
  }

  renderer.domElement.addEventListener('pointermove', (ev) => {
    const rect = updatePointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hotspotSprites, false);
    if (hits.length > 0) {
      const hit = hits[0].object;
      renderer.domElement.style.cursor = 'pointer';
      if (tooltipEl) {
        tooltipEl.textContent = hit.userData.name;
        tooltipEl.style.left = `${ev.clientX - rect.left}px`;
        tooltipEl.style.top = `${ev.clientY - rect.top}px`;
        tooltipEl.classList.add('visible');
      }
    } else {
      renderer.domElement.style.cursor = 'grab';
      if (tooltipEl) tooltipEl.classList.remove('visible');
    }
  });

  renderer.domElement.addEventListener('pointerdown', (ev) => {
    pointerDownPos = { x: ev.clientX, y: ev.clientY };
    // Cancel camera tween if user grabs controls
    cameraTween = null;
  });

  renderer.domElement.addEventListener('pointerup', (ev) => {
    const dx = ev.clientX - pointerDownPos.x;
    const dy = ev.clientY - pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // was a drag
    updatePointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hotspotSprites, false);
    if (hits.length > 0 && onSelectPreset) {
      onSelectPreset(hits[0].object.userData.presetId);
    }
  });

  // =========================================================
  // 13. SMOOTH CAMERA FLIGHT & ANIMATION LOOP
  // =========================================================
  let cameraTween = null;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function flyTo(presetId) {
    const p = presets[presetId];
    if (!p) return;
    if (reducedMotion) {
      camera.position.set(...p.pos);
      controls.target.set(...p.target);
      controls.update();
      return;
    }
    cameraTween = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...p.pos),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...p.target),
      t: 0
    };
  }

  function zoomBy(factor) {
    cameraTween = null;
    const dir = camera.position.clone().sub(controls.target);
    const newLen = THREE.MathUtils.clamp(dir.length() * factor, controls.minDistance, controls.maxDistance);
    dir.setLength(newLen);
    camera.position.copy(controls.target).add(dir);
  }

  const clock = new THREE.Clock();
  let rafId = 0;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    if (cameraTween) {
      cameraTween.t = Math.min(1, cameraTween.t + dt * 2.1);
      const ease = 1 - Math.pow(1 - cameraTween.t, 3);
      camera.position.lerpVectors(cameraTween.startPos, cameraTween.endPos, ease);
      controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, ease);
      if (cameraTween.t >= 1) cameraTween = null;
    }

    if (!reducedMotion) {
      // Micromouse patrolling maze
      const segs = mousePath.length - 1;
      if (segs > 0) {
        const cycle = (elapsed * 2.2) % (segs + 2);
        const prog = Math.min(cycle, segs);
        const i = Math.min(Math.floor(prog), segs - 1);
        const a = mousePath[i];
        const b = mousePath[i + 1];
        mouseBot.position.lerpVectors(a, b, prog - i);
        mouseBot.rotation.y = Math.atan2(a.x - b.x, a.z - b.z);
      }

      // Drone subtle hover + props spin
      droneGroup.position.y = 1.08 + Math.sin(elapsed * 2.5) * 0.03;
      droneProps.forEach((p) => { p.rotation.y += dt * 18; });

      // Robotic arm smooth wave
      armJoint1.rotation.y = Math.sin(elapsed * 1.1) * 0.55;
      armJoint2.rotation.x = Math.sin(elapsed * 1.6) * 0.22;

      // Spider robot gentle step
      spiderGroup.position.x = -0.55 + Math.sin(elapsed * 0.7) * 0.28;
      spiderGroup.position.y = 0.14 + Math.abs(Math.sin(elapsed * 4.5)) * 0.015;
      spiderLegs.forEach((l) => {
        l.pivot.rotation.y = Math.sin(elapsed * 4.5 + l.phase) * 0.24;
      });

      // Red LED subtle blink
      buzzLed.material.emissiveIntensity = 0.45 + 0.55 * Math.abs(Math.sin(elapsed * 3.0));

      // Flowing visitor dots along 90s funnel
      if (flowGroup.visible) {
        flowDots.forEach((d) => {
          const u = (elapsed * 0.1 + d.offset) % 1;
          flowCurve.getPointAt(u, d.mesh.position);
        });
      }

      // Hotspots gentle bob
      hotspotSprites.forEach((sp, idx) => {
        sp.position.y = sp.userData.baseY + Math.sin(elapsed * 2.2 + idx) * 0.04;
      });
    }

    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // Responsive ResizeObserver
  const ro = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(container);

  return {
    flyTo,
    zoomIn: () => zoomBy(0.84),
    zoomOut: () => zoomBy(1.18),
    setFlowVisible: (v) => { flowGroup.visible = v; },
    setDimsVisible: (v) => { dimsGroup.visible = v; },
    setRoofOpen: (open) => { roofGroup.visible = !open; },
    dispose: () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
    }
  };
}
