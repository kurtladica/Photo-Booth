/* K-BOOTH — Korean photo booth. All processing stays in the browser. */
(() => {
  'use strict';

  /* ---------------- helpers ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const pad2 = (n) => String(n).padStart(2, '0');

  const STORAGE_KEY = 'k-booth-prefs-v1';

  /* ---------------- layouts ---------------- */
  const LAYOUTS = {
    classic: { name: 'Classic 4-cut', shots: 4, cols: 1, rows: 4, pad: 26, gap: 12, header: 78, footer: 112, radius: 22, photoAR: 1 },
    two:     { name: '2-cut',         shots: 2, cols: 1, rows: 2, pad: 26, gap: 14, header: 70, footer: 100, radius: 22, photoAR: 0.8 },
    three:   { name: '3-cut',         shots: 3, cols: 1, rows: 3, pad: 26, gap: 13, header: 70, footer: 100, radius: 22, photoAR: 0.8 },
    four:    { name: '4-cut',         shots: 4, cols: 1, rows: 4, pad: 22, gap: 10, header: 60, footer: 86,  radius: 20, photoAR: 1 },
    grid:    { name: '2×2 grid',      shots: 4, cols: 2, rows: 2, pad: 26, gap: 14, header: 70, footer: 96,  radius: 22, photoAR: 0.8 },
  };

  const SHOT_TO_LAYOUT = { 2: 'two', 3: 'three', 4: 'four' };

  /* ---------------- filters ---------------- */
  const FILTERS = {
    original: { label: 'Original', params: {} },
    pink:     { label: 'Korean Pink', params: { brightness: 14, contrast: 0.93, saturation: 0.94, tint: [14, 3, 7], fade: 0.06 } },
    vintage:  { label: 'Vintage Film', params: { sepia: 0.3, contrast: 0.92, brightness: 5, saturation: 0.82, fade: 0.1, vignette: 0.38, grain: 0.05 } },
    mono:     { label: 'B&W', params: { saturation: 0, contrast: 1.1, brightness: 4 } },
    warm:     { label: 'Warm Tone', params: { brightness: 8, saturation: 1.04, tint: [16, 6, -8], contrast: 1.02 } },
    cool:     { label: 'Cool Tone', params: { brightness: 5, saturation: 0.98, tint: [-8, 0, 16], contrast: 1.02 } },
    retro:    { label: 'Retro', params: { sepia: 0.16, contrast: 1.14, saturation: 1.06, tint: [8, 2, -4], grain: 0.07, vignette: 0.28 } },
    punch:    { label: 'High Contrast', params: { contrast: 1.32, brightness: -8, saturation: 1.12 } },
    glow:     { label: 'Soft Glow', params: { brightness: 18, contrast: 0.9, saturation: 1.02, tint: [8, 3, 6], glow: 0.5, fade: 0.05 } },
  };

  const BG_COLORS = [
    ['Cream', '#fffaf6'], ['Blush', '#fdeef1'], ['Lavender', '#f3edfa'],
    ['Butter', '#fff5e3'], ['Mint', '#eef6f0'], ['Sky', '#eef4fb'],
  ];
  const BORDER_COLORS = [
    ['Rose', '#e3a3b0'], ['Lilac', '#c9b6dd'], ['Sand', '#dcc6a8'],
    ['Taupe', '#8a7880'], ['White', '#ffffff'], ['Coral', '#f2a99f'],
  ];
  const STICKERS = ['💗', '✨', '🌸', '🎀', '⭐', '🌷', '🍒', '🐰', '🧸', '🍓', '🦋', '🌼', '♡', '🫧', '💫', '🐥'];

  /* ---------------- solo strip styles ----------------
     Every style is drawn in code, so the booth needs no image files and no
     outside licence. Pattern runs under the text; ornament runs on top. */
  const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

  function drawEmoji(ctx, char, x, y, size, rotation = 0, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.font = `${size}px ${EMOJI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, 0, 0);
    ctx.restore();
  }

  function heartPath(ctx, cx, cy, size) {
    const s = size / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.78);
    ctx.bezierCurveTo(cx - s * 1.45, cy - s * 0.2, cx - s * 0.78, cy - s * 1.15, cx, cy - s * 0.42);
    ctx.bezierCurveTo(cx + s * 0.78, cy - s * 1.15, cx + s * 1.45, cy - s * 0.2, cx, cy + s * 0.78);
    ctx.closePath();
  }

  function drawAirmailBand(ctx, x, y, w, h, s) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = '#fdf7f0';
    ctx.fillRect(x, y, w, h);
    const stripe = 7 * s;
    for (let i = -h; i < w + h; i += stripe * 2) {
      ctx.fillStyle = i % (stripe * 4) === 0 ? '#d4526b' : '#5a7fb5';
      ctx.beginPath();
      ctx.moveTo(x + i, y + h);
      ctx.lineTo(x + i + stripe, y + h);
      ctx.lineTo(x + i + stripe + h, y);
      ctx.lineTo(x + i + h, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const SOLO_TEMPLATES = [
    {
      id: 'studio',
      name: 'Clean studio',
      bg: '#fffaf6', border: '#e3a3b0', borderWidth: 8,
      caption: 'our little moment',
    },
    {
      id: 'film-roll',
      name: 'Film roll',
      bg: '#f4ead8', border: '#312a22', borderWidth: 12,
      ink: '#3a3126', muted: '#87765d',
      caption: '35 mm, keep forever',
      pattern(ctx, m, W) {
        const s = m.s;
        // Rebate bands sit above the header text and below the date stamp, so
        // the border never hides the sprocket holes.
        const topH = m.header * 0.3;
        const botH = m.footer * 0.16;
        ctx.fillStyle = '#312a22';
        ctx.fillRect(0, 0, W, topH);
        ctx.fillRect(0, m.H - botH, W, botH);
        ctx.fillStyle = '#f7f0e2';
        for (let x = 8 * s; x < W - 10 * s; x += 15 * s) {
          roundRectPath(ctx, x, topH * 0.3, 8 * s, topH * 0.4, 1.6 * s);
          ctx.fill();
          roundRectPath(ctx, x, m.H - botH * 0.7, 8 * s, botH * 0.4, 1.6 * s);
          ctx.fill();
        }
      },
      ornament(ctx, m) {
        const s = m.s;
        ctx.fillStyle = '#e8c79a';
        ctx.font = `500 ${6.5 * s}px "Jost", "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText('ISO 400 · 24 EXP', m.pad, m.H - 9 * s);
      },
    },
    {
      id: 'y2k',
      name: 'Y2K chrome',
      bg: '#eef1fb', border: '#aeb9d8', borderWidth: 12,
      ink: '#3d3f70', muted: '#8b8fb5',
      caption: 'so 2000',
      pattern(ctx, m, W) {
        const g = ctx.createLinearGradient(0, 0, W, m.H);
        g.addColorStop(0, '#e9edfb');
        g.addColorStop(0.35, '#f7f0fb');
        g.addColorStop(0.65, '#e6f6fb');
        g.addColorStop(1, '#fdeef8');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, m.H);
        for (let i = 0; i < 26; i += 1) {
          const x = (((i * 97) % 100) / 100) * W;
          const y = (((i * 53) % 100) / 100) * m.H;
          drawEmoji(ctx, '✦', x, y, (4 + (i % 3) * 2) * m.s, 0, 0.55);
        }
      },
    },
    {
      id: 'love-letter',
      name: 'Love letter',
      bg: '#fdeef1', border: '#d98ea0', borderWidth: 6,
      ink: '#7b3b4b', muted: '#b7798a',
      caption: 'with love',
      pattern(ctx, m, W) {
        const s = m.s;
        const band = Math.min(13 * s, m.header * 0.4);
        drawAirmailBand(ctx, 0, 0, W, band, s);
        drawAirmailBand(ctx, 0, m.H - band, W, band, s);
      },
      ornament(ctx, m, W) {
        const s = m.s;
        const cx = W - m.pad * 0.7;
        const cy = m.H - 16 * s;
        ctx.save();
        ctx.fillStyle = '#d4526b';
        ctx.beginPath();
        ctx.arc(cx, cy, 10 * s, 0, Math.PI * 2);
        ctx.fill();
        heartPath(ctx, cx, cy, 9 * s);
        ctx.fillStyle = '#fff0f4';
        ctx.fill();
        ctx.restore();
      },
    },
    {
      id: 'neon-night',
      name: 'Neon night',
      bg: '#221c33', border: '#6f5bd6', borderWidth: 10,
      ink: '#f4ecff', muted: '#b9aee0',
      caption: 'after midnight',
      pattern(ctx, m, W) {
        ctx.fillStyle = '#221c33';
        ctx.fillRect(0, 0, W, m.H);
        for (let i = 0; i < 40; i += 1) {
          const x = (((i * 61) % 100) / 100) * W;
          const y = (((i * 37) % 100) / 100) * m.H;
          ctx.fillStyle = `rgba(180,160,255,${0.08 + (i % 4) * 0.04})`;
          ctx.beginPath();
          ctx.arc(x, y, (1 + (i % 3)) * m.s, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      ornament(ctx, m) {
        const s = m.s;
        ctx.save();
        ctx.strokeStyle = '#ff7ec7';
        ctx.lineWidth = 2.2 * s;
        ctx.shadowColor = '#ff7ec7';
        ctx.shadowBlur = 13 * s;
        heartPath(ctx, m.pad * 0.9, m.header * 0.5, 15 * s);
        ctx.stroke();
        ctx.restore();
      },
    },
    {
      id: 'gingham',
      name: 'Gingham picnic',
      bg: '#eef6f0', border: '#b7d6bd', borderWidth: 10,
      ink: '#3f5747', muted: '#7f9a88',
      caption: 'a small picnic',
      pattern(ctx, m, W) {
        const step = 18 * m.s;
        ctx.fillStyle = '#eef6f0';
        ctx.fillRect(0, 0, W, m.H);
        ctx.fillStyle = 'rgba(150,196,164,0.3)';
        for (let x = 0; x < W; x += step) ctx.fillRect(x, 0, step / 2, m.H);
        for (let y = 0; y < m.H; y += step) ctx.fillRect(0, y, W, step / 2);
      },
      ornament(ctx, m, W) {
        const s = m.s;
        drawEmoji(ctx, '🍓', m.pad * 0.55, m.H - 14 * s, 18 * s, -8, 0.95);
        drawEmoji(ctx, '🍓', W - m.pad * 0.55, m.H - 14 * s, 18 * s, 8, 0.95);
      },
    },
    {
      id: 'disco',
      name: 'Disco glow',
      bg: '#f3edfa', border: '#c9b6dd', borderWidth: 10,
      ink: '#59435f', muted: '#9d8aa8',
      caption: 'disco darling',
      pattern(ctx, m, W) {
        const g = ctx.createLinearGradient(0, 0, W, m.H);
        g.addColorStop(0, '#f3edfa');
        g.addColorStop(0.6, '#efe6fb');
        g.addColorStop(1, '#e7f0fb');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, m.H);
        for (let i = 0; i < 34; i += 1) {
          const x = (((i * 71) % 100) / 100) * W;
          const y = (((i * 43) % 100) / 100) * m.H;
          ctx.fillStyle = `rgba(255,255,255,${0.35 + (i % 3) * 0.15})`;
          ctx.beginPath();
          ctx.arc(x, y, (1.6 + (i % 3)) * m.s, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      ornament(ctx, m, W) {
        const s = m.s;
        drawEmoji(ctx, '✨', m.pad * 0.55, m.H - 14 * s, 19 * s, -8, 0.95);
        drawEmoji(ctx, '💫', W - m.pad * 0.55, m.H - 14 * s, 19 * s, 8, 0.95);
      },
    },
    {
      id: 'matcha',
      name: 'Matcha diary',
      bg: '#f4f6ea', border: '#a8b98a', borderWidth: 8,
      ink: '#4e5a3c', muted: '#8a9873',
      caption: 'a quiet day',
      pattern(ctx, m, W) {
        ctx.fillStyle = '#f4f6ea';
        ctx.fillRect(0, 0, W, m.H);
        ctx.fillStyle = 'rgba(150,172,126,0.4)';
        const step = 14 * m.s;
        for (let x = step; x < W; x += step) {
          for (let y = step; y < m.H; y += step) {
            ctx.beginPath();
            ctx.arc(x, y, 0.9 * m.s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
      ornament(ctx, m, W) {
        drawEmoji(ctx, '🌿', W - m.pad * 0.6, m.H - 14 * m.s, 18 * m.s, 12, 0.9);
      },
    },
    {
      id: 'sky-postcard',
      name: 'Sky postcard',
      bg: '#e9f3fb', border: '#a9cbe6', borderWidth: 6,
      ink: '#3a556b', muted: '#7a97ad',
      caption: 'wish you were here',
      pattern(ctx, m, W) {
        const g = ctx.createLinearGradient(0, 0, 0, m.H);
        g.addColorStop(0, '#e6f2fc');
        g.addColorStop(1, '#f7fbff');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, m.H);
        [[0.16, 0.16, 22], [0.82, 0.4, 18], [0.3, 0.82, 16], [0.7, 0.94, 20]].forEach(([rx, ry, r]) => {
          const x = rx * W;
          const y = ry * m.H;
          const sz = r * m.s;
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.arc(x, y, sz * 0.6, 0, Math.PI * 2);
          ctx.arc(x + sz * 0.55, y + sz * 0.1, sz * 0.45, 0, Math.PI * 2);
          ctx.arc(x - sz * 0.5, y + sz * 0.12, sz * 0.4, 0, Math.PI * 2);
          ctx.fill();
        });
      },
      ornament(ctx, m, W) {
        const s = m.s;
        const w = 42 * s;
        const h = 36 * s;
        const x = W - m.pad - w;
        const y = m.H - 16 * s - h;
        ctx.save();
        ctx.setLineDash([5 * s, 4 * s]);
        ctx.strokeStyle = '#7ba7c9';
        ctx.lineWidth = 1.4 * s;
        roundRectPath(ctx, x, y, w, h, 3 * s);
        ctx.stroke();
        ctx.restore();
        drawEmoji(ctx, '☁', x + w / 2, y + h / 2, 15 * s);
      },
    },
    {
      id: 'kawaii-bear',
      name: 'Kawaii bear',
      bg: '#fff8f0', border: '#e7c3a8', borderWidth: 10,
      ink: '#6a4b3a', muted: '#a98a75',
      caption: 'beary cute',
      ornament(ctx, m, W) {
        const s = m.s;
        const r = 13 * s;
        [[m.pad * 0.7, m.header * 0.55], [W - m.pad * 0.7, m.header * 0.55]].forEach(([x, y]) => {
          ctx.fillStyle = '#e7c3a8';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f7ded0';
          ctx.beginPath();
          ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        });
        drawEmoji(ctx, '🐾', m.pad * 0.55, m.H - 14 * s, 15 * s, -12, 0.85);
        drawEmoji(ctx, '🐾', W - m.pad * 0.55, m.H - 14 * s, 15 * s, 12, 0.85);
      },
    },
    {
      id: 'editorial',
      name: 'Editorial',
      bg: '#ffffff', border: '#262424', borderWidth: 2,
      ink: '#1d1d1b', muted: '#7a7671',
      caption: 'the quiet issue',
      pattern(ctx, m, W) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, m.H);
        ctx.strokeStyle = 'rgba(30,28,26,0.2)';
        ctx.lineWidth = 0.8 * m.s;
        ctx.beginPath();
        ctx.moveTo(m.pad, m.header * 0.9);
        ctx.lineTo(W - m.pad, m.header * 0.9);
        ctx.stroke();
      },
      ornament(ctx, m, W) {
        const s = m.s;
        ctx.fillStyle = '#1d1d1b';
        ctx.font = `500 ${6.4 * s}px "Jost", "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText('ISSUE 01', m.pad, m.header * 0.62);
        ctx.textAlign = 'right';
        ctx.fillText('SEOUL', W - m.pad, m.header * 0.62);
      },
    },
    {
      id: 'diner',
      name: 'Retro diner',
      bg: '#fff4e3', border: '#d8483f', borderWidth: 12,
      ink: '#5d2c25', muted: '#a86a5c',
      caption: 'good times',
      pattern(ctx, m, W) {
        const s = m.s;
        ctx.fillStyle = '#fff4e3';
        ctx.fillRect(0, 0, W, m.H);
        const sq = 11 * s;
        const bandH = 13 * s;
        [0, m.H - bandH].forEach((y0) => {
          for (let x = 0; x < W; x += sq) {
            for (let row = 0; row < 2; row += 1) {
              const on = ((Math.round(x / sq) + row) % 2) === 0;
              ctx.fillStyle = on ? '#d8483f' : '#fff8ec';
              ctx.fillRect(x, y0 + row * (bandH / 2), sq + 0.5, bandH / 2 + 0.5);
            }
          }
        });
      },
      ornament(ctx, m, W) {
        drawEmoji(ctx, '✷', m.pad * 0.55, m.H - 20 * m.s, 16 * m.s, 0, 0.9);
        drawEmoji(ctx, '✷', W - m.pad * 0.55, m.H - 20 * m.s, 16 * m.s, 0, 0.9);
      },
    },
    {
      id: 'cherry',
      name: 'Cherry pop',
      bg: '#fff0f3', border: '#ef9db1', borderWidth: 10,
      ink: '#7a2f42', muted: '#b7798a',
      caption: 'cherry on top',
      pattern(ctx, m, W) {
        ctx.fillStyle = '#fff0f3';
        ctx.fillRect(0, 0, W, m.H);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        const step = 22 * m.s;
        for (let y = step / 2; y < m.H; y += step) {
          for (let x = step / 2; x < W; x += step) {
            ctx.beginPath();
            ctx.arc(x, y, 2.4 * m.s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
      ornament(ctx, m, W) {
        drawEmoji(ctx, '🍒', m.pad * 0.55, m.header * 0.4, 17 * m.s, -10, 0.95);
        drawEmoji(ctx, '🍒', W - m.pad * 0.55, m.H - 14 * m.s, 17 * m.s, 10, 0.95);
      },
    },
    {
      id: 'linen',
      name: 'Linen press',
      bg: '#f6f1e9', border: '#cbbda8', borderWidth: 6,
      ink: '#524a3f', muted: '#968a79',
      caption: 'slow sunday',
      pattern(ctx, m, W) {
        const s = m.s;
        ctx.fillStyle = '#f6f1e9';
        ctx.fillRect(0, 0, W, m.H);
        ctx.strokeStyle = 'rgba(180,164,140,0.18)';
        ctx.lineWidth = 0.7 * s;
        for (let y = 0; y < m.H; y += 5 * s) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        }
        for (let x = 0; x < W; x += 5 * s) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, m.H);
          ctx.stroke();
        }
      },
    },
  ];

  function activeSoloTemplate() {
    return SOLO_TEMPLATES.find((t) => t.id === state.template) || SOLO_TEMPLATES[0];
  }

  /* ---------------- state ---------------- */
  const defaults = {
    layout: 'classic',
    countdown: 3,
    filter: 'original',
    bg: '#fffaf6',
    border: '#e3a3b0',
    template: 'studio',
    borderWidth: 8,
    caption: 'our little moment',
    brand: 'K-BOOTH',
    showDate: true,
  };

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaults };
      const parsed = JSON.parse(raw);
      const merged = { ...defaults };
      Object.keys(defaults).forEach((k) => {
        if (parsed[k] !== undefined) merged[k] = parsed[k];
      });
      if (!LAYOUTS[merged.layout]) merged.layout = defaults.layout;
      if (!FILTERS[merged.filter]) merged.filter = defaults.filter;
      if (!SOLO_TEMPLATES.some((t) => t.id === merged.template)) merged.template = defaults.template;
      if (![2, 3, 4].includes(Number(merged.shots))) merged.shots = LAYOUTS[merged.layout].shots;
      return merged;
    } catch {
      return { ...defaults };
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        layout: state.layout, countdown: state.countdown, filter: state.filter,
        bg: state.bg, border: state.border, borderWidth: state.borderWidth,
        template: state.template,
        caption: state.caption, brand: state.brand, showDate: state.showDate,
      }));
    } catch { /* storage can be full or blocked; the booth still works */ }
  }

  const prefs = loadPrefs();

  const state = {
    ...prefs,
    photos: [],
    decorations: [],
    selectedSticker: null,
    capturedAt: new Date(),
    screen: 'welcome',
    stream: null,
    cameras: [],
    cameraReady: false,
    capturing: false,
    cancelCapture: false,
    retakeIndex: null,
    mirror: true,
    facing: 'user',
    cameraOrigin: 'setup',
    cameraMode: 'booth',
    cameraInfo: null,
    cameraError: '',
    cameraBusy: false,
    retrying: false,
    device: null,
    permission: 'unknown',
    testOrigin: 'setup',
    testWho: null,
    stickerSeq: 0,
  };

  const filterCache = new Map();
  let resizeObserver = null;

  /* ---------------- elements ---------------- */
  const el = {};
  function cacheEls() {
    const ids = [
      'progressSteps', 'startOverTop', 'brandHome', 'welcomeStart', 'backFromSetup', 'toCamera',
      'layoutGrid', 'shotsSeg', 'countdownSeg',
      'video', 'cameraStage', 'cameraLoading', 'cameraError', 'camErrTitle', 'camErrMsg', 'camErrList',
      'retryCamera', 'countdown', 'countdownNum', 'countdownLabel', 'flash', 'cameraBadge',
      'shotProgress', 'shutterBtn', 'switchCam', 'mirrorBtn', 'stopCapture', 'cancelCamera', 'soloPhotoFile',
      'cameraTitle', 'cameraHint', 'cameraPickerWrap', 'cameraSelect',
      'testVideo', 'testStage', 'testLoading', 'testError', 'testErrTitle', 'testErrMsg', 'testErrList',
      'testRetry', 'testBadge', 'testOrient', 'testSwitch', 'testSwitchLabel', 'testMirror',
      'testPickerWrap', 'testCameraSelect', 'testDeviceList', 'testStatusList', 'testContinue', 'testLeave',
      'partnerDeviceA', 'partnerDeviceB',
      'photoGrid', 'filterRow', 'retakeAll', 'backToSetup', 'toDecorate',
      'stripStage', 'stripCanvas', 'stickerLayer', 'soloStyleGrid', 'bgSwatches', 'borderSwatches', 'borderWidth',
      'borderWidthOut', 'captionInput', 'brandInput', 'dateToggle', 'stickerPalette',
      'textStickerInput', 'addTextSticker', 'stickerTools', 'sizeDown', 'sizeUp', 'rotateSticker',
      'deleteSticker', 'deselectSticker', 'backToPhotos', 'toSave',
      'finalCanvas', 'downloadStrip', 'downloadHiRes', 'printBtn', 'photoDownloads',
      'downloadPack', 'downloadStory', 'downloadPrint', 'downloadSquare',
      'shareRow', 'shareStory', 'shareSquare', 'shareHint',
      'backToEdit', 'newSession',
      'toast', 'printArea',
      'ldrBadge', 'openLdr', 'openLdrHero', 'ldrTeaser',
      'templateFilters', 'galleryCount', 'templateGrid', 'selectedTemplateName',
      'templateSearch', 'favFilter', 'templateEyebrow', 'landMemories',
      'continueTemplate', 'backFromTemplates',
      'templateModal', 'modalPreview', 'modalCategory', 'modalName', 'modalDesc', 'modalMeta',
      'modalSelect', 'modalCancel', 'closeTemplateModal',
      'ldrThumb', 'ldrTemplateName', 'ldrTemplateMeta', 'changeTemplate',
      'partnerSlotsA', 'partnerSlotsB', 'partnerAStatus', 'partnerBStatus',
      'partnerFileA', 'partnerFileB', 'composeLdr', 'backToGallery',
      'ldrCanvas', 'ldrNameA', 'ldrNameB', 'ldrDate', 'ldrCaption', 'ldrCityA', 'ldrCityB',
      'ldrBgField', 'ldrBgSwatches', 'ldrDecor', 'ldrPhotoChips',
      'ldrZoom', 'ldrPosX', 'ldrPosY', 'ldrResetCrop',
      'downloadLdr', 'shareLdr', 'printLdr', 'changeTemplateEdit',
      'backToLdrPhotos', 'newLdrSession',
      'landingCreate', 'landingJoin', 'landingJoinHero', 'landingJoinHero2', 'landingCreate2',
      'landingExplore', 'landingGallery', 'landFeatureStrip', 'landEmotionStrip',
      'landingStrips', 'landingMemoriesMore',
      'landNav', 'landBurger', 'landMenu',
      'legalModal', 'legalTitle', 'legalBody', 'legalClose',
      'whatsNew', 'whatsNewOk', 'whatsNewClose',
    ];
    ids.forEach((id) => { el[id] = document.getElementById(id); });
    el.screens = $$('.screen');
    el.steps = $$('.step');
  }

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  function toast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.hidden = false;
    requestAnimationFrame(() => el.toast.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
      setTimeout(() => { el.toast.hidden = true; }, 260);
    }, 3200);
  }

  /* ---------------- screens ---------------- */
  const SCREEN_ORDER = ['welcome', 'setup', 'camera', 'preview', 'decorate', 'save'];

  function setScreen(name) {
    const previous = state.screen;
    if (previous === 'camera' && name !== 'camera') stopCamera();
    if (previous === 'camera-test' && name !== 'camera') stopCamera();
    state.screen = name;
    state.cameraMode = name === 'camera-test' ? 'test' : 'booth';

    el.screens.forEach((section) => {
      section.classList.toggle('active', section.id === 'screen-' + name);
    });

    const index = SCREEN_ORDER.indexOf(name);
    el.steps.forEach((step) => {
      const i = SCREEN_ORDER.indexOf(step.dataset.step);
      step.classList.toggle('active', i === index);
      step.classList.toggle('done', i < index);
    });

    if (previous === 'decorate' && name !== 'decorate') deselectSticker();
    const inLdr = ['templates', 'ldr', 'ldr-edit'].includes(name)
      || (name === 'camera' && !!ldr.capture)
      || (name === 'camera-test' && state.testOrigin === 'ldr');
    document.body.classList.toggle('ldr-flow', inLdr);
    if (el.ldrBadge) el.ldrBadge.hidden = !inLdr;
    document.body.classList.toggle('on-landing', name === 'welcome');
    document.body.classList.toggle('async-flow', String(name).indexOf('async-') === 0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'welcome') refreshLandingStrips();
  }

  /* ---------------- setup UI ---------------- */
  function syncSetupUI() {
    $$('.layout-card').forEach((card) => {
      card.setAttribute('aria-pressed', String(card.dataset.layout === state.layout));
    });
    $$('#shotsSeg button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.shots) === state.shots));
    });
    $$('#countdownSeg button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.countdown) === state.countdown));
    });
  }

  function selectLayout(layout) {
    if (!LAYOUTS[layout]) return;
    state.layout = layout;
    state.shots = LAYOUTS[layout].shots;
    syncSetupUI();
    savePrefs();
  }

  function selectShots(shots) {
    state.shots = shots;
    if (LAYOUTS[state.layout].shots !== shots) state.layout = SHOT_TO_LAYOUT[shots];
    syncSetupUI();
    savePrefs();
  }

  /* ---------------- camera ---------------- */
  function cameraErrorInfo(err) {
    const name = err && err.name ? err.name : '';
    if (!window.isSecureContext) {
      return {
        title: 'Camera needs a secure page',
        msg: 'Your browser only gives camera access on HTTPS or localhost.',
        list: ['Open the site with https://', 'Or run it on localhost while developing', 'Reload the page after the address is secure'],
      };
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        title: 'This browser cannot open a camera',
        msg: 'The camera API is missing here. Try a current version of Chrome, Safari, Edge or Firefox.',
        list: ['Update your browser', 'On iPhone, use Safari for the camera', 'Close other apps that use the camera'],
      };
    }
    switch (name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
      case 'SecurityError':
        return {
          title: 'Camera access is blocked',
          msg: 'The booth needs your camera to take photos. Nothing is uploaded.',
          list: ['Tap the camera or lock icon in the address bar', 'Set Camera to Allow', 'Reload the page or press “Try again”', 'On iPhone: Settings → Safari → Camera → Allow'],
        };
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return {
          title: 'No camera found',
          msg: 'We could not find a camera on this device.',
          list: ['Connect a webcam or use a phone', 'Close any virtual camera apps', 'Press “Try again”'],
        };
      case 'NotReadableError':
      case 'TrackStartError':
        return {
          title: 'The camera is busy',
          msg: 'Another app or browser tab may be using the camera.',
          list: ['Close Zoom, Teams, Camera or other camera apps', 'Close other tabs that use the camera', 'Press “Try again”'],
        };
      case 'OverconstrainedError':
        return {
          title: 'This camera does not fit',
          msg: 'The camera did not accept the requested settings.',
          list: ['Press “Try again” to use default settings', 'Try the other camera', 'Reload the page'],
        };
      default:
        return {
          title: 'The camera did not start',
          msg: 'Something stopped the camera. Your photos are safe.',
          list: ['Check the camera permission', 'Close other camera apps', 'Press “Try again”'],
        };
    }
  }

  /* ---------------- device detection ---------------- */
  const CAMERA_PREF_KEY = 'k-booth-camera-v1';

  function detectDevice() {
    const nav = navigator;
    const ua = nav.userAgent || '';
    const uaData = nav.userAgentData || null;
    const platform = (uaData && uaData.platform) || nav.platform || '';
    const touchPoints = nav.maxTouchPoints || 0;
    const iPadOS = /iPad/.test(ua) || (/Mac/.test(platform) && touchPoints > 1);
    const iPhone = !iPadOS && /iPhone|iPod/.test(ua);
    const android = /Android/.test(ua);
    const windows = /Windows/i.test(ua) || /Windows/i.test(platform);
    const mac = !iPadOS && !iPhone && (/Mac/.test(ua) || /macOS/i.test(platform));
    const chromeOS = /CrOS/.test(ua);
    const linux = !android && !chromeOS && /Linux|X11/i.test(ua);

    let kind = 'desktop';
    let name = 'Desktop computer';
    let system = 'Other';
    if (iPadOS) { kind = 'tablet'; name = 'iPad'; system = 'iPadOS'; }
    else if (iPhone) { kind = 'phone'; name = 'iPhone'; system = 'iOS'; }
    else if (android) {
      kind = /Mobile/.test(ua) ? 'phone' : 'tablet';
      name = kind === 'phone' ? 'Android phone' : 'Android tablet';
      system = 'Android';
    } else if (windows) { name = 'Windows PC'; system = 'Windows'; }
    else if (mac) { name = 'Mac'; system = 'macOS'; }
    else if (chromeOS) { name = 'Chromebook'; system = 'ChromeOS'; }
    else if (linux) { name = 'Linux computer'; system = 'Linux'; }

    let browser = 'Browser';
    if (/Edg\//.test(ua)) browser = 'Edge';
    else if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
    else if (/FxiOS|Firefox/.test(ua)) browser = 'Firefox';
    else if (/CriOS|Chrome/.test(ua)) browser = 'Chrome';
    else if (/Safari/.test(ua)) browser = 'Safari';

    const mobile = kind !== 'desktop';
    const touch = touchPoints > 0 || 'ontouchstart' in window || mobile;
    const w = window.screen ? window.screen.width : window.innerWidth;
    const h = window.screen ? window.screen.height : window.innerHeight;

    return {
      kind, name, system, browser, touch, mobile,
      landscape: window.innerWidth > window.innerHeight,
      secure: window.isSecureContext,
      hasApi: !!(nav.mediaDevices && nav.mediaDevices.getUserMedia),
      screen: `${w}×${h}`,
    };
  }

  function deviceLabel(env) {
    return `${env.name} · ${env.browser}`;
  }

  // getCapabilities is missing in some browsers, so guard the call.
  function trackCapabilities(track) {
    try {
      return typeof track.getCapabilities === 'function' ? track.getCapabilities() : {};
    } catch { return {}; }
  }

  function loadCameraPref() {
    try { return JSON.parse(localStorage.getItem(CAMERA_PREF_KEY)) || {}; } catch { return {}; }
  }

  function saveCameraPref() {
    try {
      localStorage.setItem(CAMERA_PREF_KEY, JSON.stringify({
        deviceId: state.cameraInfo ? state.cameraInfo.deviceId : null,
        facing: state.facing,
      }));
    } catch { /* storage is optional */ }
  }

  function facingText() {
    return state.facing === 'environment' ? 'Rear camera' : 'Front camera';
  }

  function canFlipCamera() {
    // A phone can swap front and rear with facingMode, even when it lists one camera.
    const env = state.device || (state.device = detectDevice());
    if (env.mobile) return true;
    return state.cameras.length > 1;
  }

  function cameraName(device) {
    // Some browsers give a random token as the label. Do not show that to people.
    const raw = (device.label || '').trim();
    if (!raw || /^[A-Za-z0-9+/=_-]{24,}$/.test(raw)) {
      return device.deviceId === 'default' ? 'Default camera' : 'Camera';
    }
    const low = raw.toLowerCase();
    if (/front|user|facetime|selfie/.test(low)) return 'Front camera';
    if (/back|rear|environment|world/.test(low)) return 'Rear camera';
    return raw.replace(/^(default|communications|camera|integrated)\s*[-–:·]?\s*/i, '').slice(0, 40) || 'Camera';
  }

  function cameraOptionsHtml(list) {
    const seen = {};
    return list.map((device) => {
      let name = cameraName(device);
      seen[name] = (seen[name] || 0) + 1;
      if (seen[name] > 1) name = `${name} ${seen[name]}`;
      const current = state.cameraInfo && state.cameraInfo.deviceId === device.deviceId;
      return `<option value="${escapeHtml(device.deviceId)}"${current ? ' selected' : ''}>${escapeHtml(name)}</option>`;
    }).join('');
  }

  function activeVideo() {
    return state.cameraMode === 'test' ? el.testVideo : el.video;
  }

  function streamMatches(stream, deviceId, facing, env) {
    const track = stream.getVideoTracks()[0];
    if (!track || track.readyState !== 'live') return false;
    const settings = track.getSettings() || {};
    if (deviceId) return settings.deviceId === deviceId;
    if (env.mobile) return (settings.facingMode || 'user') === facing;
    return true;
  }

  function permissionText() {
    if (state.cameraReady || state.permission === 'granted') return 'Granted';
    if (state.permission === 'denied') return 'Blocked';
    if (state.cameraError) return 'Blocked or unavailable';
    return 'Not asked yet';
  }

  function cameraStatusItems() {
    const env = state.device || (state.device = detectDevice());
    const info = state.cameraInfo;
    const granted = state.cameraReady || state.permission === 'granted';
    const connected = state.cameraReady
      ? (info && info.width ? `${info.width}×${info.height}` : 'Connected')
      : state.cameraError ? 'No camera' : 'Not started';
    return [
      { label: 'Device detected', value: deviceLabel(env), tone: 'ok' },
      {
        label: 'Camera permission',
        value: permissionText(),
        tone: granted ? 'ok' : state.permission === 'denied' ? 'bad' : 'warn',
      },
      {
        label: 'Camera connected',
        value: connected,
        tone: state.cameraReady ? 'ok' : state.cameraError ? 'bad' : 'warn',
      },
      {
        label: 'Camera ready',
        value: state.cameraReady ? 'Ready to take photos' : state.cameraError ? 'Camera unavailable' : 'Starting…',
        tone: state.cameraReady ? 'ok' : state.cameraError ? 'bad' : 'warn',
      },
    ];
  }

  function statusListHtml(items) {
    return items.map((item) => `<li class="dev-line ${item.tone}"><span class="dev-dot" aria-hidden="true"></span><b>${escapeHtml(item.label)}</b><span>${escapeHtml(item.value)}</span></li>`).join('');
  }

  function renderCameraStatus() {
    if (el.testStatusList) el.testStatusList.innerHTML = statusListHtml(cameraStatusItems());
    if (el.testContinue) {
      el.testContinue.textContent = state.cameraReady
        ? 'Camera is ready →'
        : state.cameraError ? 'Continue without camera →' : 'Waiting for camera…';
      el.testContinue.disabled = !state.cameraReady && !state.cameraError;
    }
    renderLdrDevices();
  }

  function renderDeviceTest() {
    const env = state.device || (state.device = detectDevice());
    const rows = [
      ['Device', env.name],
      ['System', env.system],
      ['Browser', env.browser],
      ['Screen', env.screen],
      ['Orientation', env.landscape ? 'Landscape' : 'Portrait'],
      ['Touch screen', env.touch ? 'Yes' : 'No'],
      ['Secure page', env.secure ? 'Yes' : 'No'],
      ['Camera API', env.hasApi ? 'Yes' : 'No'],
    ];
    if (el.testDeviceList) {
      el.testDeviceList.innerHTML = rows.map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
    }
    if (el.testOrient) el.testOrient.textContent = env.landscape ? 'Landscape' : 'Portrait';
    renderCameraStatus();
  }

  async function refreshPermission() {
    if (!navigator.permissions || !navigator.permissions.query) return;
    try {
      const status = await navigator.permissions.query({ name: 'camera' });
      state.permission = status.state;
      status.onchange = () => {
        state.permission = status.state;
        renderCameraStatus();
        if (status.state === 'granted') retryBlockedCamera();
      };
    } catch { /* Safari does not expose the camera permission */ }
  }

  // The user may allow access after we showed the blocked message. Try again by itself.
  function retryBlockedCamera() {
    if (state.cameraReady || state.capturing || state.retrying || state.cameraBusy) return;
    const permissionError = ['NotAllowedError', 'PermissionDeniedError', 'SecurityError'].includes(state.cameraError);
    const blocked = permissionError || (state.permission === 'granted' && !!state.cameraError);
    const onScreen = state.screen === 'camera' || state.screen === 'camera-test';
    if (!blocked || !onScreen) return;
    state.retrying = true;
    openCamera().finally(() => { state.retrying = false; });
  }

  function showCameraError(err) {
    const info = cameraErrorInfo(err);
    const testing = state.cameraMode === 'test';
    const title = testing ? el.testErrTitle : el.camErrTitle;
    const msg = testing ? el.testErrMsg : el.camErrMsg;
    const list = testing ? el.testErrList : el.camErrList;
    const box = testing ? el.testError : el.cameraError;
    const loading = testing ? el.testLoading : el.cameraLoading;

    if (title) title.textContent = info.title;
    if (msg) msg.textContent = info.msg;
    if (list) list.innerHTML = info.list.map((line) => `<li>${escapeHtml(line)}</li>`).join('');
    if (box) box.hidden = false;
    if (loading) loading.hidden = true;
    el.cameraReady = false;
    state.cameraReady = false;
    state.cameraBusy = false;
    state.cameraError = (err && err.name) || 'UnknownError';
    if (state.cameraError === 'NotAllowedError' || state.cameraError === 'PermissionDeniedError' || state.cameraError === 'SecurityError') {
      state.permission = 'denied';
    }
    const target = activeVideo();
    if (target) target.style.opacity = '0';
    if (el.shutterBtn) el.shutterBtn.disabled = true;
    renderCameraStatus();
  }

  function clearCameraError() {
    if (el.cameraError) el.cameraError.hidden = true;
    if (el.testError) el.testError.hidden = true;
    [el.video, el.testVideo].forEach((node) => { if (node) node.style.opacity = '1'; });
  }

  function setCameraBusyUi(busy) {
    state.cameraBusy = busy;
    const loading = state.cameraMode === 'test' ? el.testLoading : el.cameraLoading;
    if (loading) loading.hidden = !busy;
    const badge = state.cameraMode === 'test' ? el.testBadge : el.cameraBadge;
    if (badge && busy) badge.textContent = 'Starting camera…';
    if (busy && el.testContinue) el.testContinue.disabled = true;
    if (busy) state.cameraError = '';
    renderCameraStatus();
  }

  // Desktop asks for a wide frame. A phone asks only for the facing mode:
  // a size request can make a phone crop or zoom its sensor, and then the
  // browser paints only a small middle part of the view.
  const BASE_VIDEO = { width: { ideal: 1920 }, height: { ideal: 1080 } };

  // Wait for a real painted frame. Track sizes can be wrong for a moment
  // after the stream starts, especially on iOS and Android.
  function waitForVideoFrame(video, timeoutMs = 1200) {
    return new Promise((resolve) => {
      let done = false;
      let poll = null;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (poll) clearInterval(poll);
        resolve();
      };
      const timer = setTimeout(finish, timeoutMs);
      if (video && typeof video.requestVideoFrameCallback === 'function') {
        video.requestVideoFrameCallback(finish);
      } else {
        poll = setInterval(() => {
          if (video && video.readyState >= 2 && video.videoWidth > 0) finish();
        }, 50);
      }
    });
  }

  // A big sensor frame (10 MP and up) makes a large canvas and can stall a
  // slow phone, so the copied frame keeps a long side of 1920 at most.
  const MAX_FRAME_SIDE = 1920;

  // Copy the whole painted camera frame, with no crop, into a canvas.
  // drawImage uses the frame exactly as the browser paints it, so we never
  // guess an orientation and never cut the view.
  function cameraFrameCanvas(video, mirror) {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;
    const fit = Math.min(1, MAX_FRAME_SIDE / Math.max(vw, vh));
    const w = Math.max(1, Math.round(vw * fit));
    const h = Math.max(1, Math.round(vh * fit));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, w, h);
    return canvas;
  }

  // Fit the whole frame into a photo of the given shape. The photo is never
  // cropped, so the face stays in view. A soft blurred copy fills the edges.
  function framePhotoCanvas(frame, aspect, maxSide) {
    const outW = Math.max(1, Math.min(maxSide, frame.width));
    const outH = Math.max(1, Math.round(outW / aspect));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#fdeef1';
    ctx.fillRect(0, 0, outW, outH);
    const cover = Math.max(outW / frame.width, outH / frame.height) * 1.1;
    const bw = frame.width * cover;
    const bh = frame.height * cover;
    ctx.save();
    ctx.filter = 'blur(16px)';
    ctx.globalAlpha = 0.9;
    ctx.drawImage(frame, (outW - bw) / 2, (outH - bh) / 2, bw, bh);
    ctx.restore();
    const scale = Math.min(outW / frame.width, outH / frame.height);
    const w = frame.width * scale;
    const h = frame.height * scale;
    ctx.drawImage(frame, (outW - w) / 2, (outH - h) / 2, w, h);
    return canvas;
  }

  async function openCamera(deviceId, facing) {
    const target = activeVideo();
    if (!target) return;
    clearCameraError();
    el.cameraReady = false;
    state.cameraReady = false;
    if (el.shutterBtn) el.shutterBtn.disabled = true;

    const env = state.device || (state.device = detectDevice());

    // A saved camera comes back on the next visit, if it still exists.
    if (!deviceId && !state.cameraInfo) {
      const pref = loadCameraPref();
      if (pref.deviceId) deviceId = pref.deviceId;
      if (pref.facing) state.facing = pref.facing;
    }
    const wantFacing = facing || state.facing || 'user';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraError({ name: 'NoApi' });
      return;
    }
    if (!window.isSecureContext) {
      showCameraError({ name: 'Insecure' });
      return;
    }

    setCameraBusyUi(true);

    // Reuse a live stream. Never open a second camera at the same time.
    if (state.stream && streamMatches(state.stream, deviceId, wantFacing, env)) {
      await finishCameraStart(state.stream, target);
      return;
    }

    stopCamera();
    setCameraBusyUi(true);

    const sizePref = env.mobile ? {} : BASE_VIDEO;
    const attempts = [];
    if (deviceId) attempts.push({ audio: false, video: { deviceId: { exact: deviceId }, ...sizePref } });
    attempts.push({ audio: false, video: { facingMode: { ideal: wantFacing }, ...sizePref } });
    attempts.push({ audio: false, video: true });

    let stream = null;
    let lastErr = null;
    const fatal = ['NotAllowedError', 'PermissionDeniedError', 'SecurityError', 'NotReadableError', 'NoApi', 'Insecure'];
    for (const constraints of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastErr = err;
        if (fatal.includes(err && err.name)) break;
      }
    }

    if (!stream) {
      showCameraError(lastErr || { name: 'UnknownError' });
      return;
    }

    state.stream = stream;
    await finishCameraStart(stream, target);
  }

  // A wide desktop camera inside a 4:5 stage leaves empty bars at the sides.
  // On desktop, match the stage to the real camera shape so the whole view
  // fills the card with no empty space. A phone keeps the tall stage.
  function fitStageToVideo(stage, video, mobile) {
    if (!stage || !video || mobile) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return;
    stage.style.aspectRatio = `${w} / ${h}`;
  }

  async function finishCameraStart(stream, target) {
    target.srcObject = stream;
    target.classList.toggle('mirrored', state.mirror);
    try {
      await target.play();
    } catch { /* autoplay may already be running */ }

    // Wait until there is a real frame to draw.
    let tries = 0;
    while (target.readyState < 2 && tries < 40) {
      await sleep(50);
      tries += 1;
    }
    await waitForVideoFrame(target);

    const env = state.device || (state.device = detectDevice());
    fitStageToVideo(target.closest('.camera-stage'), target, env.mobile);

    const track = stream.getVideoTracks()[0];
    const settings = track ? track.getSettings() : {};
    const caps = track ? trackCapabilities(track) : {};
    state.facing = settings.facingMode || state.facing || 'user';
    state.mirror = state.facing !== 'environment';
    state.cameraInfo = {
      deviceId: settings.deviceId || '',
      label: track && track.label ? track.label : '',
      facing: state.facing,
      width: settings.width || target.videoWidth || 0,
      height: settings.height || target.videoHeight || 0,
      maxWidth: caps.width && caps.width.max ? caps.width.max : 0,
      zoom: !!caps.zoom,
    };
    state.cameraError = '';
    applyMirror();

    if (track && !track.__kbEnded) {
      track.__kbEnded = true;
      track.addEventListener('ended', () => {
        state.cameraReady = false;
        el.cameraReady = false;
        state.cameraError = 'TrackEnded';
        toast('The camera stopped. Check the cable or the connection.');
        showCameraError({ name: 'NotReadableError' });
      });
    }

    state.permission = 'granted';
    state.cameraReady = true;
    state.cameraBusy = false;
    el.cameraReady = true;
    if (el.cameraLoading) el.cameraLoading.hidden = true;
    if (el.testLoading) el.testLoading.hidden = true;
    if (el.shutterBtn) el.shutterBtn.disabled = false;
    saveCameraPref();
    await refreshCameraList(state.cameraInfo.deviceId);
    updateCameraBadge();
    renderCameraStatus();

  }

  async function refreshCameraList(currentId) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      state.cameras = [];
      return;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      state.cameras = devices.filter((d) => d.kind === 'videoinput');
    } catch { state.cameras = []; }

    [el.cameraSelect, el.testCameraSelect].forEach((select) => {
      if (!select) return;
      select.innerHTML = cameraOptionsHtml(state.cameras);
      const wrap = select.parentElement;
      if (wrap) wrap.hidden = state.cameras.length < 2;
      const id = currentId || (state.cameraInfo ? state.cameraInfo.deviceId : '');
      if (id) select.value = id;
    });

    const canSwitch = canFlipCamera();
    if (el.switchCam) el.switchCam.disabled = !state.cameraReady || !canSwitch;
    if (el.testSwitch) el.testSwitch.disabled = !state.cameraReady || !canSwitch;
    updateSwitchLabels();
    updateCameraBadge(currentId);
  }

  function updateSwitchLabels() {
    const env = state.device || detectDevice();
    const text = env.mobile ? 'Flip' : 'Switch';
    if (el.testSwitchLabel) el.testSwitchLabel.textContent = text;
    const small = el.switchCam ? el.switchCam.querySelector('small') : null;
    if (small) small.textContent = text;
  }

  function updateCameraBadge(deviceId) {
    const info = state.cameraInfo;
    const id = deviceId || (info ? info.deviceId : '');
    const found = state.cameras.find((d) => d.deviceId === id)
      || state.cameras.find((d) => d.deviceId === 'default')
      || state.cameras[0];
    const foundName = found ? cameraName(found) : '';
    const name = foundName && foundName !== 'Camera' ? foundName
      : state.cameras.length < 2 ? facingText() : (foundName || facingText());
    const res = info && info.width && info.height ? ` · ${info.width}×${info.height}` : '';
    if (el.cameraBadge) el.cameraBadge.textContent = name + res;
    if (el.testBadge) el.testBadge.textContent = name + res;
  }

  function applyMirror() {
    [el.video, el.testVideo].forEach((node) => {
      if (node) node.classList.toggle('mirrored', state.mirror);
    });
    el.mirrorBtn.classList.toggle('active', state.mirror);
    if (el.testMirror) el.testMirror.classList.toggle('active', state.mirror);
  }

  function stopCamera() {
    state.cancelCapture = true;
    if (state.stream && !state.keepStreamOnce) {
      state.stream.getTracks().forEach((track) => track.stop());
      state.stream = null;
    }
    state.keepStreamOnce = false;
    state.cameraBusy = false;
    [el.video, el.testVideo].forEach((node) => { if (node) node.srcObject = null; });
    el.cameraReady = false;
    state.cameraReady = false;
    state.cameraError = '';
    if (el.shutterBtn) el.shutterBtn.disabled = true;
  }

  async function selectCamera(deviceId) {
    if (!deviceId || state.capturing) return;
    await openCamera(deviceId);
  }

  async function switchCamera() {
    if (state.capturing || !state.cameraReady) return;
    const env = state.device || detectDevice();
    const track = state.stream ? state.stream.getVideoTracks()[0] : null;
    const settings = track ? track.getSettings() : {};

    if (env.mobile) {
      // Phones flip the side, not the lens. facingMode is the portable way.
      const next = (settings.facingMode || state.facing) === 'environment' ? 'user' : 'environment';
      await openCamera(null, next);
      if (!state.cameraReady && state.cameras.length > 1) {
        let index = state.cameras.findIndex((d) => d.deviceId === settings.deviceId);
        index = (index + 1) % state.cameras.length;
        await openCamera(state.cameras[index].deviceId);
      } else if (state.cameraReady && state.cameraInfo && state.cameraInfo.facing !== next && state.cameras.length < 2) {
        toast('This device has one camera.');
      }
      return;
    }

    if (state.cameras.length < 2) {
      toast('Only one camera is available.');
      return;
    }
    let index = state.cameras.findIndex((d) => d.deviceId === settings.deviceId);
    index = (index + 1) % state.cameras.length;
    await openCamera(state.cameras[index].deviceId);
  }

  async function openCameraTest(origin, who) {
    state.testOrigin = origin || 'setup';
    state.testWho = who || null;
    state.device = detectDevice();
    setScreen('camera-test');
    renderDeviceTest();
    await refreshPermission();
    renderDeviceTest();
    await openCamera();
  }

  async function continueFromTest() {
    const origin = state.testOrigin;
    const who = state.testWho;
    if (state.cameraReady && state.stream && el.video) {
      // Move the running stream to the booth video. No second stream opens.
      el.video.srcObject = state.stream;
      el.video.classList.toggle('mirrored', state.mirror);
      try { await el.video.play(); } catch { /* ignore */ }
    }
    if (origin === 'ldr' && who) {
      openLdrCapture(who);
      return;
    }
    // The booth resets the session; keep the tested stream instead of reopening.
    state.keepStreamOnce = true;
    startInitialCamera();
  }

  function leaveCameraTest() {
    stopCamera();
    if (state.testOrigin === 'ldr') {
      setScreen('ldr');
      renderLdrPartners();
      return;
    }
    setScreen('setup');
  }


  function setShutterBusy(busy) {
    el.shutterBtn.classList.toggle('busy', busy);
    el.shutterBtn.disabled = busy;
    el.stopCapture.hidden = !busy;
    el.switchCam.disabled = busy || !canFlipCamera();
    el.cameraHint.textContent = busy
      ? 'Hold still — the booth is taking your photos.'
      : 'Check your light, fix your hair, then press the shutter.';
  }

  function flash() {
    const node = el.flash;
    if (!node) return;
    node.classList.remove('on');
    void node.offsetWidth;
    node.classList.add('on');
    setTimeout(() => {
      node.classList.remove('on');
      node.classList.add('on');
      node.classList.remove('on');
    }, 480);
  }

  function countdown(seconds) {
    return new Promise((resolve) => {
      const overlay = el.countdown;
      const numberNode = el.countdownNum;
      const labelNode = el.countdownLabel;
      overlay.hidden = false;
      let n = seconds;

      const step = () => {
        if (state.cancelCapture) {
          overlay.hidden = true;
          resolve();
          return;
        }
        if (n <= 0) {
          numberNode.textContent = '';
          labelNode.textContent = 'SMILE ✨';
          setTimeout(() => {
            overlay.hidden = true;
            resolve();
          }, 380);
          return;
        }
        numberNode.textContent = String(n);
        numberNode.style.animation = 'none';
        void numberNode.offsetWidth;
        numberNode.style.animation = '';
        labelNode.textContent = n === seconds ? 'Get ready' : '';
        n -= 1;
        setTimeout(step, 900);
      };
      step();
    });
  }

  async function capturePhoto() {
    const video = el.video;
    if (!video || !video.videoWidth || !video.videoHeight) {
      throw new Error('The camera is not ready yet.');
    }
    await waitForVideoFrame(video);

    // Keep the whole painted frame. Cropping to the photo shape is what made
    // the photo look too zoomed in on a phone.
    const frame = cameraFrameCanvas(video, state.mirror);
    if (!frame) throw new Error('The camera is not ready yet.');
    const canvas = framePhotoCanvas(frame, 4 / 5, 1280);
    if (!canvas) throw new Error('The photo could not be prepared.');

    const src = canvas.toDataURL('image/jpeg', 0.94);
    return loadPhoto(src);
  }

  function loadPhoto(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ id: 'p' + Date.now() + Math.random().toString(36).slice(2, 7), src, img });
      img.onerror = () => reject(new Error('The photo could not be prepared.'));
      img.src = src;
    });
  }

  async function startCapture() {
    if (!state.cameraReady || state.capturing) return;
    if (ldr.capture) { await runLdrCapture(); return; }
    const retake = state.retakeIndex;
    const total = retake === null ? state.shots : 1;
    state.capturing = true;
    state.cancelCapture = false;
    setShutterBusy(true);
    el.shotProgress.hidden = false;

    try {
      for (let i = 0; i < total; i += 1) {
        if (state.cancelCapture) break;
        el.shotProgress.hidden = false;
        el.shotProgress.textContent = retake === null
          ? `Shot ${i + 1} of ${total}`
          : `Retake ${retake + 1}`;
        await countdown(state.countdown);
        if (state.cancelCapture) break;
        const photo = await capturePhoto();
        flash();
        if (retake === null) state.photos.push(photo);
        else state.photos[retake] = photo;
        await sleep(700);
      }
    } catch (err) {
      toast(err.message || 'The photo could not be taken.');
    }

    const cancelled = state.cancelCapture;
    state.capturing = false;
    state.cancelCapture = false;
    setShutterBusy(false);
    el.shotProgress.hidden = true;

    if (cancelled) {
      stopCamera();
      setScreen(state.cameraOrigin);
      return;
    }

    stopCamera();
    state.retakeIndex = null;
    state.capturedAt = new Date();
    renderPreview();
    setScreen('preview');
  }

  /* ---------------- filters / canvas ---------------- */
  function clampChannel(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v;
  }

  function applyFilterToContext(ctx, id) {
    const filter = FILTERS[id];
    if (!filter || id === 'original') return;
    const p = filter.params;
    const { width, height } = ctx.canvas;
    let imageData;
    try {
      imageData = ctx.getImageData(0, 0, width, height);
    } catch {
      return;
    }
    const d = imageData.data;
    const saturation = p.saturation === undefined ? 1 : p.saturation;
    const contrast = p.contrast === undefined ? 1 : p.contrast;
    const brightness = p.brightness || 0;
    const sepia = p.sepia || 0;
    const tint = p.tint || [0, 0, 0];
    const vignette = p.vignette || 0;
    const grain = p.grain || 0;
    const fade = p.fade || 0;
    const cx = width / 2;
    const cy = height / 2;
    const maxD = Math.sqrt(cx * cx + cy * cy) || 1;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        let r = d[i];
        let g = d[i + 1];
        let b = d[i + 2];

        if (sepia > 0) {
          const sr = 0.393 * r + 0.769 * g + 0.189 * b;
          const sg = 0.349 * r + 0.686 * g + 0.168 * b;
          const sb = 0.272 * r + 0.534 * g + 0.131 * b;
          r += (sr - r) * sepia;
          g += (sg - g) * sepia;
          b += (sb - b) * sepia;
        }
        if (contrast !== 1) {
          r = (r - 128) * contrast + 128;
          g = (g - 128) * contrast + 128;
          b = (b - 128) * contrast + 128;
        }
        if (brightness) {
          r += brightness; g += brightness; b += brightness;
        }
        if (saturation !== 1) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          r = lum + (r - lum) * saturation;
          g = lum + (g - lum) * saturation;
          b = lum + (b - lum) * saturation;
        }
        r += tint[0]; g += tint[1]; b += tint[2];
        if (fade) {
          r += (255 - r) * fade; g += (255 - g) * fade; b += (255 - b) * fade;
        }
        if (vignette) {
          const dx = (x - cx) / maxD;
          const dy = (y - cy) / maxD;
          const factor = 1 - vignette * clamp(dx * dx + dy * dy, 0, 1);
          r *= factor; g *= factor; b *= factor;
        }
        if (grain) {
          const seed = ((x * 374761393 + y * 668265263) ^ 0x5bf03635) >>> 0;
          const change = ((seed & 255) / 255 - 0.5) * grain * 255;
          r += change; g += change; b += change;
        }
        d[i] = clampChannel(r);
        d[i + 1] = clampChannel(g);
        d[i + 2] = clampChannel(b);
      }
    }
    ctx.putImageData(imageData, 0, 0);

    if (p.glow) {
      const small = document.createElement('canvas');
      small.width = Math.max(2, Math.round(width / 8));
      small.height = Math.max(2, Math.round(height / 8));
      const sctx = small.getContext('2d');
      sctx.drawImage(ctx.canvas, 0, 0, small.width, small.height);
      ctx.save();
      ctx.globalAlpha = Math.min(0.75, p.glow);
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(small, 0, 0, width, height);
      ctx.restore();
    }
  }

  function getFilteredCanvas(photo, filterId) {
    const key = photo.id + '|' + filterId;
    if (filterCache.has(key)) {
      const hit = filterCache.get(key);
      filterCache.delete(key);
      filterCache.set(key, hit);
      return hit;
    }
    const canvas = document.createElement('canvas');
    canvas.width = photo.img.naturalWidth || 1;
    canvas.height = photo.img.naturalHeight || 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(photo.img, 0, 0);
    applyFilterToContext(ctx, filterId);
    filterCache.set(key, canvas);
    while (filterCache.size > 9) {
      filterCache.delete(filterCache.keys().next().value);
    }
    return canvas;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function drawCover(ctx, source, x, y, w, h) {
    // Works for both an <img> and a canvas.
    const iw = source.naturalWidth || source.width;
    const ih = source.naturalHeight || source.height;
    if (!iw || !ih) return;
    const ar = iw / ih;
    const target = w / h;
    let sw, sh, sx, sy;
    if (ar > target) {
      sh = ih;
      sw = sh * target;
      sx = (iw - sw) / 2;
      sy = 0;
    } else {
      sw = iw;
      sh = sw / target;
      sx = 0;
      sy = (ih - sh) / 2;
    }
    ctx.drawImage(source, sx, sy, sw, sh, x, y, w, h);
  }

  function drawSpacedText(ctx, text, centerX, y, spacing) {
    const chars = Array.from(text);
    let total = 0;
    chars.forEach((ch) => { total += ctx.measureText(ch).width + spacing; });
    total -= spacing;
    let x = centerX - total / 2;
    ctx.textAlign = 'left';
    chars.forEach((ch) => {
      ctx.fillText(ch, x, y);
      x += ctx.measureText(ch).width + spacing;
    });
  }

  function layoutMetrics(W) {
    const cfg = LAYOUTS[state.layout];
    const s = W / 600;
    const pad = cfg.pad * s;
    const gap = cfg.gap * s;
    const header = cfg.header * s;
    const footer = cfg.footer * s;
    const photoW = (W - pad * 2 - gap * (cfg.cols - 1)) / cfg.cols;
    const photoH = photoW / cfg.photoAR;
    const H = header + cfg.rows * photoH + gap * (cfg.rows - 1) + footer;
    return { cfg, s, pad, gap, header, footer, photoW, photoH, H };
  }

  function dateStamp() {
    const d = state.capturedAt instanceof Date ? state.capturedAt : new Date();
    return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
  }

  function dateTimeStamp() {
    const d = state.capturedAt instanceof Date ? state.capturedAt : new Date();
    return `${dateStamp()} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function fitFont(ctx, text, maxWidth, startSize, builder) {
    let size = startSize;
    ctx.font = builder(size);
    while (ctx.measureText(text).width > maxWidth && size > 8) {
      size -= 1;
      ctx.font = builder(size);
    }
    return size;
  }

  function fitSpacedFont(ctx, text, maxWidth, startSize, spacingRatio, builder) {
    let size = startSize;
    let spacing = startSize * spacingRatio;
    const chars = Array.from(text);
    for (;;) {
      ctx.font = builder(size);
      let total = 0;
      chars.forEach((ch) => { total += ctx.measureText(ch).width + spacing; });
      total -= spacing;
      if (total <= maxWidth || size <= 8) return { size, spacing };
      size -= 1;
      spacing = size * spacingRatio;
    }
  }

  function drawStrip(ctx, W, withDecorations) {
    const m = layoutMetrics(W);
    const { cfg, s, pad, gap, header, footer, photoW, photoH, H } = m;
    const tpl = activeSoloTemplate();
    const ink = tpl.ink || '#4a3a41';
    const muted = tpl.muted || '#9b8a90';

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = state.bg || '#fffaf6';
    roundRectPath(ctx, 0, 0, W, H, cfg.radius * s);
    ctx.fill();

    // soft paper glow inside the frame
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, 'rgba(255,255,255,0.5)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(255,255,255,0.28)');
    ctx.save();
    roundRectPath(ctx, 0, 0, W, H, cfg.radius * s);
    ctx.clip();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // style pattern sits under the text and the photos
    if (typeof tpl.pattern === 'function') {
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, cfg.radius * s);
      ctx.clip();
      tpl.pattern(ctx, m, W);
      ctx.restore();
    }

    // header
    const brandText = (state.brand || 'K-BOOTH').toUpperCase();
    const headerMax = W - pad * 2 - 46 * s;
    ctx.save();
    ctx.fillStyle = ink;
    ctx.textBaseline = 'alphabetic';
    const brandFit = fitSpacedFont(ctx, brandText, headerMax, 19 * s, 0.18, (size) => `500 ${size}px "Jost", "Segoe UI", sans-serif`);
    drawSpacedText(ctx, brandText, W / 2, header * 0.52, brandFit.spacing);
    ctx.fillStyle = muted;
    ctx.font = `400 ${7.6 * s}px "Jost", "Segoe UI", sans-serif`;
    drawSpacedText(ctx, 'PHOTO BOOTH · 부스', W / 2, header * 0.79, 2.1 * s);

    // tiny heart beside the header
    ctx.fillStyle = '#d98ea0';
    ctx.font = `${8 * s}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.85;
    ctx.fillText('♡', W / 2 - (300 * s) / 2 + 8 * s, header * 0.68);
    ctx.fillText('♡', W / 2 + (300 * s) / 2 - 8 * s, header * 0.68);
    ctx.restore();

    // photos
    const slots = cfg.rows * cfg.cols;
    for (let i = 0; i < slots; i += 1) {
      const col = i % cfg.cols;
      const row = Math.floor(i / cfg.cols);
      const x = pad + col * (photoW + gap);
      const y = header + row * (photoH + gap);
      const radius = 7 * s;

      ctx.save();
      roundRectPath(ctx, x, y, photoW, photoH, radius);
      ctx.clip();
      const photo = state.photos[i];
      if (photo && photo.img && photo.img.complete) {
        drawCover(ctx, getFilteredCanvas(photo, state.filter), x, y, photoW, photoH);
      } else {
        const ph = ctx.createLinearGradient(x, y, x + photoW, y + photoH);
        ph.addColorStop(0, '#fbe4e8');
        ph.addColorStop(1, '#e9ddf2');
        ctx.fillStyle = ph;
        ctx.fillRect(x, y, photoW, photoH);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `${34 * s}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.fillText('🌷', x + photoW / 2, y + photoH / 2);
      }
      ctx.restore();

      // hairline inside the photo
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.6 * s;
      roundRectPath(ctx, x + 0.8 * s, y + 0.8 * s, photoW - 1.6 * s, photoH - 1.6 * s, radius);
      ctx.stroke();
      ctx.restore();

      // shot number
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = `500 ${8 * s}px "Jost", "Segoe UI", sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(60,40,48,0.45)';
      ctx.shadowBlur = 3 * s;
      ctx.fillText(pad2(i + 1), x + photoW - 7 * s, y + photoH - 6 * s);
      ctx.restore();
    }

    // footer
    const footTop = H - footer;
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    if (state.caption && state.caption.trim()) {
      const caption = state.caption.trim();
      fitFont(ctx, caption, W - pad * 2 - 20 * s, 18 * s, (size) => `italic 400 ${size}px "Gowun Batang", Georgia, serif`);
      ctx.fillText(caption, W / 2, footTop + footer * 0.46);
    } else {
      ctx.fillStyle = '#d98ea0';
      ctx.font = `${16 * s}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.fillText('♡  ♡  ♡', W / 2, footTop + footer * 0.44);
    }

    if (state.showDate) {
      ctx.fillStyle = muted;
      ctx.font = `400 ${8.4 * s}px "Jost", "Segoe UI", sans-serif`;
      drawSpacedText(ctx, dateTimeStamp(), W / 2, footTop + footer * 0.74, 1.7 * s);
    } else {
      ctx.fillStyle = muted;
      ctx.font = `400 ${7 * s}px "Jost", "Segoe UI", sans-serif`;
      drawSpacedText(ctx, 'PHOTO BOOTH', W / 2, footTop + footer * 0.74, 2 * s);
    }

    // little ornament line
    ctx.strokeStyle = 'rgba(217,142,160,0.35)';
    ctx.lineWidth = 1 * s;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 34 * s, footTop + footer * 0.58);
    ctx.lineTo(W / 2 + 34 * s, footTop + footer * 0.58);
    ctx.stroke();
    ctx.restore();

    // decorations (stickers and text)
    if (withDecorations) {
      state.decorations.forEach((d) => {
        const x = d.x * W;
        const y = d.y * H;
        const size = d.size * W;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((d.rotation * Math.PI) / 180);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (d.type === 'text') {
          ctx.fillStyle = d.color || '#6b4a56';
          ctx.font = `700 ${size}px "Gowun Batang", Georgia, serif`;
          ctx.fillText(d.text, 0, 0);
        } else {
          ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
          ctx.fillText(d.char, 0, 0);
        }
        ctx.restore();
      });
    }

    // style ornament sits above the photos and the words
    if (typeof tpl.ornament === 'function') {
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, cfg.radius * s);
      ctx.clip();
      tpl.ornament(ctx, m, W);
      ctx.restore();
    }

    // border
    const bw = clamp(Number(state.borderWidth) || 0, 0, 20) * s;
    if (bw > 0.5) {
      ctx.save();
      roundRectPath(ctx, bw / 2, bw / 2, W - bw, H - bw, Math.max(0, cfg.radius * s - bw / 2));
      ctx.strokeStyle = state.border || '#e3a3b0';
      ctx.lineWidth = bw;
      ctx.stroke();
      ctx.restore();
    }

    return H;
  }

  function composeStrip(W, withDecorations) {
    const m = layoutMetrics(W);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = Math.round(m.H);
    const ctx = canvas.getContext('2d');
    drawStrip(ctx, W, withDecorations);
    return canvas;
  }

  /* ---------------- preview ---------------- */
  function renderFilterRow() {
    if (!el.filterRow) return;
    el.filterRow.innerHTML = '';
    const source = state.photos[0];
    Object.entries(FILTERS).forEach(([id, def]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'filter-chip';
      button.setAttribute('aria-pressed', String(state.filter === id));
      button.dataset.filter = id;

      const thumb = document.createElement('canvas');
      thumb.width = 104;
      thumb.height = 128;
      const ctx = thumb.getContext('2d');
      if (source && source.img && source.img.complete) {
        // Apply the filter to a small copy: quick enough for nine live previews.
        const small = document.createElement('canvas');
        small.width = 104;
        small.height = 130;
        const sctx = small.getContext('2d', { willReadFrequently: true });
        drawCover(sctx, source.img, 0, 0, small.width, small.height);
        applyFilterToContext(sctx, id);
        ctx.drawImage(small, 0, 0, thumb.width, thumb.height);
      } else {
        const gradient = ctx.createLinearGradient(0, 0, 104, 128);
        gradient.addColorStop(0, '#f8dbe2');
        gradient.addColorStop(1, '#e6d6ee');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 104, 128);
      }

      const label = document.createElement('span');
      label.textContent = def.label;
      button.appendChild(thumb);
      button.appendChild(label);

      button.addEventListener('click', () => {
        state.filter = id;
        savePrefs();
        renderFilterRow();
        renderPhotoCards();
        if (state.screen === 'decorate') renderStripPreview();
      });
      el.filterRow.appendChild(button);
    });
  }

  function renderPhotoCards() {
    if (!el.photoGrid) return;
    el.photoGrid.innerHTML = '';
    state.photos.forEach((photo, index) => {
      const card = document.createElement('div');
      card.className = 'photo-card';

      const badge = document.createElement('span');
      badge.className = 'shot-badge';
      badge.textContent = 'CUT ' + pad2(index + 1);

      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 450;
      canvas.setAttribute('aria-label', `Photo ${index + 1}`);
      const ctx = canvas.getContext('2d');
      if (photo.img && photo.img.complete) {
        const filtered = getFilteredCanvas(photo, state.filter);
        const ar = filtered.width / filtered.height;
        const target = canvas.width / canvas.height;
        let sx = 0, sy = 0, sw = filtered.width, sh = filtered.height;
        if (ar > target) { sw = sh * target; sx = (filtered.width - sw) / 2; }
        else { sh = sw / target; sy = (filtered.height - sh) / 2; }
        ctx.drawImage(filtered, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      }

      const retake = document.createElement('button');
      retake.type = 'button';
      retake.className = 'retake';
      retake.textContent = '↺ Retake this photo';
      retake.addEventListener('click', () => retakePhoto(index));

      card.appendChild(canvas);
      card.appendChild(badge);
      card.appendChild(retake);
      el.photoGrid.appendChild(card);
    });
  }

  function renderPreview() {
    renderFilterRow();
    renderPhotoCards();
  }

  function retakePhoto(index) {
    if (!state.photos[index]) return;
    state.retakeIndex = index;
    state.cameraOrigin = 'preview';
    el.cameraTitle.textContent = `Retake photo ${index + 1}`;
    setScreen('camera');
    openCamera();
  }

  /* ---------------- decorations ---------------- */
  function addSticker(char) {
    const offset = (state.decorations.length % 5) * 0.04;
    const sticker = {
      id: 's' + (++state.stickerSeq),
      type: 'emoji',
      char,
      x: clamp(0.5 + offset, 0.1, 0.9),
      y: clamp(0.24 + offset, 0.08, 0.92),
      size: 0.12,
      rotation: 0,
    };
    state.decorations.push(sticker);
    renderStickerLayer();
    selectSticker(sticker.id);
  }

  function addTextSticker() {
    const input = el.textStickerInput;
    const text = input.value.trim();
    if (!text) {
      toast('Type some words first.');
      input.focus();
      return;
    }
    const sticker = {
      id: 's' + (++state.stickerSeq),
      type: 'text',
      text,
      color: '#6b4a56',
      x: 0.5,
      y: 0.28,
      size: 0.07,
      rotation: 0,
    };
    state.decorations.push(sticker);
    input.value = '';
    renderStickerLayer();
    selectSticker(sticker.id);
  }

  function stickerFontSize(sticker, layerWidth) {
    return sticker.size * layerWidth;
  }

  function renderStickerLayer() {
    if (!el.stickerLayer) return;
    const layer = el.stickerLayer;
    const width = layer.clientWidth || 300;
    layer.innerHTML = '';

    state.decorations.forEach((sticker) => {
      const node = document.createElement('div');
      node.className = 'sticker';
      node.dataset.id = sticker.id;
      node.textContent = sticker.type === 'text' ? sticker.text : sticker.char;
      node.style.left = (sticker.x * 100) + '%';
      node.style.top = (sticker.y * 100) + '%';
      node.style.fontSize = stickerFontSize(sticker, width) + 'px';
      if (sticker.type === 'text') {
        node.style.color = sticker.color || '#6b4a56';
        node.style.fontFamily = "'Gowun Batang', Georgia, serif";
        node.style.fontWeight = '700';
      }
      node.style.transform = `translate(-50%, -50%) rotate(${sticker.rotation}deg)`;
      node.style.color = sticker.type === 'text' ? (sticker.color || '#6b4a56') : '';
      if (state.selectedSticker === sticker.id) node.classList.add('selected');

      attachStickerEvents(node, sticker, layer);
      layer.appendChild(node);
    });

    el.stickerTools.hidden = !state.selectedSticker;
  }

  function attachStickerEvents(node, sticker, layer) {
    node.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      selectSticker(sticker.id);
      node.setPointerCapture(event.pointerId);
      const rect = layer.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      const originX = sticker.x;
      const originY = sticker.y;

      const move = (ev) => {
        sticker.x = clamp(originX + (ev.clientX - startX) / rect.width, 0.02, 0.98);
        sticker.y = clamp(originY + (ev.clientY - startY) / rect.height, 0.02, 0.98);
        node.style.left = (sticker.x * 100) + '%';
        node.style.top = (sticker.y * 100) + '%';
      };
      const up = () => {
        node.removeEventListener('pointermove', move);
        node.removeEventListener('pointerup', up);
        node.removeEventListener('pointercancel', up);
      };
      node.addEventListener('pointermove', move);
      node.addEventListener('pointerup', up);
      node.addEventListener('pointercancel', up);
    });

    node.addEventListener('click', (event) => {
      event.stopPropagation();
      selectSticker(sticker.id);
    });
  }

  function selectSticker(id) {
    state.selectedSticker = id;
    $$('.sticker', el.stickerLayer).forEach((node) => {
      node.classList.toggle('selected', node.dataset.id === id);
    });
    el.stickerTools.hidden = !id;
  }

  function deselectSticker() {
    state.selectedSticker = null;
    $$('.sticker', el.stickerLayer).forEach((node) => node.classList.remove('selected'));
    if (el.stickerTools) el.stickerTools.hidden = true;
  }

  function currentSticker() {
    return state.decorations.find((d) => d.id === state.selectedSticker) || null;
  }

  function changeStickerSize(delta) {
    const sticker = currentSticker();
    if (!sticker) return;
    sticker.size = clamp(sticker.size + delta, 0.04, 0.4);
    renderStickerLayer();
  }

  function rotateSticker() {
    const sticker = currentSticker();
    if (!sticker) return;
    sticker.rotation = (sticker.rotation + 15) % 360;
    renderStickerLayer();
  }

  function removeSticker() {
    const sticker = currentSticker();
    if (!sticker) return;
    state.decorations = state.decorations.filter((d) => d.id !== sticker.id);
    deselectSticker();
    renderStickerLayer();
  }

  /* ---------------- swatches / panel ---------------- */
  function buildSwatches(container, colors, key) {
    if (!container) return;
    container.innerHTML = '';
    colors.forEach(([name, value]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'swatch';
      button.style.background = value;
      button.title = name;
      button.dataset.color = value;
      button.setAttribute('aria-label', name);
      button.setAttribute('aria-pressed', String(state[key] === value));
      button.addEventListener('click', () => {
        state[key] = value;
        $$('.swatch', container).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === value)));
        savePrefs();
        renderStripPreview();
      });
      container.appendChild(button);
    });
  }

  function applySoloTemplate(id) {
    const tpl = SOLO_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    const previous = activeSoloTemplate();
    // Keep words the user typed. Only swap the caption when it is empty or
    // still the one the last style put there.
    const captionIsTemplate = !state.caption || state.caption === previous.caption;
    state.template = tpl.id;
    state.bg = tpl.bg;
    state.border = tpl.border;
    state.borderWidth = tpl.borderWidth;
    if (tpl.caption !== undefined && captionIsTemplate) state.caption = tpl.caption;
    savePrefs();
    syncPanelUI();
    $$('#soloStyleGrid .solo-style').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.template === tpl.id));
    });
    renderStripPreview();
  }

  // Draw one style chip with the photos the user already took. The chip uses a
  // compact 2×2 shape, so a tall layout does not turn it into a thin line.
  function drawTemplateThumb(canvas, tpl) {
    const W = 220;
    const saved = {
      template: state.template, bg: state.bg, border: state.border,
      borderWidth: state.borderWidth, caption: state.caption, layout: state.layout,
    };
    state.layout = 'grid';
    const m = layoutMetrics(W);
    canvas.width = W;
    canvas.height = Math.round(m.H);
    const ctx = canvas.getContext('2d');
    state.template = tpl.id;
    state.bg = tpl.bg;
    state.border = tpl.border;
    state.borderWidth = tpl.borderWidth;
    state.caption = tpl.caption !== undefined ? tpl.caption : state.caption;
    try {
      drawStrip(ctx, W, false);
    } finally {
      Object.assign(state, saved);
    }
  }

  function renderSoloStyleGrid() {
    if (!el.soloStyleGrid) return;
    el.soloStyleGrid.innerHTML = '';
    SOLO_TEMPLATES.forEach((tpl) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'solo-style';
      button.dataset.template = tpl.id;
      button.setAttribute('aria-pressed', String(state.template === tpl.id));

      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      drawTemplateThumb(canvas, tpl);

      const label = document.createElement('span');
      label.textContent = tpl.name;

      button.appendChild(canvas);
      button.appendChild(label);
      button.addEventListener('click', () => applySoloTemplate(tpl.id));
      el.soloStyleGrid.appendChild(button);
    });
  }

  function syncPanelUI() {
    $$('#soloStyleGrid .solo-style').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.template === state.template)));
    $$('#bgSwatches .swatch').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === state.bg)));
    $$('#borderSwatches .swatch').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === state.border)));
    el.borderWidth.value = String(state.borderWidth);
    el.borderWidthOut.textContent = String(state.borderWidth);
    if (document.activeElement !== el.captionInput) el.captionInput.value = state.caption || '';
    if (document.activeElement !== el.brandInput) el.brandInput.value = state.brand || '';
    el.dateToggle.checked = Boolean(state.showDate);
  }

  function renderStripPreview() {
    if (!el.stripCanvas) return;
    const W = 760;
    const m = layoutMetrics(W);
    const canvas = el.stripCanvas;
    canvas.width = W;
    canvas.height = Math.round(m.H);
    const ctx = canvas.getContext('2d');
    drawStrip(ctx, W, false);
  }

  function renderDecorate() {
    syncPanelUI();
    renderSoloStyleGrid();
    renderStripPreview();
    requestAnimationFrame(() => {
      if (el.stickerLayer) {
        renderStickerLayer();
        if (resizeObserver) resizeObserver.disconnect();
        resizeObserver = new ResizeObserver(() => renderStickerLayer());
        resizeObserver.observe(el.stickerLayer);
      }
    });
  }

  /* ---------------- save screen ---------------- */
  function renderSave() {
    shareFiles = null;
    sharePreparing = null;
    const W = 1000;
    const m = layoutMetrics(W);
    el.finalCanvas.width = W;
    el.finalCanvas.height = Math.round(m.H);
    const ctx = el.finalCanvas.getContext('2d');
    drawStrip(ctx, W, true);
    prepareShareFiles();
    if (window.KBOOTH_MEMORIES) {
      window.KBOOTH_MEMORIES.add({
        key: `solo-${window.KBOOTH_MEMORIES.signature(el.finalCanvas)}`,
        title: 'Solo strip',
        kind: 'solo',
        canvas: el.finalCanvas,
      });
    }

    el.photoDownloads.innerHTML = '';
    state.photos.forEach((photo, index) => {
      const row = document.createElement('div');
      row.className = 'dl-row';

      const thumb = document.createElement('canvas');
      thumb.width = 76;
      thumb.height = 96;
      const tctx = thumb.getContext('2d');
      const filtered = getFilteredCanvas(photo, state.filter);
      const ar = filtered.width / filtered.height;
      const target = thumb.width / thumb.height;
      let sx = 0, sy = 0, sw = filtered.width, sh = filtered.height;
      if (ar > target) { sw = sh * target; sx = (filtered.width - sw) / 2; }
      else { sh = sw / target; sy = (filtered.height - sh) / 2; }
      tctx.drawImage(filtered, sx, sy, sw, sh, 0, 0, thumb.width, thumb.height);

      const name = document.createElement('span');
      name.textContent = `Photo ${index + 1}`;

      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'PNG ↓';
      button.addEventListener('click', () => {
        const canvas = document.createElement('canvas');
        const source = getFilteredCanvas(photo, state.filter);
        canvas.width = source.width;
        canvas.height = source.height;
        canvas.getContext('2d').drawImage(source, 0, 0);
        downloadCanvas(canvas, `k-booth-photo-${index + 1}-${dateStamp().replace(/\./g, '-')}.png`);
      });

      row.appendChild(thumb);
      row.appendChild(name);
      row.appendChild(button);
      el.photoDownloads.appendChild(row);
    });
  }

  function downloadCanvas(canvas, filename) {
    canvas.toBlob((blob) => {
      if (!blob) {
        toast('The image could not be made. Try again.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('Download started.');
    }, 'image/png');
  }

  function stripFilename(suffix) {
    return `k-booth-${suffix}-${dateStamp().replace(/\./g, '-')}.png`;
  }

  /* ---------------- share sizes ---------------- */
  const SHARE_FORMATS = {
    story: { w: 1080, h: 1920, margin: 0.05, suffix: 'story' },
    print: { w: 1200, h: 1800, margin: 0.04, suffix: 'print-4x6', paper: '#ffffff' },
    square: { w: 1080, h: 1080, margin: 0.08, suffix: 'square' },
  };

  // Read the paper colour from the strip, so the extra space matches the frame.
  function stripTone(canvas) {
    try {
      const px = canvas.getContext('2d').getImageData(Math.round(canvas.width / 2), 8, 1, 1).data;
      if (px[3] > 0) return `rgb(${px[0]}, ${px[1]}, ${px[2]})`;
    } catch { /* a photo from outside the page can block pixels */ }
    return '#fffaf6';
  }

  // One strip, three ready-to-post sizes.
  function composeShareCanvas(format, strip) {
    const f = SHARE_FORMATS[format];
    const source = strip || composeStrip(1800, true);
    const canvas = document.createElement('canvas');
    canvas.width = f.w;
    canvas.height = f.h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = f.paper || stripTone(source);
    ctx.fillRect(0, 0, f.w, f.h);

    // Give a tall strip a soft, full-bleed backdrop on story and square sizes.
    // A browser without canvas filters keeps the plain paper colour instead.
    if (!f.paper && typeof ctx.filter === 'string') {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.filter = 'blur(30px) brightness(1.08) saturate(1.05)';
      const cover = Math.max(f.w / source.width, f.h / source.height);
      const cw = source.width * cover;
      const ch = source.height * cover;
      ctx.drawImage(source, (f.w - cw) / 2, (f.h - ch) / 2, cw, ch);
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 252, 248, 0.2)';
      ctx.fillRect(0, 0, f.w, f.h);
    }

    const margin = Math.round(Math.min(f.w, f.h) * f.margin);
    const scale = Math.min((f.w - margin * 2) / source.width, (f.h - margin * 2) / source.height);
    const dw = source.width * scale;
    const dh = source.height * scale;
    const dx = (f.w - dw) / 2;
    const dy = (f.h - dh) / 2;
    if (f.paper) {
      ctx.drawImage(source, dx, dy, dw, dh);
    } else {
      ctx.save();
      ctx.shadowColor = 'rgba(60, 40, 45, 0.2)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 12;
      ctx.drawImage(source, dx, dy, dw, dh);
      ctx.restore();
    }
    return canvas;
  }

  function downloadShare(format) {
    downloadCanvas(composeShareCanvas(format), stripFilename(SHARE_FORMATS[format].suffix));
  }

  function downloadPack() {
    const strip = composeStrip(1800, true);
    ['story', 'print', 'square'].forEach((format, index) => {
      setTimeout(() => {
        downloadCanvas(composeShareCanvas(format, strip), stripFilename(SHARE_FORMATS[format].suffix));
      }, index * 650);
    });
    toast('Preparing 3 sizes…');
  }

  /* ---------------- native share ---------------- */
  let shareFiles = null;
  let sharePreparing = null;

  function shareSupported() {
    if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false;
    try {
      const probe = new File([new Blob(['probe'])], 'probe.png', { type: 'image/png' });
      return navigator.canShare({ files: [probe] });
    } catch { return false; }
  }

  function setShareReady(ready) {
    [el.shareStory, el.shareSquare].forEach((btn) => {
      if (btn) btn.disabled = !ready;
    });
  }

  function hideShare() {
    if (el.shareRow) el.shareRow.hidden = true;
    if (el.shareHint) el.shareHint.hidden = true;
    setShareReady(false);
  }

  // Build both files once, so a tap can open the phone share sheet at once.
  function prepareShareFiles() {
    shareFiles = null;
    sharePreparing = null;
    if (!shareSupported()) {
      hideShare();
      return null;
    }
    if (el.shareRow) el.shareRow.hidden = false;
    if (el.shareHint) el.shareHint.hidden = false;
    setShareReady(false);
    const strip = composeStrip(1800, true);
    sharePreparing = Promise.all(['story', 'square'].map(async (format) => {
      const canvas = composeShareCanvas(format, strip);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      return blob ? new File([blob], stripFilename(SHARE_FORMATS[format].suffix), { type: 'image/png' }) : null;
    })).then((files) => {
      shareFiles = { story: files[0], square: files[1] };
      const ready = Boolean(shareFiles.story && shareFiles.square);
      if (!ready) hideShare();
      else setShareReady(true);
    }).catch(() => {
      shareFiles = null;
      hideShare();
    });
    return sharePreparing;
  }

  async function shareSize(format) {
    const file = shareFiles && shareFiles[format];
    if (!file) {
      toast('The share file is not ready. Use the download buttons.');
      return;
    }
    try {
      await navigator.share({
        files: [file],
        title: 'K-BOOTH photo strip',
        text: 'Our K-BOOTH photo strip',
      });
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      toast('Sharing did not open. Use the download buttons.');
    }
  }

  function printStrip() {
    const canvas = composeStrip(1600, true);
    const url = canvas.toDataURL('image/png');
    el.printArea.innerHTML = '';
    const img = new Image();
    img.src = url;
    img.alt = 'K-BOOTH photo strip';
    el.printArea.appendChild(img);
    img.onload = () => window.print();
    img.onerror = () => toast('The print image could not be made.');
  }

  /* ---------------- escape ---------------- */
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  /* ================= LDR STUDIO ================= */
  const LDR_KEY = 'k-booth-ldr-v1';
  const ASSET_V = '20261225a';

  // The template file is big and is not needed for the first paint. Load it
  // after the landing screen is up, or as soon as a template is needed.
  let ldrPromise = null;
  function loadLdr() {
    if (window.KBOOTH_LDR) return Promise.resolve(window.KBOOTH_LDR);
    if (!ldrPromise) {
      ldrPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `ldr-templates.js?v=${ASSET_V}`;
        script.async = true;
        script.onload = () => (window.KBOOTH_LDR ? resolve(window.KBOOTH_LDR) : reject(new Error('Templates missing')));
        script.onerror = () => { ldrPromise = null; script.remove(); reject(new Error('Templates failed to load')); };
        document.head.appendChild(script);
      });
    }
    return ldrPromise;
  }
  window.KBOOTH_LOAD_LDR = loadLdr;
  function withTemplates(fn) {
    loadLdr().then(fn).catch(() => toast('Templates could not load. Check your connection and try again.'));
  }

  // Thin facade so the rest of this file can use LDR.* before the file arrives.
  const LDR = {
    get TEMPLATES() { return window.KBOOTH_LDR ? window.KBOOTH_LDR.TEMPLATES : []; },
    get CATEGORIES() { return window.KBOOTH_LDR ? window.KBOOTH_LDR.CATEGORIES : ['All']; },
    byId(id) { return window.KBOOTH_LDR ? window.KBOOTH_LDR.byId(id) : { id, name: '', category: '', designW: 800, shots: { A: 1, B: 1 } }; },
    render(id, width, data) { return window.KBOOTH_LDR.render(id, width, data); },
  };

  function loadLdrPrefs() {
    const base = {
      template: 'pink-romance', category: 'All',
      names: { A: 'Mina', B: 'Jun' }, date: '2024-02-14',
      caption: 'same heart, different timezone',
      locations: { A: 'Seoul', B: 'Toronto' }, bg: null, decor: true,
    };
    try {
      const saved = JSON.parse(localStorage.getItem(LDR_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return base;
      return {
        ...base,
        template: LDR.byId(saved.template) ? saved.template : base.template,
        names: { A: saved.names?.A ?? base.names.A, B: saved.names?.B ?? base.names.B },
        date: saved.date || base.date,
        caption: saved.caption ?? base.caption,
        locations: { A: saved.locations?.A ?? base.locations.A, B: saved.locations?.B ?? base.locations.B },
        bg: saved.bg || null,
        decor: saved.decor !== false,
      };
    } catch { return base; }
  }

  const ldr = {
    ...loadLdrPrefs(),
    photos: { A: [], B: [] },
    adjust: {},
    selectedPhoto: null,
    galleryMode: 'start',
    galleryBuilt: false,
    filter: 'All',
    previewing: null,
    capture: null,
    lastPreview: 0,
    camera: {
      A: { tried: false, ready: false, error: '', label: '' },
      B: { tried: false, ready: false, error: '', label: '' },
    },
  };

  function saveLdrPrefs() {
    try {
      localStorage.setItem(LDR_KEY, JSON.stringify({
        template: ldr.template, names: ldr.names, date: ldr.date, caption: ldr.caption,
        locations: ldr.locations, bg: ldr.bg, decor: ldr.decor,
      }));
    } catch { /* storage is optional */ }
  }

  function ldrTemplate() { return LDR.byId(ldr.template); }
  function ldrNeeds(who) {
    const tpl = ldrTemplate();
    return (tpl.shots && tpl.shots[who]) || 1;
  }
  function ldrReady(who) { return ldr.photos[who].length >= ldrNeeds(who); }
  function ldrAllReady() { return ldrReady('A') && ldrReady('B'); }

  function ldrDateText() {
    const raw = ldr.date || '';
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (!m) return 'OUR DAY';
    return `${m[1]}.${m[2]}.${m[3]}`;
  }

  function ldrData() {
    return {
      names: ldr.names,
      dateText: ldrDateText(),
      caption: ldr.caption,
      locations: ldr.locations,
      bg: ldr.bg,
      decor: ldr.decor,
      photos: ldr.photos,
      adjust: ldr.adjust,
    };
  }

  function paintCanvas(target, source) {
    if (!target) return;
    target.width = source.width;
    target.height = source.height;
    target.getContext('2d').drawImage(source, 0, 0);
  }

  function resetLdrPhotos() {
    ldr.photos = { A: [], B: [] };
    ldr.adjust = {};
    ldr.selectedPhoto = null;
    ldr.camera = {
      A: { tried: false, ready: false, error: '', label: '' },
      B: { tried: false, ready: false, error: '', label: '' },
    };
  }

  /* ---- gallery ---- */
  const FAV_KEY = 'k-booth-tpl-favs-v1';

  function loadFavs() {
    try {
      const list = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
    } catch { return []; }
  }

  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(ldr.favs)); } catch { /* private mode */ }
  }

  function toggleFav(id) {
    if (!Array.isArray(ldr.favs)) ldr.favs = loadFavs();
    const at = ldr.favs.indexOf(id);
    if (at >= 0) ldr.favs.splice(at, 1);
    else ldr.favs.push(id);
    saveFavs();
    $$('#templateGrid [data-fav]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(ldr.favs.includes(btn.dataset.fav)));
    });
    if (ldr.favOnly) filterGallery(ldr.filter);
    toast(at >= 0 ? 'Removed from favourites.' : 'Saved to favourites.');
  }

  function setTemplateCountLabels() {
    const n = LDR.TEMPLATES.length;
    if (el.ldrBadge) el.ldrBadge.textContent = `LDR studio · ${n} templates`;
    if (el.templateEyebrow) el.templateEyebrow.textContent = `LDR studio · ${n} templates`;
  }

  function ensureGallery() {
    if (ldr.galleryBuilt) { updateGallerySelection(); return; }
    ldr.galleryBuilt = true;
    ldr.favs = loadFavs();
    ldr.query = ldr.query || '';
    ldr.favOnly = !!ldr.favOnly;
    setTemplateCountLabels();
    if (el.templateSearch) el.templateSearch.value = ldr.query;
    if (el.favFilter) el.favFilter.setAttribute('aria-pressed', String(ldr.favOnly));

    el.templateFilters.innerHTML = '';
    LDR.CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-pill';
      btn.dataset.cat = cat;
      btn.textContent = cat === 'All' ? `All ${LDR.TEMPLATES.length}` : cat;
      btn.setAttribute('aria-pressed', String(cat === ldr.filter));
      el.templateFilters.appendChild(btn);
    });

    el.templateGrid.innerHTML = '';
    LDR.TEMPLATES.forEach((tpl) => {
      const card = document.createElement('article');
      card.className = 'template-card';
      card.dataset.id = tpl.id;
      card.dataset.category = tpl.category;
      card.innerHTML = `
        <button type="button" class="tpl-fav" data-fav="${tpl.id}" aria-pressed="${ldr.favs.includes(tpl.id)}" aria-label="Save ${escapeHtml(tpl.name)} to favourites">♥</button>
        <button type="button" class="tpl-preview-btn" data-preview="${tpl.id}" aria-label="Preview ${escapeHtml(tpl.name)}">
          <span class="tpl-preview"><span class="tpl-selected-badge">Selected</span></span>
        </button>
        <div class="tpl-card-body">
          <span class="tpl-cat">${escapeHtml(tpl.category)}</span>
          <h3>${escapeHtml(tpl.name)}</h3>
          <p>${escapeHtml(tpl.desc)}</p>
          <div class="tpl-card-actions">
            <button type="button" class="ghost" data-preview="${tpl.id}">Preview</button>
            <button type="button" class="secondary" data-select="${tpl.id}">Select</button>
          </div>
        </div>`;
      const holder = card.querySelector('.tpl-preview');
      const thumb = LDR.render(tpl.id, 260, ldrData());
      thumb.className = 'tpl-thumb';
      holder.appendChild(thumb);
      el.templateGrid.appendChild(card);
    });

    filterGallery(ldr.filter);
    updateGallerySelection();
  }

  function filterGallery(cat) {
    ldr.filter = cat;
    const query = (ldr.query || '').trim().toLowerCase();
    let shown = 0;
    $$('#templateFilters .filter-pill').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
    $$('#templateGrid .template-card').forEach((card) => {
      const tpl = LDR.byId(card.dataset.id);
      const haystack = `${tpl.name} ${tpl.category} ${tpl.desc || ''}`.toLowerCase();
      const okCat = cat === 'All' || card.dataset.category === cat;
      const okQuery = !query || haystack.includes(query);
      const okFav = !ldr.favOnly || (ldr.favs || []).includes(card.dataset.id);
      const show = okCat && okQuery && okFav;
      card.hidden = !show;
      if (show) shown += 1;
    });
    if (!shown) {
      el.galleryCount.textContent = query || ldr.favOnly
        ? 'No templates match. Try another word, or clear the favourites filter.'
        : 'No templates in this category.';
      return;
    }
    const parts = [`${shown} of ${LDR.TEMPLATES.length} templates`];
    if (ldr.favOnly) parts.push('favourites');
    if (query) parts.push(`“${query}”`);
    if (cat !== 'All') parts.push(cat.toLowerCase());
    el.galleryCount.textContent = parts.join(' · ');
  }

  function updateGallerySelection() {
    $$('#templateGrid .template-card').forEach((card) => {
      const on = card.dataset.id === ldr.template;
      card.classList.toggle('is-selected', on);
      const btn = card.querySelector('[data-select]');
      if (btn) btn.textContent = on ? 'Selected' : 'Select';
    });
    if (el.selectedTemplateName) el.selectedTemplateName.textContent = ldrTemplate().name;
    if (el.continueTemplate) {
      el.continueTemplate.textContent = ldr.galleryMode === 'change' ? 'Use this template →' : 'Add partner photos →';
    }
  }

  function selectTemplate(id) {
    const tpl = LDR.byId(id);
    ldr.template = tpl.id;
    ldr.selectedPhoto = null;
    saveLdrPrefs();
    updateGallerySelection();
    if (el.ldrTemplateName) el.ldrTemplateName.textContent = tpl.name;
    if (el.ldrTemplateMeta) {
      el.ldrTemplateMeta.textContent = `${tpl.shots.A} photo${tpl.shots.A > 1 ? 's' : ''} from each partner`;
    }
    if (el.ldrBgField) el.ldrBgField.hidden = !tpl.customBg;
    if (el.ldrCanvas) scheduleLdrPreview();
    return tpl;
  }

  function openLdr(reset) {
    if (reset) resetLdrPhotos();
    ldr.galleryMode = 'start';
    ensureGallery();
    setScreen('templates');
  }

  function openGalleryFrom(screen) {
    ldr.galleryMode = screen;
    ensureGallery();
    updateGallerySelection();
    setScreen('templates');
  }

  function openTemplatePreview(id) {
    const tpl = LDR.byId(id);
    ldr.previewing = id;
    const canvas = LDR.render(id, 640, ldrData());
    el.modalPreview.innerHTML = '';
    el.modalPreview.appendChild(canvas);
    el.modalCategory.textContent = tpl.category;
    el.modalName.textContent = tpl.name;
    el.modalDesc.textContent = tpl.desc;
    el.modalMeta.textContent = `${tpl.shots.A} photo${tpl.shots.A > 1 ? 's' : ''} per partner · ${tpl.customBg ? 'background colours' : 'fixed palette'} · high-res PNG`;
    el.templateModal.hidden = false;
    document.body.style.overflow = 'hidden';
    el.closeTemplateModal.focus({ preventScroll: true });
  }

  function closeTemplatePreview() {
    el.templateModal.hidden = true;
    document.body.style.overflow = '';
    ldr.previewing = null;
  }

  /* ---- partner photos ---- */
  function slotCanvas(photo, who) {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 375;
    const ctx = canvas.getContext('2d');
    if (photo && photo.img) {
      drawCover(ctx, photo.img, 0, 0, 300, 375);
    } else {
      const g = ctx.createLinearGradient(0, 0, 300, 375);
      g.addColorStop(0, who === 'A' ? '#fbe3e8' : '#dce9f7');
      g.addColorStop(1, who === 'A' ? '#ecdcef' : '#e7def4');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 300, 375);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(150, 170, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(90,60,75,0.55)';
      ctx.font = '500 18px Jost, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PHOTO', 150, 176);
    }
    return canvas;
  }

  function renderLdrPartners() {
    const tpl = ldrTemplate();
    if (el.ldrTemplateName) el.ldrTemplateName.textContent = tpl.name;
    if (el.ldrTemplateMeta) el.ldrTemplateMeta.textContent = `${tpl.shots.A} photo${tpl.shots.A > 1 ? 's' : ''} from each partner`;
    paintCanvas(el.ldrThumb, LDR.render(tpl.id, 120, ldrData()));

    ['A', 'B'].forEach((who) => {
      const wrap = who === 'A' ? el.partnerSlotsA : el.partnerSlotsB;
      const status = who === 'A' ? el.partnerAStatus : el.partnerBStatus;
      const need = ldrNeeds(who);
      const photos = ldr.photos[who];
      wrap.innerHTML = '';
      for (let i = 0; i < need; i += 1) {
        const slot = document.createElement('div');
        slot.className = 'partner-slot';
        const canvas = slotCanvas(photos[i], who);
        slot.appendChild(canvas);
        if (!photos[i]) {
          const empty = document.createElement('span');
          empty.className = 'slot-empty';
          empty.textContent = `Photo ${i + 1}`;
          slot.appendChild(empty);
        } else {
          const rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'slot-remove';
          rm.textContent = '✕';
          rm.setAttribute('aria-label', `Remove partner ${who} photo ${i + 1}`);
          rm.addEventListener('click', () => {
            const removed = ldr.photos[who].splice(i, 1)[0];
            if (removed) delete ldr.adjust[removed.id];
            ldr.selectedPhoto = null;
            renderLdrPartners();
          });
          slot.appendChild(rm);
        }
        wrap.appendChild(slot);
      }
      const count = Math.min(photos.length, need);
      status.textContent = `${count} / ${need} photo${need > 1 ? 's' : ''}`;
      status.style.color = count >= need ? 'var(--rose)' : 'var(--muted)';
      const camBtn = document.querySelector(`[data-camera="${who}"]`);
      if (camBtn) camBtn.textContent = count >= need ? `Retake partner ${who} photos` : `Open partner ${who} camera`;
    });

    el.composeLdr.disabled = !ldrAllReady();
    el.composeLdr.textContent = ldrAllReady() ? 'Compose our strip →' : 'Add both sides to continue';
    renderLdrDevices();
  }

  function openLdrCapture(who) {
    const tpl = ldrTemplate();
    ldr.capture = { who };
    state.cameraOrigin = 'ldr';
    el.cameraTitle.textContent = `Partner ${who} · photo 1 of ${tpl.shots[who]}`;
    el.cameraHint.textContent = 'A soft countdown, then the shutter. The photo goes into your partner side.';
    setScreen('camera');
    openCamera().then(() => {
      const info = ldr.camera[who];
      info.tried = true;
      info.ready = state.cameraReady;
      info.error = state.cameraError || '';
      info.label = state.cameraInfo && state.cameraInfo.label ? state.cameraInfo.label : '';
      renderLdrPartners();
    });
  }

  function partnerDeviceItems(who) {
    const env = state.device || (state.device = detectDevice());
    const cam = ldr.camera[who];
    const need = ldrNeeds(who);
    const have = Math.min(ldr.photos[who].length, need);
    const granted = state.cameraReady || state.permission === 'granted';
    const items = [
      { label: 'Device', value: deviceLabel(env), tone: 'ok' },
      {
        label: 'Camera permission',
        value: permissionText(),
        tone: granted ? 'ok' : state.permission === 'denied' ? 'bad' : 'warn',
      },
    ];
    if (cam.ready) {
      const nice = cameraName({ label: cam.label, deviceId: '' });
      items.push({ label: 'Camera ready', value: nice === 'Camera' ? facingText() : nice.slice(0, 32), tone: 'ok' });
    } else if (cam.tried && cam.error) {
      items.push({ label: 'Camera unavailable', value: 'Use a photo file', tone: 'bad' });
    } else {
      items.push({ label: 'Camera ready', value: 'Not checked yet', tone: 'warn' });
    }
    items.push(have >= need
      ? { label: 'Partner photos', value: 'Ready', tone: 'ok' }
      : { label: 'Waiting for partner', value: `${have} / ${need} photos`, tone: 'warn' });
    // This static build has no session server, so no live partner link exists.
    items.push({ label: 'Live partner link', value: 'Not available in this build', tone: 'warn' });
    return items;
  }

  function renderPartnerDevice(who) {
    const node = who === 'A' ? el.partnerDeviceA : el.partnerDeviceB;
    if (!node) return;
    node.innerHTML = statusListHtml(partnerDeviceItems(who));
  }

  function renderLdrDevices() {
    if (!el.partnerDeviceA || !el.partnerDeviceB) return;
    renderPartnerDevice('A');
    renderPartnerDevice('B');
  }

  async function runLdrCapture() {
    const who = ldr.capture.who;
    const need = ldrNeeds(who);
    const start = ldr.photos[who].length >= need ? 0 : ldr.photos[who].length;
    state.capturing = true;
    state.cancelCapture = false;
    setShutterBusy(true);
    el.shotProgress.hidden = false;

    try {
      for (let i = start; i < need; i += 1) {
        if (state.cancelCapture) break;
        el.shotProgress.hidden = false;
        el.shotProgress.textContent = `Partner ${who} · photo ${i + 1} of ${need}`;
        el.cameraTitle.textContent = `Partner ${who} · photo ${i + 1} of ${need}`;
        await countdown(state.countdown);
        if (state.cancelCapture) break;
        const photo = await capturePhoto();
        flash();
        ldr.photos[who][i] = photo;
        await sleep(650);
      }
    } catch (err) {
      toast(err.message || 'The photo could not be taken.');
    }

    const cancelled = state.cancelCapture;
    state.capturing = false;
    state.cancelCapture = false;
    ldr.capture = null;
    setShutterBusy(false);
    el.shotProgress.hidden = true;
    stopCamera();

    if (cancelled && ldr.photos[who].length === 0) {
      setScreen('ldr');
      renderLdrPartners();
      return;
    }
    renderLdrPartners();
    setScreen('ldr');
  }

  async function fileToPhoto(file) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('That file could not be read.'));
      reader.readAsDataURL(file);
    });
    let photo = await loadPhoto(dataUrl);
    const img = photo.img;
    const maxSide = 1600;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (w > maxSide || h > maxSide) {
      const scale = maxSide / Math.max(w, h);
      const c = document.createElement('canvas');
      c.width = Math.round(w * scale);
      c.height = Math.round(h * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      photo = await loadPhoto(c.toDataURL('image/jpeg', 0.92));
    }
    return photo;
  }

  // A photo file replaces the camera in the solo booth too: blocked camera,
  // no webcam, or a better picture from the phone.
  async function addSoloFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => (f.type || '').startsWith('image/'));
    if (!files.length) {
      toast('Choose an image file (JPG or PNG).');
      return;
    }
    if (ldr.capture) {
      const who = ldr.capture.who;
      const need = ldrNeeds(who);
      let got = 0;
      for (const file of files) {
        if (ldr.photos[who].length >= need) break;
        try {
          ldr.photos[who].push(await fileToPhoto(file));
          got += 1;
        } catch (err) {
          toast(err.message || 'That image could not be added.');
        }
      }
      if (!got) return;
      stopCamera();
      ldr.capture = null;
      renderLdrPartners();
      setScreen('ldr');
      return;
    }
    const retake = state.retakeIndex;
    const need = retake === null ? Math.max(1, state.shots - state.photos.length) : 1;
    let added = 0;
    for (const file of files) {
      if (added >= need) break;
      try {
        const photo = await fileToPhoto(file);
        if (retake !== null) state.photos[retake] = photo;
        else state.photos.push(photo);
        added += 1;
      } catch (err) {
        toast(err.message || 'That image could not be added.');
      }
    }
    if (!added) return;
    stopCamera();
    state.retakeIndex = null;
    state.capturedAt = new Date();
    renderPreview();
    setScreen('preview');
  }

  async function addPartnerFiles(who, fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) {
      toast('Choose an image file (JPG or PNG).');
      return;
    }
    const need = ldrNeeds(who);
    let added = 0;
    for (const file of files) {
      if (ldr.photos[who].length >= need) break;
      try {
        const photo = await fileToPhoto(file);
        ldr.photos[who].push(photo);
        added += 1;
      } catch (err) {
        toast(err.message || 'That image could not be added.');
      }
    }
    renderLdrPartners();
    if (added) toast(`${added} photo${added > 1 ? 's' : ''} added for partner ${who}.`);
    else if (ldr.photos[who].length >= need) toast(`Partner ${who} already has all photos. Remove one first to replace it.`);
  }

  /* ---- edit ---- */
  function scheduleLdrPreview() {
    const now = Date.now();
    clearTimeout(ldr.previewTimer);
    ldr.previewTimer = setTimeout(paintLdrPreview, 70);
    ldr.lastPreview = now;
  }

  function paintLdrPreview() {
    if (!el.ldrCanvas) return;
    const width = 780;
    paintCanvas(el.ldrCanvas, LDR.render(ldr.template, width, ldrData()));
  }

  function syncLdrFields() {
    el.ldrNameA.value = ldr.names.A;
    el.ldrNameB.value = ldr.names.B;
    el.ldrDate.value = ldr.date;
    el.ldrCaption.value = ldr.caption;
    el.ldrCityA.value = ldr.locations.A;
    el.ldrCityB.value = ldr.locations.B;
    el.ldrDecor.checked = ldr.decor;
  }

  function buildLdrBgSwatches() {
    const tpl = ldrTemplate();
    el.ldrBgField.hidden = !tpl.customBg;
    el.ldrBgSwatches.innerHTML = '';
    if (!tpl.customBg) return;
    const def = document.createElement('button');
    def.type = 'button';
    def.className = 'swatch default';
    def.setAttribute('aria-label', 'Default background');
    def.setAttribute('aria-pressed', String(!ldr.bg));
    def.addEventListener('click', () => {
      ldr.bg = null;
      saveLdrPrefs();
      buildLdrBgSwatches();
      paintLdrPreview();
    });
    el.ldrBgSwatches.appendChild(def);
    (tpl.palette || []).forEach((color) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'swatch';
      sw.style.background = color;
      sw.setAttribute('aria-label', 'Background ' + color);
      sw.setAttribute('aria-pressed', String(ldr.bg === color));
      sw.addEventListener('click', () => {
        ldr.bg = color;
        saveLdrPrefs();
        buildLdrBgSwatches();
        paintLdrPreview();
      });
      el.ldrBgSwatches.appendChild(sw);
    });
  }

  function ldrSlotList() {
    const tpl = ldrTemplate();
    const list = [];
    ['A', 'B'].forEach((who) => {
      for (let i = 0; i < tpl.shots[who]; i += 1) list.push({ who, index: i, key: `${who}${i}` });
    });
    return list;
  }

  function renderLdrChips() {
    el.ldrPhotoChips.innerHTML = '';
    const slots = ldrSlotList();
    if (!ldr.selectedPhoto || !slots.some((s) => s.key === ldr.selectedPhoto)) ldr.selectedPhoto = slots[0]?.key || null;
    slots.forEach((slot) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'photo-chip';
      btn.dataset.slot = slot.key;
      btn.textContent = `${slot.who} · photo ${slot.index + 1}`;
      btn.setAttribute('aria-pressed', String(ldr.selectedPhoto === slot.key));
      btn.addEventListener('click', () => {
        ldr.selectedPhoto = slot.key;
        renderLdrChips();
        syncCropControls();
      });
      el.ldrPhotoChips.appendChild(btn);
    });
    syncCropControls();
  }

  function selectedLdrPhoto() {
    if (!ldr.selectedPhoto) return null;
    const who = ldr.selectedPhoto[0];
    const idx = Number(ldr.selectedPhoto.slice(1));
    return ldr.photos[who][idx] || null;
  }

  function syncCropControls() {
    const photo = selectedLdrPhoto();
    const disabled = !photo;
    [el.ldrZoom, el.ldrPosX, el.ldrPosY, el.ldrResetCrop].forEach((input) => { if (input) input.disabled = disabled; });
    const adj = photo ? (ldr.adjust[photo.id] || {}) : {};
    el.ldrZoom.value = String(Math.round((adj.zoom || 1) * 100));
    el.ldrPosX.value = String(Math.round((adj.x || 0) * 100));
    el.ldrPosY.value = String(Math.round((adj.y || 0) * 100));
  }

  function applyCropFromControls() {
    const photo = selectedLdrPhoto();
    if (!photo) return;
    ldr.adjust[photo.id] = {
      zoom: Number(el.ldrZoom.value) / 100,
      x: Number(el.ldrPosX.value) / 100,
      y: Number(el.ldrPosY.value) / 100,
    };
    scheduleLdrPreview();
  }

  // Keep the one-device LDR strip in "Our memories" like the shared booth.
  function saveLdrMemory() {
    if (!window.KBOOTH_MEMORIES || !ldrAllReady()) return;
    try {
      const tpl = ldrTemplate();
      const width = tpl.designW >= 800 ? 1800 : 1500;
      const canvas = LDR.render(tpl.id, width, ldrData());
      const names = [ldr.names.A, ldr.names.B].map((n) => (n || '').trim()).filter(Boolean);
      window.KBOOTH_MEMORIES.add({
        key: `ldr-studio-${window.KBOOTH_MEMORIES.signature(canvas)}`,
        title: names.join(' & ') || 'Our strip',
        kind: 'shared',
        canvas,
      });
    } catch { /* memories are optional */ }
  }

  function enterLdrEdit() {
    if (!ldrAllReady()) {
      toast('Add photos for both partners first.');
      setScreen('ldr');
      renderLdrPartners();
      return;
    }
    syncLdrFields();
    buildLdrBgSwatches();
    renderLdrChips();
    const decorRow = el.ldrDecor.closest('.check-row');
    if (decorRow) decorRow.hidden = ldrTemplate().decor === false;
    setScreen('ldr-edit');
    paintLdrPreview();
    saveLdrMemory();
  }

  async function ldrShare() {
    saveLdrMemory();
    const tpl = ldrTemplate();
    const width = tpl.designW >= 800 ? 1800 : 1500;
    const canvas = LDR.render(tpl.id, width, ldrData());
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      toast('The image could not be made. Try again.');
      return;
    }
    const filename = `k-booth-ldr-${tpl.id}-${ldrDateText().replace(/\./g, '-')}.png`;
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Our K-BOOTH strip', text: 'Our long-distance photobooth strip ♡' });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    downloadCanvas(canvas, filename);
  }

  function printLdr() {
    saveLdrMemory();
    const tpl = ldrTemplate();
    const width = tpl.designW >= 800 ? 1800 : 1500;
    const canvas = LDR.render(tpl.id, width, ldrData());
    const url = canvas.toDataURL('image/png');
    el.printArea.innerHTML = '';
    const img = new Image();
    img.src = url;
    img.alt = 'K-BOOTH LDR strip';
    el.printArea.appendChild(img);
    img.onload = () => window.print();
    img.onerror = () => toast('The print image could not be made.');
  }

  function renderLdrTeaser() {
    if (!el.ldrTeaser) return;
    paintCanvas(el.ldrTeaser, LDR.render('miles-apart', 320, ldrData()));
  }

  function bindLdrEvents() {
    el.openLdr.addEventListener('click', sharedCreate);

    el.templateFilters.addEventListener('click', (event) => {
      const btn = event.target.closest('.filter-pill');
      if (btn) filterGallery(btn.dataset.cat);
    });

    if (el.templateSearch) {
      el.templateSearch.addEventListener('input', () => {
        ldr.query = el.templateSearch.value;
        filterGallery(ldr.filter);
      });
    }

    if (el.favFilter) {
      el.favFilter.addEventListener('click', () => {
        ldr.favOnly = !ldr.favOnly;
        el.favFilter.setAttribute('aria-pressed', String(ldr.favOnly));
        filterGallery(ldr.filter);
      });
    }

    el.templateGrid.addEventListener('click', (event) => {
      const fav = event.target.closest('[data-fav]');
      if (fav) { toggleFav(fav.dataset.fav); return; }
      const preview = event.target.closest('[data-preview]');
      if (preview) { openTemplatePreview(preview.dataset.preview); return; }
      const select = event.target.closest('[data-select]');
      if (select) {
        const tpl = selectTemplate(select.dataset.select);
        toast(`${tpl.name} selected.`);
      }
    });

    el.continueTemplate.addEventListener('click', () => {
      if (ldr.galleryMode === 'change' && ldrAllReady()) {
        enterLdrEdit();
      } else {
        renderLdrPartners();
        setScreen('ldr');
      }
    });

    el.backFromTemplates.addEventListener('click', () => {
      if (ldr.galleryMode === 'change') { enterLdrEdit(); return; }
      if (ldr.galleryMode === 'photos') { setScreen('ldr'); renderLdrPartners(); return; }
      setScreen('welcome');
    });

    el.closeTemplateModal.addEventListener('click', closeTemplatePreview);
    el.modalCancel.addEventListener('click', closeTemplatePreview);
    el.templateModal.addEventListener('click', (event) => {
      if (event.target.closest('[data-close-modal]')) closeTemplatePreview();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !el.templateModal.hidden) closeTemplatePreview();
    });
    el.modalSelect.addEventListener('click', () => {
      const tpl = selectTemplate(ldr.previewing || ldr.template);
      closeTemplatePreview();
      toast(`${tpl.name} selected.`);
    });

    document.querySelectorAll('[data-camera]').forEach((btn) => {
      btn.addEventListener('click', () => openCameraTest('ldr', btn.dataset.camera));
    });
    document.querySelectorAll('[data-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const who = btn.dataset.clear;
        ldr.photos[who] = [];
        ldr.selectedPhoto = null;
        renderLdrPartners();
        toast(`Partner ${who} photos cleared.`);
      });
    });

    document.querySelectorAll('[data-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const who = btn.dataset.save;
        const photos = ldr.photos[who];
        if (!photos.length) {
          toast(`Partner ${who} has no photos yet.`);
          return;
        }
        photos.forEach((photo, i) => {
          const ext = photo.src.startsWith('data:image/png') ? 'png' : 'jpg';
          const link = document.createElement('a');
          link.href = photo.src;
          link.download = `k-booth-partner-${who}-${i + 1}.${ext}`;
          document.body.appendChild(link);
          link.click();
          link.remove();
        });
        toast(`Saving ${photos.length} partner ${who} photo${photos.length > 1 ? 's' : ''}.`);
      });
    });

    el.partnerFileA.addEventListener('change', (event) => { addPartnerFiles('A', event.target.files); event.target.value = ''; });
    el.partnerFileB.addEventListener('change', (event) => { addPartnerFiles('B', event.target.files); event.target.value = ''; });

    el.changeTemplate.addEventListener('click', () => openGalleryFrom('photos'));
    el.changeTemplateEdit.addEventListener('click', () => openGalleryFrom('change'));
    el.backToGallery.addEventListener('click', () => openGalleryFrom('photos'));
    el.backToLdrPhotos.addEventListener('click', () => { setScreen('ldr'); renderLdrPartners(); });
    el.composeLdr.addEventListener('click', () => {
      if (!ldrAllReady()) {
        toast('Add photos for both partners first.');
        return;
      }
      enterLdrEdit();
    });

    const bindField = (input, apply) => {
      input.addEventListener('input', () => {
        apply(input.value);
        saveLdrPrefs();
        scheduleLdrPreview();
      });
    };
    bindField(el.ldrNameA, (v) => { ldr.names.A = v; });
    bindField(el.ldrNameB, (v) => { ldr.names.B = v; });
    bindField(el.ldrDate, (v) => { ldr.date = v; });
    bindField(el.ldrCaption, (v) => { ldr.caption = v; });
    bindField(el.ldrCityA, (v) => { ldr.locations.A = v; });
    bindField(el.ldrCityB, (v) => { ldr.locations.B = v; });

    el.ldrDecor.addEventListener('change', () => {
      ldr.decor = el.ldrDecor.checked;
      saveLdrPrefs();
      paintLdrPreview();
    });

    [el.ldrZoom, el.ldrPosX, el.ldrPosY].forEach((input) => input.addEventListener('input', applyCropFromControls));
    el.ldrResetCrop.addEventListener('click', () => {
      const photo = selectedLdrPhoto();
      if (!photo) return;
      delete ldr.adjust[photo.id];
      syncCropControls();
      paintLdrPreview();
    });

    el.downloadLdr.addEventListener('click', () => {
      saveLdrMemory();
      const tpl = ldrTemplate();
      const width = tpl.designW >= 800 ? 1800 : 1500;
      const canvas = LDR.render(tpl.id, width, ldrData());
      downloadCanvas(canvas, `k-booth-ldr-${tpl.id}-${ldrDateText().replace(/\./g, '-')}.png`);
    });
    el.shareLdr.addEventListener('click', ldrShare);
    el.printLdr.addEventListener('click', printLdr);
    el.newLdrSession.addEventListener('click', () => {
      if ((ldr.photos.A.length || ldr.photos.B.length) && !window.confirm('Start a new LDR strip? The current photos are cleared.')) return;
      resetLdrPhotos();
      ldr.galleryMode = 'start';
      ensureGallery();
      updateGallerySelection();
      setScreen('templates');
    });
  }

  /* ---------------- session ---------------- */
  function resetSession() {
    stopCamera();
    state.photos = [];
    state.decorations = [];
    state.selectedSticker = null;
    state.retakeIndex = null;
    state.capturedAt = new Date();
    filterCache.clear();
    if (el.photoGrid) el.photoGrid.innerHTML = '';
    if (el.photoDownloads) el.photoDownloads.innerHTML = '';
    if (el.stickerLayer) el.stickerLayer.innerHTML = '';
    if (el.stickerTools) el.stickerTools.hidden = true;
  }

  function startNewSession() {
    resetSession();
    setScreen('welcome');
  }

  function openSetup() {
    resetSession();
    syncSetupUI();
    setScreen('setup');
  }

  async function startInitialCamera() {
    resetSession();
    state.cameraOrigin = 'setup';
    el.cameraTitle.textContent = 'Smile for the camera';
    setScreen('camera');
    await openCamera();
  }

  /* ---------------- events ---------------- */
  function bindEvents() {
    el.welcomeStart.addEventListener('click', openSetup);
    el.brandHome.addEventListener('click', (event) => {
      event.preventDefault();
      if (state.photos.length && !window.confirm('Start over and clear this session?')) return;
      startNewSession();
    });
    el.backFromSetup.addEventListener('click', () => setScreen('welcome'));
    el.toCamera.addEventListener('click', () => openCameraTest('setup'));
    el.testSwitch.addEventListener('click', switchCamera);
    el.testMirror.addEventListener('click', () => {
      state.mirror = !state.mirror;
      applyMirror();
    });
    el.testRetry.addEventListener('click', () => openCamera());
    el.testContinue.addEventListener('click', continueFromTest);
    el.testLeave.addEventListener('click', leaveCameraTest);
    el.cameraSelect.addEventListener('change', () => selectCamera(el.cameraSelect.value));
    el.testCameraSelect.addEventListener('change', () => selectCamera(el.testCameraSelect.value));

    el.layoutGrid.addEventListener('click', (event) => {
      const card = event.target.closest('.layout-card');
      if (card) selectLayout(card.dataset.layout);
    });
    el.shotsSeg.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-shots]');
      if (btn) selectShots(Number(btn.dataset.shots));
    });
    el.countdownSeg.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-countdown]');
      if (!btn) return;
      state.countdown = Number(btn.dataset.countdown);
      syncSetupUI();
      savePrefs();
    });

    el.shutterBtn.addEventListener('click', startCapture);
    el.switchCam.addEventListener('click', switchCamera);
    el.mirrorBtn.addEventListener('click', () => {
      state.mirror = !state.mirror;
      applyMirror();
    });
    el.stopCapture.addEventListener('click', () => { state.cancelCapture = true; toast('Capture stopped.'); });
    el.cancelCamera.addEventListener('click', () => {
      state.cancelCapture = true;
      stopCamera();
      if (ldr.capture) {
        ldr.capture = null;
        renderLdrPartners();
        setScreen('ldr');
        return;
      }
      setScreen(state.cameraOrigin === 'preview' ? 'preview' : 'setup');
    });
    if (el.soloPhotoFile) {
      el.soloPhotoFile.addEventListener('change', (event) => {
        const files = Array.from(event.target.files || []);
        event.target.value = '';
        addSoloFiles(files);
      });
    }
    el.retryCamera.addEventListener('click', () => {
      el.cameraError.hidden = true;
      openCamera();
    });

    el.retakeAll.addEventListener('click', startInitialCamera);
    el.backToSetup.addEventListener('click', () => {
      if (state.photos.length && !window.confirm('Go back to setup? This clears the photos.')) return;
      openSetup();
    });
    el.toDecorate.addEventListener('click', () => {
      if (!state.photos.length) {
        toast('Take at least one photo first.');
        return;
      }
      setScreen('decorate');
      renderDecorate();
    });

    el.backToPhotos.addEventListener('click', () => setScreen('preview'));

    buildSwatches(el.bgSwatches, BG_COLORS, 'bg');
    buildSwatches(el.borderSwatches, BORDER_COLORS, 'border');

    el.borderWidth.addEventListener('input', () => {
      state.borderWidth = Number(el.borderWidth.value);
      el.borderWidthOut.textContent = String(state.borderWidth);
      savePrefs();
      renderStripPreview();
    });

    el.captionInput.addEventListener('input', () => {
      state.caption = el.captionInput.value;
      savePrefs();
      renderStripPreview();
    });
    el.brandInput.addEventListener('input', () => {
      state.brand = el.brandInput.value;
      savePrefs();
      renderStripPreview();
    });
    el.dateToggle.addEventListener('change', () => {
      state.showDate = el.dateToggle.checked;
      savePrefs();
      renderStripPreview();
    });

    el.stickerPalette.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-char]');
      if (btn) addSticker(btn.dataset.char);
    });
    el.addTextSticker.addEventListener('click', addTextSticker);
    el.textStickerInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        addTextSticker();
      }
    });

    el.sizeDown.addEventListener('click', () => changeStickerSize(-0.02));
    el.sizeUp.addEventListener('click', () => changeStickerSize(0.02));
    el.rotateSticker.addEventListener('click', rotateSticker);
    el.deleteSticker.addEventListener('click', removeSticker);
    el.deselectSticker.addEventListener('click', deselectSticker);

    el.stripCanvas.addEventListener('pointerdown', (event) => {
      if (!event.target.closest('.sticker')) deselectSticker();
    });
    el.stripStage.addEventListener('click', (event) => {
      if (!event.target.closest('.sticker')) deselectSticker();
    });

    el.toSave.addEventListener('click', () => {
      deselectSticker();
      setScreen('save');
      renderSave();
    });
    el.backToEdit.addEventListener('click', () => {
      setScreen('decorate');
      renderDecorate();
    });
    el.downloadStrip.addEventListener('click', () => {
      const canvas = composeStrip(1200, true);
      downloadCanvas(canvas, stripFilename('strip'));
    });
    el.downloadHiRes.addEventListener('click', () => {
      const canvas = composeStrip(2000, true);
      downloadCanvas(canvas, stripFilename('hi-res'));
    });
    el.printBtn.addEventListener('click', printStrip);
    el.downloadPack.addEventListener('click', downloadPack);
    el.downloadStory.addEventListener('click', () => downloadShare('story'));
    el.downloadPrint.addEventListener('click', () => downloadShare('print'));
    el.downloadSquare.addEventListener('click', () => downloadShare('square'));
    el.shareStory.addEventListener('click', () => shareSize('story'));
    el.shareSquare.addEventListener('click', () => shareSize('square'));

    el.newSession.addEventListener('click', () => {
      if (state.photos.length && !window.confirm('Start a new session? The current photos are cleared.')) return;
      startNewSession();
    });

    el.startOverTop.addEventListener('click', () => {
      const hasLdr = ldr.photos.A.length > 0 || ldr.photos.B.length > 0;
      if ((state.photos.length || hasLdr) && !window.confirm('Start over? The current photos are cleared.')) return;
      resetLdrPhotos();
      startNewSession();
    });

    bindLdrEvents();

    // Device and camera changes are watched on every partner device.
    const onEnvChange = () => {
      state.device = detectDevice();
      if (state.screen === 'camera-test') renderDeviceTest();
      renderLdrDevices();
    };
    window.addEventListener('resize', onEnvChange);
    window.addEventListener('orientationchange', () => setTimeout(onEnvChange, 240));
    if (window.screen && window.screen.orientation && window.screen.orientation.addEventListener) {
      window.screen.orientation.addEventListener('change', onEnvChange);
    }
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', async () => {
        await refreshCameraList();
        if (state.screen === 'camera-test') renderCameraStatus();
        renderLdrDevices();
      });
    }

    window.addEventListener('pagehide', stopCamera);
    window.addEventListener('beforeunload', stopCamera);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state.capturing) {
        state.cancelCapture = true;
      }
      if (!document.hidden) refreshPermission().then(retryBlockedCamera);
    });
    window.addEventListener('focus', () => refreshPermission().then(retryBlockedCamera));

    // Keep the sticker layer pixel-perfect when the strip canvas resizes.
    window.addEventListener('resize', () => {
      if (state.screen === 'decorate') renderStickerLayer();
    });
  }

  function buildStickerPalette() {
    el.stickerPalette.innerHTML = '';
    STICKERS.forEach((char) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.char = char;
      button.textContent = char;
      button.setAttribute('aria-label', 'Add sticker ' + char);
      el.stickerPalette.appendChild(button);
    });
  }

  /* ---------------- landing page ---------------- */
  const LANDING_TEMPLATES = [
    'pink-romance', 'vintage-film', 'lavender-dreams', 'love-scrapbook', 'same-sky',
    'midnight-love', 'soft-beige', 'mint-couple', 'miles-apart', 'player-two',
    'noel-noir',
  ];
  const landing = { built: false, data: null, lastFocus: null };

  const LANDING_LEGAL = {
    privacy: {
      title: 'Privacy Policy',
      body: [
        ['p', 'K-BOOTH takes photos in your browser. The solo studio keeps them on your device.'],
        ['h4', 'A shared booth'],
        ['p', 'When you make or join a shared booth, your photo is sent to our own Supabase project. It waits there until your partner adds their photo. The photo store is private: only the two people who hold the session links can open those photos. We do not publish them and we do not use them for anything else.'],
        ['h4', 'How long we keep it'],
        ['p', 'A shared booth expires 14 days after it is made. One day later the booth and both photos are deleted automatically. A finished strip is deleted the same way. Download your strip before then.'],
        ['h4', 'What stays on your device'],
        ['p', 'The app saves your last choices in local storage: layout, countdown, template, names and camera choice. Clear your browser data to remove them.'],
        ['h4', 'Our memories'],
        ['p', 'Finished strips are also kept in this browser, in the “Our memories” screen, so you can find them after a shared booth ends. They never leave your device. Remove them there, or clear your browser data.'],
        ['h4', 'Camera'],
        ['p', 'The camera opens only after you allow it. You can block it at any time in your browser settings.'],
        ['h4', 'Counting'],
        ['p', 'We keep small counts of steps, such as “a booth was made” or “a strip was downloaded”. They hold no photo, name or address.'],
        ['h4', 'Downloaded files'],
        ['p', 'A downloaded strip is a normal image file. You decide where it goes and who sees it.'],
      ],
    },
    terms: {
      title: 'Terms of Service',
      body: [
        ['p', 'Use K-BOOTH with respect for the people in your photos.'],
        ['h4', 'The service'],
        ['p', 'K-BOOTH is a free browser photo booth. It is offered as it is, with no promise that a camera, a session or a download will always work on every device.'],
        ['h4', 'Your photos'],
        ['p', 'You own the photos and strips you make. Do not take or share a picture of another person without their permission.'],
        ['h4', 'Fair use'],
        ['p', 'Do not use the booth for illegal content, harassment, or images of people who did not agree to be photographed.'],
        ['h4', 'Shared booths'],
        ['p', 'Photos of a shared booth are stored for 14 days and then deleted. Do not use the shared booth for a photo of someone who did not agree to it.'],
        ['h4', 'Changes'],
        ['p', 'Templates and features can change. This page shows the current rules.'],
      ],
    },
  };

  function landingImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function landingArt() {
    if (landing.data) return landing.data;
    let a = null;
    let b = null;
    try {
      [a, b] = await Promise.all([landingImage('assets/partner-a.jpg'), landingImage('assets/partner-b.jpg')]);
    } catch { /* the templates draw their own placeholders */ }
    landing.data = {
      names: { A: 'Mina', B: 'Jun' },
      dateText: '2026.02.14',
      caption: 'same heart, different timezone',
      locations: { A: 'Seoul', B: 'Toronto' },
      decor: true,
      photos: {
        A: a ? [{ id: 'landing-a', img: a }] : [],
        B: b ? [{ id: 'landing-b', img: b }] : [],
      },
      adjust: {},
    };
    return landing.data;
  }

  function buildLandingGallery() {
    if (!el.landingGallery || landing.built || !window.KBOOTH_LDR) return;
    landing.built = true;
    el.landingGallery.innerHTML = LANDING_TEMPLATES.map((id) => {
      const tpl = LDR.byId(id);
      return `<button type="button" class="land-tpl" data-template="${tpl.id}">`
        + `<span class="land-tpl-art" data-canvas="${tpl.id}"></span>`
        + `<span class="land-tpl-meta"><b>${escapeHtml(tpl.name)}</b><small>${escapeHtml(tpl.category)}</small></span>`
        + '</button>';
    }).join('');
  }

  async function paintLandingArt() {
    const data = await landingArt();
    if (!el.landingGallery || !window.KBOOTH_LDR) return;
    LANDING_TEMPLATES.forEach((id) => {
      const holder = el.landingGallery.querySelector(`[data-canvas="${id}"]`);
      if (!holder || holder.dataset.painted) return;
      const tpl = LDR.byId(id);
      const canvas = LDR.render(tpl.id, 300, data);
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', tpl.name + ' photo strip preview');
      holder.appendChild(canvas);
      holder.dataset.painted = '1';
    });
    if (el.landFeatureStrip && !el.landFeatureStrip.dataset.painted) {
      paintCanvas(el.landFeatureStrip, LDR.render('soft-beige', 420, data));
      el.landFeatureStrip.dataset.painted = '1';
    }
    if (el.landEmotionStrip && !el.landEmotionStrip.dataset.painted) {
      paintCanvas(el.landEmotionStrip, LDR.render('midnight-love', 460, data));
      el.landEmotionStrip.dataset.painted = '1';
    }
  }

  // Real finished strips kept on this device, shown on the landing page.
  let landingStripUrls = [];
  async function refreshLandingStrips() {
    const grid = el.landingStrips;
    const section = document.getElementById('your-strips');
    if (!grid || !section || !window.KBOOTH_MEMORIES) return;
    let items = [];
    try { items = await window.KBOOTH_MEMORIES.list(); } catch { items = []; }
    landingStripUrls.forEach((url) => URL.revokeObjectURL(url));
    landingStripUrls = [];
    if (!items || !items.length) {
      grid.textContent = '';
      section.hidden = true;
      return;
    }
    section.hidden = false;
    grid.textContent = '';
    items.slice(0, 4).forEach((record) => {
      const tr = window.KBOOTH_TR || ((text) => text);
      const trt = (pattern, vars) => Object.keys(vars || {}).reduce((out, key) => out.split(`{${key}}`).join(String(vars[key])), tr(pattern));
      const title = record.title || tr('Our strip');
      const fig = document.createElement('figure');
      fig.className = 'land-strip';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', trt('Open {title} in your memories', { title }));
      const url = URL.createObjectURL(record.blob);
      landingStripUrls.push(url);
      const img = document.createElement('img');
      img.src = url;
      img.alt = trt('Finished K-BOOTH strip: {title}', { title });
      img.loading = 'lazy';
      img.decoding = 'async';
      btn.appendChild(img);
      btn.addEventListener('click', () => {
        if (window.KBOOTH_MEMORIES) window.KBOOTH_MEMORIES.open();
      });
      const cap = document.createElement('figcaption');
      const d = new Date(record.date);
      const when = Number.isNaN(d.getTime()) ? '' : ` · ${d.toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short' })}`;
      cap.textContent = `${title}${when}`;
      fig.append(btn, cap);
      grid.appendChild(fig);
    });
  }

  function initLandingReveal() {
    const items = $$('.reveal');
    if (!items.length) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach((node) => node.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    items.forEach((node) => io.observe(node));
  }

  function setLandMenu(open) {
    if (!el.landNav || !el.landBurger) return;
    el.landNav.classList.toggle('is-open', open);
    el.landBurger.setAttribute('aria-expanded', String(open));
    el.landBurger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    // Keep the page behind the open phone menu still.
    const phone = !window.matchMedia || window.matchMedia('(max-width: 860px)').matches;
    document.documentElement.classList.toggle('land-menu-open', Boolean(open && phone));
  }

  function openLegal(kind) {
    const entry = LANDING_LEGAL[kind];
    if (!entry || !el.legalModal) return;
    landing.lastFocus = document.activeElement;
    if (el.legalTitle) el.legalTitle.textContent = entry.title;
    if (el.legalBody) {
      el.legalBody.textContent = '';
      entry.body.forEach(([tag, text]) => {
        const node = document.createElement(tag);
        node.textContent = text;
        el.legalBody.appendChild(node);
      });
    }
    el.legalModal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (el.legalClose) el.legalClose.focus();
  }

  function closeLegal() {
    if (!el.legalModal || el.legalModal.hidden) return;
    el.legalModal.hidden = true;
    document.body.style.overflow = '';
    if (landing.lastFocus && landing.lastFocus.focus) landing.lastFocus.focus();
  }

  /* Update notes: one popup per release, on the first visit after it lands.
     All wording and the version number live in updates.js. */
  const WHATS_NEW_KEY = 'k-booth-whatsnew-seen';
  const whatsNewData = window.KBOOTH_UPDATE || null;
  const WHATS_NEW_VERSION = whatsNewData ? String(whatsNewData.version || '') : '';

  function bootScreenDone() {
    const boot = document.getElementById('bootScreen');
    return !boot || boot.hidden;
  }

  function openWhatsNew() {
    if (!el.whatsNew) return;
    landing.lastFocus = document.activeElement;
    el.whatsNew.hidden = false;
    document.body.style.overflow = 'hidden';
    try { localStorage.setItem(WHATS_NEW_KEY, WHATS_NEW_VERSION); } catch { /* private mode */ }
    if (el.whatsNewOk) el.whatsNewOk.focus();
  }

  function closeWhatsNew() {
    if (!el.whatsNew || el.whatsNew.hidden) return;
    el.whatsNew.hidden = true;
    document.body.style.overflow = '';
    if (landing.lastFocus && landing.lastFocus.focus) landing.lastFocus.focus();
  }

  function maybeShowWhatsNew() {
    if (!el.whatsNew || !WHATS_NEW_VERSION) return;
    let seen = null;
    try { seen = localStorage.getItem(WHATS_NEW_KEY); } catch { /* private mode */ }
    if (seen === WHATS_NEW_VERSION) return;

    const reveal = () => setTimeout(() => {
      // A shared-booth link opens its own screen at once; do not cover it.
      if (state.screen !== 'welcome' || !el.whatsNew.hidden || document.body.style.overflow) return;
      openWhatsNew();
    }, 500);

    if (bootScreenDone()) setTimeout(reveal, 400);
    else window.addEventListener('kbooth:bootdone', reveal, { once: true });
  }

  function createBooth() {
    ensureGallery();
    openGalleryFrom('start');
  }

  function sharedCreate() {
    if (window.KBOOTH_ASYNC) { window.KBOOTH_ASYNC.create(); return; }
    withTemplates(createBooth);
  }

  function sharedJoin() {
    if (window.KBOOTH_ASYNC) { window.KBOOTH_ASYNC.join(); return; }
    withTemplates(joinPartnerBooth);
  }

  function joinPartnerBooth() {
    ensureGallery();
    if (el.ldrTemplateName) el.ldrTemplateName.textContent = ldrTemplate().name;
    renderLdrPartners();
    setScreen('ldr');
    toast('Add your side, or your partner’s side, then compose the strip.');
  }

  function initLanding() {
    if (!el.landingGallery) return;
    initLandingReveal();

    [el.landingCreate, el.landingCreate2].forEach((btn) => {
      if (btn) btn.addEventListener('click', sharedCreate);
    });
    [el.landingJoin, el.landingJoinHero, el.landingJoinHero2].forEach((btn) => {
      if (btn) btn.addEventListener('click', sharedJoin);
    });
    const studioLink = document.getElementById('asyncStudioLink');
    if (studioLink) studioLink.addEventListener('click', () => withTemplates(createBooth));
    if (el.landingExplore) el.landingExplore.addEventListener('click', () => withTemplates(() => openGalleryFrom('start')));

    el.landingGallery.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-template]');
      if (!btn) return;
      ensureGallery();
      selectTemplate(btn.dataset.template);
      openGalleryFrom('start');
    });

    if (el.landBurger) {
      el.landBurger.addEventListener('click', () => setLandMenu(!el.landNav.classList.contains('is-open')));
    }
    if (el.landMenu) {
      el.landMenu.addEventListener('click', (event) => {
        if (event.target.closest('a, button')) setLandMenu(false);
      });
    }
    document.addEventListener('click', (event) => {
      if (el.landNav && !el.landNav.contains(event.target)) setLandMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (el.landNav && el.landNav.classList.contains('is-open')) setLandMenu(false);
      closeLegal();
      closeWhatsNew();
    });

    $$('.land-foot-links [data-legal]').forEach((btn) => {
      btn.addEventListener('click', () => openLegal(btn.dataset.legal));
    });
    $$('.land-foot-links [data-whatsnew]').forEach((btn) => {
      btn.addEventListener('click', openWhatsNew);
    });
    if (el.landingMemoriesMore) {
      el.landingMemoriesMore.addEventListener('click', () => {
        if (window.KBOOTH_MEMORIES) window.KBOOTH_MEMORIES.open();
      });
    }
    if (el.legalClose) el.legalClose.addEventListener('click', closeLegal);
    if (el.legalModal) {
      el.legalModal.addEventListener('click', (event) => {
        if (event.target.closest('[data-close-legal]')) closeLegal();
      });
    }

    if (el.whatsNewOk) el.whatsNewOk.addEventListener('click', closeWhatsNew);
    if (el.whatsNewClose) el.whatsNewClose.addEventListener('click', closeWhatsNew);
    if (el.whatsNew) {
      el.whatsNew.addEventListener('click', (event) => {
        if (event.target.closest('[data-close-whatsnew]')) closeWhatsNew();
      });
    }
    maybeShowWhatsNew();
  }

  /* ---------------- init ---------------- */
  async function init() {
    cacheEls();
    if (!el.progressSteps) return; // page not ready
    state.shots = LAYOUTS[state.layout].shots;

    bindEvents();
    buildStickerPalette();
    syncSetupUI();
    syncPanelUI();

    // Show the landing screen before any await, so a shared-booth link can
    // open its own screen without being reset to the landing page.
    setScreen('welcome');
    if (window.KBOOTH_APP) window.KBOOTH_APP.ready = true;
    window.dispatchEvent(new Event('kbooth:ready'));

    state.device = detectDevice();
    refreshPermission().then(renderLdrDevices);
    renderFilterRow();
    registerServiceWorker();

    // Wire the landing controls now, so the buttons work while the fonts and
    // the template file load in the background. The previews fill in later.
    initLanding();
    const fonts = document.fonts && document.fonts.ready
      ? Promise.race([document.fonts.ready.catch(() => {}), new Promise((r) => setTimeout(r, 1200))])
      : Promise.resolve();
    const templates = loadLdr().catch((err) => {
      console.warn('K-BOOTH: LDR templates could not start.', err);
      return null;
    });
    Promise.all([fonts, templates]).then(() => {
      buildLandingGallery();
      paintLandingArt().catch(() => { /* previews are decorative */ });
      if (window.KBOOTH_LDR) {
        try {
          renderLdrTeaser();
        } catch (err) {
          console.warn('K-BOOTH: LDR templates could not start.', err);
        }
      }
      refreshLandingStrips();
    });

    if (!window.isSecureContext) {
      // Not fatal for the welcome screen, but explain before the camera opens.
      console.info('K-BOOTH: camera access needs HTTPS or localhost.');
    }
  }

  // Offline shell for the home-screen app. Optional: failures are ignored.
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
    const start = () => {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => { /* ignore */ });
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
  }

  // Small bridge for the shared-booth module (screens, toasts, studio link).
  window.KBOOTH_APP = { setScreen, toast, openStudio: createBooth };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
