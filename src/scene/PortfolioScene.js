import * as THREE from "three";

const SCENE_KEYFRAMES = [
  { t: 0.0, swing: 1.0, y: 0.04, z: 0.0, scale: 1.0 },
  { t: 0.2, swing: -1.0, y: -0.04, z: -0.15, scale: 0.98 },
  { t: 0.4, swing: 1.0, y: 0.04, z: -0.15, scale: 1.0 },
  { t: 0.6, swing: -1.0, y: -0.04, z: -0.15, scale: 0.98 },
  { t: 0.8, swing: 1.0, y: 0.04, z: -0.15, scale: 1.0 },
  { t: 1.0, swing: 0.0, y: 0.0, z: -0.15, scale: 0.98 },
];

const FOV_DEG = 42;
const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(FOV_DEG * 0.5));
const GLOBE_RADIUS = 1.05;

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

function sampleKeyframes(progress) {
  const clamped = THREE.MathUtils.clamp(progress, 0, 1);
  for (let i = 0; i < SCENE_KEYFRAMES.length - 1; i++) {
    const a = SCENE_KEYFRAMES[i];
    const b = SCENE_KEYFRAMES[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const localT = (clamped - a.t) / (b.t - a.t || 1);
      const smoothT = localT * localT * (3 - 2 * localT);
      return {
        swing: THREE.MathUtils.lerp(a.swing, b.swing, smoothT),
        y: THREE.MathUtils.lerp(a.y, b.y, smoothT),
        z: THREE.MathUtils.lerp(a.z, b.z, smoothT),
        scale: THREE.MathUtils.lerp(a.scale, b.scale, smoothT),
      };
    }
  }
  const last = SCENE_KEYFRAMES[SCENE_KEYFRAMES.length - 1];
  return { swing: last.swing, y: last.y, z: last.z, scale: last.scale };
}

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uHoverPoint;
  uniform float uHoverStrength;
  uniform float uReducedMotion;
  uniform vec3 uRingAxis;

  attribute float aSize;
  attribute float aRandom;
  attribute float aBand;
  attribute vec3 aTargetPos;
  attribute float aRingAngle;
  attribute float aOrbitIdx;
  attribute float aOrbitAngle;

  varying float vRandom;
  varying float vBand;
  varying float vLight;
  varying float vRim;
  varying float vHover;
  varying float vCoreGlow;

  vec3 rotateAround(vec3 v, vec3 axis, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
  }

  vec3 getAtomicCorePos(float orbitIdx, float baseAngle, vec3 nucleusPos, float rand, float time, float reducedMotion, out float coreEnergy) {
    if (orbitIdx < -0.5) {
      // Dense pulsing atomic nucleus at exact center (0,0,0)
      float pulse = (reducedMotion > 0.5) ? 1.0 : (1.0 + 0.075 * sin(time * 3.4));
      vec3 nuc = (reducedMotion > 0.5)
        ? nucleusPos
        : rotateAround(nucleusPos, normalize(vec3(0.25, 1.0, 0.15)), time * 0.85);
      coreEnergy = 0.88 + 0.12 * sin(time * 3.4 + rand * 6.2831);
      return nuc * pulse;
    }

    // Three interlocking 3D elliptical electron orbitals
    float spinSpeed = (reducedMotion > 0.5) ? 0.0 : (1.25 + orbitIdx * 0.14);
    float angle = baseAngle + time * spinSpeed;
    float rx = 0.56;
    float ry = 0.20;
    float thickness = (fract(rand * 19.37) - 0.5) * 0.024;
    float radialJitter = (fract(rand * 7.13) - 0.5) * 0.02;

    vec3 p = vec3((rx + radialJitter) * cos(angle), (ry + radialJitter) * sin(angle), thickness);

    // 3D inclination + 60-degree symmetric atomic arrangement
    p = rotateAround(p, vec3(1.0, 0.0, 0.0), 0.52);
    p = rotateAround(p, vec3(0.0, 0.0, 1.0), orbitIdx * 1.04719755);
    p = rotateAround(p, normalize(vec3(0.3, 1.0, 0.0)), 0.22);

    // Electron energy packets racing along each orbital ring
    float packet = pow(max(0.001, 0.5 + 0.5 * cos(angle - time * 1.8 + orbitIdx * 2.094)), 5.0);
    coreEnergy = 0.42 + packet * 0.58;
    return p;
  }

  void main() {
    vRandom = aRandom;
    vBand = aBand;
    vCoreGlow = 0.0;

    vec3 pos = position;

    // Luminous golden strip choreography:
    // 1. Gently rotating circular ring -> 2. Staggered spiral flow into exact center -> 3. Atomic Core (nucleus + 3 electron orbitals)
    if (aBand > 0.5) {
      float cycle = mod(uTime, 24.0);
      float morphGlobal = 0.0;

      if (uReducedMotion > 0.5) {
        morphGlobal = 1.0;
      } else if (cycle < 3.0) {
        morphGlobal = 0.0;
      } else if (cycle < 9.5) {
        float k = (cycle - 3.0) / 6.5;
        morphGlobal = k * k * (3.0 - 2.0 * k);
      } else if (cycle < 19.5) {
        morphGlobal = 1.0;
      } else {
        float k = (cycle - 19.5) / 4.5;
        morphGlobal = 1.0 - k * k * (3.0 - 2.0 * k);
      }

      // Staggered organic detachment from the circular ring
      float delay = aRandom * 0.28 + (0.5 + 0.5 * sin(aRingAngle * 2.0)) * 0.16;
      float p = clamp((morphGlobal - delay) / 0.56, 0.0, 1.0);
      float t = p * p * (3.0 - 2.0 * p);

      // Gentle continuous rotation while in circular ring state
      float ringSpin = (uReducedMotion > 0.5) ? 0.0 : uTime * 0.38;
      vec3 ringPos = rotateAround(pos, uRingAxis, ringSpin);

      // Spiral inward toward the exact center (0,0,0), pinch at core, then crystallize into Atomic Core
      float swirl = sin(t * 3.14159265) * (2.6 + aRandom * 1.4);
      vec3 swirledRing = rotateAround(ringPos, uRingAxis, swirl);

      float wRing = 1.0 - smoothstep(0.0, 0.54, t);
      float wAtom = smoothstep(0.46, 1.0, t);
      float centerBurst = sin(t * 3.14159265);

      float atomEnergy = 0.0;
      vec3 atomPos = getAtomicCorePos(aOrbitIdx, aOrbitAngle, aTargetPos, aRandom, uTime, uReducedMotion, atomEnergy);

      pos = swirledRing * wRing + atomPos * wAtom;

      // Tiny spiral energy spread right at the center pinch so the core feels electric
      if (centerBurst > 0.01) {
        vec3 coreDrift = vec3(
          cos(aRandom * 6.2831 + uTime * 4.0),
          sin(aRandom * 12.566 + uTime * 3.5),
          sin(aRandom * 6.2831 - uTime * 4.0)
        ) * (0.045 * centerBurst);
        pos += coreDrift;
      }

      vCoreGlow = max(centerBurst * 0.9, wAtom * atomEnergy);
    } else if (uReducedMotion < 0.5) {
      vec3 radialDir0 = normalize(pos + vec3(0.0001));
      float wave = sin(uTime * 1.3 + aRandom * 6.2831 + pos.y * 2.4) * 0.016;
      pos += radialDir0 * wave * 0.65;
    }

    vec3 radialDir = normalize(pos + vec3(0.0001));

    // Interactive hover dispersion & swirl around 3D raycast intersection
    float hoverDist = distance(pos, uHoverPoint);
    float hoverRadius = 0.72;
    float influence = smoothstep(hoverRadius, 0.0, hoverDist) * uHoverStrength;
    vHover = influence;

    if (influence > 0.001) {
      vec3 pushDir = normalize(pos - uHoverPoint + radialDir * 0.45);
      vec3 tangent = normalize(cross(radialDir, vec3(0.0, 1.0, 0.15)) + vec3(0.001));
      float ripple = sin(hoverDist * 14.0 - uTime * 6.5) * 0.075;
      float scatter = (0.20 + aRandom * 0.24 + ripple) * influence;
      pos += radialDir * (scatter * 0.85) + pushDir * (scatter * 0.35) + tangent * (influence * 0.15 * (aRandom - 0.5));
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vec3 worldNormal = normalize(normalMatrix * radialDir);
    vec3 viewDir = normalize(-mvPosition.xyz);

    // Directional key light from top-left to create the crescent illumination
    vec3 keyLightDir = normalize(vec3(-0.62, 0.72, 0.48));
    vLight = clamp(dot(worldNormal, keyLightDir) * 0.55 + 0.45, 0.0, 1.0);

    // Fresnel rim lighting along silhouette edge
    vRim = pow(max(0.001, 1.0 - clamp(dot(worldNormal, viewDir), 0.0, 1.0)), 2.1);

    float baseSize = aSize * uPixelRatio * (1.0 + influence * 1.05 + vCoreGlow * 0.22);
    gl_PointSize = clamp(baseSize * (15.5 / -mvPosition.z), 1.1, 13.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uHoverStrength;

  varying float vRandom;
  varying float vBand;
  varying float vLight;
  varying float vRim;
  varying float vHover;
  varying float vCoreGlow;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float alphaShape = smoothstep(0.5, 0.08, d);

    // Pure black canvas with warm cream-gold-amber particle shading
    vec3 darkShadow = vec3(0.32, 0.13, 0.04);
    vec3 darkMid = vec3(0.88, 0.54, 0.22);
    vec3 darkHot = vec3(1.0, 0.94, 0.80);

    float lum = clamp(vLight * 0.68 + vRim * 0.55 + vBand * 0.24, 0.0, 1.0);
    if (vBand > 0.5) {
      // Keep the awakening ring & atomic core luminous golden
      lum = max(lum, 0.62 + vCoreGlow * 0.38);
    }

    vec3 finalColor = mix(darkShadow, darkMid, smoothstep(0.08, 0.62, lum));
    finalColor = mix(finalColor, darkHot, smoothstep(0.62, 1.0, lum));
    finalColor = mix(finalColor, vec3(1.0, 0.98, 0.90), max(vHover * 0.85, vCoreGlow * 0.35));

    float finalAlpha = (0.14 + lum * 0.82 + vHover * 0.35 + vCoreGlow * 0.22) * alphaShape;

    // Outer halo points (vBand < 0.0) are subtler
    if (vBand < -0.5) {
      finalAlpha *= 0.42;
    }

    gl_FragColor = vec4(finalColor, clamp(finalAlpha, 0.0, 1.0));
  }
`;

export class PortfolioScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reducedMotion = this.motionQuery.matches;
    this.pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.ndcPointer = new THREE.Vector2(99, 99);
    this.raycaster = new THREE.Raycaster();
    this.hoverPoint = new THREE.Vector3(0, 0, 2);
    this.targetHoverPoint = new THREE.Vector3(0, 0, 2);
    this.hoverStrength = 0;
    this.targetHoverStrength = 0;
    this.touchPulseTimer = 0;
    this.isSphereRightPressed = false;
    this.pressScale = 1.0;

    this.scrollProgress = 0;
    this.elapsed = 0;
    this.viewportWidth = 0;
    this.viewportHeight = 0;
    this.aspect = 1;
    this.isNarrow = false;
    this.isTouchDevice = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    this.baseCameraZ = 7.6;
    this.worldHitSphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
    this.rayHitPoint = new THREE.Vector3();
    this.canvasRect = { left: 0, top: 0, width: 1, height: 1 };

    this.initRenderer();
    this.initScene();
    this.initParticleGlobe();
    this.initAmbientDust();
    this.updateViewportMetrics(true);
    this.bindEvents();
  }

  getViewportSize() {
    const host = this.canvas.parentElement;
    const width = Math.max(host ? host.clientWidth : window.innerWidth, 1);
    const height = Math.max(host ? host.clientHeight : window.innerHeight, 1);
    return { width, height };
  }

  updateViewportMetrics(force = false) {
    const { width, height } = this.getViewportSize();
    const maxDpr = this.isTouchDevice ? 1.5 : 2;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDpr);

    // Ignore minor vertical-only fluctuations caused by mobile browser URL bar show/hide during scroll
    if (
      !force &&
      this.isTouchDevice &&
      width === this.viewportWidth &&
      Math.abs(height - this.viewportHeight) < 160 &&
      pixelRatio === this.pixelRatio
    ) {
      return;
    }

    if (
      !force &&
      width === this.viewportWidth &&
      height === this.viewportHeight &&
      pixelRatio === this.pixelRatio
    ) {
      return;
    }

    this.viewportWidth = width;
    this.viewportHeight = height;
    this.aspect = width / height;
    this.isNarrow = width < 960 || this.aspect < 1.05;
    this.pixelRatio = pixelRatio;

    const rect = this.canvas.getBoundingClientRect();
    this.canvasRect = {
      left: rect.left,
      top: rect.top,
      width: Math.max(rect.width, 1),
      height: Math.max(rect.height, 1),
    };

    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();

    // Ensure full globe + halo always fits cleanly with breathing room on narrow/portrait/desktop-mode phone screens
    const minVisibleWidth = 4.4;
    const minZForWidth = minVisibleWidth / (2 * TAN_HALF_FOV * Math.max(this.aspect, 0.36));
    this.baseCameraZ = Math.max(7.6, minZForWidth);
    this.camera.position.z = this.baseCameraZ;

    // Keep CSS sizing in stylesheet (100% x 100%) and match WebGL buffer 1:1 to avoid any squashing
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);

    if (this.globeMaterial) {
      this.globeMaterial.uniforms.uPixelRatio.value = this.pixelRatio;
    }
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setClearColor(0x000000, 0);
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.1, 100);
    this.camera.position.set(0, 0, this.baseCameraZ);
  }

  initParticleGlobe() {
    this.rig = new THREE.Group();
    this.scene.add(this.rig);

    // Invisible sphere for accurate pointer hover raycasting
    const hitGeo = new THREE.SphereGeometry(1.2, 32, 32);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitSphere = new THREE.Mesh(hitGeo, hitMat);
    this.rig.add(this.hitSphere);

    const sphereCount = this.isTouchDevice ? 8500 : 12500;
    const bandCount = this.isTouchDevice ? 4200 : 6000;
    const haloCount = this.isTouchDevice ? 1200 : 2000;
    const totalCount = sphereCount + bandCount + haloCount;

    const positions = new Float32Array(totalCount * 3);
    const targetPositions = new Float32Array(totalCount * 3);
    const sizes = new Float32Array(totalCount);
    const randoms = new Float32Array(totalCount);
    const bands = new Float32Array(totalCount);
    const ringAngles = new Float32Array(totalCount);
    const orbitIndices = new Float32Array(totalCount);
    const orbitAngles = new Float32Array(totalCount);

    const radius = GLOBE_RADIUS;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    // 1. Main dense Fibonacci sphere with subtle organic jitter
    let idx = 0;
    for (let i = 0; i < sphereCount; i++) {
      const y = 1 - (i / (sphereCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i + (Math.random() - 0.5) * 0.08;

      const radialJitter = radius + (Math.random() - 0.5) * 0.05;
      const x = Math.cos(theta) * rAtY * radialJitter;
      const z = Math.sin(theta) * rAtY * radialJitter;
      const py = y * radialJitter;

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = py;
      positions[idx * 3 + 2] = z;

      targetPositions[idx * 3] = x;
      targetPositions[idx * 3 + 1] = py;
      targetPositions[idx * 3 + 2] = z;

      sizes[idx] = 0.7 + Math.random() * 0.9;
      randoms[idx] = Math.random();
      bands[idx] = 0.0;
      idx++;
    }

    // 2. Luminous golden circular strip -> flows inward to exact center -> forms Atomic Core
    const bandTilt = new THREE.Euler(0.18, 0.0, -0.14);
    const ringAxis = new THREE.Vector3(0, 1, 0).applyEuler(bandTilt).normalize();
    const ringVec = new THREE.Vector3();

    const nucleusCount = 2100;
    const nucleusRadius = 0.15;

    for (let i = 0; i < bandCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const lat = (Math.random() + Math.random() - 1.0) * 0.18;
      const r = radius + 0.02 + (Math.random() - 0.5) * 0.12;

      ringVec.set(
        Math.cos(angle) * Math.cos(lat) * r,
        Math.sin(lat) * r,
        Math.sin(angle) * Math.cos(lat) * r
      );
      ringVec.applyEuler(bandTilt);

      positions[idx * 3] = ringVec.x;
      positions[idx * 3 + 1] = ringVec.y;
      positions[idx * 3 + 2] = ringVec.z;

      if (i < nucleusCount) {
        // Dense central atomic nucleus sphere
        const u = Math.random();
        const v = Math.random();
        const nTheta = 2 * Math.PI * u;
        const nPhi = Math.acos(2 * v - 1);
        const nr = Math.pow(Math.random(), 0.55) * nucleusRadius;

        targetPositions[idx * 3] = nr * Math.sin(nPhi) * Math.cos(nTheta);
        targetPositions[idx * 3 + 1] = nr * Math.cos(nPhi);
        targetPositions[idx * 3 + 2] = nr * Math.sin(nPhi) * Math.sin(nTheta);

        orbitIndices[idx] = -1.0;
        orbitAngles[idx] = 0.0;
        sizes[idx] = 0.95 + Math.random() * 1.2;
      } else {
        // 3 intersecting elliptical atomic electron orbitals
        const orbitalParticleIdx = i - nucleusCount;
        orbitIndices[idx] = orbitalParticleIdx % 3;
        orbitAngles[idx] = Math.random() * Math.PI * 2;
        sizes[idx] = 0.85 + Math.random() * 1.1;
      }

      randoms[idx] = Math.random();
      bands[idx] = 1.0;
      ringAngles[idx] = angle;
      idx++;
    }

    // 3. Outer subtle atmospheric particle halo
    for (let i = 0; i < haloCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = radius * (1.06 + Math.pow(Math.random(), 1.3) * 0.34);

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.cos(phi);
      const z = r * Math.sin(phi) * Math.sin(theta);

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      targetPositions[idx * 3] = x;
      targetPositions[idx * 3 + 1] = y;
      targetPositions[idx * 3 + 2] = z;

      sizes[idx] = 0.55 + Math.random() * 0.7;
      randoms[idx] = Math.random();
      bands[idx] = -1.0;
      idx++;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aTargetPos", new THREE.BufferAttribute(targetPositions, 3));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("aRandom", new THREE.BufferAttribute(randoms, 1));
    geometry.setAttribute("aBand", new THREE.BufferAttribute(bands, 1));
    geometry.setAttribute("aRingAngle", new THREE.BufferAttribute(ringAngles, 1));
    geometry.setAttribute("aOrbitIdx", new THREE.BufferAttribute(orbitIndices, 1));
    geometry.setAttribute("aOrbitAngle", new THREE.BufferAttribute(orbitAngles, 1));

    this.globeMaterial = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.pixelRatio },
        uHoverPoint: { value: new THREE.Vector3(0, 0, 2) },
        uHoverStrength: { value: 0 },
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 },
        uRingAxis: { value: ringAxis },
      },
    });

    this.globePoints = new THREE.Points(geometry, this.globeMaterial);
    this.rig.add(this.globePoints);
  }

  initAmbientDust() {
    const count = 320;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12 - 4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    this.dustMaterial = new THREE.PointsMaterial({
      size: 0.032,
      color: 0xf5c16c,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });

    this.dust = new THREE.Points(geo, this.dustMaterial);
    this.scene.add(this.dust);
  }

  bindEvents() {
    this.onPointerMove = (e) => {
      if (e.pointerType === "touch") return;
      const nx = ((e.clientX - this.canvasRect.left) / this.canvasRect.width) * 2 - 1;
      const ny = -((e.clientY - this.canvasRect.top) / this.canvasRect.height) * 2 + 1;
      this.pointer.targetX = nx;
      this.pointer.targetY = ny;
      this.ndcPointer.set(nx, ny);
    };

    this.onPointerLeave = () => {
      this.targetHoverStrength = 0;
      this.ndcPointer.set(99, 99);
    };

    this.onPointerDown = (e) => {
      const nx = ((e.clientX - this.canvasRect.left) / this.canvasRect.width) * 2 - 1;
      const ny = -((e.clientY - this.canvasRect.top) / this.canvasRect.height) * 2 + 1;
      this.ndcPointer.set(nx, ny);

      if (e.pointerType === "touch") {
        this.pointer.targetX = nx * 0.5;
        this.pointer.targetY = ny * 0.5;
        if (this.intersectGlobeSphere()) {
          const localHit = this.globePoints.worldToLocal(this.rayHitPoint.clone());
          this.targetHoverPoint.copy(localHit);
          this.touchPulseTimer = 0.7;
          this.targetHoverStrength = 1.0;
        }
        return;
      }

      if (e.button === 2 && this.intersectGlobeSphere()) {
        this.isSphereRightPressed = true;
      }
    };

    this.onMotionChange = (e) => {
      this.reducedMotion = e.matches;
      if (this.globeMaterial) {
        this.globeMaterial.uniforms.uReducedMotion.value = this.reducedMotion ? 1.0 : 0.0;
      }
    };

    if (this.motionQuery.addEventListener) {
      this.motionQuery.addEventListener("change", this.onMotionChange);
    }

    this.onPointerUp = (e) => {
      if (e.button === 2) {
        this.isSphereRightPressed = false;
      }
    };

    this.onWindowBlur = () => {
      this.isSphereRightPressed = false;
    };

    this.onContextMenu = (e) => {
      const nx = ((e.clientX - this.canvasRect.left) / this.canvasRect.width) * 2 - 1;
      const ny = -((e.clientY - this.canvasRect.top) / this.canvasRect.height) * 2 + 1;
      this.ndcPointer.set(nx, ny);
      if (this.isSphereRightPressed || this.intersectGlobeSphere()) {
        e.preventDefault();
      }
    };

    this.onResize = () => {
      this.updateViewportMetrics();
    };

    if ("ResizeObserver" in window && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.updateViewportMetrics());
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", this.onResize, { passive: true });
    }

    window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    window.addEventListener("pointerleave", this.onPointerLeave, { passive: true });
    window.addEventListener("pointerdown", this.onPointerDown, { passive: true });
    window.addEventListener("pointerup", this.onPointerUp, { passive: true });
    window.addEventListener("pointercancel", this.onWindowBlur, { passive: true });
    window.addEventListener("blur", this.onWindowBlur, { passive: true });
    window.addEventListener("contextmenu", this.onContextMenu);
    window.addEventListener("resize", this.onResize, { passive: true });
  }

  setScrollProgress(progress) {
    this.scrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
  }

  intersectGlobeSphere() {
    if (this.ndcPointer.x > 1.5 || this.ndcPointer.y > 1.5) return false;
    this.worldHitSphere.center.copy(this.rig.position);
    this.worldHitSphere.radius = 1.2 * this.rig.scale.x;
    this.raycaster.setFromCamera(this.ndcPointer, this.camera);
    return this.raycaster.ray.intersectSphere(this.worldHitSphere, this.rayHitPoint) !== null;
  }

  updateHoverRaycast() {
    if (this.touchPulseTimer > 0) {
      this.targetHoverStrength = 1.0;
      return;
    }

    if (this.intersectGlobeSphere()) {
      const localHit = this.globePoints.worldToLocal(this.rayHitPoint.clone());
      this.targetHoverPoint.copy(localHit);
      this.targetHoverStrength = 1.0;
    } else {
      this.targetHoverStrength = 0.0;
    }
  }

  update(dt) {
    const safeDt = Math.min(dt, 0.05);
    this.elapsed += safeDt;

    if (this.touchPulseTimer > 0) {
      this.touchPulseTimer = Math.max(0, this.touchPulseTimer - safeDt);
      if (this.touchPulseTimer === 0) {
        this.ndcPointer.set(99, 99);
      }
    }

    this.pointer.x = damp(this.pointer.x, this.pointer.targetX, 5.0, safeDt);
    this.pointer.y = damp(this.pointer.y, this.pointer.targetY, 5.0, safeDt);

    const frame = sampleKeyframes(this.scrollProgress);
    const responsiveScale = this.isNarrow ? 0.72 : 1.0;

    // Dynamically keep the globe + outer halo inside the visible horizontal frustum on all screens
    const targetZ = frame.z;
    const distFromCamera = this.baseCameraZ - targetZ;
    const halfVisibleW = distFromCamera * TAN_HALF_FOV * this.aspect;
    const globeOuterRadius = GLOBE_RADIUS * 1.24 * frame.scale * responsiveScale;
    const safeMaxX = Math.max(0, Math.min(2.05, halfVisibleW - globeOuterRadius - 0.12));

    const targetX = frame.swing * safeMaxX + this.pointer.x * (this.isNarrow ? 0.05 : 0.14);
    const targetY =
      frame.y +
      (this.reducedMotion ? 0 : Math.sin(this.elapsed * 0.75) * 0.07) +
      this.pointer.y * (this.isNarrow ? 0.06 : 0.1);

    this.rig.position.x = damp(this.rig.position.x, targetX, 4.2, safeDt);
    this.rig.position.y = damp(this.rig.position.y, targetY, 4.2, safeDt);
    this.rig.position.z = damp(this.rig.position.z, targetZ, 4.2, safeDt);

    const targetPressScale = this.isSphereRightPressed ? 0.62 : 1.0;
    this.pressScale = damp(this.pressScale, targetPressScale, 10.0, safeDt);

    const nextScale = damp(
      this.rig.scale.x,
      frame.scale * responsiveScale * this.pressScale,
      9.0,
      safeDt
    );
    this.rig.scale.setScalar(nextScale);

    if (!this.reducedMotion) {
      this.globePoints.rotation.y += safeDt * (0.11 + this.hoverStrength * 0.16);
      this.dust.rotation.y = this.elapsed * 0.018 + this.pointer.x * 0.05;
    }

    this.rig.rotation.x = damp(this.rig.rotation.x, this.pointer.y * 0.14 + 0.08, 4.0, safeDt);
    this.rig.rotation.y = damp(
      this.rig.rotation.y,
      this.pointer.x * 0.2 + this.scrollProgress * Math.PI * 0.7,
      4.0,
      safeDt
    );

    // Update raycast & shader uniforms for hover dispersion
    this.rig.updateMatrixWorld(true);
    this.updateHoverRaycast();

    this.hoverPoint.x = damp(this.hoverPoint.x, this.targetHoverPoint.x, 12.0, safeDt);
    this.hoverPoint.y = damp(this.hoverPoint.y, this.targetHoverPoint.y, 12.0, safeDt);
    this.hoverPoint.z = damp(this.hoverPoint.z, this.targetHoverPoint.z, 12.0, safeDt);
    this.hoverStrength = damp(this.hoverStrength, this.targetHoverStrength, 7.5, safeDt);

    this.globeMaterial.uniforms.uTime.value = this.elapsed;
    this.globeMaterial.uniforms.uHoverPoint.value.copy(this.hoverPoint);
    this.globeMaterial.uniforms.uHoverStrength.value = this.hoverStrength;

    this.camera.position.x = damp(this.camera.position.x, this.pointer.x * 0.12, 3.0, safeDt);
    this.camera.position.y = damp(this.camera.position.y, this.pointer.y * 0.09, 3.0, safeDt);
    this.camera.position.z = damp(this.camera.position.z, this.baseCameraZ, 6.0, safeDt);
    this.camera.lookAt(0, 0, 0);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (window.visualViewport) {
      window.visualViewport.removeEventListener("resize", this.onResize);
    }
    if (this.motionQuery && this.motionQuery.removeEventListener && this.onMotionChange) {
      this.motionQuery.removeEventListener("change", this.onMotionChange);
    }
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerleave", this.onPointerLeave);
    window.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onWindowBlur);
    window.removeEventListener("blur", this.onWindowBlur);
    window.removeEventListener("contextmenu", this.onContextMenu);
    window.removeEventListener("resize", this.onResize);
    this.renderer.dispose();
  }
}
