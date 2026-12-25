// ===== vx_fx.js — cinematic GLSL shaders, volumetric beams, energy flows, safe dust & 2.5D photo plates =====
// 100% deterministic (no Math.random / clocks). Tuned for VXS.studio bloom (threshold ~1.05).
(function () {
  const VXF = window.VXF = {};

  // Ensure a color hits UnrealBloom cleanly (>1.05) without washing the whole scene
  VXF.bloomColor = (hex, intensity = 1.6) => new THREE.Color(hex).multiplyScalar(intensity);

  // ---------- 1) Fresnel Hologram / Editorial Silhouette Shader ----------
  // Turns a real mesh or anatomical/mechanical silhouette into a sleek sci-fi glass/hologram figure
  VXF.hologram = function (color = '#29d3ff', o = {}) {
    const T = THREE;
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: o.side || T.FrontSide,
      blending: o.additive === false ? T.NormalBlending : T.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new T.Color(color) },
        uRimColor: { value: new T.Color(o.rim || '#ffffff') },
        uPower: { value: o.power == null ? 2.4 : o.power },
        uScanSpeed: { value: o.scanSpeed == null ? .45 : o.scanSpeed },
        uScanFreq: { value: o.scanFreq == null ? 26.0 : o.scanFreq },
        uOpacity: { value: o.opacity == null ? .85 : o.opacity },
        uBoost: { value: o.boost == null ? 1.45 : o.boost },
      },
      vertexShader: `
        varying vec3 vNormalW; varying vec3 vPosW; varying vec3 vViewPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPosW = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vec4 mv = viewMatrix * wp;
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        precision highp float;
        uniform float uTime, uPower, uScanSpeed, uScanFreq, uOpacity, uBoost;
        uniform vec3 uColor, uRimColor;
        varying vec3 vNormalW, vPosW, vViewPos;
        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vPosW);
          float fres = pow(1.0 - max(0.0, abs(dot(N, V))), uPower);
          float fine = 0.85 + 0.15 * sin(vPosW.y * uScanFreq - uTime * 3.5);
          float sweep = smoothstep(0.92, 1.0, sin(vPosW.y * 1.8 - uTime * uScanSpeed * 6.28318));
          vec3 col = mix(uColor, uRimColor, fres * 0.6 + sweep * 0.5) * uBoost;
          float a = clamp((fres * 0.92 + 0.10 + sweep * 0.35) * fine * uOpacity, 0.0, 1.0);
          gl_FragColor = vec4(col * a, a);
        }`,
    });
    return { mat, update: t => { mat.uniforms.uTime.value = t; } };
  };

  // ---------- 2) Soft X-Ray / Cutaway Shell ----------
  VXF.xray = function (color = '#4fe3ff', o = {}) {
    const h = VXF.hologram(color, Object.assign({ scanFreq: 0.0, scanSpeed: 0.0, power: 2.0, opacity: .65, boost: 1.15, side: THREE.DoubleSide }, o));
    return h;
  };

  // ---------- 3) Soft Volumetric Light Beam / God Ray Cone (no hard edges) ----------
  VXF.beam = function (o = {}) {
    const T = THREE, topR = o.topR == null ? .12 : o.topR, botR = o.botR == null ? 1.1 : o.botR, h = o.height || 4.0;
    const geo = new T.CylinderGeometry(topR, botR, h, 48, 1, true);
    if (o.originTop !== false) geo.translate(0, -h / 2, 0);
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new T.Color(o.color || '#33d6ff') },
        uOpacity: { value: o.opacity == null ? .28 : o.opacity },
      },
      vertexShader: `
        varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vNormalV = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        precision highp float;
        uniform float uTime, uOpacity; uniform vec3 uColor;
        varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;
        void main() {
          float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 2.1);
          float topFade = smoothstep(1.0, 0.84, vUv.y);
          float botFade = smoothstep(0.0, 0.52, vUv.y);
          float shimmer = 0.85 + 0.15 * sin(vUv.x * 18.84 + uTime * 1.1) * sin(vUv.y * 8.0 - uTime * 2.0);
          float a = edge * topFade * botFade * shimmer * uOpacity;
          gl_FragColor = vec4(uColor * a * 1.6, a);
        }`,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.renderOrder = 4;
    return { mesh, mat, update: t => { mat.uniforms.uTime.value = t; }, setOpacity: v => { mat.uniforms.uOpacity.value = v; } };
  };

  // ---------- 4) Animated Cross-Section / Laser Scan Plane ----------
  VXF.scanPlane = function (o = {}) {
    const T = THREE, w = o.w || 2.4, h = o.h || 2.4;
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new T.Color(o.color || '#29d3ff') },
        uOpacity: { value: o.opacity == null ? .9 : o.opacity },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        precision highp float;
        uniform float uTime, uOpacity; uniform vec3 uColor; varying vec2 vUv;
        void main() {
          float d = abs(vUv.y - 0.5);
          float core = exp(-d * d / 0.0008);
          float glow = exp(-d * 7.0) * 0.45;
          float grid = smoothstep(0.94, 1.0, max(abs(sin(vUv.x * 44.0)), abs(sin(vUv.y * 44.0)))) * 0.28;
          float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x) * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          float pulse = 0.88 + 0.12 * sin(uTime * 6.0);
          float a = (core + glow + grid * exp(-d * 5.0)) * edge * pulse * uOpacity;
          gl_FragColor = vec4(uColor * (a * 1.8 + core * 1.4), a);
        }`,
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    mesh.renderOrder = 5;
    return { mesh, mat, update: t => { mat.uniforms.uTime.value = t; } };
  };

  // ---------- 5) Energy / Data Flow Tube (animated glowing pulses along any 3D curve) ----------
  VXF.energyFlow = function (pts, o = {}) {
    const T = THREE;
    const curve = new T.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : new T.Vector3(...p))));
    const geo = new T.TubeGeometry(curve, o.seg || 72, o.r || .018, o.rad || 10, false);
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new T.Color(o.color || '#29d3ff') },
        uBase: { value: o.base == null ? .18 : o.base },
        uSpeed: { value: o.speed == null ? 1.2 : o.speed },
        uFreq: { value: o.freq == null ? 3.0 : o.freq },
        uSharp: { value: o.sharp == null ? 10.0 : o.sharp },
        uOpacity: { value: o.opacity == null ? 1.0 : o.opacity },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        precision highp float;
        uniform float uTime, uBase, uSpeed, uFreq, uSharp, uOpacity; uniform vec3 uColor; varying vec2 vUv;
        void main() {
          float w = pow(0.5 + 0.5 * sin((vUv.x * uFreq - uTime * uSpeed) * 6.28318), uSharp);
          float ends = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
          float intensity = (uBase + w * 2.1) * ends * uOpacity;
          gl_FragColor = vec4(uColor * intensity, clamp(intensity, 0.0, 1.0));
        }`,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.renderOrder = 3;
    return { mesh, mat, curve, update: t => { mat.uniforms.uTime.value = t; } };
  };

  // ---------- 6) Atmospheric Dust Motes (safe near-plane fade prevents white blowout glitches!) ----------
  VXF.dust = function (X, o = {}) {
    const T = THREE, n = o.count || 220, R = rng(o.seed || 31);
    const sx = (o.box && o.box[0]) || 8, sy = (o.box && o.box[1]) || 6, sz = (o.box && o.box[2]) || 8;
    const ctr = o.center || [0, 1.5, 0];
    const pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = ctr[0] + (R() - .5) * sx;
      pos[i * 3 + 1] = ctr[1] + (R() - .5) * sy;
      pos[i * 3 + 2] = ctr[2] + (R() - .5) * sz;
      seed[i] = R() * 100;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new T.BufferAttribute(seed, 1));
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new T.Color(o.color || '#8adfff') },
        uSize: { value: (o.size == null ? 24.0 : o.size) * (window.VX_SCALE || 1) },
        uOpacity: { value: o.opacity == null ? .45 : o.opacity },
      },
      vertexShader: `
        attribute float aSeed; uniform float uTime, uSize; varying float vFade; varying float vTw;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.25 + aSeed) * 0.18;
          p.y += cos(uTime * 0.19 + aSeed * 1.3) * 0.22;
          p.z += sin(uTime * 0.16 + aSeed * 0.7) * 0.15;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = -mv.z;
          vFade = smoothstep(0.7, 1.6, dist) * smoothstep(28.0, 10.0, dist);
          vTw = 0.55 + 0.45 * sin(uTime * 1.4 + aSeed * 5.0);
          gl_PointSize = clamp(uSize / max(dist, 0.7), 1.0, 26.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        precision highp float; uniform vec3 uColor; uniform float uOpacity; varying float vFade, vTw;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float s = pow(1.0 - d * 2.0, 2.2);
          float a = s * vFade * vTw * uOpacity;
          gl_FragColor = vec4(uColor * a, a);
        }`,
    });
    const points = new T.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 2;
    if (X && X.scene) X.scene.add(points);
    return { points, mat, update: t => { mat.uniforms.uTime.value = t; } };
  };

  // ---------- 7) 2.5D Editorial Photo Plate (real photo fallback with thin bezel + soft sheen) ----------
  VXF.photoPlate = function (imgName, o = {}) {
    const T = THREE, tex = VX3.img(imgName);
    const w = o.w || 2.4, h = o.h || 1.6, r = o.radius == null ? .06 : o.radius;
    const g = new T.Group();
    if (o.frame !== false) {
      const bezel = new T.Mesh(
        VX3.slab(w + .07, h + .07, .055, r + .02, .012, 16),
        VX3.mat.anodized({ color: o.frameColor || '#232a38', roughness: .32, metalness: .85 })
      );
      bezel.position.z = -.03;
      bezel.castShadow = bezel.receiveShadow = true;
      g.add(bezel);
    }
    const mat = new T.ShaderMaterial({
      transparent: true,
      toneMapped: false,
      uniforms: {
        uMap: { value: tex },
        uSweep: { value: -1 },
        uDim: { value: o.dim == null ? .95 : o.dim },
        uVig: { value: o.vignette == null ? .28 : o.vignette },
        uRadius: { value: r / Math.min(w, h) },
        uAspect: { value: w / h },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        precision highp float;
        uniform sampler2D uMap; uniform float uSweep, uDim, uVig, uRadius, uAspect;
        varying vec2 vUv;
        float roundedBox(vec2 p, vec2 b, float rad) {
          vec2 q = abs(p) - b + rad;
          return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
        }
        void main() {
          vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
          float d = roundedBox(p, vec2(uAspect * 0.5, 0.5), uRadius);
          float alpha = 1.0 - smoothstep(-0.008, 0.004, d);
          if (alpha <= 0.001) discard;
          vec3 col = texture2D(uMap, vUv).rgb * uDim;
          float vig = 1.0 - uVig * smoothstep(0.25, 0.85, length(vUv - 0.5) * 1.4);
          col *= vig;
          float diag = vUv.x * 0.75 + vUv.y * 0.25;
          float sheen = exp(-pow((diag - uSweep) * 9.0, 2.0)) * 0.26;
          col += vec3(0.82, 0.94, 1.0) * sheen;
          gl_FragColor = vec4(col, alpha);
        }`,
    });
    const plane = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    plane.position.z = .002;
    g.add(plane);
    return {
      group: g, mat, plane,
      update: (t, sweepT0 = -99) => {
        const dt = t - sweepT0;
        mat.uniforms.uSweep.value = (dt >= 0 && dt <= 1.1) ? (-0.2 + dt * 1.4) : -5;
      },
    };
  };
})();
