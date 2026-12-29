/**
 * 《社會勇者傳說》歧路旅人風 HD-2D（Octopath Traveler-inspired）Three.js 3D 渲染引擎
 * 檔案：js/hd2d_renderer.js
 * 匯出：window.U3_HD2D
 *
 * 特色：
 * 1. 真 3D 透視傾斜攝影機（支援 經典 42° / 電影 32° / 俯瞰 54° 三段視角即時切換）。
 * 2. 原版高清像素磚片烘焙成 3D 地面貼圖，搭配凹陷動態反光水面、3D 立體石牆／岩壁、
 *    3D 木板橋與護欄、3D 十字交錯像素樹林、3D 階梯發光傳送陣、3D 暖燈補給攤。
 * 3. 全部 40 座知識地標皆具 3D 階梯石座＋雙側發光燈柱＋HD-2D 清晰立牌＋即時 3D 軟陰影。
 * 4. 主角 5 層紙娃娃、7 組 NPC、一般怪與魔王全面立體化（隨身提燈暖光、揮砍 3D 閃光、魔王魔法陣）。
 * 5. 12 分區專屬日夜／黃昏／地城光影與大氣霧、體積陽光光束（God Rays）、3D 漂浮微粒。
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const CANVAS_W = 1280;
const CANVAS_H = 800;

/* ---------- 1. 三段 3D 鏡頭視角預設 ---------- */
const CAMERA_MODES = {
  classic:   { key: 'classic',   label: '🎥 視角：經典 42°', dist: 14.5, height: 12.6, lookZOffset: -0.3 },
  cinematic: { key: 'cinematic', label: '🎥 視角：電影 32°', dist: 15.8, height: 9.4,  lookZOffset: -0.9 },
  top:       { key: 'top',       label: '🎥 視角：俯瞰 54°', dist: 11.2, height: 15.6, lookZOffset: -0.1 }
};
const CAMERA_MODE_ORDER = ['classic', 'cinematic', 'top'];

/* ---------- 2. 12 分區《歧路旅人》專屬光影氛圍表 ---------- */
const ZONE_HD2D_MOODS = {
  zone_1_energy: {
    bgHex: 0x223029, fogColor: 0x293930, fogNear: 18, fogFar: 46,
    sunColor: 0xfff0cc, sunIntensity: 2.35, sunOffset: [-10, 17, 7],
    hemiSky: 0xffeec8, hemiGround: 0x3b4a33, hemiIntensity: 0.92,
    heroLightColor: 0xffd584, heroLightIntensity: 1.5, heroLightDist: 5.5,
    godRayColor: 0xffe29a, godRayOpacity: 0.21,
    particleColor: 0xffe8a3, waterColor: 0x1e7e9e, isDark: false,
    wallTopHex: 0x6f5d48, wallFaceHex: 0x4c3f31, groundBase: '#2f653c', groundAlt: '#387447', pathHex: '#cbb07f'
  },
  zone_2_biotech: {
    bgHex: 0x162b2c, fogColor: 0x1d3839, fogNear: 17, fogFar: 45,
    sunColor: 0xe6fff5, sunIntensity: 2.1, sunOffset: [-9, 16, 8],
    hemiSky: 0xbde8e4, hemiGround: 0x203a38, hemiIntensity: 0.95,
    heroLightColor: 0x99f6e4, heroLightIntensity: 1.6, heroLightDist: 5.8,
    godRayColor: 0xa7f3d0, godRayOpacity: 0.18,
    particleColor: 0xcffafe, waterColor: 0x0e8db8, isDark: false,
    wallTopHex: 0x4b5c6e, wallFaceHex: 0x32404f, groundBase: '#245850', groundAlt: '#2c685f', pathHex: '#cbd9d1'
  },
  zone_3_media: {
    bgHex: 0x241e27, fogColor: 0x2d2431, fogNear: 16, fogFar: 42,
    sunColor: 0xffc994, sunIntensity: 1.95, sunOffset: [-12, 13, 6],
    hemiSky: 0xd8b4b8, hemiGround: 0x2d2530, hemiIntensity: 0.85,
    heroLightColor: 0xffcb80, heroLightIntensity: 2.1, heroLightDist: 6.5,
    godRayColor: 0xffb978, godRayOpacity: 0.19,
    particleColor: 0xfde68a, waterColor: 0x375f78, isDark: false,
    wallTopHex: 0x5d5662, wallFaceHex: 0x3d3842, groundBase: '#45434c', groundAlt: '#504e58', pathHex: '#b8a995'
  },
  zone_4_ai_sec: {
    bgHex: 0x111c2b, fogColor: 0x162438, fogNear: 15, fogFar: 40,
    sunColor: 0xcbe8ff, sunIntensity: 1.65, sunOffset: [-8, 16, 9],
    hemiSky: 0x7dd3fc, hemiGround: 0x172030, hemiIntensity: 0.78,
    heroLightColor: 0x7dd3fc, heroLightIntensity: 2.4, heroLightDist: 6.8,
    godRayColor: 0x38bdf8, godRayOpacity: 0.16,
    particleColor: 0xbae6fd, waterColor: 0x185d80, isDark: true,
    wallTopHex: 0x3d4f63, wallFaceHex: 0x273444, groundBase: '#27384d', groundAlt: '#30445e', pathHex: '#94a6b8'
  },
  zone_5_future: {
    bgHex: 0x232d2b, fogColor: 0x2d3b37, fogNear: 19, fogFar: 48,
    sunColor: 0xfff5d6, sunIntensity: 2.45, sunOffset: [-10, 18, 6],
    hemiSky: 0xfef3c7, hemiGround: 0x374c45, hemiIntensity: 0.98,
    heroLightColor: 0xfde68a, heroLightIntensity: 1.7, heroLightDist: 6.0,
    godRayColor: 0xfef08a, godRayOpacity: 0.22,
    particleColor: 0xfef08a, waterColor: 0x1f8fa3, isDark: false,
    wallTopHex: 0x7e7664, wallFaceHex: 0x575143, groundBase: '#3d6b56', groundAlt: '#487a62', pathHex: '#dfd0ad'
  },
  zone_4_1_customs: {
    bgHex: 0x2c1b18, fogColor: 0x38221e, fogNear: 16, fogFar: 42,
    sunColor: 0xffc694, sunIntensity: 2.0, sunOffset: [-13, 12, 7],
    hemiSky: 0xfecba1, hemiGround: 0x42241d, hemiIntensity: 0.85,
    heroLightColor: 0xffaa64, heroLightIntensity: 2.4, heroLightDist: 6.8,
    godRayColor: 0xffb36b, godRayOpacity: 0.2,
    particleColor: 0xffb36b, waterColor: 0x296a6d, isDark: false,
    wallTopHex: 0x784c3d, wallFaceHex: 0x523127, groundBase: '#6b4d38', groundAlt: '#785842', pathHex: '#d9c09c'
  },
  zone_4_2_law: {
    bgHex: 0x22252a, fogColor: 0x2b2f36, fogNear: 18, fogFar: 46,
    sunColor: 0xf7f2e4, sunIntensity: 2.25, sunOffset: [-9, 17, 7],
    hemiSky: 0xdbeafe, hemiGround: 0x383a36, hemiIntensity: 0.9,
    heroLightColor: 0xffe4a8, heroLightIntensity: 1.5, heroLightDist: 5.5,
    godRayColor: 0xfef3c7, godRayOpacity: 0.18,
    particleColor: 0xf5ebd2, waterColor: 0x316682, isDark: false,
    wallTopHex: 0x6f6c62, wallFaceHex: 0x4c4a43, groundBase: '#4c524b', groundAlt: '#585f57', pathHex: '#dcd3be'
  },
  zone_4_3_constitution: {
    bgHex: 0x272a28, fogColor: 0x323632, fogNear: 18, fogFar: 46,
    sunColor: 0xffeede, sunIntensity: 2.3, sunOffset: [-10, 16, 7],
    hemiSky: 0xfce7f3, hemiGround: 0x3f4739, hemiIntensity: 0.94,
    heroLightColor: 0xffdfbe, heroLightIntensity: 1.5, heroLightDist: 5.5,
    godRayColor: 0xfde2d2, godRayOpacity: 0.19,
    particleColor: 0xfbcfe8, waterColor: 0x2a7d99, isDark: false,
    wallTopHex: 0x805a4d, wallFaceHex: 0x5c3e35, groundBase: '#3c6844', groundAlt: '#46764f', pathHex: '#dbc39f'
  },
  zone_4_4_tax: {
    bgHex: 0x29251e, fogColor: 0x363026, fogNear: 18, fogFar: 45,
    sunColor: 0xffe4b3, sunIntensity: 2.28, sunOffset: [-12, 14, 7],
    hemiSky: 0xfde68a, hemiGround: 0x453a2c, hemiIntensity: 0.9,
    heroLightColor: 0xffd584, heroLightIntensity: 1.8, heroLightDist: 6.0,
    godRayColor: 0xffd98a, godRayOpacity: 0.2,
    particleColor: 0xfde08c, waterColor: 0x257488, isDark: false,
    wallTopHex: 0x76614c, wallFaceHex: 0x524234, groundBase: '#45633e', groundAlt: '#4f7047', pathHex: '#dec89f'
  },
  zone_4_5_democracy: {
    bgHex: 0x1d2530, fogColor: 0x25303f, fogNear: 19, fogFar: 48,
    sunColor: 0xfff3d9, sunIntensity: 2.32, sunOffset: [-10, 17, 7],
    hemiSky: 0xdbeafe, hemiGround: 0x383a34, hemiIntensity: 0.94,
    heroLightColor: 0xffe5aa, heroLightIntensity: 1.6, heroLightDist: 5.8,
    godRayColor: 0xfef3c7, godRayOpacity: 0.19,
    particleColor: 0xfef3c7, waterColor: 0x2b6e91, isDark: false,
    wallTopHex: 0x7c7464, wallFaceHex: 0x565045, groundBase: '#495854', groundAlt: '#546661', pathHex: '#e3d7be'
  },
  zone_final_corridor: {
    bgHex: 0x262d48, fogColor: 0x2c3554, fogNear: 22, fogFar: 60,
    sunColor: 0xdbeafe, sunIntensity: 1.72, sunOffset: [-8, 17, 7],
    hemiSky: 0x93c5fd, hemiGround: 0x3b4261, hemiIntensity: 1.0,
    heroLightColor: 0xffd584, heroLightIntensity: 2.6, heroLightDist: 9.5,
    godRayColor: 0xbfdbfe, godRayOpacity: 0.16,
    particleColor: 0xfde68a, waterColor: 0x2e5b82, isDark: true,
    wallTopHex: 0x5c6485, wallFaceHex: 0x3e4461, groundBase: '#485070', groundAlt: '#545d80', pathHex: '#9c958b'
  },
  zone_final_boss: {
    bgHex: 0x241219, fogColor: 0x2e1720, fogNear: 18, fogFar: 46,
    sunColor: 0xffb3a6, sunIntensity: 1.35, sunOffset: [0, 15, -7],
    hemiSky: 0x9f3f3f, hemiGround: 0x2c161f, hemiIntensity: 0.78,
    heroLightColor: 0xffcf82, heroLightIntensity: 3.2, heroLightDist: 9.2,
    godRayColor: 0xf87171, godRayOpacity: 0.15,
    particleColor: 0xfb923c, waterColor: 0x382d52, isDark: true,
    wallTopHex: 0x5c3640, wallFaceHex: 0x3b2028, groundBase: '#452832', groundAlt: '#52303c', pathHex: '#945d56'
  }
};

