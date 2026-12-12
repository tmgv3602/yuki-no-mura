/* Shared "little stage" scene: the village-style set that surrounds the mini bottle box.
   Used by index.html (AR on the printed mat) and box.html (no paper: camera cut-out on a virtual mat).
   All sizes are millimetres.  x: right, y: up, "back" (away from the viewer) = -z.  Needs a global THREE. */
(function () {
  const STAGE = { x: 0, back: 96, w: 38, d: 18, h: 60 };
  const TREES3 = [[-80, 150, 70], [82, 152, 80], [-92, 70, 48], [92, 76, 45], [40, 186, 58], [-38, 188, 55]];
  const CABINS3 = [[-78, 6, 34, 26, 20], [80, 10, 26, 20, 16]];
  const GIFTS3 = [[-60, 150, 11, '#1F4A3A', '#E3B53A'], [-70, 136, 8, '#C8504A', '#FFFDF7'], [62, 150, 10, '#C8504A', '#FFFDF7'], [104, 142, 8, '#1F4A3A', '#E3B53A']];
  const LOOP3 = { x: 0, back: 96, rx: 56, rb: 40 };
  const MESSAGE3 = ['Joyeux Noël'];

  function makeBoard(lines, wmm, serif) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = lines.length > 1 ? 400 : 240;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(11,18,48,.95)'; c.fillRect(0, 0, cv.width, cv.height);
    c.strokeStyle = '#E9C766'; c.lineWidth = 10; c.strokeRect(14, 14, cv.width - 28, cv.height - 28);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (lines.length > 1) {
      c.fillStyle = '#E9C766'; c.font = '700 96px "Noto Serif CJK JP","Noto Serif JP","Hiragino Mincho ProN",serif';
      c.fillText(lines[0], 512, 150, 940);
      c.fillStyle = '#F6F1E4'; c.font = '700 62px "Noto Sans CJK JP","Noto Sans JP","Hiragino Sans",sans-serif';
      c.fillText(lines[1], 512, 280, 940);
    } else {
      if (serif) { c.fillStyle = '#E9C766'; c.font = '700 128px Georgia,"Times New Roman","Noto Serif",serif'; }
      else { c.fillStyle = '#F6F1E4'; c.font = '700 118px "Noto Sans CJK JP","Noto Sans JP","Hiragino Sans",sans-serif'; }
      c.fillText(lines[0], 512, 124, 930);
    }
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wmm, wmm * cv.height / cv.width),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
    m.renderOrder = 3; m.scale.setScalar(0.001);
    return m;
  }

  /* A cabin: walls, a proper gable roof that sits square on them with a small overhang, snow along the ridge,
     two lit windows and a door on the front.  M needs wall, goldDeep, snow, glow and wood materials. */
  function prism(T, halfSpan, rise, length, baseY) {
    const sh = new T.Shape(); sh.moveTo(-halfSpan, baseY); sh.lineTo(0, baseY + rise); sh.lineTo(halfSpan, baseY); sh.closePath();
    const geo = new T.ExtrudeGeometry(sh, { depth: length, bevelEnabled: false });
    geo.translate(0, 0, -length / 2); geo.rotateY(Math.PI / 2);      // ridge runs left to right
    return geo;
  }
  function buildCabin(T, M, w, d, h) {
    const c = new T.Group(), ov = 2.4, rise = h * 0.72;
    const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); c.add(o); return o; };
    add(new T.BoxGeometry(w, h, d), M.cabinWall || M.wall, 0, h / 2, 0);
    add(prism(T, d / 2 + ov, rise, w + ov * 2, 0), M.goldDeep, 0, h, 0);
    add(prism(T, (d / 2 + ov) * 0.3, rise * 0.3 + 1.2, w + ov * 2 + 1.2, 0), M.snow, 0, h + rise * 0.7, 0);   // a thin line of snow along the ridge
    add(new T.BoxGeometry(w * 0.2, h * 0.36, 1), M.glow, -w * 0.27, h * 0.56, d / 2 + 0.3);
    add(new T.BoxGeometry(w * 0.2, h * 0.36, 1), M.glow, w * 0.27, h * 0.56, d / 2 + 0.3);
    add(new T.BoxGeometry(w * 0.17, h * 0.56, 1), M.cabinDoor || M.wood, 0, h * 0.28, d / 2 + 0.3);
    // chimney just behind the ridge, with a cap of snow and slow puffs of smoke
    const cw = Math.max(3.4, w * 0.15), cx = w * 0.27, cz = -d * 0.16, cTop = h + rise + 4.5, cBot = h + rise * 0.35;
    add(new T.BoxGeometry(cw, cTop - cBot, cw), M.wood, cx, (cTop + cBot) / 2, cz);
    add(new T.BoxGeometry(cw + 1.4, 1.3, cw + 1.4), M.snow, cx, cTop + 0.65, cz);
    c.userData.smoke = { x: cx, y: cTop + 2, z: cz, puffs: [0, 1, 2].map(() => {
      const p = new T.Mesh(new T.SphereGeometry(2, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
      c.add(p); return p;
    }) };
    return c;
  }
  function animateCabin(c, t) {
    const s = c.userData.smoke; if (!s) return;
    s.puffs.forEach((p, i) => {
      const a = (t * 0.16 + i / 3) % 1;
      p.position.set(s.x + Math.sin(a * 4 + i) * 2.2 + a * 3, s.y + a * 20, s.z);
      p.scale.setScalar(0.6 + a * 1.3); p.material.opacity = 0.75 * (1 - a);
    });
  }

  /* A virtual copy of the mat's line art (no marker, no instructions), for the paperless page. */
  function makeGround(T, o) {
    o = o || {};
    const PX = 4, cv = document.createElement('canvas'); cv.width = 210 * PX; cv.height = 297 * PX;
    const c = cv.getContext('2d'), gold = o.line || '#A87A06';
    const X = (x) => (105 + x) * PX, Y = (b) => (297 - 60 - b) * PX;   // mat coordinates -> canvas
    c.fillStyle = o.bg || '#FFFFFF'; c.fillRect(0, 0, cv.width, cv.height);
    let seed = 1225; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    if (o.snow) {
      // snowy ground: soft drifts, speckles and a few six-armed flakes in pale blue
      c.lineCap = 'round';
      c.strokeStyle = '#EAF0F8'; c.lineWidth = 7 * PX;
      for (let n = 0; n < 9; n++) {
        const x = -90 + rnd() * 180, b = -40 + rnd() * 250, w = 26 + rnd() * 40;
        c.beginPath(); c.moveTo(X(x - w / 2), Y(b)); c.quadraticCurveTo(X(x), Y(b + 5 + rnd() * 5), X(x + w / 2), Y(b)); c.stroke();
      }
      c.fillStyle = '#D3DFEE';
      for (let n = 0; n < 260; n++) { c.beginPath(); c.arc(X(-98 + rnd() * 196), Y(-52 + rnd() * 282), (0.5 + rnd() * 1.0) * PX, 0, 6.2832); c.fill(); }
      c.strokeStyle = '#BFD0E6'; c.lineWidth = 0.7 * PX;
      for (let n = 0; n < 30; n++) {
        const x = -94 + rnd() * 188, b = -48 + rnd() * 274, r = 2.6 + rnd() * 2.6, a0 = rnd() * 1.05;
        for (let k = 0; k < 3; k++) {
          const a = a0 + k * 1.0472, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
          c.beginPath(); c.moveTo(X(x - dx), Y(b - dy)); c.lineTo(X(x + dx), Y(b + dy)); c.stroke();
        }
      }
    } else {
      c.fillStyle = gold;
      for (let n = 0; n < 90;) {
        const x = -92 + rnd() * 184, b = -44 + rnd() * 250;
        if (Math.abs(x) < 60 && b > 44 && b < 148) continue;
        c.beginPath(); c.arc(X(x), Y(b), (0.5 + rnd() * 0.5) * PX, 0, 6.2832); c.fill(); n++;
      }
    }
    c.strokeStyle = gold; c.lineWidth = 1.2 * PX; c.strokeRect(8 * PX, 8 * PX, 194 * PX, 281 * PX);
    c.lineWidth = 0.5 * PX; c.strokeRect(10.5 * PX, 10.5 * PX, 189 * PX, 276 * PX);
    if (o.disc) {      // the round stage under the box
      c.fillStyle = o.disc; c.beginPath(); c.ellipse(X(LOOP3.x), Y(LOOP3.back), (LOOP3.rx + 5) * PX, (LOOP3.rb + 5) * PX, 0, 0, 6.2832); c.fill();
      c.strokeStyle = gold; c.lineWidth = 0.9 * PX; c.stroke();
    }
    if (o.shadow) {    // a soft blue shadow on the snow where the box stands
      c.fillStyle = '#C6D4E8'; c.beginPath(); c.ellipse(X(LOOP3.x), Y(LOOP3.back - 15), 46 * PX, 9 * PX, 0, 0, 6.2832); c.fill();
      c.fillStyle = '#B3C5DF'; c.beginPath(); c.ellipse(X(LOOP3.x), Y(LOOP3.back - 15), 38 * PX, 5.5 * PX, 0, 0, 6.2832); c.fill();
    }
    c.fillStyle = o.disc ? '#E9C766' : gold;
    for (let k = 0; k < 48; k++) {
      const a = 6.2832 * k / 48;
      c.beginPath(); c.arc(X(LOOP3.x + LOOP3.rx * Math.cos(a)), Y(LOOP3.back + LOOP3.rb * Math.sin(a)), 0.8 * PX, 0, 6.2832); c.fill();
    }
    c.fillStyle = gold; c.strokeStyle = gold; c.lineWidth = 0.8 * PX;
    TREES3.forEach(([x, b]) => {
      c.beginPath(); c.arc(X(x), Y(b), 5.5 * PX, 0, 6.2832); c.stroke();
      c.beginPath(); c.arc(X(x), Y(b), 2.6 * PX, 0, 6.2832); c.fill();
    });
    CABINS3.forEach(([x, b, w, d]) => c.strokeRect(X(x - w / 2), Y(b + d / 2), w * PX, d * PX));
    // a small fir-tree emblem at the front, where the paper mat has its marker
    c.lineWidth = 1 * PX; c.beginPath(); c.arc(X(0), Y(0), 17 * PX, 0, 6.2832); c.stroke();
    c.beginPath(); c.moveTo(X(0), Y(11)); c.lineTo(X(-7), Y(1)); c.lineTo(X(7), Y(1)); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(X(0), Y(5)); c.lineTo(X(-10), Y(-8)); c.lineTo(X(10), Y(-8)); c.closePath(); c.fill();
    c.fillRect(X(-1.6), Y(-8), 3.2 * PX, 3.5 * PX);
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(210, 297), new T.MeshBasicMaterial({ map: tex }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, -0.2, -(297 / 2 - 60));
    return m;
  }

  /* opts.box: 'occluder' (invisible stand-in for the real box), 'demo' (plain visible stand-in), 'none'
     opts.ground: true to add the virtual mat (opts.groundStyle: { bg, line, disc, snow, shadow });
     opts.boardY: height of the message board; opts.boxW, opts.boxH: size of the box as shown, if larger than life */
  function build(T, opts) {
    opts = opts || {};
    const lin = (c) => new T.Color(c).convertSRGBToLinear();
    const g = new T.Group();
    const mat = (c, o) => { o = Object.assign({}, o || {}); if (o.emissive) o.emissive = lin(o.emissive); return new T.MeshStandardMaterial(Object.assign({ color: lin(c), flatShading: true, roughness: 0.9, metalness: 0 }, o)); };
    const basic = (c) => new T.MeshBasicMaterial({ color: lin(c) });
    const M = { gold: mat('#C2921A'), goldDeep: mat('#A87A06'), snow: mat('#FFFFFF'), wall: mat('#F4E9CF'), wood: mat('#6B4A12'), ink: mat('#1C1B22'),
      glow: mat('#FFD466', { emissive: '#FFC233', emissiveIntensity: 0.9 }), star: mat('#E9C766', { emissive: '#E9C766', emissiveIntensity: 0.6 }), wing: mat('#DCE5F5'),
      cabinWall: mat('#9A6740'), cabinDoor: mat('#3E2915') };
    const add = (geo, m, x, y, z, parent) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); (parent || g).add(o); return o; };
    const SX = STAGE.x, SZ = -STAGE.back;

    g.add(new T.AmbientLight(0xffffff, 0.55));
    const sun = new T.DirectionalLight(0xffffff, 0.55); sun.position.set(-120, 260, 160); g.add(sun);
    if (opts.ground) g.add(makeGround(T, opts.groundStyle));
    // the paperless page shows the box larger than life; keep the lights and birds clear of it
    const boxW = opts.boxW || STAGE.w, boxH = opts.boxH || STAGE.h;
    const helixR = Math.max(34, boxW / 2 + 12), helixH = Math.max(92, boxH + 26);
    const birdR = Math.max(38, boxW / 2 + 18), birdY = boxH + (opts.boxH ? 20 : 34);

    if (opts.box === 'occluder' || opts.box === 'demo') {
      const occ = add(new T.BoxGeometry(STAGE.w - 4, STAGE.h - 3, STAGE.d - 4), new T.MeshBasicMaterial({ colorWrite: false }), SX, (STAGE.h - 3) / 2, SZ);
      occ.renderOrder = -1;
    }
    if (opts.box === 'demo') {
      add(new T.BoxGeometry(STAGE.w, STAGE.h, STAGE.d), mat('#FBF6EA'), SX, STAGE.h / 2, SZ);
      add(new T.BoxGeometry(STAGE.w + 0.6, 3, STAGE.d + 0.6), mat('#A87A06'), SX, STAGE.h - 1.5, SZ);
    }

    TREES3.forEach(([x, b, h], i) => {
      const t = new T.Group(); t.position.set(x, 0, -b); g.add(t);
      add(new T.CylinderGeometry(h * 0.035, h * 0.035, h * 0.14, 6), M.wood, 0, h * 0.07, 0, t);
      for (let k = 0; k < 3; k++) {
        const r = h * (0.30 - 0.07 * k), base = h * (0.12 + 0.24 * k);
        add(new T.ConeGeometry(r, h * 0.40, 7), M.gold, 0, base + h * 0.20, 0, t);
        add(new T.ConeGeometry(r * 0.46, h * 0.17, 7), M.snow, 0, base + h * 0.40 - h * 0.08, 0, t).scale.setScalar(1.04);
      }
      if (i === 1) add(new T.OctahedronGeometry(4.5), M.star, 0, h + 4, 0, t);
      add(new T.CylinderGeometry(h * 0.2, h * 0.24, 1.2, 10), M.snow, 0, 0.6, 0, t);
    });

    const cabins = CABINS3.map(([x, b, w, d, h]) => { const c = buildCabin(T, M, w, d, h); c.position.set(x, 0, -b); g.add(c); return c; });

    GIFTS3.forEach(([x, b, sz, body, ribbon]) => {
      add(new T.BoxGeometry(sz, sz * 0.8, sz), mat(body), x, sz * 0.4, -b);
      add(new T.BoxGeometry(sz * 1.04, sz * 0.82, sz * 0.2), mat(ribbon), x, sz * 0.4, -b);
      add(new T.BoxGeometry(sz * 0.2, sz * 0.82, sz * 1.04), mat(ribbon), x, sz * 0.4, -b);
      add(new T.SphereGeometry(sz * 0.16, 6, 5), mat(ribbon), x, sz * 0.86, -b);
    });

    const bulbs = [];
    for (let i = 0; i < 15; i++) {
      const u = -1 + (2 * i) / 14;
      bulbs.push(add(new T.SphereGeometry(2.1, 8, 6), basic(i % 2 ? '#F0A8A4' : '#F2CF63'), 81 * u, 46 + 22 * u * u, -151));
    }

    const birds = [0, 1].map(() => {
      const bird = new T.Group(); g.add(bird);
      add(new T.SphereGeometry(4.5, 10, 8), M.snow, 0, 0, 0, bird).scale.set(1, 0.85, 1.4);
      add(new T.SphereGeometry(3, 8, 6), M.snow, 0, 2.4, 5.4, bird);
      add(new T.ConeGeometry(1, 3, 5), M.star, 0, 2.2, 9, bird).rotation.x = Math.PI / 2;
      const wings = [-1, 1].map((s) => { const p = new T.Group(); p.position.set(s * 3, 1, 0); bird.add(p); add(new T.BoxGeometry(9, 0.7, 5.5), M.wing, s * 4.5, 0, 0, p); return p; });
      return { bird, wings };
    });

    const NH = 30;
    const helix = new T.InstancedMesh(new T.OctahedronGeometry(1.6), basic('#E3B53A'), NH * 2);
    helix.frustumCulled = false; g.add(helix);

    const N = 110;
    const flakes = Array.from({ length: N }, () => ({ x: -130 + Math.random() * 260, y: Math.random() * 230, z: 40 - Math.random() * 290, v: 8 + Math.random() * 11, ph: Math.random() * 6.28, s: 0.7 + Math.random() * 0.9 }));
    const snow = new T.InstancedMesh(new T.SphereGeometry(1.5, 6, 4), new T.MeshBasicMaterial({ color: '#FFFFFF' }), N);
    snow.frustumCulled = false; g.add(snow);

    const boardY = opts.boardY || 100;
    const board = makeBoard(MESSAGE3, 128, true); board.position.set(SX, boardY, SZ - 44); board.rotation.x = -0.4; g.add(board);
    const o = new T.Object3D();
    const clamp01 = (v) => Math.max(0, Math.min(1, v)), ease = (k) => 1 - Math.pow(1 - k, 3);

    /* t: clock in seconds, d: frame time in seconds, seen: seconds the stage has been on show */
    function update(t, d, seen) {
      const on = ease(clamp01((seen - 0.6) / 2.8));
      birds.forEach(({ bird, wings }, i) => {
        const ba = -t * 0.4 + i * Math.PI, r = birdR;
        bird.position.set(SX + r * Math.cos(ba), birdY + Math.sin(t * 1.0 + i * 2) * 5, SZ + r * Math.sin(ba));
        bird.rotation.y = Math.atan2(r * Math.sin(ba), r * Math.cos(ba));
        const f = Math.sin(t * 6.5 + i) * 0.6; wings[0].rotation.z = -f; wings[1].rotation.z = f;
      });

      cabins.forEach((c) => animateCabin(c, t));
      bulbs.forEach((bl, i) => bl.scale.setScalar(0.8 + 0.45 * Math.abs(Math.sin(t * 0.6 + i * 0.9))));

      let n = 0;
      for (let s = 0; s < 2; s++) for (let k = 0; k < NH; k++) {
        const p = (t * 0.07 + k / NH) % 1, ang = p * 4 * Math.PI + s * Math.PI + t * 0.18, r = helixR - 10 * p;
        o.position.set(SX + r * Math.cos(ang), 2 + p * helixH, SZ + r * Math.sin(ang));
        o.rotation.set(0, t * 1.1 + k, 0); o.scale.setScalar(on * Math.sin(Math.PI * p) * 1.1 + 0.001);
        o.updateMatrix(); helix.setMatrixAt(n++, o.matrix);
      }
      helix.instanceMatrix.needsUpdate = true;

      flakes.forEach((p, i) => {
        p.y -= p.v * d; if (p.y < 0) p.y += 230;
        o.position.set(p.x + Math.sin(t * 0.4 + p.ph) * 12, p.y, p.z); o.rotation.set(0, 0, 0);
        o.scale.setScalar(p.s); o.updateMatrix(); snow.setMatrixAt(i, o.matrix);
      });
      snow.instanceMatrix.needsUpdate = true;

      board.scale.setScalar(Math.max(0.001, ease(clamp01((seen - 6) / 2.4))));
      board.position.y = boardY + Math.sin(t * 0.7) * 2;
    }
    return { group: g, update };
  }

  /* A music-box rendition of "Silent Night" (Franz Gruber, 1818; public domain), played with the Web Audio API. */
  const MELODY = [['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3],
    ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
    ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', .5], ['B4', 1], ['C5', 3], ['E5', 3], ['C5', 1.5], ['G4', .5], ['E4', 1], ['G4', 1.5], ['F4', .5], ['D4', 1], ['C4', 5]];
  const FREQ = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46 };
  let audioCtx = null, playingUntil = 0;
  function playMelody() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      audioCtx.resume();
      if (audioCtx.currentTime < playingUntil) return;
      const beat = 0.52; let at = audioCtx.currentTime + 0.1;
      MELODY.forEach(([name, len]) => {
        [[2, 0.22], [4, 0.07]].forEach(([mul, vol]) => {
          const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
          osc.type = 'sine'; osc.frequency.value = FREQ[name] * mul;
          gain.gain.setValueAtTime(0.0001, at); gain.gain.exponentialRampToValueAtTime(vol, at + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(1.1, len * beat * 1.6));
          osc.connect(gain); gain.connect(audioCtx.destination); osc.start(at); osc.stop(at + Math.max(1.2, len * beat * 1.7));
        });
        at += len * beat;
      });
      playingUntil = at;
    } catch (e) { /* audio is optional */ }
  }

  window.SnowStage = { STAGE, MESSAGE3, makeBoard, build, buildCabin, animateCabin, playMelody };
})();
