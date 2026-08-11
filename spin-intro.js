// spin-intro.js — disco-ball particle Spotify intro for spicetify
// Requires three.min.js and gsap.min.js loaded first (see spicetify config).

(function () {
  const SESSION_KEY = "spicetify-3d-intro-shown";
  let introOpen = false;

  function boot() {
    if (!window.Spicetify || !Spicetify.Platform || !Spicetify.Platform.History) {
      setTimeout(boot, 50);
      return;
    }
    if (!document.querySelector("#main") && !document.querySelector(".Root__main-view")) {
      setTimeout(boot, 50);
      return;
    }
    if (!window.THREE || !window.gsap) {
      setTimeout(boot, 50);
      return;
    }
    injectReopenButton();
    if (!sessionStorage.getItem(SESSION_KEY)) {
      sessionStorage.setItem(SESSION_KEY, "1");
      showIntro();
    }
  }

  // ---------------- persistent reopen button ----------------
  function injectReopenButton() {
    if (document.getElementById("spicetify-3d-reopen-btn")) return;
    const btn = document.createElement("button");
    btn.id = "spicetify-3d-reopen-btn";
    btn.title = "Reopen intro";
    btn.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="12" cy="12" r="10" stroke="#1ed760" stroke-width="1.4"/>' +
      '<path d="M6.5 9.5C9.5 8 14.5 8 17.5 9.5" stroke="#1ed760" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M7.5 12.3C10.2 11.1 13.8 11.1 16.5 12.3" stroke="#1ed760" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M9 15C10.8 14.2 13.2 14.2 15 15" stroke="#1ed760" stroke-width="1.4" stroke-linecap="round"/>' +
      "</svg>";
    Object.assign(btn.style, {
      position: "fixed",
      right: "22px",
      bottom: "22px",
      width: "44px",
      height: "44px",
      borderRadius: "50%",
      border: "1px solid rgba(30,215,96,0.45)",
      background: "rgba(0,0,0,0.55)",
      backdropFilter: "blur(6px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: "pointer",
      zIndex: "9000",
      transition: "transform 0.2s ease, border-color 0.2s ease",
    });
    btn.addEventListener("mouseenter", () => {
      btn.style.transform = "scale(1.08)";
      btn.style.borderColor = "rgba(30,215,96,0.9)";
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.transform = "scale(1)";
      btn.style.borderColor = "rgba(30,215,96,0.45)";
    });
    btn.addEventListener("click", () => {
      if (!introOpen) showIntro();
    });
    document.body.appendChild(btn);
  }

  // ---------------- helpers ----------------
  function fibonacciSphere(samples) {
    const pts = [];
    const offset = 2 / samples;
    const increment = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < samples; i++) {
      const y = i * offset - 1 + offset / 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const phi = i * increment;
      pts.push([Math.cos(phi) * r, y, Math.sin(phi) * r]);
    }
    return pts;
  }

  // logo mask: three stacked "smile" bars, Spotify-style, drawn as black cutouts
  function buildLogoMask(size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const R = size * 0.40;
    ctx.strokeStyle = "#fff";
    ctx.lineCap = "round";

    function bar(yOff, halfLen, bulge, thickness) {
      const y = size / 2 + yOff;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(cx - halfLen, y);
      ctx.quadraticCurveTo(cx, y - bulge, cx + halfLen, y);
      ctx.stroke();
    }

    bar(-R * 0.36, R * 0.70, R * 0.18, size * 0.09); // top: longest
    bar(R * 0.02, R * 0.58, R * 0.16, size * 0.09);  // middle
    bar(R * 0.34, R * 0.44, R * 0.14, size * 0.09);  // bottom: shortest

    return ctx.getImageData(0, 0, size, size);
  }

  // grid of random glyph cells drawn once; which cell each particle samples
  // (and when it switches) is what makes the ASCII look "randomize" over time.
  function makeAsciiAtlasTexture(THREE) {
    const chars = "!@#$%^&*()";
    const grid = 8;
    const cell = 64;
    const size = grid * cell;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + Math.floor(cell * 0.62) + "px monospace";
    for (let i = 0; i < grid * grid; i++) {
      const ch = chars[Math.floor(Math.random() * chars.length)];
      const cx = (i % grid) * cell + cell / 2;
      const cy = Math.floor(i / grid) * cell + cell / 2;
      ctx.fillText(ch, cx, cy);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.userData_grid = grid;
    return tex;
  }

  // ---------------- main intro ----------------
  function showIntro() {
    if (introOpen) return;
    introOpen = true;
    const THREE = window.THREE;
    const gsap = window.gsap;
    const reopenBtn = document.getElementById("spicetify-3d-reopen-btn");
    if (reopenBtn) reopenBtn.style.display = "none";

    const overlay = document.createElement("div");
    overlay.id = "spicetify-3d-intro-overlay";
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      zIndex: "99999",
      background: "radial-gradient(circle at 50% 45%, #0a1410 0%, #050505 55%, #000 100%)",
      cursor: "pointer",
      overflow: "hidden",
    });
    document.body.appendChild(overlay);

    const sceneWrap = document.createElement("div");
    Object.assign(sceneWrap.style, {
      position: "absolute",
      inset: "0",
      transform: "translateY(6px)",
    });
    overlay.appendChild(sceneWrap);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    sceneWrap.appendChild(renderer.domElement);

    function onResize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
    window.addEventListener("resize", onResize);

    const BASE_TILT_X = 0;
    const group = new THREE.Group();
    group.rotation.x = BASE_TILT_X;
    scene.add(group);

    const atlas = makeAsciiAtlasTexture(THREE);
    const ATLAS_GRID = 8;
    const mask = buildLogoMask(512);
    const maskSize = 512;

    // orthographic decal projection onto the front (+Z) cap only, one logo.
    // NOTE: u = 0.5 + x/d — a LARGER d spreads a fixed world-x range across
    // more of the canvas, making the decal appear BIGGER. (Previously this
    // was backwards, which is why the logo shrank instead of growing.)
    function isLogo(x, y, z) {
      if (z < 0.2) return false; // side/back of the ball: not the logo face
      const d = 2.2;
      const u = 0.5 + x / d;
      const v = 0.5 - y / d; // flipped: sphere-top now samples canvas-top (longest bar)
      if (u < 0 || u > 1 || v < 0 || v > 1) return false;
      const px = Math.min(maskSize - 1, Math.max(0, Math.floor(u * maskSize)));
      const py = Math.min(maskSize - 1, Math.max(0, Math.floor(v * maskSize)));
      return mask.data[(py * maskSize + px) * 4 + 3] > 110;
    }

    // dense disco-ball of ASCII-glyph particles; the logo silhouette is
    // filled with white glyphs instead of being punched out as a gap.
    const CANDIDATE_N = 10000;
    const candidates = fibonacciSphere(CANDIDATE_N);
    const posArr = [];
    const colArr = [];
    const seedArr = [];
    for (let i = 0; i < CANDIDATE_N; i++) {
      const [x, y, z] = candidates[i];
      const jitter = 1 + (Math.random() - 0.5) * 0.015;
      const rad = 1.7 * jitter;
      posArr.push(x * rad, y * rad, z * rad);
      seedArr.push(Math.random());
      if (isLogo(x, y, z)) {
        colArr.push(0.95, 0.97, 1); // logo fill: white glyphs
      } else {
        const t = Math.random();
        colArr.push(0.04 + t * 0.16, 0.26 + t * 0.68, 0.14 + t * 0.42);
      }
    }
    const N = posArr.length / 3;
    const positions = new Float32Array(posArr);
    const colors = new Float32Array(colArr);
    const seeds = new Float32Array(seedArr);
    const origPositions = positions.slice();
    const speeds = new Float32Array(N);
    for (let i = 0; i < N; i++) speeds[i] = 0.7 + Math.random() * 1.5;

    const tileGeo = new THREE.BufferGeometry();
    tileGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    tileGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    tileGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

    const tileMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uAtlas: { value: atlas },
        uGrid: { value: ATLAS_GRID },
        uTime: { value: 0 },
        uOpacity: { value: 1 },
      },
      vertexShader: `
        attribute float aSeed;
        varying vec3 vColor;
        varying float vSeed;
        void main() {
          vColor = color;
          vSeed = aSeed;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 90.0 / -mvPosition.z;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uAtlas;
        uniform float uGrid;
        uniform float uTime;
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vSeed;
        void main() {
          float cycle = floor(uTime * 2.5 + vSeed * 37.0);
          float slot = mod(cycle + floor(vSeed * 977.0), uGrid * uGrid);
          vec2 cellPos = vec2(mod(slot, uGrid), floor(slot / uGrid));
          vec2 uv = (cellPos + gl_PointCoord) / uGrid;
          uv.y = 1.0 - uv.y;
          vec4 tex = texture2D(uAtlas, uv);
          float a = tex.a * uOpacity;
          if (a < 0.04) discard;
          gl_FragColor = vec4(vColor, a);
        }
      `,
      vertexColors: true,
    });
    const tilePoints = new THREE.Points(tileGeo, tileMat);
    group.add(tilePoints);

    scene.add(new THREE.AmbientLight(0x224422, 0.6));

    // start fully scattered/invisible so we can play a reassembly entrance
    const state = { explode: 1 };
    camera.position.z = 1.0;
    tileMat.uniforms.uOpacity.value = 0;
    overlay.style.opacity = "0";
    let ready = false;
    const mouse = { x: 0, y: 0 };
    function onMouseMove(e) {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }
    window.addEventListener("mousemove", onMouseMove);

    let raf = null;
    let entered = false;

    function applyExplode(t) {
      if (t <= 0) return;
      const pos = tileGeo.attributes.position.array;
      for (let i = 0; i < speeds.length; i++) {
        const ix = i * 3;
        const ox = origPositions[ix], oy = origPositions[ix + 1], oz = origPositions[ix + 2];
        const len = Math.hypot(ox, oy, oz) || 1;
        const s = speeds[i] * t * 14;
        pos[ix] = ox + (ox / len) * s;
        pos[ix + 1] = oy + (oy / len) * s;
        pos[ix + 2] = oz + (oz / len) * s;
      }
      tileGeo.attributes.position.needsUpdate = true;
    }

    function tick() {
      raf = requestAnimationFrame(tick);
      tileMat.uniforms.uTime.value = performance.now() * 0.001;
      group.rotation.y += entered ? 0.05 : 0.006;
      group.rotation.x += (BASE_TILT_X + mouse.y * 0.3 - group.rotation.x) * 0.03;
      camera.position.x += (mouse.x * 0.4 - camera.position.x) * 0.04;
      camera.position.y += (-mouse.y * 0.3 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      if (state.explode > 0) applyExplode(state.explode);
      renderer.render(scene, camera);
    }
    tick();

    function playEntrance() {
      gsap.timeline({ onComplete: () => { ready = true; } })
        .to(overlay, { opacity: 1, duration: 0.5, ease: "power2.out" }, 0)
        .to(state, { explode: 0, duration: 1.1, ease: "power3.out" }, 0.05)
        .to(camera.position, { z: 6.2, duration: 1.1, ease: "power3.out" }, 0.05)
        .to(tileMat.uniforms.uOpacity, { value: 1, duration: 0.7, ease: "power2.out" }, 0.15);
    }
    playEntrance();

    function cleanup() {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", onResize);
      tileGeo.dispose();
      tileMat.dispose();
      atlas.dispose();
      renderer.dispose();
      overlay.remove();
      introOpen = false;
      if (reopenBtn) reopenBtn.style.display = "flex";
    }

    function enter() {
      if (entered || !ready) return;
      entered = true;
      overlay.removeEventListener("click", enter);

      const tl = gsap.timeline({
        onComplete: () => {
          cleanup();
          try {
            Spicetify.Platform.History.push("/");
          } catch (err) {
            /* best effort */
          }
        },
      });

      tl.to(state, { explode: 1, duration: 1.0, ease: "power3.in" }, 0)
        .to(camera.position, { z: 1.0, duration: 1.0, ease: "power3.in" }, 0)
        .to(tileMat.uniforms.uOpacity, { value: 0, duration: 0.45, ease: "power2.in" }, 0.55)
        .to(overlay, { opacity: 0, duration: 0.4, ease: "power2.out" }, 0.6);
    }

    overlay.addEventListener("click", enter);
  }

  boot();
})();
