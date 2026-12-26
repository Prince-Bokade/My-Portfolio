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
  uniform float uMorph;

  attribute float aSize;
  attribute float aRandom;
  attribute float aBand;
  attribute vec3 aTargetPos;
  attribute float aGyroMeta;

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

  void main() {
    vRandom = aRandom;
    vBand = aBand;
    vCoreGlow = 0.0;

    // 1. Sphere state position
    vec3 spherePos = position;
    if (uReducedMotion < 0.5) {
      if (aBand > 0.5) {
        spherePos = rotateAround(spherePos, uRingAxis, uTime * 0.34);
      }
      vec3 sphereDir = normalize(spherePos + vec3(0.0001));
      float wave = sin(uTime * 1.3 + aRandom * 6.2831 + spherePos.y * 2.4) * 0.016;
      spherePos += sphereDir * wave * (0.65 + max(aBand, 0.0) * 0.45);
    }

    // 2. Quantum Gyroscope state position (core, 3 nested gimbal particle rings, axial pins, field halo)
    vec3 gyroPos = aTargetPos;
    float role = aGyroMeta;
    if (uReducedMotion < 0.5) {
      if (role < 0.5) {
        // Pulsing quantum core cloud
        float pulse = 1.0 + 0.1 * sin(uTime * 3.8 + aRandom * 2.0);
        gyroPos = rotateAround(gyroPos * pulse, normalize(vec3(0.3, 1.0, 0.2)), uTime * 1.4);
        vCoreGlow = 0.9 + 0.1 * sin(uTime * 3.8 + aRandom * 6.2831);
      } else if (role < 1.5) {
        // Outer gimbal sparkle stream
        gyroPos = rotateAround(gyroPos, vec3(0.0, 1.0, 0.0), uTime * 0.35);
        vCoreGlow = 0.45 + 0.35 * pow(max(0.001, 0.5 + 0.5 * sin(uTime * 2.2 + aRandom * 18.0)), 4.0);
      } else if (role < 2.5) {
        // Middle gimbal sparkle stream
        gyroPos = rotateAround(gyroPos, vec3(0.0, 1.0, 0.0), uTime * 0.35);
        gyroPos = rotateAround(gyroPos, vec3(1.0, 0.0, 0.0), uTime * 0.65);
        vCoreGlow = 0.52 + 0.38 * pow(max(0.001, 0.5 + 0.5 * sin(uTime * 2.8 + aRandom * 18.0)), 4.0);
      } else if (role < 3.5) {
        // Inner gimbal sparkle stream
        gyroPos = rotateAround(gyroPos, vec3(0.0, 1.0, 0.0), uTime * 0.35);
        gyroPos = rotateAround(gyroPos, vec3(1.0, 0.0, 0.0), uTime * 0.65);
        gyroPos = rotateAround(gyroPos, vec3(0.0, 0.0, 1.0), -uTime * 1.1);
        vCoreGlow = 0.6 + 0.4 * pow(max(0.001, 0.5 + 0.5 * sin(uTime * 3.5 + aRandom * 18.0)), 4.0);
      } else {
        // Subtle ambient quantum field halo
        gyroPos = rotateAround(gyroPos, vec3(0.0, 1.0, 0.0), -uTime * 0.12);
        vCoreGlow = 0.2;
      }
    }

    // Staggered vortex morph between Sphere and Quantum Gyroscope
    float delay = aRandom * 0.24 + (0.5 + 0.5 * sin(position.y * 2.6 + position.x * 2.0)) * 0.12;
    float p = clamp((uMorph - delay) / 0.64, 0.0, 1.0);
    float morphT = p * p * (3.0 - 2.0 * p);

    float swirl = sin(morphT * 3.14159265);
    vec3 pos = mix(spherePos, gyroPos, morphT);
    if (swirl > 0.001) {
      pos = rotateAround(pos, vec3(0.0, 1.0, 0.0), swirl * (2.1 + aRandom * 0.9));
      pos += normalize(pos + vec3(0.0001)) * (swirl * 0.12 * (aRandom - 0.35));
    }
    vCoreGlow = max(vCoreGlow * morphT, swirl * 0.65);

    vec3 radialDir = normalize(pos + vec3(0.0001));

    // Interactive hover dispersion & swirl around 3D raycast intersection
    float hoverDist = distance(pos, uHoverPoint);
    float hoverRadius = mix(0.72, 0.92, morphT);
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
    const gyroMeta = new Float32Array(totalCount);

    const radius = GLOBE_RADIUS;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    // 1. Main dense Fibonacci sphere positions
    let idx = 0;
    for (let i = 0; i < sphereCount; i++) {
      const y = 1 - (i / (sphereCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i + (Math.random() - 0.5) * 0.08;
      const radialJitter = radius + (Math.random() - 0.5) * 0.05;

      positions[idx * 3] = Math.cos(theta) * rAtY * radialJitter;
      positions[idx * 3 + 1] = y * radialJitter;
      positions[idx * 3 + 2] = Math.sin(theta) * rAtY * radialJitter;

      sizes[idx] = 0.7 + Math.random() * 0.9;
      randoms[idx] = Math.random();
      bands[idx] = 0.0;
      idx++;
    }

    // 2. Luminous golden equatorial strip
    const bandTilt = new THREE.Euler(0.18, 0.0, -0.14);
    const ringAxis = new THREE.Vector3(0, 1, 0).applyEuler(bandTilt).normalize();
    const ringVec = new THREE.Vector3();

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

      sizes[idx] = 0.85 + Math.random() * 1.15;
      randoms[idx] = Math.random();
      bands[idx] = 1.0;
      idx++;
    }

    // 3. Outer subtle atmospheric particle halo
    for (let i = 0; i < haloCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = radius * (1.06 + Math.pow(Math.random(), 1.3) * 0.34);

      positions[idx * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[idx * 3 + 1] = r * Math.cos(phi);
      positions[idx * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      sizes[idx] = 0.55 + Math.random() * 0.7;
      randoms[idx] = Math.random();
      bands[idx] = -1.0;
      idx++;
    }

    // 4. Target Quantum Gyroscope positions across all particles
    const coreEnd = Math.floor(totalCount * 0.18);
    const outerEnd = Math.floor(totalCount * 0.44);
    const midEnd = Math.floor(totalCount * 0.68);
    const innerEnd = Math.floor(totalCount * 0.88);

    for (let i = 0; i < totalCount; i++) {
      let tx = 0;
      let ty = 0;
      let tz = 0;
      let role = 0.0;

      if (i < coreEnd) {
        // Dense pulsing Quantum Core sphere at center
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const r = Math.pow(Math.random(), 0.55) * 0.24;
        tx = r * Math.sin(phi) * Math.cos(theta);
        ty = r * Math.cos(phi);
        tz = r * Math.sin(phi) * Math.sin(theta);
        role = 0.0;
      } else if (i < outerEnd) {
        // Outer Gimbal Ring (vertical XY plane, radius 1.18)
        const a = Math.random() * Math.PI * 2;
        const jr = 1.18 + (Math.random() - 0.5) * 0.07;
        tx = Math.cos(a) * jr;
        ty = Math.sin(a) * jr;
        tz = (Math.random() - 0.5) * 0.05;
        role = 1.0;
      } else if (i < midEnd) {
        // Middle Gimbal Ring (XZ plane, radius 0.90)
        const a = Math.random() * Math.PI * 2;
        const jr = 0.90 + (Math.random() - 0.5) * 0.06;
        tx = Math.cos(a) * jr;
        ty = (Math.random() - 0.5) * 0.04;
        tz = Math.sin(a) * jr;
        role = 2.0;
      } else if (i < innerEnd) {
        // Inner Gimbal Ring (YZ plane, radius 0.62)
        const a = Math.random() * Math.PI * 2;
        const jr = 0.62 + (Math.random() - 0.5) * 0.05;
        tx = (Math.random() - 0.5) * 0.04;
        ty = Math.cos(a) * jr;
        tz = Math.sin(a) * jr;
        role = 3.0;
      } else {
        // Spherical quantum energy field halo
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const r = 1.24 + Math.pow(Math.random(), 1.4) * 0.36;
        tx = r * Math.sin(phi) * Math.cos(theta);
        ty = r * Math.cos(phi);
        tz = r * Math.sin(phi) * Math.sin(theta);
        role = 4.0;
      }

      targetPositions[i * 3] = tx;
      targetPositions[i * 3 + 1] = ty;
      targetPositions[i * 3 + 2] = tz;
      gyroMeta[i] = role;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aTargetPos", new THREE.BufferAttribute(targetPositions, 3));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("aRandom", new THREE.BufferAttribute(randoms, 1));
    geometry.setAttribute("aBand", new THREE.BufferAttribute(bands, 1));
    geometry.setAttribute("aGyroMeta", new THREE.BufferAttribute(gyroMeta, 1));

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
        uMorph: { value: 0 },
      },
    });

    this.globePoints = new THREE.Points(geometry, this.globeMaterial);
    this.rig.add(this.globePoints);

    this.initQuantumGyroscope3D();
  }

  initQuantumGyroscope3D() {
    this.gyroGroup = new THREE.Group();
    this.gyroGroup.visible = false;

    this.gyroCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffefc9,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.gyroRingMat = new THREE.MeshBasicMaterial({
      color: 0xf5c16c,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.gyroGlowMat = new THREE.MeshBasicMaterial({
      color: 0xe08a38,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Nested true 3D gimbal hierarchy: outer -> middle -> inner -> pulsing core
    this.gyroOuter = new THREE.Group();
    const outerCore = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.016, 16, 128), this.gyroRingMat);
    const outerGlow = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.042, 12, 128), this.gyroGlowMat);
    this.gyroOuter.add(outerCore, outerGlow);

    // Outer polar axle pivot pins (connecting outer to middle)
    const pinGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.28, 12);
    const outerPinTop = new THREE.Mesh(pinGeo, this.gyroCoreMat);
    outerPinTop.position.set(0, 1.04, 0);
    const outerPinBot = new THREE.Mesh(pinGeo, this.gyroCoreMat);
    outerPinBot.position.set(0, -1.04, 0);
    this.gyroOuter.add(outerPinTop, outerPinBot);

    // Outer gimbal cardinal glowing nodes
    const nodeGeo = new THREE.SphereGeometry(0.045, 14, 14);
    [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
      const node = new THREE.Mesh(nodeGeo, this.gyroCoreMat);
      node.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0);
      this.gyroOuter.add(node);
    });

    this.gyroMiddle = new THREE.Group();
    const midCore = new THREE.Mesh(new THREE.TorusGeometry(0.90, 0.014, 16, 128), this.gyroRingMat);
    midCore.rotation.x = Math.PI * 0.5;
    const midGlow = new THREE.Mesh(new THREE.TorusGeometry(0.90, 0.036, 12, 128), this.gyroGlowMat);
    midGlow.rotation.x = Math.PI * 0.5;
    this.gyroMiddle.add(midCore, midGlow);

    // Middle axle pivot pins along X (connecting middle to inner)
    const midPinGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.28, 12);
    const midPinL = new THREE.Mesh(midPinGeo, this.gyroCoreMat);
    midPinL.rotation.z = Math.PI * 0.5;
    midPinL.position.set(-0.76, 0, 0);
    const midPinR = new THREE.Mesh(midPinGeo, this.gyroCoreMat);
    midPinR.rotation.z = Math.PI * 0.5;
    midPinR.position.set(0.76, 0, 0);
    this.gyroMiddle.add(midPinL, midPinR);

    this.gyroInner = new THREE.Group();
    const innerCore = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.013, 16, 96), this.gyroCoreMat);
    innerCore.rotation.y = Math.PI * 0.5;
    const innerGlow = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 12, 96), this.gyroGlowMat);
    innerGlow.rotation.y = Math.PI * 0.5;
    this.gyroInner.add(innerCore, innerGlow);

    // Quantum inner energy core + soft halo shell + miniature quantum ring
    this.gyroCoreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 24), this.gyroCoreMat);
    const coreHalo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), this.gyroGlowMat);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.008, 10, 64), this.gyroCoreMat);
    coreRing.rotation.x = 0.72;
    this.gyroInner.add(this.gyroCoreMesh, coreHalo, coreRing);

    this.gyroMiddle.add(this.gyroInner);
    this.gyroOuter.add(this.gyroMiddle);
    this.gyroGroup.add(this.gyroOuter);
    this.globePoints.add(this.gyroGroup);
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

    // 24s automatic cycle: Sphere (0..3s) -> Vortex Morph (3..8.5s) -> Quantum Gyroscope (8.5..19.5s) -> Sphere (24s)
    const cycle = this.elapsed % 24.0;
    let morphGlobal = 0.0;
    if (this.reducedMotion) {
      morphGlobal = 1.0;
    } else if (cycle >= 3.0 && cycle < 8.5) {
      const k = (cycle - 3.0) / 5.5;
      morphGlobal = k * k * (3 - 2 * k);
    } else if (cycle >= 8.5 && cycle < 19.5) {
      morphGlobal = 1.0;
    } else if (cycle >= 19.5) {
      const k = (cycle - 19.5) / 4.5;
      morphGlobal = 1.0 - k * k * (3 - 2 * k);
    }
    this.globeMaterial.uniforms.uMorph.value = morphGlobal;

    if (this.gyroGroup) {
      const gyroVis = THREE.MathUtils.smoothstep(morphGlobal, 0.32, 0.96);
      this.gyroGroup.visible = gyroVis > 0.005;
      if (this.gyroGroup.visible) {
        const hoverBoost = 1.0 + this.hoverStrength * 0.3;
        this.gyroGroup.scale.setScalar(
          THREE.MathUtils.lerp(0.68, 1.0, gyroVis) * (1.0 + this.hoverStrength * 0.03)
        );
        this.gyroCoreMat.opacity = Math.min(0.92 * gyroVis * hoverBoost, 1.0);
        this.gyroRingMat.opacity = Math.min(0.76 * gyroVis * hoverBoost, 0.95);
        this.gyroGlowMat.opacity = Math.min(0.18 * gyroVis * hoverBoost, 0.38);

        if (!this.reducedMotion) {
          const speedBoost = 1.0 + this.hoverStrength * 0.65;
          this.gyroOuter.rotation.y += safeDt * 0.35 * speedBoost;
          this.gyroMiddle.rotation.x += safeDt * 0.65 * speedBoost;
          this.gyroInner.rotation.z -= safeDt * 1.1 * speedBoost;
          this.gyroCoreMesh.scale.setScalar(1.0 + Math.sin(this.elapsed * 3.8) * 0.08);
        }
      }
    }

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