const BOSS_LIGHT_COLORS = {
  boss_energy_golem: 0x38bdf8,
  boss_biotech_golem: 0xa855f7,
  boss_clickfarm_hydra: 0xf97316,
  boss_ai_core: 0xef4444,
  boss_tech_dragon: 0xf43f5e,
  boss_dark_tudigong: 0xf59e0b,
  boss_unbalanced_scale: 0xfacc15,
  boss_bias_shadow: 0xa78bfa,
  boss_tax_blackhole: 0xd97706,
  boss_drunk_speedking: 0xdc2626,
  boss_dark_knowledge: 0xc084fc
};

/* ---------- 3. 引擎狀態 ---------- */
let initialized = false;
let failed = false;
let canvasEl = null;
let renderer = null;
let scene = null;
let camera = null;
let viewCssW = CANVAS_W;
let viewCssH = CANVAS_H;
let lastAspect = CANVAS_W / CANVAS_H;
const baseFovDesktop = 30;
let camMode = 'classic';
let camFocus = new THREE.Vector3(6, 0, 5);
const ZOOM_PRESETS = [
  { label: '1.0x', factor: 1.0, desc: '標準距離' },
  { label: '1.3x', factor: 0.76, desc: '拉近視野' },
  { label: '1.6x', factor: 0.58, desc: '特寫微縮' }
];
let zoomPresetIdx = 0;
let zoomFactorTarget = 1.0;
let curZoomFactor = 1.0;
let currentZoneId = null;
let terrainRefreshedAtCount = -1;

// 光源
let sunLight = null;
let hemiLight = null;
let heroLight = null;
let slashLight = null;
let slashLightFadeUntil = 0;
let burstFx = null;

// 群組容器與合併實例
let worldGroup = null;
let entityGroup = null;
let fxGroup = null;
let waterInstanced = null;
let zoneSharedAssets = null;
let portalRings = [];
let godRayMeshes = [];
let particlePoints = null;
let particleData = [];

// 動態實體映射表
const landmarkMeshes = new Map();
const npcMeshes = new Map();
const monsterMeshes = new Map();
const propMeshes = new Map();
const chestMeshes = new Map();
const dropMeshes = new Map();
let heroMeshObj = null;
let heroTexKey = '';
let unit4PortalMesh = null;
let returnGateMesh = null;

// 貼圖快取
const spriteTexCache = new Map();
const MAX_TEX_CACHE = 260;

// Raycaster 與投影輔助
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const tempVec3 = new THREE.Vector3();
const tempVec2 = new THREE.Vector2();

function getMood(zoneId) {
  return ZONE_HD2D_MOODS[zoneId] || ZONE_HD2D_MOODS.zone_1_energy;
}

