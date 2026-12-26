/**
 * 《社會勇者傳說》立體紙雕繪本版 — 核心渲染模組
 * 檔案：js/papercraft_renderer.js
 * 匯出：window.U3_PAPERCRAFT
 *
 * 設計原則（對齊 papercraft 技法）：
 * 1. 所有地形與物件皆為「啞光纖維卡紙」剪裁與層疊構成，無純黑(#000)／純白(#fff)／塑膠反光。
 * 2. 單側左上暖色主光（45-55°）：受光邊帶細奶油亮唇，背光側與底座投射「世界色系柔和陰影」。
 * 3. 12 分區各有專屬紙雕色票、水彩底暈、手剪撕邊步道、凹陷層疊水域、3 層紙雕樹冠與動態飄浮紙片。
 * 4. 預烘焙成單張離屏 Canvas 供 60fps 穩定捲動。
 */
(function () {
  'use strict';

  /* ---------- 1. 確定性 PRNG（Mulberry32） ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashStr(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* ---------- 2. 程式化纖維卡紙底紋產生器 ---------- */
  let cachedPaperCanvas = null;

  function createPaperTextureCanvas(size, baseHex, seed) {
    const s = size || 256;
    const cvs = document.createElement('canvas');
    cvs.width = s;
    cvs.height = s;
    const ctx = cvs.getContext('2d');
    const rng = mulberry32(seed || 20261226);

    ctx.fillStyle = baseHex || '#EFE6D2';
    ctx.fillRect(0, 0, s, s);

    // 柔和斑駁水痕（blotches）
    for (let i = 0; i < 42; i += 1) {
      const bx = rng() * s;
      const by = rng() * s;
      const br = s * (0.08 + rng() * 0.2);
      const isLight = rng() > 0.45;
      const g = ctx.createRadialGradient(bx, by, 1, bx, by, br);
      g.addColorStop(0, isLight ? 'rgba(251, 246, 234, 0.16)' : 'rgba(182, 156, 118, 0.13)');
      g.addColorStop(1, 'rgba(239, 230, 210, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // 有機彎曲紙纖維（quadratic curves）
    const fiberCount = Math.round((s * s) / 480);
    ctx.lineCap = 'round';
    for (let i = 0; i < fiberCount; i += 1) {
      const fx = rng() * s;
      const fy = rng() * s;
      const len = 3 + rng() * 9;
      const ang = rng() * Math.PI * 2;
      const bend = (rng() - 0.5) * len * 0.55;
      const ex = fx + Math.cos(ang) * len;
      const ey = fy + Math.sin(ang) * len;
      const cx = (fx + ex) / 2 - Math.sin(ang) * bend;
      const cy = (fy + ey) / 2 + Math.cos(ang) * bend;
      ctx.lineWidth = 0.5 + rng() * 0.65;
      if (rng() > 0.45) {
        ctx.strokeStyle = 'rgba(253, 249, 240, ' + (0.22 + rng() * 0.26).toFixed(2) + ')';
      } else {
        ctx.strokeStyle = 'rgba(148, 120, 84, ' + (0.1 + rng() * 0.14).toFixed(2) + ')';
      }
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.stroke();
    }

    // 細微紙漿雜點（specks）
    const speckCount = Math.round(fiberCount * 0.45);
    for (let i = 0; i < speckCount; i += 1) {
      const sx = rng() * s;
      const sy = rng() * s;
      ctx.fillStyle = 'rgba(104, 76, 48, ' + (0.06 + rng() * 0.11).toFixed(2) + ')';
      ctx.fillRect(sx, sy, 1 + rng() * 1.1, 1 + rng() * 1.1);
    }

    return cvs;
  }

  function getPaperTextureCanvas() {
    if (!cachedPaperCanvas) {
      cachedPaperCanvas = createPaperTextureCanvas(256, '#EFE6D2', 6072026);
    }
    return cachedPaperCanvas;
  }

  function injectCssPaperTexture() {
    try {
      const uiSheet = createPaperTextureCanvas(256, '#F2E7CE', 60799);
      const dataUrl = uiSheet.toDataURL('image/png');
      document.documentElement.style.setProperty('--paper-tex', 'url("' + dataUrl + '")');
    } catch (e) {
      // 若瀏覽器阻擋則保留 CSS 內建 SVG 纖維紋
    }
  }

  /* ---------- 3. 全 12 分區專屬立體紙雕色票 ---------- */
  const ZONE_PAPER_PALETTES = {
    zone_1_energy: {
      name: '能源動力谷',
      groundLight: '#C8D3A4',
      groundDark: '#B7C492',
      washA: 'rgba(218, 224, 172, 0.42)',
      washB: 'rgba(154, 178, 124, 0.28)',
      path: '#E2CFA8',
      pathDark: '#CEB78C',
      waterDeep: '#4B7B86',
      waterMid: '#6496A0',
      waterLight: '#8CB8BF',
      bridge: '#B58356',
      bridgeRail: '#8E613B',
      wallTop: '#9A846B',
      wallFace: '#735F49',
      treeDark: '#5A7B50',
      treeMid: '#769A64',
      treeLight: '#97B87B',
      ink: '#4A3122',
      shadowRgb: '74, 46, 27',
      accent: '#C98A3A',
      portalColor: '#5B9AA4',
      stallA: '#C76548',
      stallB: '#F2E5C9',
      lifeKind: 'leaf',
      lifeColors: ['#D48A49', '#E0B25A', '#8DA868', '#C96F4A'],
      darkTheme: false
    },
    zone_2_biotech: {
      name: '生技實驗園區',
      groundLight: '#B8CDBF',
      groundDark: '#A6BEAE',
      washA: 'rgba(206, 222, 208, 0.42)',
      washB: 'rgba(134, 166, 152, 0.28)',
      path: '#E6DEC8',
      pathDark: '#D2C8AE',
      waterDeep: '#4B7A91',
      waterMid: '#6696AC',
      waterLight: '#8DB8C9',
      bridge: '#C5C0B2',
      bridgeRail: '#948F82',
      wallTop: '#88949E',
      wallFace: '#636E7A',
      treeDark: '#4B7566',
      treeMid: '#679282',
      treeLight: '#8AB09F',
      ink: '#35423E',
      shadowRgb: '45, 68, 66',
      accent: '#4F8F85',
      portalColor: '#5A90A8',
      stallA: '#4E877E',
      stallB: '#EFE6D2',
      lifeKind: 'seed',
      lifeColors: ['#F3EBD8', '#D4E4D8', '#BFD6CF'],
      darkTheme: false
    },
    zone_3_media: {
      name: '資訊迷霧街區',
      groundLight: '#C8C3B8',
      groundDark: '#B8B1A5',
      washA: 'rgba(220, 214, 200, 0.38)',
      washB: 'rgba(154, 148, 142, 0.26)',
      path: '#DED2BC',
      pathDark: '#C8B99F',
      waterDeep: '#4A6373',
      waterMid: '#637F91',
      waterLight: '#8CA3B2',
      bridge: '#A38B72',
      bridgeRail: '#7A6450',
      wallTop: '#8C817A',
      wallFace: '#665C56',
      treeDark: '#696E62',
      treeMid: '#868A7B',
      treeLight: '#A8AC9A',
      ink: '#3E3630',
      shadowRgb: '58, 49, 44',
      accent: '#B56E4B',
      portalColor: '#6C8496',
      stallA: '#A85F47',
      stallB: '#EFE4CC',
      lifeKind: 'paper',
      lifeColors: ['#F2E8D2', '#E2D4B8', '#CFC0A5'],
      darkTheme: false
    },
    zone_4_ai_sec: {
      name: 'AI 資安要塞',
      groundLight: '#AAB8C6',
      groundDark: '#99A8B8',
      washA: 'rgba(202, 214, 224, 0.36)',
      washB: 'rgba(116, 136, 158, 0.28)',
      path: '#E0D6C1',
      pathDark: '#C9BFA9',
      waterDeep: '#3A5F6E',
      waterMid: '#4F7A8A',
      waterLight: '#76A0B0',
      bridge: '#948675',
      bridgeRail: '#6D6153',
      wallTop: '#6C7A89',
      wallFace: '#4B5765',
      treeDark: '#476170',
      treeMid: '#5E7C8C',
      treeLight: '#809DAA',
      ink: '#2E3944',
      shadowRgb: '39, 54, 72',
      accent: '#C48A3B',
      portalColor: '#4E8CA3',
      stallA: '#4E6B84',
      stallB: '#EDE3CE',
      lifeKind: 'star',
      lifeColors: ['#F0D68A', '#DAE6EE', '#B8CEDC'],
      darkTheme: false
    },
    zone_5_future: {
      name: '未來共生聖殿',
      groundLight: '#D4D8BE',
      groundDark: '#C2C8AA',
      washA: 'rgba(232, 228, 194, 0.42)',
      washB: 'rgba(154, 178, 152, 0.26)',
      path: '#EAD9B2',
      pathDark: '#D6C296',
      waterDeep: '#4F848F',
      waterMid: '#689FA8',
      waterLight: '#94C2C7',
      bridge: '#C29A63',
      bridgeRail: '#987342',
      wallTop: '#A89B82',
      wallFace: '#82745C',
      treeDark: '#638262',
      treeMid: '#82A27A',
      treeLight: '#A8C29B',
      ink: '#473A28',
      shadowRgb: '78, 62, 38',
      accent: '#C9963A',
      portalColor: '#5B9EA8',
      stallA: '#C28A3F',
      stallB: '#F5EBD2',
      lifeKind: 'petal',
      lifeColors: ['#F2DF9B', '#EED3BA', '#F7EFD6'],
      darkTheme: false
    },
    zone_4_1_customs: {
      name: '風俗與信仰',
      groundLight: '#D8C7A6',
      groundDark: '#C7B490',
      washA: 'rgba(234, 214, 176, 0.42)',
      washB: 'rgba(182, 134, 96, 0.22)',
      path: '#E8D9BC',
      pathDark: '#D2BF9C',
      waterDeep: '#457472',
      waterMid: '#5D8F8C',
      waterLight: '#88B4AF',
      bridge: '#B56E52',
      bridgeRail: '#8B4C35',
      wallTop: '#9E715B',
      wallFace: '#784E3B',
      treeDark: '#5B7048',
      treeMid: '#7A8E5E',
      treeLight: '#9DB079',
      ink: '#4B2B1F',
      shadowRgb: '82, 44, 28',
      accent: '#BA533B',
      portalColor: '#C48E3A',
      stallA: '#B54B37',
      stallB: '#F3E3C2',
      lifeKind: 'lantern',
      lifeColors: ['#E2875A', '#EFC46A', '#D6654A'],
      darkTheme: false
    },
    zone_4_2_law: {
      name: '道德與法律',
      groundLight: '#C7C7B8',
      groundDark: '#B5B5A4',
      washA: 'rgba(224, 222, 206, 0.4)',
      washB: 'rgba(148, 152, 138, 0.25)',
      path: '#E9E1CE',
      pathDark: '#D4C9B2',
      waterDeep: '#4B6C82',
      waterMid: '#65889E',
      waterLight: '#8FAEC0',
      bridge: '#A8947A',
      bridgeRail: '#7F6E57',
      wallTop: '#8C897C',
      wallFace: '#68655A',
      treeDark: '#596652',
      treeMid: '#748269',
      treeLight: '#96A38A',
      ink: '#3A342B',
      shadowRgb: '56, 52, 44',
      accent: '#9A7C3D',
      portalColor: '#5F84A0',
      stallA: '#5A7088',
      stallB: '#F2EAD6',
      lifeKind: 'paper',
      lifeColors: ['#F2EBD9', '#DFD6C0', '#C9BFA6'],
      darkTheme: false
    },
    zone_4_3_constitution: {
      name: '憲法校園・平等與自由',
      groundLight: '#CCD3AC',
      groundDark: '#BAC29A',
      washA: 'rgba(232, 224, 198, 0.4)',
      washB: 'rgba(168, 182, 136, 0.24)',
      path: '#E5D3B0',
      pathDark: '#CFB992',
      waterDeep: '#4E7D90',
      waterMid: '#6C9FB2',
      waterLight: '#98C4D1',
      bridge: '#BD8466',
      bridgeRail: '#946146',
      wallTop: '#AA826E',
      wallFace: '#825E4D',
      treeDark: '#5B7C54',
      treeMid: '#7C9E6E',
      treeLight: '#A8C496',
      ink: '#483328',
      shadowRgb: '78, 52, 36',
      accent: '#C97B7C',
      portalColor: '#669AB0',
      stallA: '#C26C64',
      stallB: '#F4E8CE',
      lifeKind: 'petal',
      lifeColors: ['#EAC1C0', '#F3D8D6', '#F4E8D2'],
      darkTheme: false
    },
    zone_4_4_tax: {
      name: '稅金築夢鎮・國民三大義務',
      groundLight: '#C9D0AE',
      groundDark: '#B7BF9B',
      washA: 'rgba(230, 220, 182, 0.42)',
      washB: 'rgba(156, 174, 134, 0.24)',
      path: '#E6D6B5',
      pathDark: '#D1BD96',
      waterDeep: '#457582',
      waterMid: '#5D93A0',
      waterLight: '#89BAC4',
      bridge: '#B5885B',
      bridgeRail: '#8C623B',
      wallTop: '#9A846B',
      wallFace: '#73604B',
      treeDark: '#557551',
      treeMid: '#749669',
      treeLight: '#98B886',
      ink: '#453324',
      shadowRgb: '72, 52, 32',
      accent: '#C4923B',
      portalColor: '#5B92A0',
      stallA: '#BA7E3E',
      stallB: '#F4E8CC',
      lifeKind: 'leaf',
      lifeColors: ['#E2B55A', '#C98A46', '#95AA6A'],
      darkTheme: false
    },
    zone_4_5_democracy: {
      name: '民主議事城・五院分工與公民行動',
      groundLight: '#D2C9B6',
      groundDark: '#C1B7A2',
      washA: 'rgba(236, 226, 204, 0.42)',
      washB: 'rgba(166, 156, 138, 0.24)',
      path: '#ECE1C9',
      pathDark: '#D8C9AA',
      waterDeep: '#476D82',
      waterMid: '#628CA3',
      waterLight: '#8EB3C4',
      bridge: '#B59E7C',
      bridgeRail: '#8A7557',
      wallTop: '#9D9380',
      wallFace: '#786E5C',
      treeDark: '#566F58',
      treeMid: '#738E72',
      treeLight: '#96B092',
      ink: '#403428',
      shadowRgb: '64, 52, 38',
      accent: '#4F7FA0',
      portalColor: '#5D8AA4',
      stallA: '#4E7C99',
      stallB: '#F5EBD6',
      lifeKind: 'dove',
      lifeColors: ['#F4ECDA', '#E4DAC2'],
      darkTheme: false
    },
    zone_final_corridor: {
      name: '最終試煉・試煉長廊',
      groundLight: '#646880',
      groundDark: '#55586E',
      washA: 'rgba(128, 126, 156, 0.28)',
      washB: 'rgba(54, 56, 78, 0.34)',
      path: '#9C9082',
      pathDark: '#827668',
      waterDeep: '#2A384D',
      waterMid: '#374A64',
      waterLight: '#536A87',
      bridge: '#7D6A5B',
      bridgeRail: '#594A3E',
      wallTop: '#4C4A5E',
      wallFace: '#343242',
      treeDark: '#3A3E52',
      treeMid: '#4E536B',
      treeLight: '#696F8A',
      ink: '#24212E',
      shadowRgb: '24, 22, 38',
      accent: '#D69A4B',
      portalColor: '#8B79B0',
      stallA: '#8E5A4C',
      stallB: '#DFD2BC',
      lifeKind: 'spark',
      lifeColors: ['#F0C26C', '#E09A56', '#C8B8DC'],
      darkTheme: true
    },
    zone_final_boss: {
      name: '最終決戰・魔王房間',
      groundLight: '#6C545B',
      groundDark: '#5C454C',
      washA: 'rgba(146, 102, 102, 0.28)',
      washB: 'rgba(64, 42, 52, 0.36)',
      path: '#A99581',
      pathDark: '#8E7A67',
      waterDeep: '#2E2B40',
      waterMid: '#3E3A54',
      waterLight: '#5C5775',
      bridge: '#8A584D',
      bridgeRail: '#613B33',
      wallTop: '#543E44',
      wallFace: '#3A282D',
      treeDark: '#47343B',
      treeMid: '#5E464F',
      treeLight: '#7A5E68',
      ink: '#2B1B1F',
      shadowRgb: '34, 18, 24',
      accent: '#D47B4A',
      portalColor: '#C98A48',
      stallA: '#9C483E',
      stallB: '#E2D0B8',
      lifeKind: 'ember',
      lifeColors: ['#E68A52', '#F2C06A', '#C45B4B'],
      darkTheme: true
    }
  };

  function getZonePalette(zoneId) {
    return ZONE_PAPER_PALETTES[zoneId] || ZONE_PAPER_PALETTES.zone_1_energy;
  }

  /* ---------- 4. 剪紙輔助幾何與繪製 ---------- */
  function traceDeckledRoundRect(ctx, x, y, w, h, radii, rng, amp) {
    const rTL = radii[0] || 0;
    const rTR = radii[1] || 0;
    const rBR = radii[2] || 0;
    const rBL = radii[3] || 0;
    const step = 18;
    const pts = [];

    function pushEdge(x0, y0, x1, y1, nx, ny) {
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const count = Math.max(2, Math.round(dist / step));
      for (let i = 0; i < count; i += 1) {
        const t = i / count;
        const j = (rng() - 0.5) * 2 * amp;
        pts.push([x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j]);
      }
    }

    pushEdge(x + rTL, y, x + w - rTR, y, 0, 1);
    pushEdge(x + w, y + rTR, x + w, y + h - rBR, 1, 0);
    pushEdge(x + w - rBR, y + h, x + rBL, y + h, 0, 1);
    pushEdge(x, y + h - rBL, x, y + rTL, 1, 0);

    if (pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      const p = pts[i];
      ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
  }

  function traceOrganicLobe(ctx, cx, cy, rx, ry, lobes, seed, wobble) {
    const rng = mulberry32(seed);
    const segs = Math.max(18, lobes * 4);
    const pts = [];
    for (let i = 0; i < segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const bump = 1 + Math.sin(a * lobes + seed * 0.13) * wobble + (rng() - 0.5) * (wobble * 0.7);
      pts.push([cx + Math.cos(a) * rx * bump, cy + Math.sin(a) * ry * bump]);
    }
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 1) {
      const p0 = pts[(i - 1 + pts.length) % pts.length];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const mx1 = (p0[0] + p1[0]) / 2;
      const my1 = (p0[1] + p1[1]) / 2;
      const mx2 = (p1[0] + p2[0]) / 2;
      const my2 = (p1[1] + p2[1]) / 2;
      if (i === 0) ctx.moveTo(mx1, my1);
      ctx.quadraticCurveTo(p1[0], p1[1], mx2, my2);
    }
    ctx.closePath();
  }

  // 在已 trace 的路徑上繪製「立體剪紙層」：柔和投射影 → 主填色 → 受光邊奶油亮唇 → 細暗棕裁切線
  function paintPaperLayer(ctx, traceFn, fillColor, pal, opts) {
    const o = opts || {};
    const shadowX = o.shadowX !== undefined ? o.shadowX : 3.5;
    const shadowY = o.shadowY !== undefined ? o.shadowY : 4.5;
    const shadowBlur = o.shadowBlur !== undefined ? o.shadowBlur : 5;
    const shadowAlpha = o.shadowAlpha !== undefined ? o.shadowAlpha : 0.24;
    const lineW = o.lineW !== undefined ? o.lineW : 1.6;
    const rimAlpha = o.rimAlpha !== undefined ? o.rimAlpha : (pal.darkTheme ? 0.34 : 0.55);

    // 1. 世界色系投影
    if (shadowAlpha > 0) {
      ctx.save();
      ctx.shadowColor = 'rgba(' + pal.shadowRgb + ', ' + shadowAlpha + ')';
      ctx.shadowBlur = shadowBlur;
      ctx.shadowOffsetX = shadowX;
      ctx.shadowOffsetY = shadowY;
      traceFn();
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.restore();
    } else {
      traceFn();
      ctx.fillStyle = fillColor;
      ctx.fill();
    }

    // 2. 受光側（左上）奶油亮唇 + 內裁切暗棕線
    ctx.save();
    traceFn();
    ctx.clip();
    if (rimAlpha > 0) {
      ctx.save();
      ctx.translate(1.8, 1.8);
      traceFn();
      ctx.strokeStyle = 'rgba(251, 246, 234, ' + rimAlpha + ')';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }
    traceFn();
    ctx.strokeStyle = pal.ink;
    ctx.globalAlpha = pal.darkTheme ? 0.72 : 0.52;
    ctx.lineWidth = lineW * 2;
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- 5. 核心：多層立體紙雕地圖預烘焙 ---------- */
  function bakeZoneTerrain(zoneId, zMap, dims, DRAW_TILE) {
    const W = dims.w;
    const H = dims.h;
    const cw = W * DRAW_TILE;
    const ch = H * DRAW_TILE;
    const pal = getZonePalette(zoneId);
    const rng = mulberry32(hashStr(zoneId) ^ 0x51a7b3);

    const cvs = document.createElement('canvas');
    cvs.width = cw;
    cvs.height = ch;
    const ctx = cvs.getContext('2d');

    function tileAt(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return '#';
      return zMap.grid[ty].charAt(tx);
    }

    // === Layer 1：底層美術卡紙 + 柔和雙色水彩暈染 ===
    ctx.fillStyle = pal.groundLight;
    ctx.fillRect(0, 0, cw, ch);

    // 交替紙格底色（柔和如拼貼紙面，而非生硬棋盤）
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        if ((x * 5 + y * 7) % 3 === 0) {
          ctx.fillStyle = pal.groundDark;
          ctx.globalAlpha = 0.24;
          ctx.fillRect(x * DRAW_TILE, y * DRAW_TILE, DRAW_TILE, DRAW_TILE);
        }
      }
    }
    ctx.globalAlpha = 1;

    // 柔和地形水彩暈染斑塊
    for (let i = 0; i < 34; i += 1) {
      const wx = rng() * cw;
      const wy = rng() * ch;
      const wr = DRAW_TILE * (1.8 + rng() * 3.2);
      const wg = ctx.createRadialGradient(wx, wy, 10, wx, wy, wr);
      wg.addColorStop(0, i % 2 === 0 ? pal.washA : pal.washB);
      wg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(wx, wy, wr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 手繪淡雅等高線虛線（營造繪本地圖紙質感）
    ctx.save();
    ctx.strokeStyle = pal.ink;
    ctx.globalAlpha = pal.darkTheme ? 0.14 : 0.08;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 9]);
    for (let i = 0; i < 5; i += 1) {
      const ex = (0.12 + rng() * 0.76) * cw;
      const ey = (0.15 + rng() * 0.7) * ch;
      traceOrganicLobe(ctx, ex, ey, DRAW_TILE * (2.2 + rng() * 2.4), DRAW_TILE * (1.4 + rng() * 1.6), 5, Math.floor(rng() * 9999), 0.14);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 可走草地上的「小剪紙草簇／花點／淺水紋」(',' 或 '.')
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const chTile = tileAt(x, y);
        const sx = x * DRAW_TILE;
        const sy = y * DRAW_TILE;
        const trng = mulberry32(x * 73856093 ^ y * 19349663 ^ hashStr(zoneId));
        if (chTile === ',') {
          // 層疊裝飾草叢／淺紙丘
          ctx.save();
          ctx.fillStyle = pal.groundDark;
          ctx.globalAlpha = pal.darkTheme ? 0.55 : 0.42;
          traceOrganicLobe(ctx, sx + DRAW_TILE * 0.5, sy + DRAW_TILE * 0.52, DRAW_TILE * 0.42, DRAW_TILE * 0.34, 4, Math.floor(trng() * 5000), 0.12);
          ctx.fill();
          ctx.globalAlpha = pal.darkTheme ? 0.35 : 0.48;
          ctx.strokeStyle = 'rgba(251, 246, 234, 0.7)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
          // 3 根迷你剪紙草葉或小花點
          for (let g = 0; g < 3; g += 1) {
            const gx = sx + 16 + trng() * (DRAW_TILE - 32);
            const gy = sy + 20 + trng() * (DRAW_TILE - 32);
            ctx.save();
            ctx.strokeStyle = pal.treeMid;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(gx, gy);
            ctx.quadraticCurveTo(gx - 4, gy - 8, gx - 2 + g * 2, gy - 12);
            ctx.stroke();
            if (g === 1 && !pal.darkTheme) {
              ctx.fillStyle = pal.lifeColors[Math.floor(trng() * pal.lifeColors.length)];
              ctx.beginPath();
              ctx.arc(gx + 3, gy - 10, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        } else if (chTile === '.' && trng() > 0.72) {
          // 稀疏小紙草或小碎石印記
          const gx = sx + 18 + trng() * (DRAW_TILE - 36);
          const gy = sy + 18 + trng() * (DRAW_TILE - 36);
          ctx.save();
          if (trng() > 0.5) {
            ctx.strokeStyle = pal.treeDark;
            ctx.globalAlpha = 0.42;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(gx, gy);
            ctx.lineTo(gx - 3, gy - 7);
            ctx.moveTo(gx + 3, gy + 1);
            ctx.lineTo(gx + 6, gy - 6);
            ctx.stroke();
          } else {
            ctx.fillStyle = pal.pathDark;
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.ellipse(gx, gy, 5, 3, trng() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // === Layer 2：凹陷式多層剪紙水域（~ 或 = 底下） ===
    const waterCoords = [];
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const c = tileAt(x, y);
        if (c === '~' || c === '=') waterCoords.push([x, y]);
      }
    }
    if (waterCoords.length > 0) {
      // 2a. 深水層底色
      ctx.save();
      ctx.beginPath();
      waterCoords.forEach(function (pt) {
        ctx.rect(pt[0] * DRAW_TILE, pt[1] * DRAW_TILE, DRAW_TILE, DRAW_TILE);
      });
      ctx.clip();

      ctx.fillStyle = pal.waterDeep;
      ctx.fillRect(0, 0, cw, ch);

      // 2b. 中層波浪剪紙片
      ctx.fillStyle = pal.waterMid;
      for (let row = 0; row < H * 2; row += 1) {
        const wy = row * (DRAW_TILE * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, wy + 12);
        for (let sx = 0; sx <= cw; sx += 36) {
          ctx.quadraticCurveTo(sx + 18, wy - 4 + ((row % 2) * 8), sx + 36, wy + 12);
        }
        ctx.lineTo(cw, wy + DRAW_TILE * 0.45);
        ctx.lineTo(0, wy + DRAW_TILE * 0.45);
        ctx.closePath();
        ctx.fill();
      }

      // 2c. 淺色水波紙帶（受光面高光波紋）
      ctx.strokeStyle = pal.waterLight;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const c = tileAt(x, y);
          if (c !== '~' && c !== '=') continue;
          const sx = x * DRAW_TILE;
          const sy = y * DRAW_TILE;
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.moveTo(sx + 10, sy + 24);
          ctx.quadraticCurveTo(sx + DRAW_TILE * 0.35, sy + 16, sx + DRAW_TILE * 0.62, sy + 25);
          ctx.stroke();
          ctx.globalAlpha = 0.48;
          ctx.beginPath();
          ctx.moveTo(sx + 28, sy + 56);
          ctx.quadraticCurveTo(sx + DRAW_TILE * 0.65, sy + 48, sx + DRAW_TILE - 8, sy + 57);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // 2d. 岸邊紙層落差陰影（讓水域看起來像挖空的立體紙盒！）
      waterCoords.forEach(function (pt) {
        const x = pt[0], y = pt[1];
        const sx = x * DRAW_TILE, sy = y * DRAW_TILE;
        const nLand = tileAt(x, y - 1) !== '~' && tileAt(x, y - 1) !== '=';
        const wLand = tileAt(x - 1, y) !== '~' && tileAt(x - 1, y) !== '=';
        const sLand = tileAt(x, y + 1) !== '~' && tileAt(x, y + 1) !== '=';
        const eLand = tileAt(x + 1, y) !== '~' && tileAt(x + 1, y) !== '=';
        if (nLand) {
          const gN = ctx.createLinearGradient(0, sy, 0, sy + 18);
          gN.addColorStop(0, 'rgba(' + pal.shadowRgb + ', 0.48)');
          gN.addColorStop(1, 'rgba(' + pal.shadowRgb + ', 0)');
          ctx.fillStyle = gN;
          ctx.fillRect(sx, sy, DRAW_TILE, 18);
        }
        if (wLand) {
          const gW = ctx.createLinearGradient(sx, 0, sx + 16, 0);
          gW.addColorStop(0, 'rgba(' + pal.shadowRgb + ', 0.42)');
          gW.addColorStop(1, 'rgba(' + pal.shadowRgb + ', 0)');
          ctx.fillStyle = gW;
          ctx.fillRect(sx, sy, 16, DRAW_TILE);
        }
        // 岸邊奶油色紙切面
        ctx.fillStyle = 'rgba(248, 240, 224, 0.72)';
        if (nLand) ctx.fillRect(sx, sy, DRAW_TILE, 3);
        if (sLand) ctx.fillRect(sx, sy + DRAW_TILE - 3, DRAW_TILE, 3);
        if (wLand) ctx.fillRect(sx, sy, 3, DRAW_TILE);
        if (eLand) ctx.fillRect(sx + DRAW_TILE - 3, sy, 3, DRAW_TILE);
      });
      ctx.restore();
    }

    // === Layer 3：手剪撕邊步道紙帶 (p) ===
    // 先統一鋪柔和投影，再填步道卡紙與細虛線縫線，避免相鄰磚出現接縫
    const pathTiles = [];
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        if (tileAt(x, y) === 'p') pathTiles.push([x, y]);
      }
    }
    if (pathTiles.length > 0) {
      // 3a. 整體微投影
      ctx.save();
      ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.2)';
      pathTiles.forEach(function (pt) {
        const x = pt[0], y = pt[1];
        const n = tileAt(x, y - 1) === 'p' || tileAt(x, y - 1) === '=';
        const s = tileAt(x, y + 1) === 'p' || tileAt(x, y + 1) === '=';
        const w = tileAt(x - 1, y) === 'p' || tileAt(x - 1, y) === '=';
        const e = tileAt(x + 1, y) === 'p' || tileAt(x + 1, y) === '=';
        const pad = 5;
        ctx.beginPath();
        ctx.roundRect(
          x * DRAW_TILE + (w ? 0 : pad) + 3,
          y * DRAW_TILE + (n ? 0 : pad) + 4,
          DRAW_TILE - (w ? 0 : pad) - (e ? 0 : pad),
          DRAW_TILE - (n ? 0 : pad) - (s ? 0 : pad),
          [(!n && !w) ? 18 : 0, (!n && !e) ? 18 : 0, (!s && !e) ? 18 : 0, (!s && !w) ? 18 : 0]
        );
        ctx.fill();
      });
      ctx.restore();

      // 3b. 主體卡紙填色（邊緣帶手剪起伏）
      pathTiles.forEach(function (pt) {
        const x = pt[0], y = pt[1];
        const n = tileAt(x, y - 1) === 'p' || tileAt(x, y - 1) === '=';
        const s = tileAt(x, y + 1) === 'p' || tileAt(x, y + 1) === '=';
        const w = tileAt(x - 1, y) === 'p' || tileAt(x - 1, y) === '=';
        const e = tileAt(x + 1, y) === 'p' || tileAt(x + 1, y) === '=';
        const pad = 5;
        const px = x * DRAW_TILE + (w ? -1 : pad);
        const py = y * DRAW_TILE + (n ? -1 : pad);
        const pw = DRAW_TILE - (w ? -1 : pad) - (e ? -1 : pad);
        const ph = DRAW_TILE - (n ? -1 : pad) - (s ? -1 : pad);
        const radii = [(!n && !w) ? 18 : 0, (!n && !e) ? 18 : 0, (!s && !e) ? 18 : 0, (!s && !w) ? 18 : 0];
        const prng = mulberry32(x * 131 ^ y * 977 ^ hashStr(zoneId));

        ctx.save();
        traceDeckledRoundRect(ctx, px, py, pw, ph, radii, prng, 1.4);
        ctx.fillStyle = pal.path;
        ctx.fill();

        // 紙磚鋪石紋理（淡淡的溫潤鵝卵石色塊）
        ctx.clip();
        for (let k = 0; k < 3; k += 1) {
          ctx.fillStyle = pal.pathDark;
          ctx.globalAlpha = 0.24 + prng() * 0.14;
          ctx.beginPath();
          ctx.ellipse(
            px + 12 + prng() * Math.max(8, pw - 24),
            py + 12 + prng() * Math.max(8, ph - 24),
            7 + prng() * 8,
            5 + prng() * 6,
            prng() * 0.6,
            0, Math.PI * 2
          );
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        // 外露邊界：受光亮邊＋細暗棕裁切線
        ctx.save();
        ctx.lineCap = 'round';
        if (!n) {
          ctx.strokeStyle = 'rgba(251, 246, 234, 0.72)';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(px + 2, py + 2); ctx.lineTo(px + pw - 2, py + 2); ctx.stroke();
          ctx.strokeStyle = pal.ink; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + pw, py); ctx.stroke();
        }
        if (!w) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = 'rgba(251, 246, 234, 0.65)';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(px + 2, py + 2); ctx.lineTo(px + 2, py + ph - 2); ctx.stroke();
          ctx.strokeStyle = pal.ink; ctx.globalAlpha = 0.4; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + ph); ctx.stroke();
        }
        if (!s) {
          ctx.strokeStyle = pal.ink; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(px, py + ph); ctx.lineTo(px + pw, py + ph); ctx.stroke();
        }
        if (!e) {
          ctx.strokeStyle = pal.ink; ctx.globalAlpha = 0.48; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(px + pw, py); ctx.lineTo(px + pw, py + ph); ctx.stroke();
        }
        ctx.restore();
      });

      // 3c. 步道中央淡色手縫虛線
      ctx.save();
      ctx.strokeStyle = pal.ink;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 7]);
      pathTiles.forEach(function (pt) {
        const x = pt[0], y = pt[1];
        const cx = x * DRAW_TILE + DRAW_TILE / 2;
        const cy = y * DRAW_TILE + DRAW_TILE / 2;
        if (tileAt(x + 1, y) === 'p' || tileAt(x + 1, y) === '=') {
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + DRAW_TILE, cy); ctx.stroke();
        }
        if (tileAt(x, y + 1) === 'p' || tileAt(x, y + 1) === '=') {
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + DRAW_TILE); ctx.stroke();
        }
      });
      ctx.setLineDash([]);
      ctx.restore();
    }

    // === Layer 4：立體紙雕木橋 (=) ===
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        if (tileAt(x, y) !== '=') continue;
        const sx = x * DRAW_TILE;
        const sy = y * DRAW_TILE;
        // 橋影落於水面
        ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.36)';
        ctx.fillRect(sx + 6, sy + 12, DRAW_TILE - 8, DRAW_TILE - 12);

        // 橋板拼貼
        paintPaperLayer(ctx, function () {
          ctx.beginPath();
          ctx.roundRect(sx + 2, sy + 6, DRAW_TILE - 4, DRAW_TILE - 12, 5);
        }, pal.bridge, pal, { shadowX: 0, shadowY: 4, shadowBlur: 6, shadowAlpha: 0.25, lineW: 1.4 });

        // 木板縫線
        ctx.save();
        ctx.strokeStyle = pal.ink;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.5;
        for (let i = 1; i < 5; i += 1) {
          const lx = sx + i * (DRAW_TILE / 5);
          ctx.beginPath(); ctx.moveTo(lx, sy + 7); ctx.lineTo(lx, sy + DRAW_TILE - 7); ctx.stroke();
        }
        ctx.restore();

        // 兩側低護欄紙條
        ctx.fillStyle = pal.bridgeRail;
        ctx.fillRect(sx, sy + 3, DRAW_TILE, 8);
        ctx.fillRect(sx, sy + DRAW_TILE - 11, DRAW_TILE, 8);
        ctx.fillStyle = 'rgba(251, 246, 234, 0.42)';
        ctx.fillRect(sx, sy + 3, DRAW_TILE, 2);
        ctx.fillRect(sx, sy + DRAW_TILE - 11, DRAW_TILE, 2);
      }
    }

    // === Layer 5：2.5D 折疊層疊岩壁／圍牆 (#) ===
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        if (tileAt(x, y) !== '#') continue;
        const sx = x * DRAW_TILE;
        const sy = y * DRAW_TILE;
        const isFace = y + 1 < H && tileAt(x, y + 1) !== '#';

        // 南側地面柔和投影
        if (isFace) {
          const gWall = ctx.createLinearGradient(0, sy + DRAW_TILE, 0, sy + DRAW_TILE + 20);
          gWall.addColorStop(0, 'rgba(' + pal.shadowRgb + ', 0.42)');
          gWall.addColorStop(1, 'rgba(' + pal.shadowRgb + ', 0)');
          ctx.fillStyle = gWall;
          ctx.fillRect(sx, sy + DRAW_TILE, DRAW_TILE, 20);
        }

        // 上半頂面卡紙
        ctx.fillStyle = pal.wallTop;
        ctx.fillRect(sx, sy, DRAW_TILE, isFace ? DRAW_TILE * 0.56 : DRAW_TILE);

        // 細微紙磚縫線紋理
        ctx.save();
        ctx.strokeStyle = pal.ink;
        ctx.globalAlpha = 0.2;
        ctx.lineWidth = 1.2;
        const wrng = mulberry32(x * 313 ^ y * 571);
        ctx.strokeRect(sx + 6, sy + 6, DRAW_TILE * 0.42, DRAW_TILE * 0.22);
        if (wrng() > 0.35) ctx.strokeRect(sx + DRAW_TILE * 0.52, sy + 14, DRAW_TILE * 0.38, DRAW_TILE * 0.22);
        ctx.restore();

        // 若為南面向光立面，繪製「折疊立面卡紙」與摺痕高光
        if (isFace) {
          const fy = sy + Math.round(DRAW_TILE * 0.56);
          const fh = DRAW_TILE - Math.round(DRAW_TILE * 0.56);
          ctx.fillStyle = pal.wallFace;
          ctx.fillRect(sx, fy, DRAW_TILE, fh);

          // 磚塊拼貼陰影
          ctx.save();
          ctx.strokeStyle = pal.ink;
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sx, fy + fh * 0.5); ctx.lineTo(sx + DRAW_TILE, fy + fh * 0.5);
          ctx.moveTo(sx + DRAW_TILE * 0.5, fy); ctx.lineTo(sx + DRAW_TILE * 0.5, fy + fh * 0.5);
          ctx.moveTo(sx + DRAW_TILE * 0.25, fy + fh * 0.5); ctx.lineTo(sx + DRAW_TILE * 0.25, fy + fh);
          ctx.moveTo(sx + DRAW_TILE * 0.75, fy + fh * 0.5); ctx.lineTo(sx + DRAW_TILE * 0.75, fy + fh);
          ctx.stroke();
          ctx.restore();

          // 折線頂緣奶油亮唇
          ctx.fillStyle = 'rgba(251, 246, 234, 0.42)';
          ctx.fillRect(sx, fy - 1, DRAW_TILE, 2.5);
          // 底邊切線
          ctx.fillStyle = pal.ink;
          ctx.globalAlpha = 0.58;
          ctx.fillRect(sx, sy + DRAW_TILE - 2, DRAW_TILE, 2);
          ctx.globalAlpha = 1;
        }
      }
    }

    // === Layer 6：多層交錯立體紙樹／科技柱 (T)、剪紙傳送陣 (P)、摺紙攤位 (S) ===
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const c = tileAt(x, y);
        const sx = x * DRAW_TILE;
        const sy = y * DRAW_TILE;
        const cx = sx + DRAW_TILE / 2;
        const cy = sy + DRAW_TILE / 2;
        const orng = mulberry32(x * 919 ^ y * 1301 ^ hashStr(zoneId));

        if (c === 'T') {
          // 地面斜向長柔影 + 底座接觸暗部
          ctx.save();
          ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.28)';
          ctx.beginPath();
          ctx.ellipse(cx + 9, cy + 16, DRAW_TILE * 0.42, DRAW_TILE * 0.26, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.34)';
          ctx.beginPath();
          ctx.ellipse(cx + 1, cy + 20, DRAW_TILE * 0.2, DRAW_TILE * 0.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // 迷你折紙樹幹
          ctx.save();
          ctx.fillStyle = pal.wallFace;
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1.4;
          ctx.fillRect(cx - 6, cy + 8, 12, 18);
          ctx.strokeRect(cx - 6, cy + 8, 12, 18);
          ctx.restore();

          // 3 層立體紙雕樹冠（底深 → 中主色 → 頂淺色，每層偏移向受光側）
          const seedBase = Math.floor(orng() * 10000);
          const scale = 0.92 + orng() * 0.16;
          paintPaperLayer(ctx, function () {
            traceOrganicLobe(ctx, cx, cy + 1, DRAW_TILE * 0.4 * scale, DRAW_TILE * 0.36 * scale, 6, seedBase, 0.14);
          }, pal.treeDark, pal, { shadowX: 3, shadowY: 4, shadowBlur: 5, shadowAlpha: 0.22, lineW: 1.5, rimAlpha: 0.38 });

          paintPaperLayer(ctx, function () {
            traceOrganicLobe(ctx, cx - 2, cy - 5, DRAW_TILE * 0.31 * scale, DRAW_TILE * 0.28 * scale, 5, seedBase + 17, 0.15);
          }, pal.treeMid, pal, { shadowX: 2.5, shadowY: 3.5, shadowBlur: 4, shadowAlpha: 0.25, lineW: 1.3, rimAlpha: 0.5 });

          paintPaperLayer(ctx, function () {
            traceOrganicLobe(ctx, cx - 4, cy - 10, DRAW_TILE * 0.2 * scale, DRAW_TILE * 0.18 * scale, 5, seedBase + 41, 0.16);
          }, pal.treeLight, pal, { shadowX: 2, shadowY: 2.5, shadowBlur: 3, shadowAlpha: 0.22, lineW: 1.1, rimAlpha: 0.65 });
        } else if (c === 'P') {
          // 階梯同心剪紙傳送陣
          paintPaperLayer(ctx, function () {
            ctx.beginPath(); ctx.arc(cx, cy, DRAW_TILE * 0.42, 0, Math.PI * 2);
          }, pal.path, pal, { shadowX: 2, shadowY: 3, shadowBlur: 5, shadowAlpha: 0.26, lineW: 1.5 });

          paintPaperLayer(ctx, function () {
            ctx.beginPath(); ctx.arc(cx, cy, DRAW_TILE * 0.31, 0, Math.PI * 2);
          }, pal.portalColor, pal, { shadowX: 1.5, shadowY: 2, shadowBlur: 4, shadowAlpha: 0.25, lineW: 1.3 });

          paintPaperLayer(ctx, function () {
            ctx.beginPath();
            for (let i = 0; i < 8; i += 1) {
              const a = (i * Math.PI) / 4 - Math.PI / 2;
              const r = i % 2 === 0 ? DRAW_TILE * 0.2 : DRAW_TILE * 0.1;
              if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
              else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            }
            ctx.closePath();
          }, '#F4E8CC', pal, { shadowX: 1, shadowY: 1.5, shadowBlur: 2, shadowAlpha: 0.22, lineW: 1.1 });
        } else if (c === 'S') {
          // 摺紙條紋雨棚補給攤
          ctx.save();
          ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.28)';
          ctx.beginPath();
          ctx.ellipse(cx + 4, cy + 16, DRAW_TILE * 0.42, DRAW_TILE * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // 木質攤位底座
          paintPaperLayer(ctx, function () {
            ctx.beginPath(); ctx.roundRect(sx + 10, sy + 28, DRAW_TILE - 20, DRAW_TILE - 36, 4);
          }, pal.bridge, pal, { shadowX: 2, shadowY: 3, shadowBlur: 4, shadowAlpha: 0.25, lineW: 1.4 });

          // 摺紙雨棚
          paintPaperLayer(ctx, function () {
            ctx.beginPath(); ctx.roundRect(sx + 6, sy + 10, DRAW_TILE - 12, 26, [8, 8, 4, 4]);
          }, pal.stallA, pal, { shadowX: 2, shadowY: 4, shadowBlur: 4, shadowAlpha: 0.28, lineW: 1.4 });

          ctx.save();
          ctx.fillStyle = pal.stallB;
          for (let i = 0; i < 3; i += 1) {
            ctx.fillRect(sx + 14 + i * 19, sy + 11, 9, 24);
          }
          ctx.restore();
        }
      }
    }

    // === Layer 7：整張地圖疊加「啞光纖維卡紙紋理」（multiply） ===
    const paperTex = getPaperTextureCanvas();
    const pattern = ctx.createPattern(paperTex, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = pal.darkTheme ? 0.34 : 0.42;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    return cvs;
  }

  /* ---------- 6. 動態剪紙水波疊層 ---------- */
  function drawWaterOverlay(ctx, zMap, dims, camX, camY, CANVAS_W, CANVAS_H, DRAW_TILE, nowMs, zoneId) {
    if (!zMap || !zMap.grid) return;
    const pal = getZonePalette(zoneId);
    const sc = Math.max(0, Math.floor(camX));
    const ec = Math.min(dims.w - 1, Math.ceil(camX + CANVAS_W / DRAW_TILE));
    const sr = Math.max(0, Math.floor(camY));
    const er = Math.min(dims.h - 1, Math.ceil(camY + CANVAS_H / DRAW_TILE));

    ctx.save();
    ctx.strokeStyle = pal.waterLight;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.6;
    for (let y = sr; y <= er; y += 1) {
      const row = zMap.grid[y];
      if (!row) continue;
      for (let x = sc; x <= ec; x += 1) {
        if (row.charAt(x) !== '~') continue;
        const phase = nowMs * 0.0018 + x * 1.1 + y * 0.7;
        const sway = Math.sin(phase) * 6;
        const sx = (x - camX) * DRAW_TILE + DRAW_TILE * 0.5 + sway;
        const sy = (y - camY) * DRAW_TILE + DRAW_TILE * 0.42 + Math.cos(phase * 0.8) * 3;
        ctx.globalAlpha = 0.32 + Math.sin(phase) * 0.14;
        ctx.beginPath();
        ctx.moveTo(sx - 14, sy);
        ctx.quadraticCurveTo(sx, sy - 6, sx + 14, sy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* ---------- 7. 紙雕生態（飄浮紙片／花瓣／微光）與柔和微距暖角 ---------- */
  const lifeParticlesByZone = {};

  function getZoneLife(zoneId) {
    if (lifeParticlesByZone[zoneId]) return lifeParticlesByZone[zoneId];
    const pal = getZonePalette(zoneId);
    const rng = mulberry32(hashStr(zoneId) ^ 0x123456);
    const count = 16;
    const list = [];
    for (let i = 0; i < count; i += 1) {
      list.push({
        u: rng(),
        v: rng(),
        vx: 0.014 + rng() * 0.022,
        vy: pal.lifeKind === 'spark' || pal.lifeKind === 'ember' || pal.lifeKind === 'lantern'
          ? -(0.012 + rng() * 0.018)
          : (0.01 + rng() * 0.018),
        size: 5 + rng() * 6,
        phase: rng() * Math.PI * 2,
        flipSpeed: 1.4 + rng() * 2.2,
        swayAmp: 12 + rng() * 18,
        color: pal.lifeColors[Math.floor(rng() * pal.lifeColors.length)]
      });
    }
    lifeParticlesByZone[zoneId] = list;
    return list;
  }

  function drawAtmosphereAndLife(ctx, CANVAS_W, CANVAS_H, nowMs, zoneId) {
    const pal = getZonePalette(zoneId);
    const tSec = nowMs * 0.001;
    const items = getZoneLife(zoneId);

    // 1. 輕盈紙雕漂浮元素（靜止時世界依然有生命力）
    ctx.save();
    for (let i = 0; i < items.length; i += 1) {
      const p = items[i];
      const rawX = ((p.u + tSec * p.vx) % 1.08 + 1.08) % 1.08 - 0.04;
      const rawY = ((p.v + tSec * p.vy) % 1.1 + 1.1) % 1.1 - 0.05;
      const px = rawX * CANVAS_W + Math.sin(tSec * 1.1 + p.phase) * p.swayAmp;
      const py = rawY * CANVAS_H;
      const flip = 0.25 + 0.75 * Math.abs(Math.cos(tSec * p.flipSpeed + p.phase));
      const rot = Math.sin(tSec * 0.9 + p.phase) * 0.65;

      // 投影（淡雅世界色）
      if (!pal.darkTheme) {
        ctx.save();
        ctx.translate(px + 10, py + 14);
        ctx.rotate(rot);
        ctx.scale(flip, 0.7);
        ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.14)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.scale(flip, 1);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 0.9;

      if (pal.lifeKind === 'leaf' || pal.lifeKind === 'petal') {
        ctx.beginPath();
        ctx.moveTo(-p.size, 0);
        ctx.quadraticCurveTo(0, -p.size * 0.78, p.size, 0);
        ctx.quadraticCurveTo(0, p.size * 0.78, -p.size, 0);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.45;
        ctx.stroke();
      } else if (pal.lifeKind === 'paper') {
        ctx.fillRect(-p.size * 0.7, -p.size * 0.48, p.size * 1.4, p.size * 0.96);
        ctx.globalAlpha = 0.42;
        ctx.strokeRect(-p.size * 0.7, -p.size * 0.48, p.size * 1.4, p.size * 0.96);
      } else if (pal.lifeKind === 'dove') {
        ctx.beginPath();
        ctx.moveTo(-p.size * 1.1, -p.size * 0.4);
        ctx.quadraticCurveTo(-p.size * 0.3, -p.size * 0.9, 0, 0);
        ctx.quadraticCurveTo(p.size * 0.3, -p.size * 0.9, p.size * 1.1, -p.size * 0.4);
        ctx.quadraticCurveTo(0, p.size * 0.3, -p.size * 1.1, -p.size * 0.4);
        ctx.fill();
      } else if (pal.lifeKind === 'star') {
        ctx.beginPath();
        for (let k = 0; k < 8; k += 1) {
          const a = (k * Math.PI) / 4;
          const r = k % 2 === 0 ? p.size * 0.95 : p.size * 0.38;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // seed / spark / ember / lantern
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    // 2. 柔和微距景深邊角（Tilt-Shift Warm Vignette：不遮蔽中央遊玩區）
    ctx.save();
    const topBand = ctx.createLinearGradient(0, 0, 0, CANVAS_H * 0.14);
    topBand.addColorStop(0, 'rgba(' + pal.shadowRgb + ', ' + (pal.darkTheme ? '0.32' : '0.16') + ')');
    topBand.addColorStop(1, 'rgba(' + pal.shadowRgb + ', 0)');
    ctx.fillStyle = topBand;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H * 0.14);

    const botBand = ctx.createLinearGradient(0, CANVAS_H * 0.86, 0, CANVAS_H);
    botBand.addColorStop(0, 'rgba(' + pal.shadowRgb + ', 0)');
    botBand.addColorStop(1, 'rgba(' + pal.shadowRgb + ', ' + (pal.darkTheme ? '0.34' : '0.18') + ')');
    ctx.fillStyle = botBand;
    ctx.fillRect(0, CANVAS_H * 0.86, CANVAS_W, CANVAS_H * 0.14);

    // 左上暖色紙面柔光（強調單一左上光源）
    const warmKey = ctx.createRadialGradient(0, 0, 20, 0, 0, CANVAS_W * 0.75);
    warmKey.addColorStop(0, pal.darkTheme ? 'rgba(242, 198, 128, 0.08)' : 'rgba(255, 244, 214, 0.12)');
    warmKey.addColorStop(1, 'rgba(255, 244, 214, 0)');
    ctx.fillStyle = warmKey;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 四周極淡暗角
    const vig = ctx.createRadialGradient(
      CANVAS_W * 0.5, CANVAS_H * 0.5, Math.min(CANVAS_W, CANVAS_H) * 0.38,
      CANVAS_W * 0.5, CANVAS_H * 0.5, Math.max(CANVAS_W, CANVAS_H) * 0.72
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(' + pal.shadowRgb + ', ' + (pal.darkTheme ? '0.38' : '0.18') + ')');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }

  function getShadowFill(zoneId, alpha) {
    const pal = getZonePalette(zoneId);
    return 'rgba(' + pal.shadowRgb + ', ' + (alpha !== undefined ? alpha : 0.32) + ')';
  }

  /* ---------- 8. 全地圖物件、地標與角色「立體書剪紙立牌」轉化引擎 ---------- */
  const cutoutCache = new Map();
  const MAX_CUTOUT_CACHE = 260;

  function buildSolidMask(srcCanvas, w, h, fillStyle) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.drawImage(srcCanvas, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = fillStyle;
    g.fillRect(0, 0, w, h);
    return c;
  }

  /**
   * 將任何透明 PNG 或 Canvas 轉化為「實體印刷卡紙剪紙立牌」：
   * 含右下卡紙厚度切面 → 深棕手剪外框線 → 奶油卡紙白邊 → 啞光暖調原圖 → 纖維紙紋理 multiply。
   * 同時回傳對應的 shadowCanvas 供斜向地面投射影使用。
   */
  function getPaperCutout(img, cacheKey, opts) {
    if (!img) return null;
    const o = opts || {};
    const targetSize = o.targetSize || 160;
    const pad = o.pad !== undefined ? o.pad : 12;
    const key = String(cacheKey || img.src || '') + '@' + targetSize;
    if (cutoutCache.has(key)) return cutoutCache.get(key);

    // 確認影像已可繪製
    const srcW = img.naturalWidth || img.width || 0;
    const srcH = img.naturalHeight || img.height || 0;
    if (srcW <= 0 || srcH <= 0) return null;

    if (cutoutCache.size >= MAX_CUTOUT_CACHE) {
      const oldest = cutoutCache.keys().next().value;
      cutoutCache.delete(oldest);
    }

    const scale = Math.min(targetSize / srcW, targetSize / srcH);
    const drawW = Math.max(8, Math.round(srcW * scale));
    const drawH = Math.max(8, Math.round(srcH * scale));
    const cw = drawW + pad * 2;
    const ch = drawH + pad * 2;

    try {
      // 0. 準備縮小版原圖剪影基底
      const baseCvs = document.createElement('canvas');
      baseCvs.width = drawW;
      baseCvs.height = drawH;
      const bCtx = baseCvs.getContext('2d');
      bCtx.imageSmoothingEnabled = true;
      bCtx.imageSmoothingQuality = 'medium';
      bCtx.drawImage(img, 0, 0, drawW, drawH);

      const darkMask = buildSolidMask(baseCvs, drawW, drawH, '#4A3122');
      const creamMask = buildSolidMask(baseCvs, drawW, drawH, '#F2E5C9');
      const edgeMask = buildSolidMask(baseCvs, drawW, drawH, '#C9B28A');
      const shadowMask = buildSolidMask(baseCvs, drawW, drawH, 'rgb(58, 36, 22)');

      const out = document.createElement('canvas');
      out.width = cw;
      out.height = ch;
      const ctx = out.getContext('2d');

      const dirs = 12;
      // 1. 右下卡紙厚度切面
      ctx.drawImage(edgeMask, pad + 2.5, pad + 3.5);
      // 2. 深棕手剪外輪廓線（r = 4.5）
      for (let i = 0; i < dirs; i += 1) {
        const a = (i / dirs) * Math.PI * 2;
        ctx.drawImage(darkMask, pad + Math.cos(a) * 4.5, pad + Math.sin(a) * 4.5);
      }
      ctx.drawImage(darkMask, pad + 2.2, pad + 3.2);
      // 3. 奶油白卡紙裁切邊（r = 3.0）
      for (let i = 0; i < dirs; i += 1) {
        const a = (i / dirs) * Math.PI * 2;
        ctx.drawImage(creamMask, pad + Math.cos(a) * 3.0, pad + Math.sin(a) * 3.0);
      }

      // 4. 啞光印刷調色原圖
      const artCvs = document.createElement('canvas');
      artCvs.width = drawW;
      artCvs.height = drawH;
      const aCtx = artCvs.getContext('2d');
      aCtx.filter = 'saturate(0.84) contrast(0.97) sepia(0.08)';
      aCtx.drawImage(baseCvs, 0, 0);
      aCtx.filter = 'none';

      // 5. 圖案輪廓內疊加纖維卡紙紋理（multiply）
      const tex = getPaperTextureCanvas();
      const pat = aCtx.createPattern(tex, 'repeat');
      if (pat) {
        const texLayer = document.createElement('canvas');
        texLayer.width = drawW;
        texLayer.height = drawH;
        const tCtx = texLayer.getContext('2d');
        tCtx.drawImage(artCvs, 0, 0);
        tCtx.globalCompositeOperation = 'source-atop';
        tCtx.globalAlpha = 0.3;
        tCtx.fillStyle = pat;
        tCtx.fillRect(0, 0, drawW, drawH);
        aCtx.globalCompositeOperation = 'multiply';
        aCtx.globalAlpha = 0.55;
        aCtx.drawImage(texLayer, 0, 0);
        aCtx.globalCompositeOperation = 'source-over';
        aCtx.globalAlpha = 1;
      }

      ctx.drawImage(artCvs, pad, pad);

      // 建立獨立陰影畫布
      const shCvs = document.createElement('canvas');
      shCvs.width = cw;
      shCvs.height = ch;
      const sCtx = shCvs.getContext('2d');
      sCtx.drawImage(shadowMask, pad, pad);

      const entry = {
        canvas: out,
        shadowCanvas: shCvs,
        padRatioX: pad / cw,
        padRatioY: pad / ch,
        innerRatioW: drawW / cw,
        innerRatioH: drawH / ch,
        tintCache: {}
      };
      cutoutCache.set(key, entry);
      return entry;
    } catch (e) {
      return null;
    }
  }

  function getTintedShadow(entry, shadowRgb) {
    if (!entry || !entry.shadowCanvas) return null;
    if (entry.tintCache[shadowRgb]) return entry.tintCache[shadowRgb];
    const c = document.createElement('canvas');
    c.width = entry.shadowCanvas.width;
    c.height = entry.shadowCanvas.height;
    const g = c.getContext('2d');
    g.drawImage(entry.shadowCanvas, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = 'rgb(' + shadowRgb + ')';
    g.fillRect(0, 0, c.width, c.height);
    entry.tintCache[shadowRgb] = c;
    return c;
  }

  // 斜向壓扁投射剪影陰影（依左上主光落向底座右後方）
  function drawPaperCastShadow(ctx, entry, x, y, w, h, zoneId, alpha) {
    if (!entry) return;
    const pal = getZonePalette(zoneId);
    const tinted = getTintedShadow(entry, pal.shadowRgb);
    if (!tinted) return;
    const footX = x + w * 0.5;
    const footY = y + h * 0.94;
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : (pal.darkTheme ? 0.42 : 0.28);
    ctx.translate(footX, footY);
    // 左上光源 → 影向右上方斜拉壓扁
    ctx.transform(1, 0, 0.44, 0.34, 0, 0);
    ctx.drawImage(tinted, -w * 0.5, -h * 0.92, w, h);
    ctx.restore();
  }

  /**
   * 統一繪製「立體書紙偶立牌」（供 NPC、一般怪物、魔王、主角紙娃娃使用）
   */
  function drawPaperStandee(ctx, img, cacheKey, x, y, w, h, zoneId, opts) {
    const o = opts || {};
    const pal = getZonePalette(zoneId);
    const entry = getPaperCutout(img, cacheKey, { targetSize: o.targetSize || 168, pad: 12 });
    const expandW = entry ? w / entry.innerRatioW : w;
    const expandH = entry ? h / entry.innerRatioH : h;
    const drawX = entry ? x - expandW * entry.padRatioX : x;
    const drawY = entry ? y - expandH * entry.padRatioY : y;

    // 1. 斜向剪影投影 + 底座接觸暗影
    if (o.castShadow !== false) {
      if (entry) {
        drawPaperCastShadow(ctx, entry, drawX, drawY, expandW, expandH, zoneId, o.shadowAlpha !== undefined ? o.shadowAlpha : (pal.darkTheme ? 0.38 : 0.25));
      }
      ctx.save();
      ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', ' + (pal.darkTheme ? 0.36 : 0.24) + ')';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, y + h * 0.93, Math.max(12, w * 0.26), Math.max(5, h * 0.08), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. 繪製紙雕立牌本體（保留呼叫端的 filter / globalAlpha / rotate）
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.filter) ctx.filter = o.filter;
    if (o.rotate) {
      ctx.translate(x + w * 0.5, y + h);
      ctx.rotate(o.rotate);
      if (entry) ctx.drawImage(entry.canvas, -expandW * 0.5, -expandH + expandH * entry.padRatioY, expandW, expandH);
      else if (img) ctx.drawImage(img, -w * 0.5, -h, w, h);
    } else {
      if (entry) ctx.drawImage(entry.canvas, drawX, drawY, expandW, expandH);
      else if (img) ctx.drawImage(img, x, y, w, h);
    }
    ctx.restore();
  }

  /**
   * 純手作多層立體剪紙互動物件：草叢 / 木箱 / 寶箱 / 試煉門 / 回血泉 / 金幣 / 愛心 / 回歸之門
   */
  function drawPaperProp(ctx, type, sx, sy, size, zoneId, seed, nowMs) {
    const pal = getZonePalette(zoneId);
    const rng = mulberry32(hashStr(String(seed || type)) ^ 0x9e3779b9);
    const cx = sx + size / 2;
    const cy = sy + size / 2;
    const t = (nowMs || 0) * 0.001;

    if (type === 'bush') {
      // 地面柔影 + 接觸影
      ctx.save();
      ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.26)';
      ctx.beginPath();
      ctx.ellipse(cx + 6, cy + size * 0.2, size * 0.36, size * 0.2, 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const sb = Math.floor(rng() * 8000) + 11;
      paintPaperLayer(ctx, function () {
        traceOrganicLobe(ctx, cx, cy + size * 0.05, size * 0.36, size * 0.3, 6, sb, 0.15);
      }, pal.treeDark, pal, { shadowX: 2.5, shadowY: 3.5, shadowBlur: 4, shadowAlpha: 0.24, lineW: 1.4, rimAlpha: 0.36 });

      paintPaperLayer(ctx, function () {
        traceOrganicLobe(ctx, cx - 2, cy - size * 0.03, size * 0.27, size * 0.22, 5, sb + 19, 0.16);
      }, pal.treeMid, pal, { shadowX: 2, shadowY: 3, shadowBlur: 3, shadowAlpha: 0.24, lineW: 1.2, rimAlpha: 0.52 });

      paintPaperLayer(ctx, function () {
        traceOrganicLobe(ctx, cx - 4, cy - size * 0.09, size * 0.16, size * 0.13, 5, sb + 37, 0.16);
      }, pal.treeLight, pal, { shadowX: 1.5, shadowY: 2, shadowBlur: 2, shadowAlpha: 0.2, lineW: 1.0, rimAlpha: 0.65 });

      // 2-3 顆迷你剪紙花點 / 漿果
      if (!pal.darkTheme) {
        const dotCount = 2 + Math.floor(rng() * 2);
        for (let i = 0; i < dotCount; i += 1) {
          const dx = cx + (rng() - 0.5) * size * 0.34;
          const dy = cy + (rng() - 0.5) * size * 0.24;
          ctx.save();
          ctx.fillStyle = pal.lifeColors[i % pal.lifeColors.length];
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(dx, dy, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      return true;
    }

    if (type === 'crate') {
      const bx = sx + size * 0.14;
      const by = sy + size * 0.18;
      const bw = size * 0.72;
      const bh = size * 0.66;
      const topH = bh * 0.38;

      ctx.save();
      ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx + 6, by + bh + 2, bw * 0.56, 10, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 前立面牛皮卡紙
      paintPaperLayer(ctx, function () {
        ctx.beginPath(); ctx.roundRect(bx, by + topH, bw, bh - topH, [0, 0, 5, 5]);
      }, '#A4784B', pal, { shadowX: 2.5, shadowY: 3.5, shadowBlur: 4, shadowAlpha: 0.24, lineW: 1.4 });

      // 上頂面淺牛皮卡紙
      paintPaperLayer(ctx, function () {
        ctx.beginPath(); ctx.roundRect(bx, by, bw, topH + 3, [5, 5, 2, 2]);
      }, '#CFA472', pal, { shadowX: 0, shadowY: 2, shadowBlur: 2, shadowAlpha: 0.18, lineW: 1.4, rimAlpha: 0.6 });

      // 十字紙膠帶封條 + 釘點
      ctx.save();
      ctx.fillStyle = '#EBD9B4';
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1;
      ctx.fillRect(bx + bw * 0.42, by + 1, bw * 0.16, bh - 2);
      ctx.strokeRect(bx + bw * 0.42, by + 1, bw * 0.16, bh - 2);
      ctx.strokeStyle = pal.ink;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + 6, by + topH + 6); ctx.lineTo(bx + bw - 6, by + bh - 6);
      ctx.moveTo(bx + bw - 6, by + topH + 6); ctx.lineTo(bx + 6, by + bh - 6);
      ctx.stroke();
      ctx.restore();
      return true;
    }

    if (type === 'chest_closed' || type === 'chest_open') {
      const isOpen = type === 'chest_open';
      const bx = sx + size * 0.12;
      const by = sy + size * 0.24;
      const bw = size * 0.76;
      const bh = size * 0.58;

      ctx.save();
      ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.3)';
      ctx.beginPath();
      ctx.ellipse(cx + 5, by + bh + 2, bw * 0.54, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (isOpen) {
        // 掀開的折紙上蓋
        paintPaperLayer(ctx, function () {
          ctx.beginPath(); ctx.roundRect(bx + 2, by - bh * 0.38, bw - 4, bh * 0.48, [10, 10, 2, 2]);
        }, '#7A4C2B', pal, { shadowX: 2, shadowY: 2, shadowBlur: 4, shadowAlpha: 0.24, lineW: 1.4 });
      }

      // 寶箱箱身
      paintPaperLayer(ctx, function () {
        ctx.beginPath(); ctx.roundRect(bx, by + bh * 0.22, bw, bh * 0.78, [3, 3, 6, 6]);
      }, '#9E6234', pal, { shadowX: 2.5, shadowY: 3.5, shadowBlur: 5, shadowAlpha: 0.28, lineW: 1.5 });

      if (isOpen) {
        // 暖金內襯
        ctx.save();
        ctx.fillStyle = '#E8BE5E';
        ctx.fillRect(bx + 5, by + bh * 0.25, bw - 10, bh * 0.2);
        ctx.restore();
      } else {
        // 蓋上的圓拱上蓋
        paintPaperLayer(ctx, function () {
          ctx.beginPath(); ctx.roundRect(bx - 1, by, bw + 2, bh * 0.42, [12, 12, 3, 3]);
        }, '#B8763F', pal, { shadowX: 0, shadowY: 2, shadowBlur: 3, shadowAlpha: 0.22, lineW: 1.5, rimAlpha: 0.62 });
      }

      // 金色卡紙束帶 + 中央鎖扣
      ctx.save();
      ctx.fillStyle = '#D9A640';
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.2;
      ctx.fillRect(bx + bw * 0.16, by + (isOpen ? bh * 0.22 : 1), 8, isOpen ? bh * 0.76 : bh - 2);
      ctx.fillRect(bx + bw * 0.84 - 8, by + (isOpen ? bh * 0.22 : 1), 8, isOpen ? bh * 0.76 : bh - 2);
      if (!isOpen) {
        ctx.fillStyle = '#F2CE6D';
        ctx.beginPath(); ctx.roundRect(cx - 8, by + bh * 0.34, 16, 15, 3);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = pal.ink;
        ctx.beginPath(); ctx.arc(cx, by + bh * 0.34 + 7, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return true;
    }

    if (type === 'coin') {
      const flip = 0.42 + 0.58 * Math.abs(Math.cos(t * 3.2 + (seed || 0)));
      // 小膠片圓墊 + 陰影
      ctx.save();
      ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.26)';
      ctx.beginPath();
      ctx.ellipse(cx + 2, cy + size * 0.3, size * 0.24, size * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(cx, cy);
      ctx.scale(flip, 1);
      paintPaperLayer(ctx, function () {
        ctx.beginPath(); ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2);
      }, '#DFAA44', pal, { shadowX: 1.5, shadowY: 2.5, shadowBlur: 3, shadowAlpha: 0.24, lineW: 1.4, rimAlpha: 0.7 });
      paintPaperLayer(ctx, function () {
        ctx.beginPath(); ctx.arc(0, 0, size * 0.21, 0, Math.PI * 2);
      }, '#F2D078', pal, { shadowX: 0, shadowY: 0, shadowBlur: 0, shadowAlpha: 0, lineW: 1.0, rimAlpha: 0.5 });
      ctx.restore();
      return true;
    }

    if (type === 'heart') {
      const pulse = 1 + Math.sin(t * 4.5 + (seed || 0)) * 0.06;
      ctx.save();
      ctx.fillStyle = 'rgba(' + pal.shadowRgb + ', 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx + 2, cy + size * 0.32, size * 0.24, size * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      const r = size * 0.3;
      const drawHeart = function (s) {
        ctx.beginPath();
        ctx.moveTo(0, r * 0.9 * s);
        ctx.bezierCurveTo(-r * 1.4 * s, r * 0.2 * s, -r * 1.3 * s, -r * 1.1 * s, 0, -r * 0.35 * s);
        ctx.bezierCurveTo(r * 1.3 * s, -r * 1.1 * s, r * 1.4 * s, r * 0.2 * s, 0, r * 0.9 * s);
        ctx.closePath();
      };
      paintPaperLayer(ctx, function () { drawHeart(1.0); }, '#C45B47', pal, { shadowX: 1.5, shadowY: 2.5, shadowBlur: 3, shadowAlpha: 0.24, lineW: 1.3, rimAlpha: 0.65 });
      paintPaperLayer(ctx, function () { drawHeart(0.55); }, '#E08770', pal, { shadowX: 0, shadowY: 0, shadowBlur: 0, shadowAlpha: 0, lineW: 0.8, rimAlpha: 0.5 });
      ctx.restore();
      return true;
    }

    if (type === 'final_gate') {
      const gx = sx + size * 0.08;
      const gy = sy + size * 0.06;
      const gw = size * 0.84;
      const gh = size * 0.88;
      paintPaperLayer(ctx, function () {
        ctx.beginPath();
        ctx.moveTo(gx, gy + gh);
        ctx.lineTo(gx, gy + gh * 0.35);
        ctx.quadraticCurveTo(gx + gw * 0.5, gy - gh * 0.12, gx + gw, gy + gh * 0.35);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.closePath();
      }, '#5A506E', pal, { shadowX: 4, shadowY: 6, shadowBlur: 7, shadowAlpha: 0.34, lineW: 1.6, rimAlpha: 0.4 });
      paintPaperLayer(ctx, function () {
        ctx.beginPath();
        ctx.moveTo(gx + gw * 0.2, gy + gh);
        ctx.lineTo(gx + gw * 0.2, gy + gh * 0.42);
        ctx.quadraticCurveTo(gx + gw * 0.5, gy + gh * 0.08, gx + gw * 0.8, gy + gh * 0.42);
        ctx.lineTo(gx + gw * 0.8, gy + gh);
        ctx.closePath();
      }, '#352E44', pal, { shadowX: 0, shadowY: 0, shadowBlur: 0, shadowAlpha: 0, lineW: 1.3, rimAlpha: 0.28 });
      return true;
    }

    if (type === 'final_fountain') {
      paintPaperLayer(ctx, function () {
        ctx.beginPath(); ctx.ellipse(cx, cy + size * 0.1, size * 0.42, size * 0.3, 0, 0, Math.PI * 2);
      }, '#C9C0AF', pal, { shadowX: 3, shadowY: 5, shadowBlur: 6, shadowAlpha: 0.28, lineW: 1.5 });
      paintPaperLayer(ctx, function () {
        ctx.beginPath(); ctx.ellipse(cx, cy + size * 0.08, size * 0.31, size * 0.21, 0, 0, Math.PI * 2);
      }, pal.waterMid, pal, { shadowX: 1, shadowY: 2, shadowBlur: 3, shadowAlpha: 0.22, lineW: 1.2 });
      paintPaperLayer(ctx, function () {
        ctx.beginPath(); ctx.arc(cx, cy - size * 0.04, size * 0.13, 0, Math.PI * 2);
      }, '#EAE1CE', pal, { shadowX: 1, shadowY: 2, shadowBlur: 3, shadowAlpha: 0.2, lineW: 1.2 });
      return true;
    }

    return false;
  }

  /**
   * 課本知識閱讀地標「立體書折疊底座 + 剪紙立牌 + 書籤標籤」
   */
  function drawPaperLandmark(ctx, lm, img, lx, ly, lw, lh, isRead, isHover, bob, nowMs, zoneId) {
    const pal = getZonePalette(zoneId);
    const rng = mulberry32(hashStr(lm.id || lm.spriteKey));
    const liftY = isHover ? -3 : 0;
    const baseFill = isRead ? '#C8DAC2' : '#E9D3A3';
    const baseBorder = isHover ? '#B85C3A' : (isRead ? '#4C7354' : '#8C622E');

    // 1. 立體書折疊底座（Pop-Up Base Card）
    paintPaperLayer(ctx, function () {
      traceDeckledRoundRect(ctx, lx + 3, ly + 4 + liftY, lw - 6, lh - 8, [14, 14, 14, 14], rng, 1.3);
    }, baseFill, pal, {
      shadowX: isHover ? 6 : 4,
      shadowY: isHover ? 8 : 6,
      shadowBlur: isHover ? 10 : 7,
      shadowAlpha: isHover ? 0.34 : 0.26,
      lineW: isHover ? 2.4 : 1.7,
      rimAlpha: 0.72
    });

    // 強調外框（hover 或已讀/未讀辨識）
    ctx.save();
    ctx.strokeStyle = baseBorder;
    ctx.lineWidth = isHover ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(lx + 4, ly + 5 + liftY, lw - 8, lh - 10, 13);
    ctx.stroke();

    // 立體書底座「紙張摺痕虛線」
    ctx.strokeStyle = pal.ink;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(lx + 14, ly + lh * 0.74 + liftY);
    ctx.lineTo(lx + lw - 14, ly + lh * 0.74 + liftY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. 地標本體剪紙立牌（含斜向投影、奶油白紙邊、厚度與纖維紋理）
    if (img) {
      const padIn = 8;
      drawPaperStandee(
        ctx,
        img,
        'lm_' + (lm.spriteKey || lm.id),
        lx + padIn,
        ly + padIn + liftY - 2,
        lw - padIn * 2,
        lh - padIn * 2,
        zoneId,
        { targetSize: 180, shadowAlpha: 0.28 }
      );
    } else {
      ctx.save();
      ctx.fillStyle = pal.ink;
      ctx.font = 'bold 16px "Noto Serif TC", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lm.title || '知識地標', lx + lw / 2, ly + lh / 2 + liftY);
      ctx.restore();
    }

    // 3. 手作剪紙書籤小旗（取代數位膠囊標籤）
    const bx = lx + lw / 2;
    const by = ly - 10 + liftY + (isRead ? 0 : bob * 0.7);
    const flagW = 76;
    const flagH = 24;
    const flagFill = isRead ? '#587E5E' : '#DFAA44';
    const flagText = isRead ? '#FBF6EA' : '#3E2514';
    const flagLabel = isRead ? '✓ 已讀' : '📖 點我';

    paintPaperLayer(ctx, function () {
      ctx.beginPath();
      ctx.moveTo(bx - flagW / 2, by - flagH / 2);
      ctx.lineTo(bx + flagW / 2, by - flagH / 2);
      ctx.lineTo(bx + flagW / 2, by + flagH / 2);
      ctx.lineTo(bx, by + flagH / 2 - 4);
      ctx.lineTo(bx - flagW / 2, by + flagH / 2);
      ctx.closePath();
    }, flagFill, pal, { shadowX: 2, shadowY: 3, shadowBlur: 4, shadowAlpha: 0.28, lineW: 1.3, rimAlpha: 0.5 });

    ctx.save();
    ctx.fillStyle = flagText;
    ctx.font = 'bold 12.5px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(flagLabel, bx, by - 1);
    ctx.restore();
  }

  // 自動初始化 UI 卡紙底紋
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectCssPaperTexture);
  } else {
    injectCssPaperTexture();
  }

  window.U3_PAPERCRAFT = {
    ZONE_PAPER_PALETTES: ZONE_PAPER_PALETTES,
    getZonePalette: getZonePalette,
    getShadowFill: getShadowFill,
    getPaperTextureCanvas: getPaperTextureCanvas,
    bakeZoneTerrain: bakeZoneTerrain,
    drawWaterOverlay: drawWaterOverlay,
    drawAtmosphereAndLife: drawAtmosphereAndLife,
    getPaperCutout: getPaperCutout,
    drawPaperCastShadow: drawPaperCastShadow,
    drawPaperStandee: drawPaperStandee,
    drawPaperProp: drawPaperProp,
    drawPaperLandmark: drawPaperLandmark
  };
})();
