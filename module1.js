/* ==========================================================================
   Secret Animation Studios — Module 1 ("Unlock Your Story")
   Final Production Build (All Fixes Applied)
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration, Constants & Functional Keys
     ------------------------------------------------------------------------ */
  const MAX_LEN = 42;
  const MASK_DELAY_MS = 650;
  const REVEAL_AUTO_MASK_SEC = 6;
  const INTRO_AUTO_MS = 4600;
  const HEADPHONES_BEAT_MS = 3200;

  const STORAGE_KEYS = Object.freeze({
    verified: 'sas_isNicknameVerified',
    screen: 'sas_currentScreen',
    muted: 'sas_muted',
    iosCoachDismissed: 'sas_ios_coach_dismissed',
  });

  const ACCEPTED_NICKNAMES = [
    'rasmalai',
    'mithimalai',
    'mithi malai',
    'madam jii',
    'madam ji',
    'madamji',
    'sruti madam',
    'sruti',
    'sanskruti',
    'sanskriti',
    'sruti sanskruti',
    'sruti sanskriti',
    'shraddha',
    'payal',
    'gelu',
    'pyari magu',
    'pyarimagu',
    'baby panda',
    'babypanda',
    'panda',
    'pandu',
    'cutiepie',
    'cutie pie',
    'honey bunny',
    'honeybunny',
    'baby',
    'cutie',
    'dummy',
  ];

  const RIDDLE_HINTS = [
    'Speak the name that turns an ordinary silence into a story.',
    'Not every key is forged of brass — some are whispered in affection.',
    'If names escape you, recall the day our chapter first opened.',
  ];

  const WRONG_RESPONSES = [
    'The vault remains sealed. Listen closer and try again.',
    'That key did not turn the lock. Take another breath.',
    'Close, yet the cipher holds. Try another word or memory.',
    'The projector waits for the true passphrase.',
  ];

  const VALID_SCREENS = ['intro', 'gate', 'headphones', 'feature'];

  /* ------------------------------------------------------------------------
     2. DOM References
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);

  const el = {
    skyCanvas: $('#skyCanvas'),
    filmBurn: $('#filmBurn'),
    unlockShockwave: $('#unlockShockwave'),
    irisAperture: $('#irisAperture'),

    utilResumeBtn: $('#utilResumeBtn'),
    utilResetFlowBtn: $('#utilResetFlowBtn'),
    utilResetLayoutBtn: $('#utilResetLayoutBtn'),
    utilMuteBtn: $('#utilMuteBtn'),
    utilFsBtn: $('#utilFsBtn'),
    utilInstallBtn: $('#utilInstallBtn'),

    iosCoachMark: $('#iosCoachMark'),
    dismissCoachBtn: $('#dismissCoachBtn'),
    toast: $('#toast'),
    toastText: $('#toastText'),
    toastActionBtn: $('#toastActionBtn'),

    screens: {
      intro: $('#screenIntro'),
      gate: $('#screenGate'),
      headphones: $('#screenHeadphones'),
      feature: $('#screenFeature'),
    },
    headings: {
      intro: $('#introHeading'),
      gate: $('#gateHeading'),
      headphones: $('#headphonesHeading'),
      feature: $('#featureHeading'),
    },

    enterGateBtn: $('#enterGateBtn'),

    gateStage: $('#gateStage'),
    vaultColumn: $('.vault-column'),
    gateWrapper: $('#gateWrapper'),
    gateCard: $('#gateCard'),
    cardMotion: $('#cardMotion'),
    glassRefraction: $('.glass-refraction'),
    gateDragBar: $('#gateDragBar'),
    gateBody: $('#gateBody'),

    resumeBanner: $('#resumeBanner'),
    resumeFeatureBtn: $('#resumeFeatureBtn'),
    startOverBtn: $('#startOverBtn'),
    magicInputShell: $('#magicInputShell'),
    gateInput: $('#gateInput'),
    magicVisualText: $('#magicVisualText'),
    toggleRevealBtn: $('#toggleRevealBtn'),
    autoMaskRow: $('#autoMaskRow'),
    autoMaskLabel: $('#autoMaskLabel'),
    autoMaskFill: $('#autoMaskFill'),
    sysKeyboardToggle: $('#sysKeyboardToggle'),
    riddleCounter: $('#riddleCounter'),
    gateStatus: $('#gateStatus'),
    gateHint: $('#gateHint'),
    unlockBtn: $('#unlockBtn'),
    riddleBtn: $('#riddleBtn'),
    keypadToggleBtn: $('#keypadToggleBtn'),
    customKeypad: $('#customKeypad'),

    resizeE: $('#resizeE'),
    resizeS: $('#resizeS'),
    resizeSE: $('#resizeSE'),

    featureStage: $('#featureStage'),
  };

  /* ------------------------------------------------------------------------
     3. Application State
     ------------------------------------------------------------------------ */
  const state = {
    currentScreen: 'intro',
    isNicknameVerified: false,
    isTransitioning: false,
    isUnlocking: false,

    rawValue: '',
    isRevealed: false,
    useSystemKeyboard: false,
    keypadOpen: false,
    maskTimer: null,
    revealCountdownTimer: null,
    revealRemainingSec: 0,
    lastRevealedIndex: -1,
    wrongAttempts: 0,
    riddleIndex: -1,

    cardX: 0,
    cardY: 0,
    renderedX: 0,
    renderedY: 0,
    customWidth: null,
    customHeight: null,
    isDragging: false,
    isResizing: false,
    clampRaf: 0,
    layoutRaf: 0,
    refractionRaf: 0,
    pendingMx: 50,
    pendingMy: 30,

    introAutoTimer: null,
    headphonesTimer: null,
    toastTimer: null,
    hapticFallbackTimer: null,
    shakeFallbackTimer: null,

    muted: false,
    introAudioTriggered: false,
    deferredInstallPrompt: null,
    swWaitingWorker: null,
    featureRendered: false,
    module1CompleteDispatched: false,
  };

  /* ------------------------------------------------------------------------
     4. Environment & Storage Helpers
     ------------------------------------------------------------------------ */
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isCoarsePointer = () =>
    window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch {}
  }

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIOSSafari() {
    const ua = navigator.userAgent || '';
    const isIOS =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isWebKit = /WebKit/.test(ua);
    const isOtherIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    return isIOS && isWebKit && !isOtherIOSBrowser;
  }

  function getSafeAreaInsetTop() {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--safe-top').trim();
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  /* ------------------------------------------------------------------------
     5. Passphrase Matcher & Dev Self-Check
     ------------------------------------------------------------------------ */
  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .trim()
      .replace(/[''`]/g, '')
      .replace(/\s+/g, ' ');
  }

  const NORMALIZED_NICKNAMES = new Set(ACCEPTED_NICKNAMES.map(normalizeText));
  const COMPACT_NICKNAMES = new Set(
    ACCEPTED_NICKNAMES.map((n) => normalizeText(n).replace(/[^a-z0-9]/g, ''))
  );

  function matchesTargetDate(raw) {
    const cleaned = normalizeText(raw);
    if (!cleaned) return false;

    const digitsOnly = cleaned.replace(/[^0-9]/g, '');
    const validDigitPatterns = new Set([
      '24082025',
      '2482025',
      '240825',
      '24825',
      '20250824',
      '2025824',
    ]);
    if (validDigitPatterns.has(digitsOnly)) return true;

    const dayFirst = /\b0?24(?:st|nd|rd|th)?[\s./,-]+(?:aug|august)(?:[\s./,-]+(?:2025|25))?\b/i;
    const monthFirst = /\b(?:aug|august)[\s./,-]+0?24(?:st|nd|rd|th)?(?:[\s./,-]+(?:2025|25))?\b/i;
    const slashNumeric = /\b0?24[\s./-]+0?8(?:[\s./-]+(?:2025|25))?\b/;
    const isoNumeric = /\b(?:2025|25)[\s./-]+0?8[\s./-]+0?24\b/;

    return (
      dayFirst.test(cleaned) ||
      monthFirst.test(cleaned) ||
      slashNumeric.test(cleaned) ||
      isoNumeric.test(cleaned)
    );
  }

  function isValidPassphrase(input) {
    const norm = normalizeText(input);
    if (!norm) return false;
    if (NORMALIZED_NICKNAMES.has(norm)) return true;
    const compact = norm.replace(/[^a-z0-9]/g, '');
    if (compact && COMPACT_NICKNAMES.has(compact)) return true;
    if (matchesTargetDate(norm)) return true;
    return false;
  }

  function runMatcherSelfCheck() {
    const requiredSamples = ['sanskruti', 'sanskriti', '24082025', '24 aug'];
    for (const sample of requiredSamples) {
      if (!isValidPassphrase(sample)) {
        console.warn(`[SAS Self-Check] Expected passphrase sample to match: "${sample}"`);
      }
    }
  }

  /* ------------------------------------------------------------------------
     6. Web Audio Synthesizer
     ------------------------------------------------------------------------ */
  const audio = (() => {
    let ctx = null;
    let masterGain = null;

    function ensureContext() {
      if (state.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = state.muted ? 0 : 0.72;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function syncMuteGain() {
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(state.muted ? 0 : 0.72, ctx.currentTime, 0.02);
      }
    }

    function playIntroSubSwell() {
      if (prefersReducedMotion()) return;
      const c = ensureContext();
      if (!c || !masterGain) return;

      const now = c.currentTime;
      const osc = c.createOscillator();
      const subOsc = c.createOscillator();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(52, now);
      osc.frequency.exponentialRampToValueAtTime(78, now + 1.35);

      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(104, now);
      subOsc.frequency.exponentialRampToValueAtTime(130.8, now + 1.35);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 1.2);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.85);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(now);
      subOsc.start(now);
      osc.stop(now + 1.95);
      subOsc.stop(now + 1.95);
    }

    function playMnemonic() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      [329.63, 392.0, 493.88].forEach((freq, i) => {
        const t = now + i * 0.15;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.08, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.68);
      });
    }

    function playProjectorClatter() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      [0, 0.048, 0.095].forEach((offset, idx) => {
        const t = now + offset;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(240 - idx * 28, t);
        osc.frequency.exponentialRampToValueAtTime(72, t + 0.025);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 640;
        g.gain.setValueAtTime(0.055, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
        osc.connect(lp);
        lp.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.036);
      });
    }

    function playKeyThock(row = 2) {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      const baseFreq = 165 + Number(row || 2) * 18;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.045);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    function playDeadboltClunk() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      [135, 92].forEach((freq, idx) => {
        const t = now + idx * 0.08;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.09);
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        osc.connect(filter);
        filter.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    }

    function playUnlockSequence() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;

      [587.33, 880.0].forEach((freq, i) => {
        const t = now + i * 0.09;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.18);
      });

      const swellStart = now + 0.16;

      const bufSize = Math.floor(c.sampleRate * 0.44);
      const buf = c.createBuffer(1, bufSize, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (i / bufSize);
      }
      const noise = c.createBufferSource();
      noise.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(700, swellStart);
      bp.frequency.exponentialRampToValueAtTime(3400, swellStart + 0.42);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.001, swellStart);
      ng.gain.exponentialRampToValueAtTime(0.12, swellStart + 0.38);
      ng.gain.exponentialRampToValueAtTime(0.0001, swellStart + 0.44);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(masterGain);
      noise.start(swellStart);

      const impact = swellStart + 0.4;
      const sub = c.createOscillator();
      const sg = c.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(115, impact);
      sub.frequency.exponentialRampToValueAtTime(38, impact + 0.58);
      sg.gain.setValueAtTime(0.24, impact);
      sg.gain.exponentialRampToValueAtTime(0.0001, impact + 0.7);
      sub.connect(sg);
      sg.connect(masterGain);
      sub.start(impact);
      sub.stop(impact + 0.72);

      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = impact + 0.04 + i * 0.045;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.075, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 1.25);
      });
    }

    return {
      syncMuteGain,
      playIntroSubSwell,
      playMnemonic,
      playProjectorClatter,
      playKeyThock,
      playDeadboltClunk,
      playUnlockSequence,
    };
  })();

  /* ------------------------------------------------------------------------
     7. Ambient Sky Canvas
     ------------------------------------------------------------------------ */
  const sky = (() => {
    const canvas = el.skyCanvas;
    if (!canvas) {
      return { start() {}, stop() {}, resize() {} };
    }
    const ctx = canvas.getContext('2d', { alpha: true });

    let running = false;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let motes = [];
    let shootingStar = null;
    let nextStarAt = 0;

    function createBokehSprite(size = 48) {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      const half = size / 2;
      const grad = octx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
      grad.addColorStop(0.35, 'rgba(232, 198, 130, 0.42)');
      grad.addColorStop(1, 'rgba(232, 198, 130, 0)');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, size, size);
      return off;
    }

    const bokehSprite = createBokehSprite(48);

    function seedMotes() {
      const count = Math.max(24, Math.min(58, Math.round((width * height) / 24000)));
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 2.2 + Math.random() * 5.2,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -0.06 - Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
        speed: 0.008 + Math.random() * 0.015,
        baseAlpha: 0.18 + Math.random() * 0.48,
      }));
    }

    function scheduleNextStar(now) {
      nextStarAt = now + 6000 + Math.random() * 6000;
    }

    function spawnShootingStar() {
      const startX = width * (0.15 + Math.random() * 0.7);
      const startY = height * (0.06 + Math.random() * 0.28);
      const angle = (22 + Math.random() * 18) * (Math.PI / 180);
      const speed = 11 + Math.random() * 5;
      shootingStar = {
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 75 + Math.random() * 55,
        life: 0,
        maxLife: 34 + Math.random() * 14,
      };
    }

    function resize() {
      const prevWidth = width;
      const prevHeight = height;
      const cw = canvas.clientWidth || window.innerWidth;
      const ch = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = cw;
      height = ch;
      canvas.width = Math.max(1, Math.round(cw * dpr));
      canvas.height = Math.max(1, Math.round(ch * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!motes.length) {
        seedMotes();
      } else if (prevWidth > 0 && prevHeight > 0) {
        const sx = width / prevWidth;
        const sy = height / prevHeight;
        for (let i = 0; i < motes.length; i++) {
          motes[i].x = Math.max(-10, Math.min(width + 10, motes[i].x * sx));
          motes[i].y = Math.max(-10, Math.min(height + 10, motes[i].y * sy));
        }
      }
    }

    function frame(now) {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx;
        m.y += m.vy;
        m.phase += m.speed;

        if (m.y < -12) m.y = height + 12;
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const alpha = m.baseAlpha * (0.55 + 0.45 * Math.sin(m.phase));
        ctx.globalAlpha = alpha;
        const size = m.r * 3.2;
        ctx.drawImage(bokehSprite, m.x - size / 2, m.y - size / 2, size, size);
      }

      if (!shootingStar && now >= nextStarAt) {
        spawnShootingStar();
      }
      if (shootingStar) {
        const s = shootingStar;
        s.x += s.vx;
        s.y += s.vy;
        s.life += 1;

        const progress = s.life / s.maxLife;
        const alpha = progress < 0.25 ? progress / 0.25 : 1 - (progress - 0.25) / 0.75;
        const mag = Math.hypot(s.vx, s.vy) || 1;
        const tailX = s.x - (s.vx / mag) * s.len;
        const tailY = s.y - (s.vy / mag) * s.len;

        const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 246, 224, ${Math.max(0, alpha * 0.9)})`);
        grad.addColorStop(1, 'rgba(232, 198, 130, 0)');

        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        if (s.life >= s.maxLife) {
          shootingStar = null;
          scheduleNextStar(now);
        }
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    }

    function start() {
      if (running || prefersReducedMotion() || document.hidden) return;
      if (!width || !height) resize();
      running = true;
      scheduleNextStar(performance.now());
      rafId = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      shootingStar = null;
      ctx.clearRect(0, 0, width, height);
    }

    return { start, stop, resize };
  })();

  function syncSkyForScreen(screenName = state.currentScreen) {
    if (
      (screenName === 'intro' || screenName === 'gate') &&
      !prefersReducedMotion() &&
      !document.hidden
    ) {
      sky.start();
    } else {
      sky.stop();
    }
  }

  /* ------------------------------------------------------------------------
     8. Toast & iOS Coach Mark
     ------------------------------------------------------------------------ */
  function showToast(message, { actionLabel = '', onAction = null, duration = 3400 } = {}) {
    if (!el.toast || !el.toastText) return;
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }

    el.toastText.textContent = message;

    if (el.toastActionBtn) {
      if (actionLabel && typeof onAction === 'function') {
        el.toastActionBtn.textContent = actionLabel;
        el.toastActionBtn.hidden = false;
        el.toastActionBtn.onclick = () => {
          hideToast();
          onAction();
        };
      } else {
        el.toastActionBtn.hidden = true;
        el.toastActionBtn.onclick = null;
      }
    }

    el.toast.classList.add('is-visible');
    if (duration > 0) {
      state.toastTimer = setTimeout(hideToast, duration);
    }
  }

  function hideToast() {
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    if (el.toast) el.toast.classList.remove('is-visible');
  }

  function showIOSCoachMarkIfNeeded(force = false) {
    if (!el.iosCoachMark) return;
    if (!isIOSSafari() || isStandaloneMode()) return;
    if (!force && safeGetStorage(STORAGE_KEYS.iosCoachDismissed) === '1') return;
    el.iosCoachMark.hidden = false;
    requestAnimationFrame(() => el.iosCoachMark?.classList.add('is-visible'));
  }

  function dismissIOSCoachMark() {
    if (!el.iosCoachMark) return;
    el.iosCoachMark.classList.remove('is-visible');
    el.iosCoachMark.hidden = true;
    safeSetStorage(STORAGE_KEYS.iosCoachDismissed, '1');
  }

  /* ------------------------------------------------------------------------
     9. Haptic Pulse & Shake
     ------------------------------------------------------------------------ */
  function triggerHaptic(pattern = 10) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch {}
    }

    if (prefersReducedMotion() || !el.cardMotion) return;

    if (state.hapticFallbackTimer) {
      clearTimeout(state.hapticFallbackTimer);
      state.hapticFallbackTimer = null;
    }

    el.cardMotion.classList.remove('haptic-pulse');
    void el.cardMotion.offsetWidth;
    el.cardMotion.classList.add('haptic-pulse');

    state.hapticFallbackTimer = setTimeout(() => {
      el.cardMotion?.classList.remove('haptic-pulse');
      state.hapticFallbackTimer = null;
    }, 220);
  }

  function triggerCardShake() {
    if (!el.cardMotion) return;
    if (state.shakeFallbackTimer) {
      clearTimeout(state.shakeFallbackTimer);
      state.shakeFallbackTimer = null;
    }

    el.cardMotion.classList.remove('shake');
    if (prefersReducedMotion()) return;

    void el.cardMotion.offsetWidth;
    el.cardMotion.classList.add('shake');

    state.shakeFallbackTimer = setTimeout(() => {
      el.cardMotion?.classList.remove('shake');
      state.shakeFallbackTimer = null;
    }, 480);
  }

  /* ------------------------------------------------------------------------
     10. Dynamic Glass Refraction
     ------------------------------------------------------------------------ */
  function bindGlassRefraction() {
    if (!el.gateCard || !el.glassRefraction) return;

    el.gateCard.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || isCoarsePointer() || prefersReducedMotion()) return;
      if (state.isDragging || state.isResizing) return;

      const rect = el.gateCard.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      state.pendingMx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      state.pendingMy = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

      if (!state.refractionRaf) {
        state.refractionRaf = requestAnimationFrame(() => {
          state.refractionRaf = 0;
          el.glassRefraction.style.setProperty('--mx', `${state.pendingMx.toFixed(1)}%`);
          el.glassRefraction.style.setProperty('--my', `${state.pendingMy.toFixed(1)}%`);
        });
      }
    });

    el.gateCard.addEventListener('pointerleave', () => {
      if (state.refractionRaf) {
        cancelAnimationFrame(state.refractionRaf);
        state.refractionRaf = 0;
      }
      el.glassRefraction.style.setProperty('--mx', '50%');
      el.glassRefraction.style.setProperty('--my', '30%');
    });
  }

  /* ------------------------------------------------------------------------
     11. Layout, Keypad Height Subtraction & Viewport Clamping
     ------------------------------------------------------------------------ */
  function shouldDockKeypad(vvWidth, vvHeight) {
    return vvWidth >= 680 && vvWidth > vvHeight && vvHeight < 620;
  }

  function updateLayoutAndKeypad() {
    if (!el.gateCard || !el.vaultColumn) return;

    const vv = window.visualViewport;
    const vvHeight = vv ? vv.height : window.innerHeight;
    const vvWidth = vv ? vv.width : window.innerWidth;
    const layoutHeight = window.innerHeight;

    const kbShrink = Math.max(0, layoutHeight - vvHeight);
    const kbLift = kbShrink > 110 ? Math.min(Math.round(kbShrink * 0.35), 140) : 0;
    document.documentElement.style.setProperty('--kb-lift', `${kbLift}px`);

    const docked = state.keypadOpen && shouldDockKeypad(vvWidth, vvHeight);
    el.vaultColumn.classList.toggle('keypad-docked', docked);

    let keypadHeight = 0;
    if (state.keypadOpen && !docked && el.customKeypad && !el.customKeypad.hidden) {
      const kpRect = el.customKeypad.getBoundingClientRect();
      keypadHeight = kpRect.height > 0 ? Math.ceil(kpRect.height) + 10 : 0;
    }

    const chromeReserve = (vvHeight <= 600 ? 68 : 84) + getSafeAreaInsetTop();
    const availableCardHeight = Math.max(168, Math.round(vvHeight - chromeReserve - keypadHeight));

    el.gateCard.style.maxHeight = `${availableCardHeight}px`;
    document.documentElement.style.setProperty('--keypad-offset', `${keypadHeight}px`);

    scheduleClampCard();
  }

  function scheduleLayoutAndKeypad() {
    if (state.layoutRaf) return;
    state.layoutRaf = requestAnimationFrame(() => {
      state.layoutRaf = 0;
      updateLayoutAndKeypad();
    });
  }

  function clampCardToViewport() {
    if (!el.gateWrapper) return;

    const rect = el.gateWrapper.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;

    const baseLeft = rect.left - state.renderedX;
    const baseTop = rect.top - state.renderedY;

    const marginX = 8;
    const topSafe = 54 + getSafeAreaInsetTop();
    const dragBarHeight = 44;

    const minLeft = marginX - Math.max(0, rect.width - 80);
    const maxLeft = vw - marginX - Math.min(rect.width, 80);
    const minTop = topSafe;
    const maxTop = Math.max(topSafe, vh - dragBarHeight - 12);

    const targetLeft = Math.min(maxLeft, Math.max(minLeft, baseLeft + state.cardX));
    const targetTop = Math.min(maxTop, Math.max(minTop, baseTop + state.cardY));

    const nextX = Math.round(targetLeft - baseLeft);
    const nextY = Math.round(targetTop - baseTop);

    state.cardX = nextX;
    state.cardY = nextY;

    if (nextX !== state.renderedX || nextY !== state.renderedY) {
      el.gateWrapper.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
      state.renderedX = nextX;
      state.renderedY = nextY;
    }
  }

  function scheduleClampCard() {
    if (state.clampRaf) return;
    state.clampRaf = requestAnimationFrame(() => {
      state.clampRaf = 0;
      clampCardToViewport();
    });
  }

  function resetCardLayout(announce = true) {
    state.cardX = 0;
    state.cardY = 0;
    state.renderedX = 0;
    state.renderedY = 0;
    state.customWidth = null;
    state.customHeight = null;

    if (el.gateWrapper) {
      el.gateWrapper.style.transform = 'translate3d(0px, 0px, 0)';
    }
    if (el.gateCard) {
      el.gateCard.style.width = '';
      el.gateCard.style.height = '';
    }
    scheduleLayoutAndKeypad();
    if (announce) showToast('Vault position reset.');
  }

  /* ------------------------------------------------------------------------
     12. Drag & Resize Handlers
     ------------------------------------------------------------------------ */
  function bindDragAndResize() {
    if (!el.gateDragBar || !el.gateWrapper || !el.gateCard) return;

    let dragStartX = 0;
    let dragStartY = 0;
    let originX = 0;
    let originY = 0;
    let lastHeaderTap = 0;

    el.gateDragBar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      const now = Date.now();
      if (now - lastHeaderTap < 320) {
        lastHeaderTap = 0;
        resetCardLayout(true);
        return;
      }
      lastHeaderTap = now;

      state.isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      originX = state.cardX;
      originY = state.cardY;
      el.gateDragBar.setPointerCapture?.(e.pointerId);
    });

    el.gateDragBar.addEventListener('pointermove', (e) => {
      if (!state.isDragging) return;
      state.cardX = originX + (e.clientX - dragStartX);
      state.cardY = originY + (e.clientY - dragStartY);
      scheduleClampCard();
    });

    const endDrag = (e) => {
      if (!state.isDragging) return;
      state.isDragging = false;
      el.gateDragBar.releasePointerCapture?.(e.pointerId);
      scheduleClampCard();
    };
    el.gateDragBar.addEventListener('pointerup', endDrag);
    el.gateDragBar.addEventListener('pointercancel', endDrag);

    function attachResize(handle, axis) {
      if (!handle) return;
      let startX = 0;
      let startY = 0;
      let startW = 0;
      let startH = 0;

      handle.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        const rect = el.gateCard.getBoundingClientRect();
        state.isResizing = true;
        startX = e.clientX;
        startY = e.clientY;
        startW = rect.width;
        startH = rect.height;
        handle.setPointerCapture?.(e.pointerId);
      });

      handle.addEventListener('pointermove', (e) => {
        if (!state.isResizing) return;
        const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
        const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;

        if (axis.includes('e')) {
          const nextW = Math.max(280, Math.min(vw - 24, Math.round(startW + (e.clientX - startX))));
          state.customWidth = nextW;
          el.gateCard.style.width = `${nextW}px`;
        }
        if (axis.includes('s')) {
          const nextH = Math.max(220, Math.min(vh - 96, Math.round(startH + (e.clientY - startY))));
          state.customHeight = nextH;
          el.gateCard.style.height = `${nextH}px`;
        }
        scheduleClampCard();
      });

      const endResize = (e) => {
        if (!state.isResizing) return;
        state.isResizing = false;
        handle.releasePointerCapture?.(e.pointerId);
        scheduleLayoutAndKeypad();
      };
      handle.addEventListener('pointerup', endResize);
      handle.addEventListener('pointercancel', endResize);
    }

    attachResize(el.resizeE, 'e');
    attachResize(el.resizeS, 's');
    attachResize(el.resizeSE, 'se');
  }

  /* ------------------------------------------------------------------------
     13. Keyed Visual Input, Auto-Mask Row & Custom Keypad
     ------------------------------------------------------------------------ */
  function clearMaskTimer() {
    if (state.maskTimer) {
      clearTimeout(state.maskTimer);
      state.maskTimer = null;
    }
  }

  function stopRevealCountdown() {
    if (state.revealCountdownTimer) {
      clearInterval(state.revealCountdownTimer);
      state.revealCountdownTimer = null;
    }
    state.revealRemainingSec = 0;
  }

  function syncAutoMaskRow() {
    if (!el.autoMaskRow || !el.autoMaskLabel || !el.autoMaskFill) return;
    if (!state.isRevealed) {
      el.autoMaskRow.hidden = true;
      el.autoMaskLabel.textContent = 'Masked';
      el.autoMaskFill.style.transform = 'scaleX(0)';
      return;
    }

    el.autoMaskRow.hidden = false;
    el.autoMaskLabel.textContent = `Visible · auto-masking in ${state.revealRemainingSec}s`;
    const ratio = Math.max(0, state.revealRemainingSec / REVEAL_AUTO_MASK_SEC);
    el.autoMaskFill.style.transform = `scaleX(${ratio.toFixed(3)})`;
  }

  function setRevealState(revealed) {
    state.isRevealed = Boolean(revealed);
    stopRevealCountdown();

    if (el.toggleRevealBtn) {
      el.toggleRevealBtn.setAttribute('aria-pressed', String(state.isRevealed));
      el.toggleRevealBtn.setAttribute(
        'aria-label',
        state.isRevealed ? 'Hide passphrase' : 'Show passphrase'
      );
    }

    if (state.isRevealed) {
      state.revealRemainingSec = REVEAL_AUTO_MASK_SEC;
      syncAutoMaskRow();
      state.revealCountdownTimer = setInterval(() => {
        state.revealRemainingSec -= 1;
        if (state.revealRemainingSec <= 0) {
          setRevealState(false);
        } else {
          syncAutoMaskRow();
        }
      }, 1000);
    } else {
      syncAutoMaskRow();
    }

    clearMaskTimer();
    state.lastRevealedIndex = -1;
    renderVisualInput(-1);
  }

  function renderVisualInput(stampedIndex = -1) {
    const container = el.magicVisualText;
    if (!container) return;

    const val = state.rawValue;

    if (!val.length) {
      if (container.childElementCount !== 1 || !container.firstElementChild?.classList.contains('is-placeholder')) {
        container.textContent = '';
        const placeholder = document.createElement('span');
        placeholder.className = 'is-placeholder';
        placeholder.textContent = 'Enter passphrase…';
        container.appendChild(placeholder);
      }
      return;
    }

    if (container.firstElementChild?.classList.contains('is-placeholder')) {
      container.removeChild(container.firstElementChild);
    }

    while (container.childElementCount > val.length) {
      container.removeChild(container.lastElementChild);
    }

    for (let i = 0; i < val.length; i++) {
      const ch = val[i];
      let span = container.children[i];
      const isNew = !span;

      if (isNew) {
        span = document.createElement('span');
        span.addEventListener('animationend', () => span.classList.remove('ink-stamp'));
        container.appendChild(span);
      }

      let nextClass = 'ink-dot';
      let nextText = '•';

      if (ch === ' ') {
        nextClass = 'ink-space';
        nextText = '\u00A0';
      } else if (state.isRevealed || i === state.lastRevealedIndex) {
        nextClass = 'ink-char';
        nextText = ch;
      }

      if (span.textContent !== nextText) {
        span.textContent = nextText;
      }

      const wantStamp = isNew && i === stampedIndex && !prefersReducedMotion();
      const targetClass = wantStamp ? `${nextClass} ink-stamp` : nextClass;
      if (span.className !== targetClass) {
        span.className = targetClass;
      }
    }

    container.scrollLeft = container.scrollWidth;
  }

  function setPassphraseValue(nextVal, { revealNewest = false } = {}) {
    const clamped = String(nextVal || '').slice(0, MAX_LEN);
    const grew = clamped.length > state.rawValue.length;
    state.rawValue = clamped;

    if (el.gateInput && el.gateInput.value !== clamped) {
      el.gateInput.value = clamped;
    }

    clearMaskTimer();
    let stampedIndex = -1;

    if (revealNewest && grew) {
      stampedIndex = clamped.length - 1;
      if (!state.isRevealed) {
        state.lastRevealedIndex = stampedIndex;
        state.maskTimer = setTimeout(() => {
          state.lastRevealedIndex = -1;
          state.maskTimer = null;
          renderVisualInput(-1);
        }, MASK_DELAY_MS);
      }
    } else {
      state.lastRevealedIndex = -1;
    }

    renderVisualInput(stampedIndex);
  }

  function appendPassphraseChar(ch) {
    if (state.isUnlocking) return;
    if (state.rawValue.length >= MAX_LEN) {
      triggerHaptic([12, 24, 12]);
      return;
    }
    setPassphraseValue(state.rawValue + ch, { revealNewest: true });
  }

  function backspacePassphrase() {
    if (state.isUnlocking || !state.rawValue.length) return;
    setPassphraseValue(state.rawValue.slice(0, -1), { revealNewest: false });
  }

  function clearPassphrase() {
    if (state.isUnlocking) return;
    setPassphraseValue('', { revealNewest: false });
  }

  function setKeypadOpen(open) {
    state.keypadOpen = Boolean(open);

    if (el.customKeypad) {
      el.customKeypad.hidden = !state.keypadOpen;
      el.customKeypad.classList.toggle('is-visible', state.keypadOpen);
      el.customKeypad.setAttribute('aria-hidden', String(!state.keypadOpen));
    }
    if (el.keypadToggleBtn) {
      el.keypadToggleBtn.setAttribute('aria-expanded', String(state.keypadOpen));
    }
    if (el.magicInputShell) {
      el.magicInputShell.classList.toggle('custom-typing', state.keypadOpen && !state.useSystemKeyboard);
    }

    scheduleLayoutAndKeypad();
    setTimeout(scheduleLayoutAndKeypad, 220);
  }

  function setSystemKeyboardMode(enabled) {
    state.useSystemKeyboard = Boolean(enabled);
    if (!el.gateInput) return;

    if (state.useSystemKeyboard) {
      setKeypadOpen(false);
      el.gateInput.removeAttribute('readonly');
      el.gateInput.setAttribute('inputmode', 'text');
      el.gateInput.focus();
      if (el.sysKeyboardToggle) {
        el.sysKeyboardToggle.setAttribute('aria-pressed', 'true');
        el.sysKeyboardToggle.textContent = 'Use custom keypad';
      }
      el.magicInputShell?.classList.remove('custom-typing');
    } else {
      el.gateInput.setAttribute('readonly', 'readonly');
      el.gateInput.setAttribute('inputmode', 'none');
      el.gateInput.blur();
      if (el.sysKeyboardToggle) {
        el.sysKeyboardToggle.setAttribute('aria-pressed', 'false');
        el.sysKeyboardToggle.textContent = 'Use system keyboard';
      }
    }

    scheduleLayoutAndKeypad();
  }

  let lastPointerKeyTime = 0;

  function handleKeypadPress(keyEl, source = 'pointer') {
    if (!keyEl || state.isUnlocking) return;
    const now = performance.now();
    if (source === 'click' && now - lastPointerKeyTime < 420) return;
    if (source === 'pointer') lastPointerKeyTime = now;

    const row = keyEl.dataset.row || '2';
    const action = keyEl.dataset.action;
    const charKey = keyEl.dataset.key;

    keyEl.classList.add('is-pressed');
    setTimeout(() => keyEl.classList.remove('is-pressed'), 130);

    audio.playKeyThock(row);
    triggerHaptic(8);

    if (action === 'back') {
      backspacePassphrase();
    } else if (action === 'clear') {
      clearPassphrase();
    } else if (action === 'space') {
      appendPassphraseChar(' ');
    } else if (action === 'enter') {
      tryUnlock();
    } else if (charKey) {
      appendPassphraseChar(charKey);
    }
  }

  /* ------------------------------------------------------------------------
     14. Riddles & Unlock Sequence
     ------------------------------------------------------------------------ */
  function revealNextRiddle() {
    state.riddleIndex = (state.riddleIndex + 1) % RIDDLE_HINTS.length;
    const countLabel = `Riddle ${state.riddleIndex + 1}/${RIDDLE_HINTS.length}`;

    if (el.riddleCounter) {
      el.riddleCounter.textContent = countLabel;
      el.riddleCounter.hidden = false;
    }
    if (el.gateHint) {
      el.gateHint.textContent = RIDDLE_HINTS[state.riddleIndex];
      el.gateHint.hidden = false;
    }
    audio.playKeyThock(1);
    triggerHaptic(10);
  }

  function fireUnlockEffectsFromCard() {
    if (!el.gateCard || prefersReducedMotion()) return;
    const rect = el.gateCard.getBoundingClientRect();
    const cx = Math.round(rect.left + rect.width / 2);
    const cy = Math.round(rect.top + rect.height / 2);

    if (el.unlockShockwave) {
      el.unlockShockwave.style.left = `${cx}px`;
      el.unlockShockwave.style.top = `${cy}px`;
      el.unlockShockwave.classList.remove('is-active');
      void el.unlockShockwave.offsetWidth;
      el.unlockShockwave.classList.add('is-active');
    }

    if (el.irisAperture) {
      el.irisAperture.style.setProperty('--ix', `${cx}px`);
      el.irisAperture.style.setProperty('--iy', `${cy}px`);
      el.irisAperture.classList.remove('is-active');
      void el.irisAperture.offsetWidth;
      el.irisAperture.classList.add('is-active');
    }
  }

  function triggerFilmBurn() {
    if (!el.filmBurn || prefersReducedMotion()) return;
    el.filmBurn.classList.remove('is-active');
    void el.filmBurn.offsetWidth;
    el.filmBurn.classList.add('is-active');
    setTimeout(() => {
      el.filmBurn?.classList.remove('is-active');
    }, 760);
  }

  function tryUnlock() {
    if (state.isUnlocking || state.isTransitioning) return;

    const candidate = state.rawValue.trim();
    if (!candidate) {
      if (el.gateStatus) el.gateStatus.textContent = 'Enter a passphrase to unseal the vault.';
      audio.playDeadboltClunk();
      triggerCardShake();
      return;
    }

    if (!isValidPassphrase(candidate)) {
      const msg = WRONG_RESPONSES[state.wrongAttempts % WRONG_RESPONSES.length];
      state.wrongAttempts += 1;
      if (el.gateStatus) el.gateStatus.textContent = msg;
      audio.playDeadboltClunk();
      triggerCardShake();
      triggerHaptic([18, 40, 18]);
      return;
    }

    state.isUnlocking = true;
    state.isNicknameVerified = true;
    safeSetStorage(STORAGE_KEYS.verified, '1');

    setKeypadOpen(false);
    setRevealState(false);
    el.gateInput?.blur();

    if (el.gateStatus) el.gateStatus.textContent = 'Vault unsealed. Entering projection room…';

    el.gateWrapper?.classList.add('unlock-glow');

    audio.playUnlockSequence();
    triggerHaptic([15, 30, 25]);
    fireUnlockEffectsFromCard();
    triggerFilmBurn();

    setTimeout(() => {
      document.dispatchEvent(
        new CustomEvent('sas:gate-unlocked', { detail: { verified: true } })
      );
    }, prefersReducedMotion() ? 180 : 720);
  }

  /* ------------------------------------------------------------------------
     15. Feature Terminal Renderer
     ------------------------------------------------------------------------ */
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function renderTitleCard() {
    if (!el.featureStage) return;
    const card = document.createElement('div');
    card.className = 'title-card';
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', 'Moonlit Whispers Title Card');
    card.innerHTML = `
      <p class="title-card-kicker">SECRET ANIMATION STUDIOS PRESENTS</p>
      <h2 class="title-card-heading">Moonlit Whispers</h2>
      <div class="title-card-rule" aria-hidden="true"></div>
      <p class="title-card-note">Module I · Projection Ready</p>
    `;
    el.featureStage.appendChild(card);
  }

  function renderFeatureTerminal() {
    if (!el.featureStage || state.featureRendered) return;
    state.featureRendered = true;

    const cfg = window.SAS_CONFIG || {};
    const movieSrc = typeof cfg.MOVIE_SRC === 'string' ? cfg.MOVIE_SRC.trim() : '';
    const posterSrc = typeof cfg.MOVIE_POSTER === 'string' ? cfg.MOVIE_POSTER.trim() : '';

    el.featureStage.innerHTML = '';

    if (movieSrc) {
      const wrap = document.createElement('div');
      wrap.className = 'feature-player';

      const video = document.createElement('video');
      video.className = 'feature-video';
      video.src = movieSrc;
      if (posterSrc) video.poster = posterSrc;
      video.controls = false;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', 'Moonlit Whispers — Feature Short');

      const controls = document.createElement('div');
      controls.className = 'player-controls';
      controls.innerHTML = `
        <input class="player-scrub" type="range" min="0" max="100" step="0.1" value="0" aria-label="Seek timeline" />
        <div class="player-bar">
          <div class="player-group">
            <button type="button" class="player-btn" data-paction="toggle" aria-label="Play or pause">Play</button>
            <button type="button" class="player-btn" data-paction="back10" aria-label="Back 10 seconds">-10s</button>
            <button type="button" class="player-btn" data-paction="fwd10" aria-label="Forward 10 seconds">+10s</button>
          </div>
          <span class="player-time">0:00 / 0:00</span>
          <div class="player-group">
            <button type="button" class="player-btn" data-paction="fs" aria-label="Toggle video fullscreen">
              <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
            </button>
          </div>
        </div>
      `;

      wrap.appendChild(video);
      wrap.appendChild(controls);
      el.featureStage.appendChild(wrap);

      const scrub = $('.player-scrub', controls);
      const timeLabel = $('.player-time', controls);
      const toggleBtn = $('[data-paction="toggle"]', controls);
      const backBtn = $('[data-paction="back10"]', controls);
      const fwdBtn = $('[data-paction="fwd10"]', controls);
      const fsBtn = $('[data-paction="fs"]', controls);

      const syncTimeUI = () => {
        const dur = video.duration || 0;
        const cur = video.currentTime || 0;
        timeLabel.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
        if (dur > 0) scrub.value = String((cur / dur) * 100);
      };

      const togglePlay = () => {
        if (video.paused) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      };

      video.addEventListener('click', togglePlay);
      toggleBtn.addEventListener('click', togglePlay);
      video.addEventListener('play', () => { toggleBtn.textContent = 'Pause'; });
      video.addEventListener('pause', () => { toggleBtn.textContent = 'Play'; });
      video.addEventListener('loadedmetadata', syncTimeUI);
      video.addEventListener('timeupdate', syncTimeUI);

      video.addEventListener('error', () => {
        wrap.remove();
        renderTitleCard();
      });

      video.addEventListener('waiting', () => {
        toggleBtn.textContent = 'Loading...';
        toggleBtn.disabled = true;
      });

      video.addEventListener('canplay', () => {
        toggleBtn.textContent = video.paused ? 'Play' : 'Pause';
        toggleBtn.disabled = false;
      });

      video.addEventListener('ended', () => {
        if ($('[data-paction="replay"]', controls)) return;
        const replayBtn = document.createElement('button');
        replayBtn.type = 'button';
        replayBtn.className = 'player-btn';
        replayBtn.dataset.paction = 'replay';
        replayBtn.textContent = 'Replay';
        replayBtn.setAttribute('aria-label', 'Replay video');
        replayBtn.addEventListener('click', () => {
          replayBtn.remove();
          video.currentTime = 0;
          video.play().catch(() => {});
        });
        controls.appendChild(replayBtn);
      });

      backBtn.addEventListener('click', () => {
        video.currentTime = Math.max(0, (video.currentTime || 0) - 10);
      });
      fwdBtn.addEventListener('click', () => {
        const dur = video.duration || 0;
        video.currentTime = Math.min(dur || video.currentTime + 10, (video.currentTime || 0) + 10);
      });
      scrub.addEventListener('input', () => {
        const dur = video.duration || 0;
        if (dur > 0) video.currentTime = (Number(scrub.value) / 100) * dur;
      });
      fsBtn.addEventListener('click', () => {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (wrap.requestFullscreen) {
          wrap.requestFullscreen().catch(() => {});
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      });
    } else {
      renderTitleCard();
    }
  }

  /* ------------------------------------------------------------------------
     16. Screen Router
     ------------------------------------------------------------------------ */
  function clearIntroAutoTimer() {
    if (state.introAutoTimer) {
      clearTimeout(state.introAutoTimer);
      state.introAutoTimer = null;
    }
  }

  function clearHeadphonesTimer() {
    if (state.headphonesTimer) {
      clearTimeout(state.headphonesTimer);
      state.headphonesTimer = null;
    }
  }

  function updateResumeControls() {
    const canResume = state.isNicknameVerified;
    if (el.resumeBanner) {
      el.resumeBanner.hidden = !(canResume && state.currentScreen === 'gate');
    }
    if (el.utilResumeBtn) {
      el.utilResumeBtn.hidden = !(canResume && state.currentScreen !== 'feature');
    }
    if (el.utilResetFlowBtn) {
      el.utilResetFlowBtn.hidden = state.currentScreen === 'intro' && !canResume;
    }
    if (el.utilResetLayoutBtn) {
      el.utilResetLayoutBtn.hidden = state.currentScreen !== 'gate';
    }
  }

  function showScreen(targetScreen, { pushHistory = true, skipBurn = false, silent = false } = {}) {
    if (!VALID_SCREENS.includes(targetScreen)) return;
    if (state.isTransitioning && targetScreen !== state.currentScreen) return;

    const changingScreen = targetScreen !== state.currentScreen;
    state.isTransitioning = true;
    clearIntroAutoTimer();
    clearHeadphonesTimer();

    if (changingScreen) {
      if (!skipBurn) triggerFilmBurn();
      if (!silent) audio.playProjectorClatter();
    }

    if (targetScreen === 'gate') {
      state.isUnlocking = false;
      el.gateWrapper?.classList.remove('unlock-glow');
      el.cardMotion?.classList.remove('shake', 'haptic-pulse');
    } else {
      setKeypadOpen(false);
    }

    Object.entries(el.screens).forEach(([name, node]) => {
      if (!node) return;
      const active = name === targetScreen;
      node.classList.toggle('is-active', active);
      node.setAttribute('aria-hidden', String(!active));
    });

    state.currentScreen = targetScreen;
    safeSetStorage(STORAGE_KEYS.screen, targetScreen);

    syncSkyForScreen(targetScreen);
    updateResumeControls();

    if (pushHistory) {
      try {
        history.pushState({ screen: targetScreen }, '', `#${targetScreen}`);
      } catch {}
    }

    if (targetScreen === 'gate') {
      scheduleLayoutAndKeypad();
    } else if (targetScreen === 'headphones') {
      state.headphonesTimer = setTimeout(() => {
        state.headphonesTimer = null;
        if (state.currentScreen === 'headphones') {
          showScreen('feature', { pushHistory: true });
        }
      }, prefersReducedMotion() ? 1400 : HEADPHONES_BEAT_MS);
    } else if (targetScreen === 'feature') {
      renderFeatureTerminal();
      if (!state.module1CompleteDispatched) {
        state.module1CompleteDispatched = true;
        window.dispatchEvent(new CustomEvent('sas:module1-complete'));
      }
    }

    const heading = el.headings[targetScreen];
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      requestAnimationFrame(() => heading.focus({ preventScroll: true }));
    }

    setTimeout(() => {
      state.isTransitioning = false;
    }, 180);
  }

  function startIntroAutoAdvance() {
    clearIntroAutoTimer();
    state.introAutoTimer = setTimeout(() => {
      state.introAutoTimer = null;
      if (state.currentScreen === 'intro' && !state.isTransitioning) {
        showScreen('gate', { pushHistory: true });
      }
    }, prefersReducedMotion() ? 2400 : INTRO_AUTO_MS);
  }

  /* ------------------------------------------------------------------------
     17. Utility Rail Actions
     ------------------------------------------------------------------------ */
  function syncMuteUI() {
    if (!el.utilMuteBtn) return;
    el.utilMuteBtn.setAttribute('aria-pressed', String(state.muted));
    el.utilMuteBtn.setAttribute('aria-label', state.muted ? 'Unmute audio' : 'Mute audio');
    el.utilMuteBtn.classList.toggle('is-muted', state.muted);
    audio.syncMuteGain();
  }

  function toggleMute() {
    state.muted = !state.muted;
    safeSetStorage(STORAGE_KEYS.muted, state.muted ? '1' : '0');
    syncMuteUI();
    showToast(state.muted ? 'Audio muted.' : 'Audio enabled.');
  }

  function syncFullscreenUI() {
    if (!el.utilFsBtn) return;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    el.utilFsBtn.classList.toggle('is-fullscreen', isFs);
    el.utilFsBtn.setAttribute('aria-pressed', String(isFs));
    el.utilFsBtn.setAttribute('aria-label', isFs ? 'Exit fullscreen' : 'Enter fullscreen');
  }

  async function toggleFullscreen() {
    if (isIOSSafari() && !document.fullscreenEnabled) {
      showIOSCoachMarkIfNeeded(true);
      return;
    }

    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
          document.documentElement.webkitRequestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch {
      showToast('Fullscreen is unavailable in this browser.');
    }
  }

  function startOverFromBeginning() {
    clearIntroAutoTimer();
    clearHeadphonesTimer();
    setRevealState(false);
    state.isUnlocking = false;
    state.isNicknameVerified = false;
    state.wrongAttempts = 0;
    state.riddleIndex = -1;
    clearPassphrase();

    safeSetStorage(STORAGE_KEYS.verified, '0');
    safeSetStorage(STORAGE_KEYS.screen, 'intro');

    if (el.gateStatus) el.gateStatus.textContent = '';
    if (el.gateHint) {
      el.gateHint.textContent = '';
      el.gateHint.hidden = true;
    }
    if (el.riddleCounter) el.riddleCounter.hidden = true;

    resetCardLayout(false);
    showScreen('intro', { pushHistory: true });
    startIntroAutoAdvance();
  }

  /* ------------------------------------------------------------------------
     18. PWA Service Worker Registration
     ------------------------------------------------------------------------ */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        const promptUpdate = (worker) => {
          state.swWaitingWorker = worker;
          showToast('A fresh studio build is ready.', {
            actionLabel: 'Update',
            duration: 0,
            onAction: () => {
              state.swWaitingWorker?.postMessage({ type: 'SKIP_WAITING' });
            },
          });
        };

        if (reg.waiting) promptUpdate(reg.waiting);

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              promptUpdate(installing);
            }
          });
        });
      })
      .catch(() => {});

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }

  /* ------------------------------------------------------------------------
     19. Event Wiring
     ------------------------------------------------------------------------ */
  function bindEvents() {
    const handleFirstIntroGesture = () => {
      if (state.introAudioTriggered) return;
      state.introAudioTriggered = true;
      if (state.currentScreen === 'intro') {
        audio.playIntroSubSwell();
      }
      document.removeEventListener('pointerdown', handleFirstIntroGesture);
      document.removeEventListener('keydown', handleFirstIntroGesture);
    };
    document.addEventListener('pointerdown', handleFirstIntroGesture, { passive: true });
    document.addEventListener('keydown', handleFirstIntroGesture);

    el.enterGateBtn?.addEventListener('click', () => {
      clearIntroAutoTimer();
      if (state.currentScreen !== 'intro' || state.isTransitioning) return;
      audio.playMnemonic();
      showScreen('gate', { pushHistory: true });
    });

    document.addEventListener('sas:gate-unlocked', () => {
      if (state.currentScreen !== 'gate') return;
      showScreen('headphones', { pushHistory: true, skipBurn: true });
    });

    el.cardMotion?.addEventListener('animationend', (e) => {
      if (e.target !== el.cardMotion) return;
      el.cardMotion.classList.remove('haptic-pulse', 'shake');
    });

    el.unlockShockwave?.addEventListener('animationend', () => {
      el.unlockShockwave.classList.remove('is-active');
    });
    el.irisAperture?.addEventListener('animationend', () => {
      el.irisAperture.classList.remove('is-active');
    });

    el.magicInputShell?.addEventListener('click', (e) => {
      if (e.target === el.toggleRevealBtn || el.toggleRevealBtn?.contains(e.target)) return;
      if (state.useSystemKeyboard) {
        el.gateInput?.focus();
      } else {
        setKeypadOpen(true);
      }
    });

    el.gateInput?.addEventListener('input', (e) => {
      if (!state.useSystemKeyboard) return;
      setPassphraseValue(e.target.value, { revealNewest: true });
    });

    el.gateInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        tryUnlock();
      }
    });

    el.toggleRevealBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      setRevealState(!state.isRevealed);
    });

    el.sysKeyboardToggle?.addEventListener('click', () => {
      setSystemKeyboardMode(!state.useSystemKeyboard);
    });

    el.unlockBtn?.addEventListener('click', () => tryUnlock());
    el.riddleBtn?.addEventListener('click', () => revealNextRiddle());
    el.keypadToggleBtn?.addEventListener('click', () => {
      if (state.useSystemKeyboard) {
        setSystemKeyboardMode(false);
        setKeypadOpen(true);
      } else {
        setKeypadOpen(!state.keypadOpen);
      }
    });

    el.resumeFeatureBtn?.addEventListener('click', () => {
      showScreen('feature', { pushHistory: true });
    });
    el.startOverBtn?.addEventListener('click', () => startOverFromBeginning());

    if (el.customKeypad) {
      el.customKeypad.addEventListener('pointerdown', (e) => {
        const keyEl = e.target.closest('.kp-key');
        if (!keyEl) return;
        e.preventDefault();
        handleKeypadPress(keyEl, 'pointer');
      });

      el.customKeypad.addEventListener('click', (e) => {
        const keyEl = e.target.closest('.kp-key');
        if (!keyEl) return;
        handleKeypadPress(keyEl, 'click');
      });
    }

    document.addEventListener('keydown', (e) => {
      if (state.currentScreen !== 'gate' || state.isUnlocking) return;
      if (state.useSystemKeyboard && document.activeElement === el.gateInput) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        tryUnlock();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        audio.playKeyThock(3);
        backspacePassphrase();
      } else if (e.key === 'Escape' && state.keypadOpen) {
        e.preventDefault();
        setKeypadOpen(false);
      } else if (/^[a-zA-Z0-9 .\-/]$/.test(e.key)) {
        e.preventDefault();
        audio.playKeyThock(2);
        appendPassphraseChar(e.key.toLowerCase());
      }
    });

    document.addEventListener('paste', (e) => {
      if (state.currentScreen !== 'gate' || state.isUnlocking) return;
      if (state.useSystemKeyboard && document.activeElement === el.gateInput) return;
      const pasted = e.clipboardData?.getData('text') || '';
      if (!pasted) return;
      e.preventDefault();
      setPassphraseValue(state.rawValue + pasted.replace(/[\r\n]+/g, ' '), {
        revealNewest: false,
      });
    });

    el.utilResumeBtn?.addEventListener('click', () => showScreen('feature', { pushHistory: true }));
    el.utilResetFlowBtn?.addEventListener('click', () => startOverFromBeginning());
    el.utilResetLayoutBtn?.addEventListener('click', () => resetCardLayout(true));
    el.utilMuteBtn?.addEventListener('click', () => toggleMute());
    el.utilFsBtn?.addEventListener('click', () => toggleFullscreen());
    el.dismissCoachBtn?.addEventListener('click', () => dismissIOSCoachMark());

    document.addEventListener('fullscreenchange', syncFullscreenUI);
    document.addEventListener('webkitfullscreenchange', syncFullscreenUI);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      if (el.utilInstallBtn) el.utilInstallBtn.hidden = false;
    });

    el.utilInstallBtn?.addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice.catch(() => {});
      state.deferredInstallPrompt = null;
      el.utilInstallBtn.hidden = true;
    });

    window.addEventListener('popstate', (e) => {
      const target = e.state?.screen;
      if (target && VALID_SCREENS.includes(target)) {
        showScreen(target, { pushHistory: false, skipBurn: true });
      } else if (state.currentScreen !== 'intro') {
        const prevMap = { feature: 'gate', headphones: 'gate', gate: 'intro' };
        showScreen(prevMap[state.currentScreen] || 'intro', {
          pushHistory: false,
          skipBurn: true,
        });
      }
    });

    window.addEventListener('resize', () => {
      sky.resize();
      scheduleLayoutAndKeypad();
    });
    window.addEventListener('orientationchange', () => {
      setTimeout(() => {
        sky.resize();
        scheduleLayoutAndKeypad();
      }, 120);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleLayoutAndKeypad);
      window.visualViewport.addEventListener('scroll', scheduleClampCard);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        sky.stop();
        clearMaskTimer();
        clearIntroAutoTimer();
      } else {
        syncSkyForScreen(state.currentScreen);
        if (state.currentScreen === 'intro') startIntroAutoAdvance();
      }
    });

    window.addEventListener('pagehide', () => {
      sky.stop();
      clearMaskTimer();
      stopRevealCountdown();
      clearIntroAutoTimer();
      clearHeadphonesTimer();
    });

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        audio.ensureContext();
        sky.resize();
        syncSkyForScreen(state.currentScreen);
        scheduleLayoutAndKeypad();
      }
    });

    window.addEventListener('sas:module1-complete', () => {
      console.log('[SAS] Module 1 complete. Ready for Module 2.');
    });
  }

  /* ------------------------------------------------------------------------
     20. Boot Sequence
     ------------------------------------------------------------------------ */
  function boot() {
    document.body.setAttribute('data-sas-module', '1');
    runMatcherSelfCheck();

    state.muted = safeGetStorage(STORAGE_KEYS.muted) === '1';
    state.isNicknameVerified = safeGetStorage(STORAGE_KEYS.verified) === '1';
    const savedScreen = safeGetStorage(STORAGE_KEYS.screen);

    syncMuteUI();
    syncFullscreenUI();
    renderVisualInput(-1);
    bindGlassRefraction();
    bindDragAndResize();
    bindEvents();
    registerServiceWorker();
    showIOSCoachMarkIfNeeded(false);

    let bootScreen = 'intro';
    if (state.isNicknameVerified && savedScreen === 'feature') {
      bootScreen = 'feature';
    } else if (savedScreen === 'gate') {
      bootScreen = 'gate';
    }

    try {
      history.replaceState({ screen: bootScreen }, '', `#${bootScreen}`);
    } catch {}

    showScreen(bootScreen, { pushHistory: false, skipBurn: true, silent: true });

    if (bootScreen === 'intro') {
      startIntroAutoAdvance();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