/* ---------- 4. 貼圖工具 ---------- */
function getHd2dSpriteTexture(img, cacheKey, targetSize = 192) {
  if (!img) return null;
  const key = String(cacheKey || img.src || '') + '@' + targetSize;
  if (spriteTexCache.has(key)) return spriteTexCache.get(key);

  const srcW = img.naturalWidth || img.width || 0;
  const srcH = img.naturalHeight || img.height || 0;
  if (srcW <= 0 || srcH <= 0) return null;

  if (spriteTexCache.size >= MAX_TEX_CACHE) {
    const oldestKey = spriteTexCache.keys().next().value;
    const oldTex = spriteTexCache.get(oldestKey);
    if (oldTex && oldTex.dispose) oldTex.dispose();
    spriteTexCache.delete(oldestKey);
  }

  const scale = Math.min(targetSize / srcW, targetSize / srcH);
  const w = Math.max(8, Math.round(srcW * scale));
  const h = Math.max(8, Math.round(srcH * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  // 微調對比與飽和讓立牌在 3D 光影下更銳利飽滿
  g.filter = 'contrast(1.06) saturate(1.1)';
  g.drawImage(img, 0, 0, w, h);
  g.filter = 'none';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  spriteTexCache.set(key, tex);
  return tex;
}

function makeProceduralBoxTexture(baseHex, accentHex, mode) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 128, 128);

  if (mode === 'wall_face') {
    g.strokeStyle = 'rgba(0,0,0,0.34)';
    g.lineWidth = 3;
    for (let row = 0; row < 4; row += 1) {
      const y = row * 32;
      g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
      const offset = (row % 2) * 32;
      for (let x = offset; x < 128; x += 64) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
      }
    }
    g.fillStyle = 'rgba(255,244,214,0.08)';
    g.fillRect(0, 0, 128, 10);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(0, 108, 128, 20);
  } else if (mode === 'wall_top') {
    g.fillStyle = accentHex;
    for (let i = 0; i < 42; i += 1) {
      const px = (i * 37) % 120;
      const py = (i * 61) % 120;
      g.fillRect(px, py, 8, 6);
    }
    g.strokeStyle = 'rgba(255,245,215,0.16)';
    g.lineWidth = 4;
    g.strokeRect(2, 2, 124, 124);
  } else if (mode === 'crate') {
    g.strokeStyle = '#4a311e';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 120, 120);
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(8, 8); g.lineTo(120, 120); g.moveTo(120, 8); g.lineTo(8, 120); g.stroke();
    g.strokeStyle = 'rgba(255,232,190,0.2)';
    g.lineWidth = 2;
    g.strokeRect(14, 14, 100, 100);
  } else if (mode === 'awning') {
    for (let i = 0; i < 8; i += 1) {
      g.fillStyle = i % 2 === 0 ? baseHex : accentHex;
      g.fillRect(i * 16, 0, 16, 128);
    }
    g.fillStyle = 'rgba(0,0,0,0.14)';
    g.fillRect(0, 112, 128, 16);
  } else if (mode === 'bridge') {
    g.strokeStyle = 'rgba(40,22,12,0.45)';
    g.lineWidth = 3;
    for (let x = 0; x < 128; x += 21) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGodRayTexture(colorHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  const col = new THREE.Color(colorHex);
  const r = Math.round(col.r * 255), gr = Math.round(col.g * 255), b = Math.round(col.b * 255);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, `rgba(${r},${gr},${b},0.0)`);
  grad.addColorStop(0.25, `rgba(${r},${gr},${b},0.48)`);
  grad.addColorStop(0.65, `rgba(${r},${gr},${b},0.22)`);
  grad.addColorStop(1, `rgba(${r},${gr},${b},0.0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 256);
  // 兩側柔邊
  g.globalCompositeOperation = 'destination-in';
  const hGrad = g.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0, 'rgba(0,0,0,0)');
  hGrad.addColorStop(0.5, 'rgba(0,0,0,1)');
  hGrad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hGrad;
  g.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSoftDotTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,248,220,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeMagicCircleTexture(colorHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const col = new THREE.Color(colorHex);
  const css = `rgb(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)})`;
  g.translate(128, 128);
  g.strokeStyle = css;
  g.lineWidth = 6;
  g.beginPath(); g.arc(0, 0, 112, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3;
  g.setLineDash([12, 8]);
  g.beginPath(); g.arc(0, 0, 92, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.lineWidth = 4;
  for (let s = 0; s < 2; s += 1) {
    g.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const a = (i * Math.PI * 2) / 3 + s * Math.PI;
      const x = Math.cos(a) * 86, y = Math.sin(a) * 86;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFallbackTreeCanvas(mood) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#5c4028';
  g.fillRect(54, 108, 20, 48);
  const baseC = new THREE.Color(mood.groundAlt);
  const dark = '#' + baseC.clone().multiplyScalar(0.62).getHexString();
  const mid = '#' + baseC.clone().multiplyScalar(0.85).getHexString();
  const light = '#' + baseC.clone().lerp(new THREE.Color(0xd9efb8), 0.25).getHexString();
  const blobs = [
    [64, 82, 46, dark], [40, 74, 30, dark], [88, 74, 30, dark],
    [64, 66, 40, mid], [46, 56, 26, mid], [82, 58, 25, mid],
    [58, 44, 24, light], [72, 48, 18, light]
  ];
  blobs.forEach(([x, y, r, col]) => {
    g.fillStyle = col;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  });
  return c;
}

function makeFallbackBushCanvas(mood) {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 80;
  const g = c.getContext('2d');
  const baseC = new THREE.Color(mood.groundAlt);
  const dark = '#' + baseC.clone().multiplyScalar(0.68).getHexString();
  const mid = '#' + baseC.clone().multiplyScalar(0.95).getHexString();
  const light = '#' + baseC.clone().lerp(new THREE.Color(0xddf4b8), 0.28).getHexString();
  [[48, 52, 30, dark], [28, 54, 20, dark], [68, 54, 20, dark],
   [48, 44, 24, mid], [34, 46, 16, mid], [62, 46, 16, mid],
   [44, 34, 14, light]].forEach(([x, y, r, col]) => {
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  });
  return c;
}

/* ---------- 5. 地面貼圖烘焙（支援原版高清像素磚片） ---------- */
function bakeGroundCanvas(zoneId, zMap, dims, art, getLoadedImg) {
  const TILE_PX = 48;
  const W = dims.w;
  const H = dims.h;
  const mood = getMood(zoneId);
  const ts = (art && art.TILESETS && art.TILESETS[zoneId]) || {};
  const c = document.createElement('canvas');
  c.width = W * TILE_PX;
  c.height = H * TILE_PX;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const gImgs = [getLoadedImg(ts.ground_0), getLoadedImg(ts.ground_1), getLoadedImg(ts.ground_2)];
  const pathImg = getLoadedImg(ts.path);
  let loadedCount = 0;
  if (gImgs[0]) loadedCount += 1;
  if (gImgs[1]) loadedCount += 1;
  if (gImgs[2]) loadedCount += 1;
  if (pathImg) loadedCount += 1;

  const tileAt = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H) ? '#' : zMap.grid[ty].charAt(tx);

  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const ch = tileAt(x, y);
      const sx = x * TILE_PX;
      const sy = y * TILE_PX;
      const v = ((x * 7 + y * 13) % 11 === 0) ? 2 : (((x * 3 + y * 5) % 4 === 0) ? 1 : 0);
      const gImg = gImgs[v] || gImgs[0];
      if (gImg) {
        ctx.drawImage(gImg, sx, sy, TILE_PX, TILE_PX);
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? mood.groundBase : mood.groundAlt;
        ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
      }

      if (ch === ',') {
        ctx.fillStyle = 'rgba(255, 248, 224, 0.08)';
        ctx.fillRect(sx + 3, sy + 3, TILE_PX - 6, TILE_PX - 6);
      }

      if (ch === 'p') {
        const n = tileAt(x, y - 1) === 'p' || tileAt(x, y - 1) === '=';
        const s = tileAt(x, y + 1) === 'p' || tileAt(x, y + 1) === '=';
        const w = tileAt(x - 1, y) === 'p' || tileAt(x - 1, y) === '=';
        const e = tileAt(x + 1, y) === 'p' || tileAt(x + 1, y) === '=';
        const pad = 3;
        const rx = sx + (w ? 0 : pad);
        const ry = sy + (n ? 0 : pad);
        const rw = TILE_PX - (w ? 0 : pad) - (e ? 0 : pad);
        const rh = TILE_PX - (n ? 0 : pad) - (s ? 0 : pad);
        const radii = [(!n && !w) ? 10 : 0, (!n && !e) ? 10 : 0, (!s && !e) ? 10 : 0, (!s && !w) ? 10 : 0];
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, radii);
        ctx.clip();
        if (pathImg) ctx.drawImage(pathImg, sx, sy, TILE_PX, TILE_PX);
        else { ctx.fillStyle = mood.pathHex; ctx.fillRect(sx, sy, TILE_PX, TILE_PX); }
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,244,214,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, radii); ctx.stroke();
      } else if (ch === '~' || ch === '=') {
        // 水底深色洞口，由真正的 3D 半透明水面覆蓋於 y=-0.14
        ctx.fillStyle = '#0f2736';
        ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
        // 岸邊白色浪沫邊緣
        ctx.fillStyle = 'rgba(218, 244, 255, 0.35)';
        if (tileAt(x, y - 1) !== '~' && tileAt(x, y - 1) !== '=') ctx.fillRect(sx, sy, TILE_PX, 4);
        if (tileAt(x, y + 1) !== '~' && tileAt(x, y + 1) !== '=') ctx.fillRect(sx, sy + TILE_PX - 4, TILE_PX, 4);
        if (tileAt(x - 1, y) !== '~' && tileAt(x - 1, y) !== '=') ctx.fillRect(sx, sy, 4, TILE_PX);
        if (tileAt(x + 1, y) !== '~' && tileAt(x + 1, y) !== '=') ctx.fillRect(sx + TILE_PX - 4, sy, 4, TILE_PX);
      }
    }
  }
  return { canvas: c, loadedCount };
}

/* ---------- 6. 初始化 Three.js ---------- */
function init(canvas) {
  if (initialized) return true;
  if (failed || !canvas) return false;
  try {
    canvasEl = canvas;
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    const isCompactDevice = (window.innerWidth <= 900) || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.25 : 1.5));
    renderer.setSize(CANVAS_W, CANVAS_H, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(baseFovDesktop, CANVAS_W / CANVAS_H, 0.5, 130);

    // 主光源（帶軟陰影，行動端自動降為 512x512 兼顧流暢度）
    sunLight = new THREE.DirectionalLight(0xfff0cc, 2.2);
    sunLight.castShadow = true;
    const smSize = isCompactDevice ? 512 : 1024;
    sunLight.shadow.mapSize.set(smSize, smSize);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 65;
    sunLight.shadow.camera.left = -18;
    sunLight.shadow.camera.right = 18;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    scene.add(sunLight.target);

    hemiLight = new THREE.HemisphereLight(0xffeec8, 0x3b4a33, 0.9);
    scene.add(hemiLight);

    // 主角隨身暖光（暗黑關卡自動增強如提燈！）
    heroLight = new THREE.PointLight(0xffd584, 1.6, 6.0, 1.5);
    scene.add(heroLight);

    // 揮砍武器瞬間輝光閃光燈
    slashLight = new THREE.PointLight(0xfff0a0, 0, 5.5, 1.6);
    scene.add(slashLight);

    worldGroup = new THREE.Group();
    entityGroup = new THREE.Group();
    fxGroup = new THREE.Group();
    scene.add(worldGroup, entityGroup, fxGroup);

    initialized = true;
    syncViewportSize();
    return true;
  } catch (err) {
    console.warn('[HD-2D] WebGL initialization failed, falling back to 2D:', err);
    failed = true;
    return false;
  }
}

function disposeGroup(group) {
  if (!group) return;
  while (group.children.length > 0) {
    const obj = group.children.pop();
    obj.traverse((child) => {
      if (child.geometry && child.geometry.dispose) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m.userData && m.userData.ownedMap && m.map && m.map.dispose) m.map.dispose();
          if (m.dispose) m.dispose();
        });
      }
    });
  }
}

/* ---------- 7. 建置 3D 靜態分區場景 ---------- */
function buildZone3D(zoneId, zMap, dims, art, getLoadedImg) {
  disposeGroup(worldGroup);
  disposeGroup(entityGroup);
  disposeGroup(fxGroup);

  landmarkMeshes.clear();
  npcMeshes.clear();
  monsterMeshes.clear();
  propMeshes.clear();
  chestMeshes.clear();
  dropMeshes.clear();
  heroMeshObj = null;
  heroTexKey = '';
  unit4PortalMesh = null;
  returnGateMesh = null;
  burstFx = null;
  waterInstanced = null;
  zoneSharedAssets = null;
  portalRings = [];
  godRayMeshes = [];
  particlePoints = null;
  particleData = [];

  const mood = getMood(zoneId);
  const W = dims.w;
  const H = dims.h;

  // 背景與大氣霧
  scene.background = new THREE.Color(mood.bgHex);
  scene.fog = new THREE.Fog(mood.fogColor, mood.fogNear, mood.fogFar);

  // 更新燈光
  sunLight.color.setHex(mood.sunColor);
  sunLight.intensity = mood.sunIntensity;
  hemiLight.color.setHex(mood.hemiSky);
  hemiLight.groundColor.setHex(mood.hemiGround);
  hemiLight.intensity = mood.hemiIntensity;
  heroLight.color.setHex(mood.heroLightColor);
  heroLight.intensity = mood.heroLightIntensity;
  heroLight.distance = mood.heroLightDist;

  // 0. 延伸遠景地形裙邊（消除地圖外緣黑洞，自然融入大氣霧）
  const skirtColor = new THREE.Color(mood.groundBase).multiplyScalar(0.55);
  const skirtMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 38, H + 38),
    new THREE.MeshStandardMaterial({ color: skirtColor, roughness: 0.96, metalness: 0.0 })
  );
  skirtMesh.rotation.x = -Math.PI / 2;
  skirtMesh.position.set(W / 2, -0.05, H / 2);
  skirtMesh.receiveShadow = true;
  worldGroup.add(skirtMesh);

  // 1. 主地面平面（使用原版高清磚片烘焙）
  const baked = bakeGroundCanvas(zoneId, zMap, dims, art, getLoadedImg);
  terrainRefreshedAtCount = baked.loadedCount;
  const gTex = new THREE.CanvasTexture(baked.canvas);
  gTex.colorSpace = THREE.SRGBColorSpace;
  gTex.minFilter = THREE.LinearMipmapLinearFilter;
  gTex.magFilter = THREE.NearestFilter;
  const groundMat = new THREE.MeshStandardMaterial({
    map: gTex, roughness: 0.9, metalness: 0.02
  });
  groundMat.userData.ownedMap = true;
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(W / 2, 0, H / 2);
  groundMesh.receiveShadow = true;
  worldGroup.add(groundMesh);

  // 共用材質（統一精緻的程序石磚材質，避免 2D 草邊貼到 3D 牆頂產生綠條紋）
  const wallTopHexStr = '#' + new THREE.Color(mood.wallTopHex).getHexString();
  const wallTopAccentStr = '#' + new THREE.Color(mood.wallTopHex).lerp(new THREE.Color(0xf5ecd7), 0.16).getHexString();
  const wallFaceHexStr = '#' + new THREE.Color(mood.wallFaceHex).getHexString();
  const wallTopTex = makeProceduralBoxTexture(wallTopHexStr, wallTopAccentStr, 'wall_top');
  const wallFaceTex = makeProceduralBoxTexture(wallFaceHexStr, '#000', 'wall_face');
  const wallSideMat = new THREE.MeshStandardMaterial({ map: wallFaceTex, roughness: 0.85, metalness: 0.05 });
  const wallTopMat = new THREE.MeshStandardMaterial({ map: wallTopTex, roughness: 0.82, metalness: 0.04 });
  const wallMats = [wallSideMat, wallSideMat, wallTopMat, wallSideMat, wallSideMat, wallSideMat];
  const wallGeo = new THREE.BoxGeometry(1.0, 0.92, 1.0);

  const bridgeTex = makeProceduralBoxTexture('#9e6b3d', '#6e4522', 'bridge');
  const bridgeMat = new THREE.MeshStandardMaterial({ map: bridgeTex, roughness: 0.82, metalness: 0.04 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.85 });

  const waterMat = new THREE.MeshStandardMaterial({
    color: mood.waterColor,
    roughness: 0.16,
    metalness: 0.28,
    transparent: true,
    opacity: 0.84,
    emissive: mood.waterColor,
    emissiveIntensity: 0.15
  });
  const waterGeo = new THREE.PlaneGeometry(1.02, 1.02);

  // 真 3D 立體樹冠 / 地城火炬柱共用幾何與材質（徹底杜絕不透明方塊樹！）
  const isPillarZone = (zoneId === 'zone_4_ai_sec' || zoneId === 'zone_final_corridor' || zoneId === 'zone_final_boss');
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.9 });
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.62, 7);
  const baseLeafCol = new THREE.Color(mood.groundAlt);
  const foliageDarkMat = new THREE.MeshStandardMaterial({ color: baseLeafCol.clone().multiplyScalar(0.62), roughness: 0.85, flatShading: true });
  const foliageMidMat = new THREE.MeshStandardMaterial({ color: baseLeafCol.clone().multiplyScalar(0.88).lerp(new THREE.Color(0x528f4d), 0.25), roughness: 0.82, flatShading: true });
  const foliageLightMat = new THREE.MeshStandardMaterial({ color: baseLeafCol.clone().lerp(new THREE.Color(0xbfd98c), 0.35), roughness: 0.8, flatShading: true });
  const foliageGeoBig = new THREE.IcosahedronGeometry(0.42, 0);
  const foliageGeoMid = new THREE.IcosahedronGeometry(0.32, 0);
  const foliageGeoSmall = new THREE.IcosahedronGeometry(0.24, 0);
  const pillarStoneMat = new THREE.MeshStandardMaterial({ color: mood.wallTopHex, roughness: 0.72, metalness: 0.15 });
  const pillarGemCol = zoneId === 'zone_4_ai_sec' ? 0x38bdf8 : (zoneId === 'zone_final_boss' ? 0xf97316 : 0xa78bfa);
  const pillarGemMat = new THREE.MeshBasicMaterial({ color: pillarGemCol });
  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.05, 8);
  const pillarCapGeo = new THREE.BoxGeometry(0.48, 0.12, 0.48);
  const pillarGemGeo = new THREE.OctahedronGeometry(0.16, 0);

  const awningTex = makeProceduralBoxTexture('#b84b39', '#f5e8cf', 'awning');
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.85, side: THREE.DoubleSide });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.86 });

  const tileAt = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H) ? '#' : zMap.grid[ty].charAt(tx);

  // 2. 收集靜態網格座標並以 THREE.InstancedMesh 合併（Draw Calls 由 500+ 暴降至 < 20！）
  const wallPositions = [];
  const waterPositions = [];
  const treePositions = [];
  const bridgePositions = [];
  const portalPositions = [];
  const stallPositions = [];

  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const ch = tileAt(x, y);
      const wx = x + 0.5;
      const wz = y + 0.5;
      if (ch === '#') wallPositions.push([wx, wz]);
      else if (ch === '~') waterPositions.push([wx, wz]);
      else if (ch === '=') { waterPositions.push([wx, wz]); bridgePositions.push([wx, wz]); }
      else if (ch === 'T') treePositions.push([wx, wz, x, y]);
      else if (ch === 'P') portalPositions.push([wx, wz]);
      else if (ch === 'S') stallPositions.push([wx, wz]);
    }
  }

  const dummy = new THREE.Object3D();

  if (wallPositions.length > 0) {
    const wallInst = new THREE.InstancedMesh(wallGeo, wallMats, wallPositions.length);
    wallInst.castShadow = true;
    wallInst.receiveShadow = true;
    wallPositions.forEach(([wx, wz], idx) => {
      dummy.position.set(wx, 0.46, wz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wallInst.setMatrixAt(idx, dummy.matrix);
    });
    wallInst.instanceMatrix.needsUpdate = true;
    worldGroup.add(wallInst);
  }

  if (waterPositions.length > 0) {
    waterInstanced = new THREE.InstancedMesh(waterGeo, waterMat, waterPositions.length);
    waterInstanced.receiveShadow = true;
    waterPositions.forEach(([wx, wz], idx) => {
      dummy.position.set(wx, 0, wz);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      waterInstanced.setMatrixAt(idx, dummy.matrix);
    });
    waterInstanced.instanceMatrix.needsUpdate = true;
    waterInstanced.position.y = -0.06;
    worldGroup.add(waterInstanced);
  }

  if (bridgePositions.length > 0) {
    const deckGeo = new THREE.BoxGeometry(1.06, 0.14, 0.88);
    const railGeo = new THREE.BoxGeometry(1.06, 0.18, 0.09);
    const deckInst = new THREE.InstancedMesh(deckGeo, bridgeMat, bridgePositions.length);
    const railInst = new THREE.InstancedMesh(railGeo, railMat, bridgePositions.length * 2);
    deckInst.castShadow = true; deckInst.receiveShadow = true;
    railInst.castShadow = true;
    bridgePositions.forEach(([wx, wz], idx) => {
      dummy.position.set(wx, 0.06, wz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      deckInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(wx, 0.22, wz - 0.4); dummy.updateMatrix(); railInst.setMatrixAt(idx * 2, dummy.matrix);
      dummy.position.set(wx, 0.22, wz + 0.4); dummy.updateMatrix(); railInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
    });
    deckInst.instanceMatrix.needsUpdate = true;
    railInst.instanceMatrix.needsUpdate = true;
    worldGroup.add(deckInst, railInst);
  }

  if (treePositions.length > 0) {
    if (isPillarZone) {
      const capInst = new THREE.InstancedMesh(pillarCapGeo, pillarStoneMat, treePositions.length * 2);
      const colInst = new THREE.InstancedMesh(pillarGeo, pillarStoneMat, treePositions.length);
      const gemInst = new THREE.InstancedMesh(pillarGemGeo, pillarGemMat, treePositions.length);
      capInst.castShadow = true; capInst.receiveShadow = true;
      colInst.castShadow = true; colInst.receiveShadow = true;
      treePositions.forEach(([wx, wz], idx) => {
        dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
        dummy.position.set(wx, 0.06, wz); dummy.updateMatrix(); capInst.setMatrixAt(idx * 2, dummy.matrix);
        dummy.position.set(wx, 1.12, wz); dummy.updateMatrix(); capInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
        dummy.position.set(wx, 0.58, wz); dummy.updateMatrix(); colInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(wx, 1.38, wz); dummy.updateMatrix(); gemInst.setMatrixAt(idx, dummy.matrix);
      });
      capInst.instanceMatrix.needsUpdate = true;
      colInst.instanceMatrix.needsUpdate = true;
      gemInst.instanceMatrix.needsUpdate = true;
      worldGroup.add(capInst, colInst, gemInst);
    } else {
      const n = treePositions.length;
      const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
      const c1Inst = new THREE.InstancedMesh(foliageGeoBig, foliageDarkMat, n);
      const c2Inst = new THREE.InstancedMesh(foliageGeoMid, foliageMidMat, n * 2);
      const c3Inst = new THREE.InstancedMesh(foliageGeoSmall, foliageLightMat, n);
      trunkInst.castShadow = true; c1Inst.castShadow = true; c2Inst.castShadow = true; c3Inst.castShadow = true;
      treePositions.forEach(([wx, wz, gx, gy], idx) => {
        const s = 0.9 + (((gx * 17 + gy * 31) % 7) * 0.035);
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(wx, 0.31 * s, wz); dummy.scale.set(s, s, s); dummy.updateMatrix(); trunkInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(wx + 0.06, 0.86 * s, wz + 0.04); dummy.scale.set(s * 1.12, s * 0.9, s * 1.05); dummy.updateMatrix(); c1Inst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(wx - 0.22 * s, 0.96 * s, wz - 0.06); dummy.scale.set(s, s, s); dummy.updateMatrix(); c2Inst.setMatrixAt(idx * 2, dummy.matrix);
        dummy.position.set(wx + 0.24 * s, 1.02 * s, wz + 0.1 * s); dummy.scale.set(s * 0.92, s * 0.92, s * 0.92); dummy.updateMatrix(); c2Inst.setMatrixAt(idx * 2 + 1, dummy.matrix);
        dummy.position.set(wx - 0.08 * s, 1.24 * s, wz + 0.02); dummy.scale.set(s, s, s); dummy.updateMatrix(); c3Inst.setMatrixAt(idx, dummy.matrix);
      });
      trunkInst.instanceMatrix.needsUpdate = true;
      c1Inst.instanceMatrix.needsUpdate = true;
      c2Inst.instanceMatrix.needsUpdate = true;
      c3Inst.instanceMatrix.needsUpdate = true;
      worldGroup.add(trunkInst, c1Inst, c2Inst, c3Inst);
    }
  }

  // 階梯傳送陣（移除個別 PointLight，保留發光環減輕手機 GPU 負載）
  if (portalPositions.length > 0) {
    const pBaseGeo = new THREE.CylinderGeometry(0.46, 0.54, 0.12, 20);
    const pBaseMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
    const pRingGeo = new THREE.TorusGeometry(0.36, 0.04, 10, 28);
    const pRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
    portalPositions.forEach(([wx, wz]) => {
      const base = new THREE.Mesh(pBaseGeo, pBaseMat);
      base.position.set(wx, 0.06, wz); base.receiveShadow = true;
      worldGroup.add(base);
      const ring = new THREE.Mesh(pRingGeo, pRingMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(wx, 0.16, wz);
      worldGroup.add(ring);
      portalRings.push(ring);
    });
  }

  // 暖燈補給攤（移除個別 PointLight，保留發光燈籠減輕手機 GPU 負載）
  stallPositions.forEach(([wx, wz]) => {
    const sg = new THREE.Group();
    sg.position.set(wx, 0, wz);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 0.62), woodMat);
    counter.position.set(0, 0.22, 0.06); counter.castShadow = true; counter.receiveShadow = true;
    sg.add(counter);
    [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.28], [0.4, 0.28]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.08), woodMat);
      post.position.set(px, 0.46, pz); post.castShadow = true;
      sg.add(post);
    });
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.96), awningMat);
    roof.position.set(0, 0.98, 0.04); roof.rotation.x = -Math.PI / 2 + 0.34; roof.castShadow = true;
    sg.add(roof);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe082 }));
    lantern.position.set(0.36, 0.72, 0.34);
    sg.add(lantern);
    worldGroup.add(sg);
  });

  // 2.5 快取動態物件共用幾何與材質（徹底根除每幀重複建立導致的記憶體洩漏！）
  const bushCol = new THREE.Color(mood.groundAlt);
  const crateTex = makeProceduralBoxTexture('#9e6f40', '#5a3a1e', 'crate');
  const crateMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.86 });
  crateMat.userData.ownedMap = true;
  zoneSharedAssets = {
    crateGeo: new THREE.BoxGeometry(0.68, 0.62, 0.68),
    crateMat,
    bDarkMat: new THREE.MeshStandardMaterial({ color: bushCol.clone().multiplyScalar(0.66), roughness: 0.86, flatShading: true }),
    bMidMat: new THREE.MeshStandardMaterial({ color: bushCol.clone().multiplyScalar(0.92).lerp(new THREE.Color(0x5ea352), 0.25), roughness: 0.82, flatShading: true }),
    bLightMat: new THREE.MeshStandardMaterial({ color: bushCol.clone().lerp(new THREE.Color(0xcce698), 0.32), roughness: 0.8, flatShading: true }),
    flowerDotMat: new THREE.MeshBasicMaterial({ color: mood.particleColor }),
    bushGeoA: new THREE.IcosahedronGeometry(0.28, 1),
    bushGeoB: new THREE.IcosahedronGeometry(0.21, 1),
    flowerGeo: new THREE.SphereGeometry(0.045, 6, 6),
    chestBodyMat: new THREE.MeshStandardMaterial({ color: 0x8b4f26, roughness: 0.75 }),
    chestGoldMat: new THREE.MeshStandardMaterial({ color: 0xd9a640, roughness: 0.35, metalness: 0.65 }),
    coinMat: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.8 }),
    heartMat: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.5, roughness: 0.3 }),
    coinGeo: new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14),
    heartGeo: new THREE.OctahedronGeometry(0.22, 1)
  };

  // 3. 體積陽光光束（God Rays — 斜向灑落於視野中景）
  const rayTex = makeGodRayTexture(mood.godRayColor);
  for (let i = 0; i < 4; i += 1) {
    const rMat = new THREE.MeshBasicMaterial({
      map: rayTex,
      transparent: true,
      opacity: mood.godRayOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(3.8 + (i % 2) * 1.5, 16.5), rMat);
    ray.position.set(W * (0.18 + i * 0.21), 5.2, H * (0.3 + (i % 2) * 0.24));
    ray.rotation.set(-0.22, 0.12, 0.44);
    ray.userData = { baseOpacity: mood.godRayOpacity, phase: i * 1.7, baseX: ray.position.x };
    fxGroup.add(ray);
    godRayMeshes.push(ray);
  }

  // 4. 3D 空間漂浮微粒（金塵 / 螢火蟲 / 花瓣 / 火星）
  const pCount = 110;
  const positions = new Float32Array(pCount * 3);
  particleData = [];
  for (let i = 0; i < pCount; i += 1) {
    const px = Math.random() * W;
    const py = 0.25 + Math.random() * 4.2;
    const pz = Math.random() * H;
    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = pz;
    particleData.push({
      bx: px, by: py, bz: pz,
      speed: 0.3 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      rise: mood.isDark
    });
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: mood.particleColor,
    size: mood.isDark ? 0.24 : 0.22,
    map: makeSoftDotTexture(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  particlePoints = new THREE.Points(pGeo, pMat);
  fxGroup.add(particlePoints);

  currentZoneId = zoneId;
}

/* ---------- 8. 動態實體同步（40 座地標、人物、怪物、魔王、互動物件） ---------- */
function syncDynamicEntities(state, nowMs, art, getLoadedImg, helpers) {
  const mood = getMood(state.zoneId);
  const t = nowMs * 0.001;
  const hlp = helpers || {};

  // 8.1 課本知識閱讀地標（3D 階梯石座 + 雙側發光燈柱 + HD-2D 清晰立牌）
  const activeLmIds = new Set();
  (state.zoneLandmarks || []).forEach((lm) => {
    activeLmIds.add(lm.id);
    const isRead = !!(state.readLandmarks && state.readLandmarks[lm.id]);
    const isHover = state.hoverLandmarkId === lm.id;
    let entry = landmarkMeshes.get(lm.id);
    if (!entry) {
      const g = new THREE.Group();
      const cx = lm.tileX + lm.wTiles * 0.5;
      const cz = lm.tileY + lm.hTiles * 0.5;
      g.position.set(cx, 0, cz);

      // 3D 石砌階梯台座
      const pedMat = new THREE.MeshStandardMaterial({
        color: 0x8d8270, roughness: 0.78, metalness: 0.08
      });
      const ped = new THREE.Mesh(
        new THREE.BoxGeometry(lm.wTiles * 0.96, 0.16, lm.hTiles * 0.92),
        pedMat
      );
      ped.position.y = 0.08;
      ped.receiveShadow = true; ped.castShadow = true;
      ped.userData.landmarkId = lm.id;
      g.add(ped);

      // 台座邊緣發光環
      const rimMat = new THREE.MeshBasicMaterial({
        color: isRead ? 0x34d399 : 0xf5c63b,
        transparent: true,
        opacity: 0.65
      });
      const rim = new THREE.Mesh(
        new THREE.RingGeometry(Math.min(lm.wTiles, lm.hTiles) * 0.44, Math.min(lm.wTiles, lm.hTiles) * 0.52, 28),
        rimMat
      );
      rim.rotation.x = -Math.PI / 2;
      rim.position.y = 0.17;
      g.add(rim);

      // 雙側發光燈柱
      const lanternOrbs = [];
      const lanternLights = [];
      const ox = lm.wTiles * 0.42;
      const oz = lm.hTiles * 0.36;
      [-ox, ox].forEach((lx) => {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.045, 0.42, 8),
          new THREE.MeshStandardMaterial({ color: 0x3c342e, roughness: 0.6, metalness: 0.4 })
        );
        post.position.set(lx, 0.34, oz);
        post.castShadow = true;
        g.add(post);
        const orbMat = new THREE.MeshBasicMaterial({ color: isRead ? 0x34d399 : 0xf5c63b });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), orbMat);
        orb.position.set(lx, 0.58, oz);
        g.add(orb);
        lanternOrbs.push(orb);
      });
      const lPoint = null;
      lanternLights.push(null);

      // 主體 HD-2D 垂直立牌
      const standMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        alphaTest: 0.35,
        side: THREE.DoubleSide,
        roughness: 0.8,
        metalness: 0.02,
        transparent: false
      });
      const standH = Math.max(1.35, lm.hTiles * 0.92);
      const standW = Math.max(1.35, lm.wTiles * 0.92);
      const stand = new THREE.Mesh(new THREE.PlaneGeometry(standW, standH), standMat);
      stand.position.set(0, 0.16 + standH * 0.48, -0.05);
      stand.castShadow = true;
      stand.userData.landmarkId = lm.id;
      g.add(stand);

      entityGroup.add(g);
      entry = { group: g, ped, rim, rimMat, lanternOrbs, lPoint, stand, standMat, hasTex: false, standH };
      landmarkMeshes.set(lm.id, entry);
    }

    if (!entry.hasTex) {
      const img = getLoadedImg(art.LANDMARK_SPRITES && art.LANDMARK_SPRITES[lm.spriteKey]);
      if (img) {
        const tex = getHd2dSpriteTexture(img, 'lm_' + lm.spriteKey, 256);
        if (tex) {
          entry.standMat.map = tex;
          entry.standMat.needsUpdate = true;
          entry.hasTex = true;
        }
      }
    }

    // 狀態顏色與 hover 微浮
    const stateCol = isHover ? 0xfef08a : (isRead ? 0x34d399 : 0xf5c63b);
    entry.rimMat.color.setHex(stateCol);
    entry.rimMat.opacity = isHover ? 0.95 : (0.48 + Math.sin(t * 2.8) * 0.16);
    entry.lanternOrbs.forEach((o) => o.material.color.setHex(stateCol));
    if (entry.lPoint) {
      entry.lPoint.color.setHex(stateCol);
      entry.lPoint.intensity = isHover ? 2.4 : (isRead ? 0.95 : 1.55);
    }
    entry.stand.position.y = 0.16 + entry.standH * 0.48 + (isHover ? 0.12 : 0);
  });
  for (const [id, ent] of landmarkMeshes.entries()) {
    if (!activeLmIds.has(id)) { entityGroup.remove(ent.group); landmarkMeshes.delete(id); }
  }

  // 8.2 可砍草叢 / 3D 木箱（使用切區快取的共用材質與幾何，零每幀配置！）
  const activePropIds = new Set();
  if (zoneSharedAssets) {
    (state.zoneProps || []).forEach((p, idx) => {
      const pid = p.id || ('prop_' + idx);
      activePropIds.add(pid);
      let ent = propMeshes.get(pid);
      if (!ent) {
        const g = new THREE.Group();
        if (p.type === 'crate') {
          const box = new THREE.Mesh(zoneSharedAssets.crateGeo, zoneSharedAssets.crateMat);
          box.position.y = 0.31;
          box.castShadow = true; box.receiveShadow = true;
          g.add(box);
        } else {
          const b1 = new THREE.Mesh(zoneSharedAssets.bushGeoA, zoneSharedAssets.bDarkMat);
          b1.position.set(0.02, 0.21, 0.02); b1.scale.set(1.15, 0.86, 1.05); b1.castShadow = true; b1.receiveShadow = true;
          const b2 = new THREE.Mesh(zoneSharedAssets.bushGeoB, zoneSharedAssets.bMidMat);
          b2.position.set(-0.2, 0.19, -0.05); b2.castShadow = true;
          const b3 = new THREE.Mesh(zoneSharedAssets.bushGeoB, zoneSharedAssets.bMidMat);
          b3.position.set(0.22, 0.18, 0.06); b3.scale.set(0.95, 0.85, 0.95); b3.castShadow = true;
          const b4 = new THREE.Mesh(zoneSharedAssets.bushGeoB, zoneSharedAssets.bLightMat);
          b4.position.set(-0.04, 0.33, 0.04); b4.scale.set(0.9, 0.8, 0.9); b4.castShadow = true;
          g.add(b1, b2, b3, b4);
          if (!mood.isDark) {
            const f1 = new THREE.Mesh(zoneSharedAssets.flowerGeo, zoneSharedAssets.flowerDotMat); f1.position.set(-0.12, 0.38, 0.18);
            const f2 = new THREE.Mesh(zoneSharedAssets.flowerGeo, zoneSharedAssets.flowerDotMat); f2.position.set(0.18, 0.3, 0.16);
            g.add(f1, f2);
          }
        }
        g.position.set(p.x + 0.5, 0, p.y + 0.5);
        entityGroup.add(g);
        ent = { group: g };
        propMeshes.set(pid, ent);
      }
      ent.group.visible = !p.cut;
    });
  }
  for (const [id, ent] of propMeshes.entries()) {
    if (!activePropIds.has(id)) { entityGroup.remove(ent.group); propMeshes.delete(id); }
  }

  // 8.3 繞路寶箱（移除個別 PointLight，使用共用材質減輕手機 GPU 負載）
  const activeChestIds = new Set();
  if (zoneSharedAssets) {
    (state.zoneChests || []).forEach((c) => {
      activeChestIds.add(c.id);
      let ent = chestMeshes.get(c.id);
      if (!ent) {
        const g = new THREE.Group();
        g.position.set(c.x + 0.5, 0, c.y + 0.5);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.36, 0.5), zoneSharedAssets.chestBodyMat);
        body.position.y = 0.18; body.castShadow = true; body.receiveShadow = true;
        g.add(body);
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.52), zoneSharedAssets.chestGoldMat);
        band.position.y = 0.28;
        g.add(band);
        const lidPivot = new THREE.Group();
        lidPivot.position.set(0, 0.36, -0.25);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.52), zoneSharedAssets.chestBodyMat);
        lid.position.set(0, 0.09, 0.25); lid.castShadow = true;
        lidPivot.add(lid);
        g.add(lidPivot);
        entityGroup.add(g);
        ent = { group: g, lidPivot };
        chestMeshes.set(c.id, ent);
      }
      const targetAng = c.opened ? -1.25 : 0;
      ent.lidPivot.rotation.x += (targetAng - ent.lidPivot.rotation.x) * 0.18;
    });
  }
  for (const [id, ent] of chestMeshes.entries()) {
    if (!activeChestIds.has(id)) { entityGroup.remove(ent.group); chestMeshes.delete(id); }
  }

  // 8.4 掉落物（3D 旋轉金幣 & 浮動愛心，共用材質與幾何）
  const activeDrops = new Set();
  if (zoneSharedAssets) {
    (state.drops || []).forEach((dr, idx) => {
      const key = dr.id || ('d_' + idx + '_' + dr.kind);
      activeDrops.add(key);
      let ent = dropMeshes.get(key);
      if (!ent) {
        const g = new THREE.Group();
        if (dr.kind === 'coin') {
          const coin = new THREE.Mesh(zoneSharedAssets.coinGeo, zoneSharedAssets.coinMat);
          coin.rotation.x = Math.PI / 2; coin.castShadow = true;
          g.add(coin);
        } else {
          const heart = new THREE.Mesh(zoneSharedAssets.heartGeo, zoneSharedAssets.heartMat);
          heart.castShadow = true;
          g.add(heart);
        }
        entityGroup.add(g);
        ent = { group: g };
        dropMeshes.set(key, ent);
      }
      ent.group.position.set(dr.x + 0.5, 0.36 + Math.sin(t * 4.5 + idx) * 0.08, dr.y + 0.5);
      ent.group.rotation.y = t * 2.8 + idx;
    });
  }
  for (const [id, ent] of dropMeshes.entries()) {
    if (!activeDrops.has(id)) { entityGroup.remove(ent.group); dropMeshes.delete(id); }
  }

  // 8.5 7 組 NPC（HD-2D 立牌 + 3D 軟陰影）
  const activeNpcKeys = new Set();
  (state.zoneNpcs || []).forEach((n, idx) => {
    const key = (n.id || n.spriteKey) + '_' + idx;
    activeNpcKeys.add(key);
    let ent = npcMeshes.get(key);
    if (!ent) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.78
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.24), mat);
      mesh.castShadow = true;
      entityGroup.add(mesh);
      ent = { mesh, mat, hasTex: false };
      npcMeshes.set(key, ent);
    }
    if (!ent.hasTex) {
      const img = getLoadedImg(art.NPC_SPRITES && art.NPC_SPRITES[n.spriteKey]);
      if (img) {
        const tex = getHd2dSpriteTexture(img, 'npc_' + n.spriteKey, 168);
        if (tex) { ent.mat.map = tex; ent.mat.needsUpdate = true; ent.hasTex = true; }
      }
    }
    ent.mesh.position.set(n.x + 0.5, 0.6 + Math.sin(t * 2.2 + idx) * 0.025, n.y + 0.5);
  });
  for (const [id, ent] of npcMeshes.entries()) {
    if (!activeNpcKeys.has(id)) { entityGroup.remove(ent.mesh); npcMeshes.delete(id); }
  }

  // 8.6 怪物與魔王（魔王附帶 3D 旋轉發光魔法陣 + 專屬點光源！）
  const activeMonKeys = new Set();
  (state.zoneMonsters || []).forEach((m, idx) => {
    if (!m || m.defeated || m.dead) return;
    const key = m.id || ('mon_' + idx + '_' + (m.def && m.def.id));
    activeMonKeys.add(key);
    const isBoss = !!m.isBoss;
    const sizePx = hlp.getMonsterDrawSize ? hlp.getMonsterDrawSize(m) : (isBoss ? 128 : 88);
    const worldSize = Math.max(0.85, (sizePx / 80) * 0.92);

    let ent = monsterMeshes.get(key);
    if (!ent) {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.72, transparent: true, opacity: 1
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldSize, worldSize), mat);
      mesh.position.y = worldSize * 0.48;
      mesh.castShadow = true;
      g.add(mesh);

      let bossRing = null;
      let bossLight = null;
      if (isBoss) {
        const bCol = BOSS_LIGHT_COLORS[m.def && m.def.id] || 0xf43f5e;
        const ringMat = new THREE.MeshBasicMaterial({
          map: makeMagicCircleTexture(bCol),
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide
        });
        bossRing = new THREE.Mesh(new THREE.PlaneGeometry(worldSize * 1.4, worldSize * 1.4), ringMat);
        bossRing.rotation.x = -Math.PI / 2;
        bossRing.position.y = 0.04;
        g.add(bossRing);

        bossLight = new THREE.PointLight(bCol, 2.4, 5.5, 1.4);
        bossLight.position.set(0, 0.95, 0.4);
        g.add(bossLight);
      }

      entityGroup.add(g);
      ent = { group: g, mesh, mat, bossRing, bossLight, hasTex: false, worldSize };
      monsterMeshes.set(key, ent);
    }

    if (!ent.hasTex && m.def) {
      const img = getLoadedImg(art.MONSTER_SPRITES && art.MONSTER_SPRITES[m.def.spriteKey || m.def.id]);
      if (img) {
        const tex = getHd2dSpriteTexture(img, 'mon_' + (m.def.spriteKey || m.def.id), isBoss ? 224 : 160);
        if (tex) { ent.mat.map = tex; ent.mat.needsUpdate = true; ent.hasTex = true; }
      }
    }

    const isPhantom = hlp.isPhantomMonster && hlp.isPhantomMonster(m);
    const isHit = nowMs < (m.flashUntil || 0);
    const isSlowed = nowMs < (m.slowUntil || 0);
    ent.mat.opacity = isPhantom ? 0.62 : 1.0;
    if (isHit) {
      ent.mat.emissive.setHex(0xffffff);
      ent.mat.emissiveIntensity = 1.6;
    } else if (isSlowed) {
      ent.mat.emissive.setHex(0x38bdf8);
      ent.mat.emissiveIntensity = 0.5;
    } else if (m.poisonUntil && nowMs < m.poisonUntil) {
      ent.mat.emissive.setHex(0x84cc16);
      ent.mat.emissiveIntensity = 0.45;
    } else {
      ent.mat.emissive.setHex(0x000000);
      ent.mat.emissiveIntensity = 0;
    }

    const bob = Math.sin(t * (isBoss ? 2.6 : 3.8) + idx) * (isBoss ? 0.06 : 0.04);
    ent.group.position.set(m.x + 0.5, 0, m.y + 0.5);
    ent.mesh.position.y = ent.worldSize * 0.48 + bob;
    if (ent.bossRing) ent.bossRing.rotation.z = t * 0.9;
    if (ent.bossLight) ent.bossLight.intensity = 2.0 + Math.sin(t * 3.2) * 0.5;
  });
  for (const [id, ent] of monsterMeshes.entries()) {
    if (!activeMonKeys.has(id)) { entityGroup.remove(ent.group); monsterMeshes.delete(id); }
  }

  // 8.7 主角（5 層紙娃娃即時更新 + 隨身暖光 + 揮砍輝光閃光！）
  const heroImg = (state.composedHero && (state.composedHero[state.dir] || state.composedHero.down)) || null;
  if (heroImg) {
    if (!heroMeshObj) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.72, transparent: true
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36), mat);
      mesh.castShadow = true;
      entityGroup.add(mesh);
      heroMeshObj = { mesh, mat };
    }
    const eq = state.equipped || {};
    const newHeroKey = 'hero_' + ((state.heroBuild && state.heroBuild.heroId) || 'zhen') + '_' + state.dir + '_' +
      (eq.weapon || '') + '|' + (eq.head || '') + '|' + (eq.offhand || '') + '|' + (eq.cape || '') + '|' + (eq.aura || '');
    if (heroTexKey !== newHeroKey) {
      const hTex = getHd2dSpriteTexture(heroImg, newHeroKey, 192);
      if (hTex) {
        heroMeshObj.mat.map = hTex;
        heroMeshObj.mat.needsUpdate = true;
        heroTexKey = newHeroKey;
      }
    }
    const isSlashing = state.slashAnim && nowMs < state.slashAnim.until;
    const moving = Math.hypot((state.joyVec && state.joyVec.x) || 0, (state.joyVec && state.joyVec.y) || 0) > 0.1 ||
      (state.keysDown && (state.keysDown.ArrowLeft || state.keysDown.ArrowRight || state.keysDown.ArrowUp || state.keysDown.ArrowDown || state.keysDown.KeyA || state.keysDown.KeyD || state.keysDown.KeyW || state.keysDown.KeyS));
    const walkBob = moving ? Math.abs(Math.sin((state.walkDist || 0) * 4)) * 0.08 : 0;
    const tilt = moving ? Math.sin((state.walkDist || 0) * 4) * 0.05 : 0;
    const isHeroHit = nowMs < (state.heroHitFlashUntil || 0);
    const invulnHide = !isHeroHit && nowMs < (state.invulnUntil || 0) && Math.floor(nowMs / 90) % 2 === 1;

    heroMeshObj.mesh.visible = !invulnHide;
    heroMeshObj.mesh.position.set(state.px + 0.5, 0.66 + walkBob, state.py + 0.5);
    heroMeshObj.mesh.rotation.z = tilt;
    if (isHeroHit) {
      heroMeshObj.mat.emissive.setHex(0xef4444);
      heroMeshObj.mat.emissiveIntensity = 1.4;
    } else {
      heroMeshObj.mat.emissive.setHex(0x000000);
      heroMeshObj.mat.emissiveIntensity = 0;
    }

    // 勇者隨身提燈暖光
    heroLight.position.set(state.px + 0.5, 1.35, state.py + 0.75);

    // 揮砍武器 / 連鎖閃電 / 落雷 / 手榴彈爆炸 瞬間 3D 點光源動態閃光！
    const activeLightning = (Array.isArray(state.chainLightningAnims) && state.chainLightningAnims.find((c) => c && nowMs < c.until)) ||
      ((state.lightningBurstAnim && nowMs < state.lightningBurstAnim.until) ? state.lightningBurstAnim : null);
    const activeBlast = Array.isArray(state.grenadeBlasts) && state.grenadeBlasts.find((g) => g && nowMs < g.until);
    if (activeLightning) {
      const lp = (activeLightning.points && activeLightning.points[1]) || activeLightning;
      slashLight.color.setHex(0x7dd3fc);
      slashLight.position.set((lp.x !== undefined ? lp.x : state.px) + 0.5, 1.35, (lp.y !== undefined ? lp.y : state.py) + 0.5);
      slashLight.intensity = 6.5;
      slashLightFadeUntil = nowMs + 140;
    } else if (activeBlast) {
      slashLight.color.set(activeBlast.strokeColor || '#bef264');
      slashLight.position.set(activeBlast.x + 0.5, 1.1, activeBlast.y + 0.5);
      slashLight.intensity = 6.0;
      slashLightFadeUntil = nowMs + 160;
    } else if (isSlashing && state.slashAnim) {
      slashLightFadeUntil = state.slashAnim.until + 120;
      const isGrand = state.slashAnim.weaponKey === 'eq_wpn_d2_grandfather';
      slashLight.color.set(isGrand ? '#facc15' : (state.slashAnim.color || '#fde047'));
      slashLight.position.set(
        state.px + 0.5 + (state.slashAnim.dx || 0) * 0.7,
        0.95,
        state.py + 0.5 + (state.slashAnim.dy || 0) * 0.7
      );
      slashLight.intensity = isGrand ? 6.2 : 4.2;
    } else if (nowMs < slashLightFadeUntil) {
      slashLight.intensity *= 0.82;
    } else {
      slashLight.intensity = 0;
    }
  }

  // 8.8 第五區「第四單元傳送點」& 最終魔王房「回歸之門」
  const u4Unlocked = hlp.isUnit4PortalUnlocked && hlp.isUnit4PortalUnlocked();
  if (u4Unlocked && hlp.UNIT4_PORTAL_POS) {
    if (!unit4PortalMesh) {
      const mat = new THREE.MeshBasicMaterial({
        map: makeMagicCircleTexture(0x38bdf8), transparent: true, opacity: 0.9,
        depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      unit4PortalMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), mat);
      unit4PortalMesh.rotation.x = -Math.PI / 2;
      unit4PortalMesh.position.set(hlp.UNIT4_PORTAL_POS.x + 0.5, 0.08, hlp.UNIT4_PORTAL_POS.y + 0.5);
      fxGroup.add(unit4PortalMesh);
    }
    unit4PortalMesh.rotation.z = t * 1.4;
    unit4PortalMesh.visible = true;
  } else if (unit4PortalMesh) {
    unit4PortalMesh.visible = false;
  }

  const showReturnGate = state.zoneId === 'zone_final_boss' && state.defeatedBosses && state.defeatedBosses.indexOf(hlp.FINAL_BOSS_ID) !== -1;
  if (showReturnGate) {
    if (!returnGateMesh) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.95, side: THREE.DoubleSide
      });
      const rImg = getLoadedImg(art.LANDMARK_SPRITES && art.LANDMARK_SPRITES.lm_return_gate);
      if (rImg) mat.map = getHd2dSpriteTexture(rImg, 'lm_return_gate', 256);
      returnGateMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.4), mat);
      returnGateMesh.position.set(20.5, 1.25, 7.5);
      fxGroup.add(returnGateMesh);
    }
    returnGateMesh.visible = true;
  } else if (returnGateMesh) {
    returnGateMesh.visible = false;
  }

  // 8.9 必殺技「勇者聖光／黑龍波」真 3D 衝天光柱 + 旋轉魔法陣 + 雙層擴散衝擊波 + 動態爆發光源
  if (!burstFx) {
    const bGroup = new THREE.Group();
    const bLight = new THREE.PointLight(0xfde047, 0, 12.5, 1.35);
    bLight.position.set(0, 1.8, 0);
    bGroup.add(bLight);

    const outerPillarMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const outerPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 14, 24, 1, true), outerPillarMat);
    outerPillar.position.y = 7;
    bGroup.add(outerPillar);

    const corePillarMat = new THREE.MeshBasicMaterial({
      color: 0xfff8d6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const corePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 14, 18, 1, true), corePillarMat);
    corePillar.position.y = 7;
    bGroup.add(corePillar);

    const circleMat = new THREE.MeshBasicMaterial({
      map: makeMagicCircleTexture(0xfde047), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const circle = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), circleMat);
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = 0.08;
    bGroup.add(circle);

    const ringAMat = new THREE.MeshBasicMaterial({
      color: 0xfde047, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const ringA = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 40), ringAMat);
    ringA.rotation.x = -Math.PI / 2;
    ringA.position.y = 0.1;
    bGroup.add(ringA);

    const ringBMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const ringB = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 40), ringBMat);
    ringB.rotation.x = -Math.PI / 2;
    ringB.position.y = 0.12;
    bGroup.add(ringB);

    bGroup.visible = false;
    fxGroup.add(bGroup);
    burstFx = { group: bGroup, light: bLight, outerPillar, outerPillarMat, corePillar, corePillarMat, circle, circleMat, ringA, ringAMat, ringB, ringBMat, isDragonTex: false };
  }

  const mb = state.magicBurstAnim;
  if (mb && nowMs < mb.until) {
    const isDarkBurst = !!mb.isBlackDragon;
    burstFx.group.visible = true;
    burstFx.group.position.set(mb.x + 0.5, 0, mb.y + 0.5);
    const outerCol = isDarkBurst ? 0x9333ea : 0x38bdf8;
    const coreCol = isDarkBurst ? 0xf5d0fe : 0xfff8d6;
    const ringCol = isDarkBurst ? 0xc084fc : 0xfde047;
    burstFx.light.color.setHex(ringCol);
    burstFx.outerPillarMat.color.setHex(outerCol);
    burstFx.corePillarMat.color.setHex(coreCol);
    burstFx.ringAMat.color.setHex(ringCol);
    burstFx.ringBMat.color.setHex(outerCol);
    if (burstFx.isDragonTex !== isDarkBurst) {
      burstFx.circleMat.map = makeMagicCircleTexture(ringCol);
      burstFx.circleMat.needsUpdate = true;
      burstFx.isDragonTex = isDarkBurst;
    }

    if (nowMs < mb.burstMs) {
      const chargeP = Math.min(1, Math.max(0, (nowMs - mb.bornMs) / Math.max(1, mb.burstMs - mb.bornMs)));
      const pulse = 0.88 + 0.14 * Math.sin(nowMs * 0.035);
      burstFx.light.intensity = 1.6 + chargeP * 4.8;
      const pScale = (0.35 + chargeP * 0.9) * pulse;
      burstFx.outerPillar.scale.set(pScale, 1, pScale);
      burstFx.corePillar.scale.set(pScale * 0.95, 1, pScale * 0.95);
      burstFx.outerPillarMat.opacity = 0.18 + chargeP * 0.34;
      burstFx.corePillarMat.opacity = 0.25 + chargeP * 0.55;
      burstFx.circle.scale.setScalar(0.8 + chargeP * 0.55);
      burstFx.circle.rotation.z = t * (3.2 + chargeP * 5.0);
      burstFx.circleMat.opacity = 0.48 + chargeP * 0.46;
      burstFx.ringAMat.opacity = 0;
      burstFx.ringBMat.opacity = 0;
    } else {
      const blastP = Math.min(1, Math.max(0, (nowMs - mb.burstMs) / Math.max(1, mb.until - mb.burstMs)));
      const fade = 1 - blastP;
      burstFx.light.intensity = Math.max(0, 10.5 * Math.pow(fade, 1.5));
      burstFx.outerPillar.scale.set(1.5 + blastP * 1.4, 1, 1.5 + blastP * 1.4);
      burstFx.corePillar.scale.set(Math.max(0.05, (1.2 - blastP * 1.15)), 1, Math.max(0.05, (1.2 - blastP * 1.15)));
      burstFx.outerPillarMat.opacity = 0.52 * Math.pow(fade, 1.6);
      burstFx.corePillarMat.opacity = 0.85 * Math.pow(fade, 2.2);
      burstFx.circle.scale.setScalar(1.35 + blastP * 2.2);
      burstFx.circle.rotation.z = t * 6.5;
      burstFx.circleMat.opacity = 0.72 * fade;
      burstFx.ringA.scale.setScalar(0.6 + blastP * 4.4);
      burstFx.ringAMat.opacity = 0.92 * fade;
      const blastP2 = Math.max(0, (blastP - 0.12) / 0.88);
      burstFx.ringB.scale.setScalar(0.5 + blastP2 * 3.9);
      burstFx.ringBMat.opacity = blastP2 > 0 ? 0.8 * (1 - blastP2) : 0;
    }
  } else if (burstFx) {
    burstFx.group.visible = false;
    burstFx.light.intensity = 0;
  }
}

/* ---------- 9. 每一幀渲染主函式 ---------- */
function syncViewportSize() {
  if (!renderer || !camera || !canvasEl) return;
  const rect = canvasEl.getBoundingClientRect();
  if (rect.width < 40 || rect.height < 40) return;
  const cssW = Math.round(rect.width);
  const cssH = Math.round(rect.height);
  const aspect = cssW / cssH;
  if (Math.abs(cssW - viewCssW) > 1 || Math.abs(cssH - viewCssH) > 1 || Math.abs(aspect - lastAspect) > 0.004) {
    viewCssW = cssW;
    viewCssH = cssH;
    lastAspect = aspect;
    const dpr = Math.min(window.devicePixelRatio || 1, cssW < 900 ? 1.5 : 1.75);
    const bufW = Math.min(1600, Math.max(320, Math.round(cssW * dpr)));
    const bufH = Math.min(1200, Math.max(200, Math.round(cssH * dpr)));
    renderer.setPixelRatio(1);
    renderer.setSize(bufW, bufH, false);
    camera.aspect = aspect;
    camera.fov = aspect < 0.85 ? Math.max(baseFovDesktop, 52) : (aspect < 1.25 ? Math.max(baseFovDesktop, 43) : baseFovDesktop);
    camera.updateProjectionMatrix();
  }
}

function renderFrame(state, nowMs, art, getLoadedImg, helpers) {
  if (!initialized || !renderer || !scene || !camera || !window.U3_MAPS) return;
  syncViewportSize();
  const zMap = window.U3_MAPS.getZoneMap(state.zoneId);
  const dims = window.U3_MAPS.getZoneDims(state.zoneId);

  // 等比例平滑縮放鏡頭（維持 42° / 32° / 54° 原有俯角）
  curZoomFactor += (zoomFactorTarget - curZoomFactor) * 0.14;
  const edgePadX = 6.8 * curZoomFactor;
  const edgePadZTop = 5.0 * curZoomFactor;
  const edgePadZBot = 4.0 * curZoomFactor;
  // 若切換分區則重建 3D 場景並立即對齊鏡頭（避免切區瞬移時點擊座標偏移）
  const minCamX = Math.min(dims.w / 2, edgePadX);
  const maxCamX = Math.max(dims.w / 2, dims.w - edgePadX);
  const minCamZ = Math.min(dims.h / 2, edgePadZTop);
  const maxCamZ = Math.max(dims.h / 2, dims.h - edgePadZBot);
  if (currentZoneId !== state.zoneId) {
    buildZone3D(state.zoneId, zMap, dims, art, getLoadedImg);
    camFocus.set(
      Math.max(minCamX, Math.min(maxCamX, state.px + 0.5)),
      0,
      Math.max(minCamZ, Math.min(maxCamZ, state.py + 0.5))
    );
  } else {
    // 若原版高清像素磚片在建置後才載入完成，自動升級一次地面貼圖
    const ts = (art && art.TILESETS && art.TILESETS[state.zoneId]) || {};
    let readyNow = 0;
    if (getLoadedImg(ts.ground_0)) readyNow += 1;
    if (getLoadedImg(ts.ground_1)) readyNow += 1;
    if (getLoadedImg(ts.ground_2)) readyNow += 1;
    if (getLoadedImg(ts.path)) readyNow += 1;
    if (readyNow > terrainRefreshedAtCount) {
      buildZone3D(state.zoneId, zMap, dims, art, getLoadedImg);
    }
  }

  // 同步所有動態實體（40 座地標、人物、怪物、魔王、互動物件）
  syncDynamicEntities(state, nowMs, art, getLoadedImg, helpers);

  const t = nowMs * 0.001;

  // 動態水面微幅起伏（單一 InstancedMesh 零迴圈成本！）
  if (waterInstanced) {
    waterInstanced.position.y = -0.06 + Math.sin(t * 2.2) * 0.022;
  }

  // 傳送陣旋轉
  for (let i = 0; i < portalRings.length; i += 1) {
    const pr = portalRings[i];
    pr.position.y = 0.16 + Math.sin(t * 3.0 + i) * 0.05;
    pr.scale.setScalar(0.95 + Math.sin(t * 2.5 + i) * 0.07);
  }

  // 陽光光束呼吸
  for (let i = 0; i < godRayMeshes.length; i += 1) {
    const ray = godRayMeshes[i];
    ray.material.opacity = ray.userData.baseOpacity * (0.72 + 0.28 * Math.sin(t * 0.65 + ray.userData.phase));
    ray.position.x = ray.userData.baseX + Math.sin(t * 0.25 + ray.userData.phase) * 0.55;
  }

  // 3D 空間漂浮微粒
  if (particlePoints) {
    const posAttr = particlePoints.geometry.getAttribute('position');
    for (let i = 0; i < particleData.length; i += 1) {
      const pd = particleData[i];
      const py = pd.rise
        ? ((pd.by + t * pd.speed * 0.45) % 4.5) + 0.15
        : pd.by + Math.sin(t * pd.speed + pd.phase) * 0.35;
      const px = pd.bx + Math.sin(t * pd.speed * 0.7 + pd.phase) * 0.45;
      posAttr.setXYZ(i, px, py, pd.bz);
    }
    posAttr.needsUpdate = true;
  }

  // 平滑追蹤 3D 攝影機 + 嚴格邊界夾緊（不露出外緣空洞）+ 受擊震動
  const mode = CAMERA_MODES[camMode] || CAMERA_MODES.classic;
  const targetX = Math.max(minCamX, Math.min(maxCamX, state.px + 0.5));
  const targetZ = Math.max(minCamZ, Math.min(maxCamZ, state.py + 0.5));
  camFocus.x += (targetX - camFocus.x) * 0.12;
  camFocus.z += (targetZ - camFocus.z) * 0.12;

  let shakeX = 0, shakeY = 0;
  if (nowMs < (state.screenShakeUntil || 0)) {
    const sRatio = (state.screenShakeUntil - nowMs) / 280;
    const amp = ((state.screenShakeAmp || 8) / 80) * sRatio;
    shakeX = (Math.random() - 0.5) * amp;
    shakeY = (Math.random() - 0.5) * amp;
  }

  camera.position.set(
    camFocus.x + shakeX,
    mode.height * curZoomFactor + shakeY,
    camFocus.z + mode.dist * curZoomFactor
  );
  camera.lookAt(camFocus.x, 0.35 + (1 - curZoomFactor) * 0.35, camFocus.z + mode.lookZOffset * curZoomFactor);

  // 主光源跟隨視野中心，讓陰影永遠最高解析
  const mood = getMood(state.zoneId);
  sunLight.position.set(
    camFocus.x + mood.sunOffset[0],
    mood.sunOffset[1],
    camFocus.z + mood.sunOffset[2]
  );
  sunLight.target.position.set(camFocus.x, 0, camFocus.z);
  sunLight.target.updateMatrixWorld();

  renderer.render(scene, camera);
}

/* ---------- 10. 3D ↔ 2D 精準座標轉換 ---------- */
function projectWorld(wx, wy, wz) {
  if (!initialized || !camera) return null;
  tempVec3.set(wx, wy, wz);
  tempVec3.project(camera);
  if (tempVec3.z > 1 || tempVec3.z < -1) return null;
  return {
    x: (tempVec3.x * 0.5 + 0.5) * viewCssW,
    y: (-tempVec3.y * 0.5 + 0.5) * viewCssH
  };
}

function screenToWorld(clientX, clientY) {
  if (!initialized || !camera || !canvasEl) return null;
  const rect = canvasEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  tempVec2.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  tempVec2.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(tempVec2, camera);

  // 優先偵測 3D 地標立牌與台座
  const lmTargets = [];
  for (const ent of landmarkMeshes.values()) {
    lmTargets.push(ent.stand, ent.ped);
  }
  const hits = raycaster.intersectObjects(lmTargets, false);
  let hitLandmarkId = null;
  if (hits.length > 0) {
    hitLandmarkId = hits[0].object.userData.landmarkId || null;
  }

  const groundPt = new THREE.Vector3();
  const hitGround = raycaster.ray.intersectPlane(groundPlane, groundPt);
  return {
    wx: hitGround ? groundPt.x : 0,
    wy: hitGround ? groundPt.z : 0,
    hitLandmarkId
  };
}

function cycleCameraMode() {
  const idx = CAMERA_MODE_ORDER.indexOf(camMode);
  camMode = CAMERA_MODE_ORDER[(idx + 1) % CAMERA_MODE_ORDER.length];
  return CAMERA_MODES[camMode];
}

function getCameraMode() {
  return CAMERA_MODES[camMode] || CAMERA_MODES.classic;
}

function getZoomLabel() {
  const approx = (1 / Math.max(0.45, zoomFactorTarget));
  return approx.toFixed(1) + 'x';
}

function cycleZoom() {
  zoomPresetIdx = (zoomPresetIdx + 1) % ZOOM_PRESETS.length;
  const p = ZOOM_PRESETS[zoomPresetIdx];
  zoomFactorTarget = p.factor;
  return { label: p.label, desc: p.desc, factor: p.factor };
}

function adjustZoom(deltaFactor) {
  zoomFactorTarget = Math.max(0.5, Math.min(1.15, zoomFactorTarget + deltaFactor));
  return { label: getZoomLabel(), factor: zoomFactorTarget };
}

/* ---------- 11. 自動掛載與對外介面 ---------- */
function tryAutoInit() {
  const c = document.getElementById('hd2dCanvas');
  if (c) init(c);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', tryAutoInit);
} else {
  tryAutoInit();
}

window.U3_HD2D = {
  init,
  isActive: () => initialized && !failed,
  renderFrame,
  projectWorld,
  screenToWorld,
  cycleCameraMode,
  getCameraMode,
  cycleZoom,
  adjustZoom,
  getZoomLabel,
  getViewWidth: () => viewCssW,
  getViewHeight: () => viewCssH,
  getPerfStats: () => renderer ? {
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    textures: renderer.info.memory.textures,
    geometries: renderer.info.memory.geometries
  } : null,
  ZONE_HD2D_MOODS
};
