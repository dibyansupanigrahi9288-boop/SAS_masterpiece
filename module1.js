/* ==========================================================================
   Secret Animation Studios — Module 1 ("Unlock Your Story")
   Final Production Build (Parts 1–8 + P1–P7 + F1–F5 Complete)
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration, Constants & Functional Keys
     ------------------------------------------------------------------------ */
  const MAX_LEN = 42;
  const MASK_DELAY_MS = 650;
  const REVEAL_AUTO_MASK_SEC = 6;
  const HEADPHONES_BEAT_MS = 3200;
  const BOOT_IDENT_HOLD_END_MS = 3250;
  const BOOT_REDUCED_HOLD_END_MS = 1750;
  const MAX_AUDIO_VOICES = 8;

  const STORAGE_KEYS = Object.freeze({
    verified: 'sas_isNicknameVerified',
    screen: 'sas_currentScreen',
    muted: 'sas_muted',
    featureTime: 'sas_feature_time',
  });

  // Functional matching keys ONLY — never rendered in any visible UI copy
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
    bootLightWave: $('#bootLightWave'),
    offlineBadge: $('#offlineBadge'),

    utilResumeBtn: $('#utilResumeBtn'),
    utilResetFlowBtn: $('#utilResetFlowBtn'),
    utilResetLayoutBtn: $('#utilResetLayoutBtn'),
    utilMuteBtn: $('#utilMuteBtn'),

    toast: $('#toast'),
    toastText: $('#toastText'),
    toastActionBtn: $('#toastActionBtn'),

    screens: {
      intro: $('#studioBoot'),
      gate: $('#screenGate'),
      headphones: $('#screenHeadphones'),
      feature: $('#screenFeature'),
    },
    headings: {
      intro: $('#bootHeading'),
      gate: $('#gateHeading'),
      headphones: $('#headphonesHeading'),
      feature: $('#featureHeading'),
    },

    studioBoot: $('#studioBoot'),
    bootInvite: $('#bootInvite'),
    bootIdent: $('#bootIdent'),
    bootCrestGlint: $('.boot-crest-glint'),

    gateStage: $('#gateStage'),
    vaultColumn: $('#vaultColumn'),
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
    magicCaret: $('#magicCaret'),
    toggleRevealBtn: $('#toggleRevealBtn'),
    autoMaskRow: $('#autoMaskRow'),
    autoMaskLabel: $('#autoMaskLabel'),
    autoMaskFill: $('#autoMaskFill'),
    inputMetaRow: $('#inputMetaRow'),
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
    endScreeningBtn: $('#endScreeningBtn'),

    exitModal: $('#exitModal'),
    exitModalBackdrop: $('#exitModalBackdrop'),
    exitModalTitle: $('#exitModalTitle'),
    exitStepAsk: $('#exitStepAsk'),
    exitStepConfirm: $('#exitStepConfirm'),
    exitStepGuide: $('#exitStepGuide'),
    exitGuideCopy: $('#exitGuideCopy'),
    exitInstallYesBtn: $('#exitInstallYesBtn'),
    exitInstallNoBtn: $('#exitInstallNoBtn'),
    exitTriggerPromptBtn: $('#exitTriggerPromptBtn'),
    exitSkipConfirmBtn: $('#exitSkipConfirmBtn'),
    exitGuideDoneBtn: $('#exitGuideDoneBtn'),

    curtainClosing: $('#curtainClosing'),
    curtainEndedCard: $('#curtainEndedCard'),
    curtainBackBtn: $('#curtainBackBtn'),
    curtainReenterBtn: $('#curtainReenterBtn'),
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
    keyboardMode: 'none', // 'none' | 'custom' | 'system'
    maskTimer: null,
    revealCountdownTimer: null,
    revealRemainingSec: 0,
    lastRevealedIndex: -1,
    wrongAttempts: 0,
    riddleIndex: -1,
    shellFallbackTaps: [],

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
    cachedSafeTop: 0,

    bootTimers: [],
    headphonesTimer: null,
    toastTimer: null,
    hapticFallbackTimer: null,
    shakeFallbackTimer: null,
    settlingTimer: null,
    controlsHideTimer: null,

    muted: false,
    deferredInstallPrompt: null,
    appInstalled: false,
    swWaitingWorker: null,
    featureRendered: false,
    module1CompleteDispatched: false,

    wasFullscreen: false,
    lastFsExitAt: 0,
    fsDeliberateExit: false,
  };

  /* ------------------------------------------------------------------------
     4. Environment, Safe Area DOM Probe (HIGH-001) & Storage Helpers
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

  function safeRemoveStorage(key) {
    try {
      window.localStorage.removeItem(key);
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

  // HIGH-001: Real DOM probe so env(safe-area-inset-top) resolves to real px
  function refreshSafeAreaInsetTop() {
    if (!document.body) return 0;
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none;';
    document.body.appendChild(probe);
    const measured = probe.getBoundingClientRect().height;
    probe.remove();
    state.cachedSafeTop = Number.isFinite(measured) ? Math.round(measured) : 0;
    return state.cachedSafeTop;
  }

  function getSafeAreaInsetTop() {
    return state.cachedSafeTop || 0;
  }

  /* ------------------------------------------------------------------------
     5. Passphrase Matcher (LOW-002 curly apostrophe fix) & Dev Self-Check
     ------------------------------------------------------------------------ */
  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .trim()
      .replace(/['\u2018\u2019`]/g, '')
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
     6. Web Audio Synthesizer (CRITICAL-001/002 + Part 7 Full Sound Design)
     - 8-voice polyphony cap with oldest-voice eviction
     - Shared 185ms damped room delay bus
     - Resumes both 'suspended' and 'interrupted' (iOS Safari)
     ------------------------------------------------------------------------ */
  const audio = (() => {
    let ctx = null;
    let masterGain = null;
    let roomSend = null;
    const activeVoices = new Set();

    function registerVoice(node) {
      if (activeVoices.size >= MAX_AUDIO_VOICES) {
        const oldest = activeVoices.values().next().value;
        if (oldest) {
          activeVoices.delete(oldest);
          try { oldest.stop(); } catch {}
          try { oldest.disconnect(); } catch {}
        }
      }
      activeVoices.add(node);
      node.onended = () => {
        activeVoices.delete(node);
        try { node.disconnect(); } catch {}
      };
      return node;
    }

    function ensureContext() {
      if (state.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = state.muted ? 0 : 0.74;
        masterGain.connect(ctx.destination);

        roomSend = ctx.createGain();
        roomSend.gain.value = 0.24;
        const delay = ctx.createDelay(0.5);
        delay.delayTime.value = 0.185;
        const damp = ctx.createBiquadFilter();
        damp.type = 'lowpass';
        damp.frequency.value = 1850;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.32;

        roomSend.connect(delay);
        delay.connect(damp);
        damp.connect(masterGain);
        damp.connect(feedback);
        feedback.connect(delay);
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function suspendContext() {
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    }

    function syncMuteGain() {
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(state.muted ? 0 : 0.74, ctx.currentTime, 0.02);
      }
    }

    function playStudioSonicLogo() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;

      const sub = registerVoice(c.createOscillator());
      const subGain = c.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(55, now);
      sub.frequency.exponentialRampToValueAtTime(73.42, now + 1.45);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.exponentialRampToValueAtTime(0.22, now + 0.9);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
      sub.connect(subGain);
      subGain.connect(masterGain);
      sub.start(now);
      sub.stop(now + 2.55);

      [293.66, 369.99, 440.0, 587.33].forEach((freq, i) => {
        const t = now + 0.35 + i * 0.18;
        const osc = registerVoice(c.createOscillator());
        const g = c.createGain();
        osc.type = i === 3 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.085, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
        osc.connect(g);
        g.connect(masterGain);
        if (roomSend) g.connect(roomSend);
        osc.start(t);
        osc.stop(t + 1.5);
      });
    }

    function playProjectorClatter() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      [0, 0.042, 0.084].forEach((offset, idx) => {
        const t = now + offset;
        const osc = registerVoice(c.createOscillator());
        const g = c.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(240 - idx * 24, t);
        osc.frequency.exponentialRampToValueAtTime(74, t + 0.024);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 620;
        g.gain.setValueAtTime(0.048, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
        osc.connect(lp);
        lp.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.034);
      });
    }

    function playKeyThock(row = 2) {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      const clampedRow = Math.max(0, Math.min(4, Number(row) || 0));
      const baseFreq = 158 + clampedRow * 22;
      const osc = registerVoice(c.createOscillator());
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(66, now + 0.042);
      g.gain.setValueAtTime(0.085, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.056);
    }

    function playDeadboltClunk() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      [138, 90].forEach((freq, idx) => {
        const t = now + idx * 0.082;
        const osc = registerVoice(c.createOscillator());
        const g = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.09);
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 310;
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

      const latch = registerVoice(c.createOscillator());
      const lg = c.createGain();
      latch.type = 'triangle';
      latch.frequency.setValueAtTime(620, now);
      latch.frequency.exponentialRampToValueAtTime(190, now + 0.055);
      lg.gain.setValueAtTime(0.12, now);
      lg.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      latch.connect(lg);
      lg.connect(masterGain);
      latch.start(now);
      latch.stop(now + 0.07);

      [293.66, 369.99, 440.0].forEach((freq, i) => {
        const t = now + 0.09 + i * 0.1;
        const osc = registerVoice(c.createOscillator());
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.1, t + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
        osc.connect(g);
        g.connect(masterGain);
        if (roomSend) g.connect(roomSend);
        osc.start(t);
        osc.stop(t + 1.0);
      });

      [587.33, 880.0].forEach((freq, i) => {
        const t = now + 0.36 + i * 0.08;
        const osc = registerVoice(c.createOscillator());
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.068, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
        osc.connect(g);
        g.connect(masterGain);
        if (roomSend) g.connect(roomSend);
        osc.start(t);
        osc.stop(t + 1.2);
      });

      const sub = registerVoice(c.createOscillator());
      const sg = c.createGain();
      const tSub = now + 0.28;
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, tSub);
      sub.frequency.exponentialRampToValueAtTime(73.42, tSub + 0.85);
      sg.gain.setValueAtTime(0.0001, tSub);
      sg.gain.exponentialRampToValueAtTime(0.22, tSub + 0.08);
      sg.gain.exponentialRampToValueAtTime(0.0001, tSub + 1.2);
      sub.connect(sg);
      sg.connect(masterGain);
      sub.start(tSub);
      sub.stop(tSub + 1.25);
    }

    function playExitSoftFade() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      [440.0, 293.66].forEach((freq, i) => {
        const t = now + i * 0.14;
        const osc = registerVoice(c.createOscillator());
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.075, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
        osc.connect(g);
        g.connect(masterGain);
        if (roomSend) g.connect(roomSend);
        osc.start(t);
        osc.stop(t + 0.7);
      });
    }

    function playProjectorShutdown() {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;

      const motor = registerVoice(c.createOscillator());
      const mg = c.createGain();
      motor.type = 'triangle';
      motor.frequency.setValueAtTime(165, now);
      motor.frequency.exponentialRampToValueAtTime(38, now + 0.95);
      mg.gain.setValueAtTime(0.13, now);
      mg.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      motor.connect(mg);
      mg.connect(masterGain);
      motor.start(now);
      motor.stop(now + 1.1);

      const click = registerVoice(c.createOscillator());
      const cg = c.createGain();
      const tClick = now + 0.88;
      click.type = 'square';
      click.frequency.setValueAtTime(420, tClick);
      click.frequency.exponentialRampToValueAtTime(95, tClick + 0.03);
      cg.gain.setValueAtTime(0.06, tClick);
      cg.gain.exponentialRampToValueAtTime(0.0001, tClick + 0.04);
      click.connect(cg);
      cg.connect(masterGain);
      click.start(tClick);
      click.stop(tClick + 0.045);
    }

    return {
      ensureContext,
      suspendContext,
      syncMuteGain,
      playStudioSonicLogo,
      playProjectorClatter,
      playKeyThock,
      playDeadboltClunk,
      playUnlockSequence,
      playExitSoftFade,
      playProjectorShutdown,
    };
  })();

  /* ------------------------------------------------------------------------
     7. Ambient Sky Canvas (Offscreen Bokeh + Part 8.4/8.6 Adaptive Quality)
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
    let lastFrameAt = 0;
    let slowFrames = 0;
    let qualityDegraded = false;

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
      const isLowTier = document.documentElement.dataset.perfTier === 'low';
      const rawCount = Math.max(24, Math.min(58, Math.round((width * height) / 24000)));
      const count = isLowTier ? Math.min(20, rawCount) : rawCount;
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

      if (!qualityDegraded && lastFrameAt > 0) {
        const dt = now - lastFrameAt;
        if (dt > 22 && dt < 250) {
          slowFrames += 1;
          if (slowFrames >= 30) {
            qualityDegraded = true;
            motes = motes.slice(0, Math.max(10, Math.floor(motes.length / 2)));
            shootingStar = null;
            document.documentElement.classList.add('perf-degraded');
          }
        } else {
          slowFrames = 0;
        }
      }
      lastFrameAt = now;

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

      if (!qualityDegraded) {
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
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    }

    function start() {
      if (running || prefersReducedMotion() || document.hidden) return;
      if (!width || !height) resize();
      running = true;
      lastFrameAt = 0;
      slowFrames = 0;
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
     8. Toast & Offline Status Badge (Part 8.5)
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

  function syncOfflineBadge() {
    if (!el.offlineBadge) return;
    el.offlineBadge.hidden = navigator.onLine !== false;
  }

  /* ------------------------------------------------------------------------
     9. Fullscreen-First Architecture (Part 3)
     ------------------------------------------------------------------------ */
  function isDocumentFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function enterExperienceFullscreen() {
    const docEl = document.documentElement;
    try {
      if (!isDocumentFullscreen()) {
        if (docEl.requestFullscreen) {
          const p = docEl.requestFullscreen({ navigationUI: 'hide' });
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else if (docEl.webkitRequestFullscreen) {
          docEl.webkitRequestFullscreen();
        }
      }
    } catch {}
  }

  function handleFullscreenChange() {
    const active = isDocumentFullscreen();
    if (active) {
      state.wasFullscreen = true;
      state.fsDeliberateExit = false;
      return;
    }

    if (state.wasFullscreen && !isStandaloneMode()) {
      const now = Date.now();
      if (now - state.lastFsExitAt <= 2500) {
        state.fsDeliberateExit = true;
      } else {
        state.lastFsExitAt = now;
        if (!state.fsDeliberateExit) {
          showToast('Double-tap anywhere to return to full screen.', {
            actionLabel: 'Fullscreen',
            onAction: () => enterExperienceFullscreen(),
            duration: 4000,
          });
        }
      }
    }
    state.wasFullscreen = false;
  }

  function bindDoubleTapFullscreenReentry() {
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;

    document.addEventListener('pointerup', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (isDocumentFullscreen() || isStandaloneMode() || isIOSSafari()) return;
      if (el.exitModal && !el.exitModal.hidden) return;
      if (el.curtainClosing && !el.curtainClosing.hidden) return;

      const target = e.target;
      if (
        target.closest(
          'button, a, input, textarea, select, video, .gate-card, .custom-keypad, .utility-rail, .toast, .boot-invite'
        )
      ) {
        return;
      }

      const now = Date.now();
      const dx = Math.abs(e.clientX - lastTapX);
      const dy = Math.abs(e.clientY - lastTapY);

      if (now - lastTapTime <= 320 && dx <= 36 && dy <= 36) {
        lastTapTime = 0;
        enterExperienceFullscreen();
      } else {
        lastTapTime = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
      }
    });
  }

  /* ------------------------------------------------------------------------
     10. Studio Boot Sequence (Part 2 + P4 + F1)
     ------------------------------------------------------------------------ */
  function clearBootTimers() {
    while (state.bootTimers.length) {
      clearTimeout(state.bootTimers.pop());
    }
  }

  function startStudioBoot() {
    if (!el.studioBoot || el.studioBoot.dataset.bootPhase !== 'awaiting') return;

    audio.ensureContext();
    enterExperienceFullscreen();

    el.studioBoot.dataset.bootPhase = 'playing';
    if (el.bootIdent) el.bootIdent.setAttribute('aria-hidden', 'false');
    audio.playStudioSonicLogo();

    const reduced = prefersReducedMotion();
    const holdEnd = reduced ? BOOT_REDUCED_HOLD_END_MS : BOOT_IDENT_HOLD_END_MS;

    if (!reduced) {
      state.bootTimers.push(
        setTimeout(() => {
          if (state.currentScreen !== 'intro') return;
          if (el.bootLightWave) {
            el.bootLightWave.classList.remove('is-sweeping');
            void el.bootLightWave.offsetWidth;
            el.bootLightWave.classList.add('is-sweeping');
          }
          if (el.bootCrestGlint) {
            el.bootCrestGlint.classList.remove('is-flashing');
            void el.bootCrestGlint.offsetWidth;
            el.bootCrestGlint.classList.add('is-flashing');
          }
        }, 1220)
      );
    }

    state.bootTimers.push(
      setTimeout(() => {
        if (state.currentScreen !== 'intro') return;
        el.studioBoot.dataset.bootPhase = 'dissolving';
        state.bootTimers.push(
          setTimeout(() => {
            if (state.currentScreen !== 'intro') return;
            el.studioBoot.dataset.bootPhase = 'done';
            showScreen('gate', { pushHistory: true, skipBurn: true, silent: true });
          }, 450)
        );
      }, holdEnd)
    );
  }

  // F1: Recover from interrupted boot ident on visibility restore or bfcache pageshow
  function recoverBootIfInterrupted() {
    const phase = el.studioBoot?.dataset.bootPhase;
    if (state.currentScreen !== 'intro' || (phase !== 'playing' && phase !== 'dissolving')) {
      return;
    }
    clearBootTimers();
    const resumeHold = prefersReducedMotion() ? 600 : 1200;
    state.bootTimers.push(
      setTimeout(() => {
        if (state.currentScreen !== 'intro') return;
        el.studioBoot.dataset.bootPhase = 'dissolving';
        state.bootTimers.push(
          setTimeout(() => {
            if (state.currentScreen !== 'intro') return;
            el.studioBoot.dataset.bootPhase = 'done';
            showScreen('gate', { pushHistory: true, skipBurn: true, silent: true });
          }, 450)
        );
      }, resumeHold)
    );
  }

  /* ------------------------------------------------------------------------
     11. Screen Navigation & Utility Controls
     ------------------------------------------------------------------------ */
  function clearHeadphonesTimer() {
    if (state.headphonesTimer) {
      clearTimeout(state.headphonesTimer);
      state.headphonesTimer = null;
    }
  }

  function startHeadphonesAutoAdvance() {
    clearHeadphonesTimer();
    const delay = prefersReducedMotion() ? 1400 : HEADPHONES_BEAT_MS;
    state.headphonesTimer = setTimeout(() => {
      if (state.currentScreen === 'headphones') {
        showScreen('feature', { pushHistory: true });
      }
    }, delay);
  }

  function triggerFilmBurn() {
    if (!el.filmBurn || prefersReducedMotion()) return;
    el.filmBurn.classList.remove('is-active');
    void el.filmBurn.offsetWidth;
    el.filmBurn.classList.add('is-active');
  }

  function syncUtilityRail() {
    const onGate = state.currentScreen === 'gate';
    const onFeature = state.currentScreen === 'feature';
    const hasCardOffset =
      Math.abs(state.cardX) > 2 ||
      Math.abs(state.cardY) > 2 ||
      state.customWidth !== null ||
      state.customHeight !== null;

    if (el.utilResumeBtn) {
      el.utilResumeBtn.hidden = !(state.isNicknameVerified && onGate);
    }
    if (el.utilResetFlowBtn) {
      el.utilResetFlowBtn.hidden = !(onGate || onFeature);
    }
    if (el.utilResetLayoutBtn) {
      el.utilResetLayoutBtn.hidden = !(onGate && hasCardOffset);
    }
    if (el.resumeBanner) {
      el.resumeBanner.hidden = !(state.isNicknameVerified && onGate);
    }
  }

  function syncMuteUI() {
    if (!el.utilMuteBtn) return;
    el.utilMuteBtn.classList.toggle('is-muted', state.muted);
    el.utilMuteBtn.setAttribute('aria-pressed', String(state.muted));
    el.utilMuteBtn.setAttribute('aria-label', state.muted ? 'Unmute audio' : 'Mute audio');
  }

  function showScreen(targetName, { pushHistory = false, skipBurn = false, silent = false, force = false } = {}) {
    if (!VALID_SCREENS.includes(targetName)) return;
    if (!force && state.currentScreen === targetName) return;

    const prevScreen = state.currentScreen;

    // HIGH-002: Pause video & persist time whenever leaving feature screen
    if (prevScreen === 'feature' && targetName !== 'feature') {
      persistCurrentFeatureTime();
      const video = el.featureStage?.querySelector('video');
      if (video && !video.paused) video.pause();
    }

    if (prevScreen === 'intro' && targetName !== 'intro') {
      clearBootTimers();
    }
    if (prevScreen === 'headphones' && targetName !== 'headphones') {
      clearHeadphonesTimer();
    }
    if (prevScreen === 'gate' && targetName !== 'gate') {
      setKeyboardMode('none');
      clearMaskTimer();
      stopRevealCountdown();
    }

    if (!skipBurn && prevScreen !== targetName) {
      triggerFilmBurn();
    }
    if (!silent && prevScreen !== targetName) {
      audio.playProjectorClatter();
    }

    state.currentScreen = targetName;
    if (targetName === 'gate' || targetName === 'feature') {
      safeSetStorage(STORAGE_KEYS.screen, targetName);
    }

    Object.entries(el.screens).forEach(([name, node]) => {
      if (!node) return;
      const active = name === targetName;
      node.classList.toggle('is-active', active);
      node.setAttribute('aria-hidden', String(!active));
      node.inert = !active;
    });

    if (pushHistory) {
      try {
        window.history.pushState({ screen: targetName }, '', `#${targetName}`);
      } catch {}
    }

    syncSkyForScreen(targetName);
    syncUtilityRail();

    if (targetName === 'gate') {
      scheduleLayoutAndKeypad();
    } else if (targetName === 'headphones') {
      startHeadphonesAutoAdvance();
    } else if (targetName === 'feature') {
      renderFeatureStage();
    }

    const heading = el.headings[targetName];
    if (heading && targetName !== 'intro') {
      requestAnimationFrame(() => heading.focus({ preventScroll: true }));
    }
  }

  function resetFlow() {
    clearBootTimers();
    clearHeadphonesTimer();
    clearMaskTimer();
    stopRevealCountdown();
    persistCurrentFeatureTime();

    const video = el.featureStage?.querySelector('video');
    if (video && !video.paused) video.pause();

    state.isNicknameVerified = false;
    state.isUnlocking = false;
    state.rawValue = '';
    state.isRevealed = false;
    state.lastRevealedIndex = -1;
    state.wrongAttempts = 0;
    state.riddleIndex = -1;

    // HIGH-007: Reset feature flags so a fresh screening replays cleanly
    state.featureRendered = false;
    state.module1CompleteDispatched = false;
    if (el.featureStage) el.featureStage.innerHTML = '';

    safeRemoveStorage(STORAGE_KEYS.verified);
    safeRemoveStorage(STORAGE_KEYS.screen);
    safeRemoveStorage(STORAGE_KEYS.featureTime);

    if (el.gateInput) el.gateInput.value = '';
    if (el.gateStatus) el.gateStatus.textContent = '';
    if (el.gateHint) {
      el.gateHint.textContent = '';
      el.gateHint.hidden = true;
    }
    if (el.riddleCounter) el.riddleCounter.hidden = true;
    if (el.inputMetaRow) el.inputMetaRow.hidden = true;
    if (el.toggleRevealBtn) el.toggleRevealBtn.setAttribute('aria-pressed', 'false');

    renderMagicVisual();
    resetCardLayout(false);

    if (el.studioBoot) {
      el.studioBoot.dataset.bootPhase = 'awaiting';
      if (el.bootIdent) el.bootIdent.setAttribute('aria-hidden', 'true');
    }
    showScreen('intro', { pushHistory: true, force: true });
  }

  /* ------------------------------------------------------------------------
     12. Passphrase Input, Keyed Visual Diff, Real DOM Caret & Keypad (Part 5)
     ------------------------------------------------------------------------ */
  // SEC-004: Strip zero-width & control characters on paste/input
  function sanitizeInput(str) {
    return String(str || '')
      .replace(/[\u0000-\u001F\u007F\u200B-\u200D\uFEFF]/g, '')
      .slice(0, MAX_LEN);
  }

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
    if (el.autoMaskRow) el.autoMaskRow.hidden = true;
  }

  function startRevealCountdown() {
    stopRevealCountdown();
    if (!state.isRevealed || !state.rawValue.length) return;

    state.revealRemainingSec = REVEAL_AUTO_MASK_SEC;
    if (el.autoMaskRow) el.autoMaskRow.hidden = false;

    const updateBar = () => {
      if (el.autoMaskLabel) {
        el.autoMaskLabel.textContent = `Visible · auto-hiding in ${state.revealRemainingSec}s`;
      }
      if (el.autoMaskFill) {
        el.autoMaskFill.style.transform = `scaleX(${state.revealRemainingSec / REVEAL_AUTO_MASK_SEC})`;
      }
    };

    updateBar();
    state.revealCountdownTimer = setInterval(() => {
      state.revealRemainingSec -= 1;
      if (state.revealRemainingSec <= 0) {
        setRevealed(false);
      } else {
        updateBar();
      }
    }, 1000);
  }

  function setRevealed(next) {
    state.isRevealed = Boolean(next);
    if (el.toggleRevealBtn) {
      el.toggleRevealBtn.setAttribute('aria-pressed', String(state.isRevealed));
      el.toggleRevealBtn.setAttribute(
        'aria-label',
        state.isRevealed ? 'Hide passphrase' : 'Show passphrase'
      );
    }
    if (state.isRevealed && state.rawValue.length) {
      clearMaskTimer();
      state.lastRevealedIndex = -1;
      startRevealCountdown();
    } else {
      stopRevealCountdown();
    }
    renderMagicVisual();
  }

  function renderMagicVisual(appendedIndex = -1) {
    const container = el.magicVisualText;
    const caret = el.magicCaret;
    if (!container || !caret) return;

    const val = state.rawValue;
    if (!val.length) {
      container.innerHTML = '';
      container.appendChild(caret);
      const ph = document.createElement('span');
      ph.className = 'is-placeholder';
      ph.textContent = 'Enter passphrase…';
      container.appendChild(ph);
      return;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < val.length; i++) {
      const ch = val[i];
      const span = document.createElement('span');
      if (ch === ' ') {
        // HIGH-004: Visible muted-rose interpunct for spaces
        span.className = 'ink-space';
        span.textContent = '·';
      } else if (state.isRevealed || i === state.lastRevealedIndex) {
        span.className = 'ink-char';
        span.textContent = ch;
      } else {
        span.className = 'ink-dot';
        span.textContent = '•';
      }
      if (i === appendedIndex) {
        span.classList.add('ink-stamp');
      }
      frag.appendChild(span);
    }
    frag.appendChild(caret);

    container.innerHTML = '';
    container.appendChild(frag);
    container.scrollLeft = container.scrollWidth;
  }

  function syncNativeInput() {
    if (el.gateInput && el.gateInput.value !== state.rawValue) {
      el.gateInput.value = state.rawValue;
    }
  }

  function appendChar(ch) {
    if (state.isUnlocking || state.rawValue.length >= MAX_LEN) return;
    const clean = sanitizeInput(ch);
    if (!clean) return;

    state.rawValue = (state.rawValue + clean).slice(0, MAX_LEN);
    syncNativeInput();

    const newIdx = state.rawValue.length - 1;
    clearMaskTimer();

    if (state.isRevealed) {
      state.lastRevealedIndex = -1;
      startRevealCountdown();
    } else {
      state.lastRevealedIndex = newIdx;
      state.maskTimer = setTimeout(() => {
        state.lastRevealedIndex = -1;
        renderMagicVisual();
      }, MASK_DELAY_MS);
    }

    renderMagicVisual(newIdx);
    if (el.gateStatus) el.gateStatus.textContent = '';
  }

  function backspaceChar() {
    if (state.isUnlocking || !state.rawValue.length) return;
    clearMaskTimer();
    state.rawValue = state.rawValue.slice(0, -1);
    state.lastRevealedIndex = -1;
    syncNativeInput();

    if (!state.rawValue.length) {
      stopRevealCountdown();
    } else if (state.isRevealed) {
      startRevealCountdown();
    }
    renderMagicVisual();
  }

  function clearInput() {
    if (state.isUnlocking) return;
    clearMaskTimer();
    stopRevealCountdown();
    state.rawValue = '';
    state.lastRevealedIndex = -1;
    syncNativeInput();
    renderMagicVisual();
    if (el.gateStatus) el.gateStatus.textContent = '';
  }

  function setKeyboardMode(mode) {
    if (mode !== 'none' && mode !== 'custom' && mode !== 'system') mode = 'none';
    state.keyboardMode = mode;

    const showCustom = mode === 'custom';
    const showSystem = mode === 'system';

    if (el.customKeypad) {
      el.customKeypad.hidden = !showCustom;
      el.customKeypad.setAttribute('aria-hidden', String(!showCustom));
    }
    if (el.keypadToggleBtn) {
      el.keypadToggleBtn.setAttribute('aria-expanded', String(showCustom));
    }
    if (el.magicInputShell) {
      el.magicInputShell.classList.toggle('custom-typing', showCustom || showSystem);
    }

    if (el.gateInput) {
      if (showSystem) {
        el.gateInput.readOnly = false;
        el.gateInput.setAttribute('inputmode', 'text');
        el.gateInput.style.pointerEvents = 'auto';
        el.gateInput.focus({ preventScroll: true });
      } else {
        el.gateInput.readOnly = true;
        el.gateInput.setAttribute('inputmode', 'none');
        el.gateInput.style.pointerEvents = 'none';
        if (document.activeElement === el.gateInput) {
          el.gateInput.blur();
        }
      }
    }

    scheduleLayoutAndKeypad();
  }

  function triggerHapticFeedback() {
    if (navigator.vibrate) {
      try { navigator.vibrate(10); } catch {}
    }
    if (el.cardMotion && !prefersReducedMotion()) {
      el.cardMotion.classList.remove('haptic-pulse');
      void el.cardMotion.offsetWidth;
      el.cardMotion.classList.add('haptic-pulse');
      if (state.hapticFallbackTimer) clearTimeout(state.hapticFallbackTimer);
      state.hapticFallbackTimer = setTimeout(() => {
        el.cardMotion?.classList.remove('haptic-pulse');
      }, 200);
    }
  }

  function triggerWrongShake() {
    if (navigator.vibrate) {
      try { navigator.vibrate([26, 40, 26]); } catch {}
    }
    if (el.cardMotion && !prefersReducedMotion()) {
      el.cardMotion.classList.remove('shake');
      void el.cardMotion.offsetWidth;
      el.cardMotion.classList.add('shake');
      if (state.shakeFallbackTimer) clearTimeout(state.shakeFallbackTimer);
      state.shakeFallbackTimer = setTimeout(() => {
        el.cardMotion?.classList.remove('shake');
      }, 460);
    }
  }

  function showNextRiddle() {
    audio.ensureContext();
    audio.playKeyThock(1);
    state.riddleIndex = (state.riddleIndex + 1) % RIDDLE_HINTS.length;
    if (el.gateHint) {
      el.gateHint.textContent = RIDDLE_HINTS[state.riddleIndex];
      el.gateHint.hidden = false;
    }
    if (el.riddleCounter) {
      el.riddleCounter.textContent = `Riddle ${state.riddleIndex + 1}/${RIDDLE_HINTS.length}`;
      el.riddleCounter.hidden = false;
    }
    if (el.inputMetaRow) {
      el.inputMetaRow.hidden = false;
    }
  }

  function attemptUnlock() {
    if (state.isUnlocking) return;
    audio.ensureContext();

    if (!state.rawValue.trim()) {
      audio.playDeadboltClunk();
      triggerWrongShake();
      if (el.gateStatus) el.gateStatus.textContent = 'Enter a passphrase to unseal the vault.';
      return;
    }

    if (!isValidPassphrase(state.rawValue)) {
      audio.playDeadboltClunk();
      triggerWrongShake();
      const msg = WRONG_RESPONSES[state.wrongAttempts % WRONG_RESPONSES.length];
      state.wrongAttempts += 1;
      if (el.gateStatus) el.gateStatus.textContent = msg;
      return;
    }

    state.isUnlocking = true;
    state.isNicknameVerified = true;
    safeSetStorage(STORAGE_KEYS.verified, '1');
    setKeyboardMode('none');
    clearMaskTimer();
    stopRevealCountdown();

    if (el.gateStatus) el.gateStatus.textContent = 'Vault unsealed. Raising the curtain…';
    audio.playUnlockSequence();

    if (el.gateWrapper) el.gateWrapper.classList.add('unlock-glow');

    if (el.gateCard && !prefersReducedMotion()) {
      const rect = el.gateCard.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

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

    const delay = prefersReducedMotion() ? 240 : 920;
    setTimeout(() => {
      state.isUnlocking = false;
      el.gateWrapper?.classList.remove('unlock-glow');
      showScreen('headphones', { pushHistory: true });
    }, delay);
  }

  /* ------------------------------------------------------------------------
     13. Vault Drag, Edge Resize, Landscape Dock & Double-Tap Reset (Part 6)
     ------------------------------------------------------------------------ */
  function applyCardTransform() {
    if (!el.gateWrapper) return;
    el.gateWrapper.style.transform = `translate3d(${state.cardX}px, ${state.cardY}px, 0)`;
    state.renderedX = state.cardX;
    state.renderedY = state.cardY;
    syncUtilityRail();
  }

  function clampCardPosition() {
    if (!el.gateWrapper || !el.gateCard) return;
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    const safeTop = getSafeAreaInsetTop();

    const rect = el.gateCard.getBoundingClientRect();
    const baseLeft = rect.left - state.renderedX;
    const baseTop = rect.top - state.renderedY;

    const minLeft = 10;
    const maxLeft = Math.max(minLeft, vw - rect.width - 10);
    const minTop = safeTop + 54;
    const maxTop = Math.max(minTop, vh - rect.height - 10);

    const desiredLeft = Math.min(maxLeft, Math.max(minLeft, baseLeft + state.cardX));
    const desiredTop = Math.min(maxTop, Math.max(minTop, baseTop + state.cardY));

    state.cardX = Math.round(desiredLeft - baseLeft);
    state.cardY = Math.round(desiredTop - baseTop);
    applyCardTransform();
  }

  function resetCardLayout(animate = true) {
    state.cardX = 0;
    state.cardY = 0;
    state.customWidth = null;
    state.customHeight = null;

    if (el.gateCard) {
      el.gateCard.style.width = '';
      el.gateCard.style.height = '';
    }
    if (el.gateWrapper) {
      if (animate && !prefersReducedMotion()) {
        el.gateWrapper.classList.add('is-settling');
        if (state.settlingTimer) clearTimeout(state.settlingTimer);
        state.settlingTimer = setTimeout(() => {
          el.gateWrapper?.classList.remove('is-settling');
        }, 340);
      } else {
        el.gateWrapper.classList.remove('is-settling');
      }
      applyCardTransform();
    }
  }

  function updateLayoutAndKeypad() {
    const vv = window.visualViewport;
    const vvWidth = vv ? vv.width : window.innerWidth;
    const vvHeight = vv ? vv.height : window.innerHeight;

    const kbHeight = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    const lift = state.keyboardMode === 'system' ? Math.min(180, Math.round(kbHeight * 0.45)) : 0;
    document.documentElement.style.setProperty('--kb-lift', `${lift}px`);

    const shouldDock =
      state.keyboardMode === 'custom' &&
      vvWidth >= 560 &&
      vvWidth > vvHeight &&
      vvHeight < 620;

    if (el.vaultColumn) {
      el.vaultColumn.classList.toggle('keypad-docked', shouldDock);
    }

    if (state.currentScreen === 'gate') {
      clampCardPosition();
    }
  }

  function scheduleLayoutAndKeypad() {
    if (state.layoutRaf) cancelAnimationFrame(state.layoutRaf);
    state.layoutRaf = requestAnimationFrame(() => {
      state.layoutRaf = 0;
      updateLayoutAndKeypad();
    });
  }

  function bindVaultInteractions() {
    if (el.gateCard && el.glassRefraction) {
      el.gateCard.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion()) return;
        const rect = el.gateCard.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        state.pendingMx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        state.pendingMy = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        if (!state.refractionRaf) {
          state.refractionRaf = requestAnimationFrame(() => {
            state.refractionRaf = 0;
            el.gateCard.style.setProperty('--mx', `${state.pendingMx.toFixed(1)}%`);
            el.gateCard.style.setProperty('--my', `${state.pendingMy.toFixed(1)}%`);
          });
        }
      });
    }

    if (el.gateDragBar) {
      let startPointerX = 0;
      let startPointerY = 0;
      let startCardX = 0;
      let startCardY = 0;
      let moved = false;
      let lastBarTapAt = 0;
      let lastBarTapX = 0;
      let lastBarTapY = 0;

      el.gateDragBar.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        el.gateWrapper?.classList.remove('is-settling');
        state.isDragging = true;
        moved = false;
        startPointerX = e.clientX;
        startPointerY = e.clientY;
        startCardX = state.cardX;
        startCardY = state.cardY;
        try { el.gateDragBar.setPointerCapture(e.pointerId); } catch {}
      });

      el.gateDragBar.addEventListener('pointermove', (e) => {
        if (!state.isDragging) return;
        const dx = e.clientX - startPointerX;
        const dy = e.clientY - startPointerY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
        state.cardX = startCardX + dx;
        state.cardY = startCardY + dy;
        if (!state.clampRaf) {
          state.clampRaf = requestAnimationFrame(() => {
            state.clampRaf = 0;
            clampCardPosition();
          });
        }
      });

      const endDrag = (e) => {
        if (!state.isDragging) return;
        state.isDragging = false;
        try { el.gateDragBar.releasePointerCapture(e.pointerId); } catch {}

        if (!moved) {
          const now = Date.now();
          const tapDx = Math.abs(e.clientX - lastBarTapX);
          const tapDy = Math.abs(e.clientY - lastBarTapY);
          if (now - lastBarTapAt <= 320 && tapDx <= 28 && tapDy <= 28) {
            lastBarTapAt = 0;
            resetCardLayout(true);
            showToast('Vault position reset.', { duration: 1800 });
          } else {
            lastBarTapAt = now;
            lastBarTapX = e.clientX;
            lastBarTapY = e.clientY;
          }
        }
      };

      el.gateDragBar.addEventListener('pointerup', endDrag);
      el.gateDragBar.addEventListener('pointercancel', endDrag);
    }

    const bindResizeHandle = (handle, axis) => {
      if (!handle || !el.gateCard) return;
      let startX = 0;
      let startY = 0;
      let startW = 0;
      let startH = 0;

      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.stopPropagation();
        state.isResizing = true;
        const rect = el.gateCard.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        startW = rect.width;
        startH = rect.height;
        try { handle.setPointerCapture(e.pointerId); } catch {}
      });

      handle.addEventListener('pointermove', (e) => {
        if (!state.isResizing) return;
        const maxW = Math.min(580, window.innerWidth - 28);
        const maxH = Math.min(680, window.innerHeight - getSafeAreaInsetTop() - 72);
        if (axis === 'e' || axis === 'se') {
          state.customWidth = Math.round(Math.max(300, Math.min(maxW, startW + (e.clientX - startX))));
          el.gateCard.style.width = `${state.customWidth}px`;
        }
        if (axis === 's' || axis === 'se') {
          state.customHeight = Math.round(Math.max(320, Math.min(maxH, startH + (e.clientY - startY))));
          el.gateCard.style.height = `${state.customHeight}px`;
        }
        clampCardPosition();
      });

      const endResize = (e) => {
        if (!state.isResizing) return;
        state.isResizing = false;
        try { handle.releasePointerCapture(e.pointerId); } catch {}
      };

      handle.addEventListener('pointerup', endResize);
      handle.addEventListener('pointercancel', endResize);
    };

    bindResizeHandle(el.resizeE, 'e');
    bindResizeHandle(el.resizeS, 's');
    bindResizeHandle(el.resizeSE, 'se');
  }

  /* ------------------------------------------------------------------------
     14. Feature Short Stage & Custom Player (Part 8 + MEDIUM-005)
     ------------------------------------------------------------------------ */
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function persistCurrentFeatureTime() {
    const video = el.featureStage?.querySelector('video');
    if (video && Number.isFinite(video.currentTime) && video.currentTime > 1) {
      safeSetStorage(STORAGE_KEYS.featureTime, Math.floor(video.currentTime));
    }
  }

  function dispatchModule1Complete() {
    if (state.module1CompleteDispatched) return;
    state.module1CompleteDispatched = true;
    window.dispatchEvent(new CustomEvent('sas:module1-complete', { detail: { module: 1 } }));
  }

  function renderFeatureStage() {
    if (!el.featureStage || state.featureRendered) return;
    state.featureRendered = true;

    const cfg = window.SAS_CONFIG || {};
    const src = String(cfg.MOVIE_SRC || '').trim();
    const poster = String(cfg.MOVIE_POSTER || '').trim();

    if (!src) {
      el.featureStage.innerHTML = `
        <div class="title-card" role="region" aria-label="Feature short title card">
          <p class="title-card-kicker">SECRET ANIMATION STUDIOS</p>
          <h2 class="title-card-heading">Moonlit Whispers</h2>
          <div class="title-card-rule" aria-hidden="true"></div>
          <p class="title-card-note">Private Screening · Reel 01 Ready</p>
        </div>
      `;
      dispatchModule1Complete();
      return;
    }

    el.featureStage.innerHTML = `
      <div class="feature-player" id="featurePlayer">
        <div class="feature-video-frame">
          <video
            class="feature-video"
            playsinline
            preload="metadata"
            ${poster ? `poster="${poster.replace(/"/g, '&quot;')}"` : ''}
          >
            <source src="${src.replace(/"/g, '&quot;')}" />
          </video>
        </div>
        <div class="player-controls" id="playerControls">
          <input
            type="range"
            class="player-scrub"
            min="0"
            max="100"
            step="0.1"
            value="0"
            aria-label="Seek timeline"
          />
          <div class="player-bar">
            <div class="player-group">
              <button type="button" class="player-btn" data-act="play" aria-label="Play or pause">Play</button>
              <button type="button" class="player-btn" data-act="back" aria-label="Rewind 10 seconds">-10s</button>
              <button type="button" class="player-btn" data-act="fwd" aria-label="Forward 10 seconds">+10s</button>
              <span class="player-time">0:00 / 0:00</span>
            </div>
            <div class="player-group">
              <button type="button" class="player-btn" data-act="mute" aria-label="Mute or unmute video">Audio</button>
              <button type="button" class="player-btn" data-act="scope" aria-pressed="false" aria-label="Toggle 2.39:1 letterbox">2.39:1</button>
              <button type="button" class="player-btn" data-act="fs" aria-label="Toggle video fullscreen">Full</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const player = $('#featurePlayer', el.featureStage);
    const video = $('video', player);
    const scrub = $('.player-scrub', player);
    const timeEl = $('.player-time', player);
    const playBtn = $('[data-act="play"]', player);
    const backBtn = $('[data-act="back"]', player);
    const fwdBtn = $('[data-act="fwd"]', player);
    const muteBtn = $('[data-act="mute"]', player);
    const scopeBtn = $('[data-act="scope"]', player);
    const fsBtn = $('[data-act="fs"]', player);
    const leftGroup = $('.player-group', player);

    const revealControls = () => {
      player.classList.remove('controls-hidden');
      if (state.controlsHideTimer) clearTimeout(state.controlsHideTimer);
      if (!video.paused && !video.ended) {
        state.controlsHideTimer = setTimeout(() => {
          if (!video.paused && !video.ended) {
            player.classList.add('controls-hidden');
          }
        }, 3000);
      }
    };

    const syncPlayerUI = () => {
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      if (dur > 0) {
        scrub.value = String((cur / dur) * 100);
      }
      timeEl.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
      playBtn.textContent = video.paused ? 'Play' : 'Pause';
      muteBtn.textContent = video.muted ? 'Muted' : 'Audio';
    };

    video.addEventListener('loadedmetadata', () => {
      const savedSec = Number(safeGetStorage(STORAGE_KEYS.featureTime));
      if (
        Number.isFinite(savedSec) &&
        savedSec > 2 &&
        Number.isFinite(video.duration) &&
        savedSec < video.duration - 2
      ) {
        video.currentTime = savedSec;
      }
      syncPlayerUI();
    });

    video.addEventListener('timeupdate', () => {
      syncPlayerUI();
      if (Math.floor(video.currentTime) % 5 === 0) {
        persistCurrentFeatureTime();
      }
    });

    video.addEventListener('play', () => {
      // MEDIUM-005: Remove stale Replay button once playback resumes
      const staleReplay = $('[data-act="replay"]', player);
      if (staleReplay) staleReplay.remove();
      syncPlayerUI();
      revealControls();
    });

    video.addEventListener('pause', () => {
      persistCurrentFeatureTime();
      syncPlayerUI();
      revealControls();
    });

    video.addEventListener('ended', () => {
      safeRemoveStorage(STORAGE_KEYS.featureTime);
      syncPlayerUI();
      revealControls();
      dispatchModule1Complete();
      if (!$('[data-act="replay"]', player) && leftGroup) {
        const replayBtn = document.createElement('button');
        replayBtn.type = 'button';
        replayBtn.className = 'player-btn';
        replayBtn.dataset.act = 'replay';
        replayBtn.textContent = 'Replay';
        replayBtn.addEventListener('click', () => {
          video.currentTime = 0;
          video.play().catch(() => {});
        });
        leftGroup.appendChild(replayBtn);
      }
    });

    scrub.addEventListener('input', () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = (Number(scrub.value) / 100) * video.duration;
        syncPlayerUI();
        revealControls();
      }
    });

    playBtn.addEventListener('click', () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });

    backBtn.addEventListener('click', () => {
      video.currentTime = Math.max(0, video.currentTime - 10);
      revealControls();
    });

    fwdBtn.addEventListener('click', () => {
      const maxT = Number.isFinite(video.duration) ? video.duration : video.currentTime + 10;
      video.currentTime = Math.min(maxT, video.currentTime + 10);
      revealControls();
    });

    muteBtn.addEventListener('click', () => {
      video.muted = !video.muted;
      syncPlayerUI();
      revealControls();
    });

    scopeBtn.addEventListener('click', () => {
      const on = player.classList.toggle('is-letterbox');
      scopeBtn.setAttribute('aria-pressed', String(on));
      revealControls();
    });

    fsBtn.addEventListener('click', () => {
      if (isDocumentFullscreen()) {
        document.exitFullscreen?.().catch?.(() => {});
      } else if (player.requestFullscreen) {
        player.requestFullscreen().catch(() => {});
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    });

    player.addEventListener('pointermove', revealControls);
    player.addEventListener('pointerdown', revealControls);
  }

  /* ------------------------------------------------------------------------
     15. Install-at-Exit Ceremony & Closing Curtain (Part 4 + P5 + P6 + F3)
     ------------------------------------------------------------------------ */
  function showExitStep(stepName) {
    if (el.exitStepAsk) el.exitStepAsk.hidden = stepName !== 'ask';
    if (el.exitStepConfirm) el.exitStepConfirm.hidden = stepName !== 'confirm';
    if (el.exitStepGuide) el.exitStepGuide.hidden = stepName !== 'guide';
  }

  function openExitModal() {
    if (!el.exitModal) return;
    if (isStandaloneMode() || state.appInstalled) {
      startClosingCurtain('pwa');
      return;
    }
    showExitStep('ask');
    el.exitModal.hidden = false;
    requestAnimationFrame(() => el.exitModalTitle?.focus({ preventScroll: true }));
  }

  // F3: Restore focus to #endScreeningBtn only when it is visible
  function closeExitModal(restoreFocus = true) {
    if (el.exitModal) el.exitModal.hidden = true;
    if (
      restoreFocus &&
      el.endScreeningBtn &&
      !el.endScreeningBtn.hidden &&
      el.endScreeningBtn.offsetParent !== null
    ) {
      el.endScreeningBtn.focus({ preventScroll: true });
    }
  }

  function startClosingCurtain(mode) {
    closeExitModal(false);
    el.featureStage?.querySelector('video')?.pause();
    persistCurrentFeatureTime();

    if (!el.curtainClosing) return;
    el.curtainClosing.dataset.closingMode = mode === 'pwa' ? 'pwa' : 'browser';
    el.curtainClosing.hidden = false;
    el.curtainClosing.setAttribute('aria-hidden', 'false');
    if (el.curtainEndedCard) el.curtainEndedCard.hidden = true;

    if (mode === 'pwa') {
      audio.playProjectorShutdown();
    } else {
      audio.playExitSoftFade();
    }

    const durationMs = prefersReducedMotion() ? 220 : mode === 'pwa' ? 1350 : 900;
    setTimeout(() => {
      try { window.close(); } catch {}

      setTimeout(() => {
        if (el.curtainEndedCard) {
          el.curtainEndedCard.hidden = false;
          if (el.curtainBackBtn) {
            el.curtainBackBtn.hidden = !(window.history.length > 1 && document.referrer);
          }
          // P6: Ensure ended heading is focusable before calling focus()
          const endedHeading = el.curtainEndedCard.querySelector('h2');
          if (endedHeading) {
            endedHeading.setAttribute('tabindex', '-1');
            endedHeading.focus({ preventScroll: true });
          }
        }
      }, 250);
    }, durationMs);
  }

  function bindExitCeremony() {
    el.endScreeningBtn?.addEventListener('click', () => {
      audio.ensureContext();
      openExitModal();
    });

    el.exitModalBackdrop?.addEventListener('click', () => closeExitModal());

    el.exitInstallYesBtn?.addEventListener('click', () => {
      if (state.deferredInstallPrompt) {
        showExitStep('confirm');
      } else {
        if (el.exitGuideCopy) {
          el.exitGuideCopy.innerHTML = isIOSSafari()
            ? 'Tap the <strong>Share</strong> icon in Safari’s toolbar, then choose <strong>Add to Home Screen</strong>.'
            : 'Open your browser menu and choose <strong>Add to Home Screen</strong> or <strong>Install App</strong>.';
        }
        showExitStep('guide');
      }
    });

    el.exitInstallNoBtn?.addEventListener('click', () => {
      startClosingCurtain('browser');
    });

    el.exitTriggerPromptBtn?.addEventListener('click', async () => {
      const promptEvt = state.deferredInstallPrompt;
      if (!promptEvt) {
        showExitStep('guide');
        return;
      }
      try {
        promptEvt.prompt();
        const choice = await promptEvt.userChoice;
        state.deferredInstallPrompt = null;
        if (choice && choice.outcome === 'accepted') {
          state.appInstalled = true;
          startClosingCurtain('pwa');
        } else {
          startClosingCurtain('browser');
        }
      } catch {
        startClosingCurtain('browser');
      }
    });

    el.exitSkipConfirmBtn?.addEventListener('click', () => {
      startClosingCurtain('browser');
    });

    el.exitGuideDoneBtn?.addEventListener('click', () => {
      startClosingCurtain('browser');
    });

    el.curtainReenterBtn?.addEventListener('click', () => {
      if (el.curtainClosing) {
        el.curtainClosing.hidden = true;
        el.curtainClosing.setAttribute('aria-hidden', 'true');
      }
      if (el.curtainEndedCard) el.curtainEndedCard.hidden = true;
      el.endScreeningBtn?.focus({ preventScroll: true });
    });

    el.curtainBackBtn?.addEventListener('click', () => {
      window.history.back();
    });
  }

  /* ------------------------------------------------------------------------
     16. Global Event Bindings, Service Worker & Initialization
     ------------------------------------------------------------------------ */
  function bindEvents() {
    if (el.bootInvite) {
      el.bootInvite.addEventListener('click', startStudioBoot);
      el.bootInvite.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startStudioBoot();
        }
      });
    }

    el.utilMuteBtn?.addEventListener('click', () => {
      state.muted = !state.muted;
      safeSetStorage(STORAGE_KEYS.muted, state.muted ? '1' : '0');
      audio.syncMuteGain();
      if (!state.muted) audio.ensureContext();
      syncMuteUI();
    });

    el.utilResumeBtn?.addEventListener('click', () => {
      if (state.isNicknameVerified) showScreen('feature', { pushHistory: true });
    });

    el.utilResetFlowBtn?.addEventListener('click', resetFlow);

    el.utilResetLayoutBtn?.addEventListener('click', () => {
      resetCardLayout(true);
      showToast('Vault position reset.', { duration: 1800 });
    });

    el.resumeFeatureBtn?.addEventListener('click', () => {
      showScreen('feature', { pushHistory: true });
    });

    el.startOverBtn?.addEventListener('click', resetFlow);

    el.toggleRevealBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.ensureContext();
      audio.playKeyThock(1);
      setRevealed(!state.isRevealed);
    });

    el.unlockBtn?.addEventListener('click', attemptUnlock);
    el.riddleBtn?.addEventListener('click', showNextRiddle);

    el.keypadToggleBtn?.addEventListener('click', () => {
      audio.ensureContext();
      audio.playKeyThock(2);
      setKeyboardMode(state.keyboardMode === 'custom' ? 'none' : 'custom');
    });

    el.magicInputShell?.addEventListener('click', (e) => {
      if (e.target.closest('#toggleRevealBtn')) return;
      audio.ensureContext();

      if (state.keyboardMode === 'custom') {
        const now = Date.now();
        state.shellFallbackTaps = state.shellFallbackTaps.filter((t) => now - t < 900);
        state.shellFallbackTaps.push(now);
        if (state.shellFallbackTaps.length >= 3) {
          state.shellFallbackTaps = [];
          setKeyboardMode('system');
          showToast('System keyboard enabled.', { duration: 2200 });
        }
        return;
      }

      if (isCoarsePointer()) {
        setKeyboardMode('custom');
      } else {
        setKeyboardMode('system');
      }
    });

    el.gateInput?.addEventListener('input', () => {
      const clean = sanitizeInput(el.gateInput.value);
      const grew = clean.length > state.rawValue.length;
      state.rawValue = clean;
      if (el.gateInput.value !== clean) el.gateInput.value = clean;

      clearMaskTimer();
      if (grew && !state.isRevealed) {
        state.lastRevealedIndex = clean.length - 1;
        state.maskTimer = setTimeout(() => {
          state.lastRevealedIndex = -1;
          renderMagicVisual();
        }, MASK_DELAY_MS);
      } else {
        state.lastRevealedIndex = -1;
      }

      if (state.isRevealed && clean.length) startRevealCountdown();
      else if (!clean.length) stopRevealCountdown();

      renderMagicVisual(grew ? clean.length - 1 : -1);
      if (el.gateStatus) el.gateStatus.textContent = '';
    });

    el.gateInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        attemptUnlock();
      }
    });

    if (el.customKeypad) {
      el.customKeypad.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('.kp-key');
        if (!btn) return;
        e.preventDefault();
        btn.classList.add('is-pressed');
        setTimeout(() => btn.classList.remove('is-pressed'), 140);

        audio.ensureContext();
        audio.playKeyThock(btn.dataset.row);
        triggerHapticFeedback();

        const keyVal = btn.dataset.key;
        const action = btn.dataset.action;

        if (keyVal) {
          appendChar(keyVal);
        } else if (action === 'space') {
          appendChar(' ');
        } else if (action === 'back') {
          backspaceChar();
        } else if (action === 'clear') {
          clearInput();
        } else if (action === 'enter') {
          attemptUnlock();
        }
      });
    }

    // Global keyboard handler (HIGH-003 + F3 Tab trap + F4 ArrowLeft/ArrowRight)
    document.addEventListener('keydown', (e) => {
      if (el.exitModal && !el.exitModal.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeExitModal();
        } else if (e.key === 'Tab') {
          const card = el.exitModal.querySelector('.exit-modal-card');
          const focusables = card
            ? Array.from(
                card.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])')
              ).filter((node) => !node.disabled && node.offsetParent !== null)
            : [];
          if (focusables.length) {
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const outside = !card.contains(document.activeElement);
            if (e.shiftKey && (document.activeElement === first || outside)) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && (document.activeElement === last || outside)) {
              e.preventDefault();
              first.focus();
            }
          }
        }
        return;
      }

      const activeTag = document.activeElement?.tagName;
      const isInteractiveFocus =
        activeTag === 'BUTTON' || activeTag === 'A' || activeTag === 'INPUT';

      if (state.currentScreen === 'feature') {
        const video = el.featureStage?.querySelector('video');
        if (!video) return;
        if (
          isInteractiveFocus &&
          (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          return;
        }

        if (e.key === ' ') {
          e.preventDefault();
          if (video.paused) video.play().catch(() => {});
          else video.pause();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          video.currentTime = Math.max(0, video.currentTime - 10);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          const maxT = Number.isFinite(video.duration) ? video.duration : video.currentTime + 10;
          video.currentTime = Math.min(maxT, video.currentTime + 10);
        } else if (e.key === 'm' || e.key === 'M') {
          video.muted = !video.muted;
        } else if (e.key === 'f' || e.key === 'F') {
          if (isDocumentFullscreen()) {
            document.exitFullscreen?.().catch?.(() => {});
          } else {
            enterExperienceFullscreen();
          }
        }
        return;
      }

      if (state.currentScreen === 'gate' && state.keyboardMode !== 'system') {
        if (isInteractiveFocus) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        if (e.key === 'Enter') {
          e.preventDefault();
          attemptUnlock();
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          audio.playKeyThock(3);
          backspaceChar();
        } else if (e.key.length === 1) {
          e.preventDefault();
          audio.ensureContext();
          audio.playKeyThock(2);
          appendChar(e.key);
        }
      }
    });

    // CRITICAL-003: force: true on popstate so back/forward always synchronizes DOM
    window.addEventListener('popstate', (e) => {
      const target = e.state && VALID_SCREENS.includes(e.state.screen) ? e.state.screen : 'gate';
      if (target === 'feature' && !state.isNicknameVerified) {
        showScreen('gate', { pushHistory: false, skipBurn: true, silent: true, force: true });
      } else {
        showScreen(target, { pushHistory: false, skipBurn: true, silent: true, force: true });
      }
    });

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    // MEDIUM-006 + P4 + F1: Visibility lifecycle & boot recovery
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        sky.stop();
        clearMaskTimer();
        clearBootTimers();
        clearHeadphonesTimer();
        stopRevealCountdown();
        persistCurrentFeatureTime();
        audio.suspendContext();
      } else {
        audio.ensureContext();
        syncSkyForScreen(state.currentScreen);
        recoverBootIfInterrupted();
        if (state.currentScreen === 'headphones') {
          startHeadphonesAutoAdvance();
        }
      }
    });

    // F1: bfcache restore recovery
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        audio.ensureContext();
        refreshSafeAreaInsetTop();
        sky.resize();
        syncSkyForScreen(state.currentScreen);
        recoverBootIfInterrupted();
        scheduleLayoutAndKeypad();
      }
    });

    window.addEventListener('resize', () => {
      refreshSafeAreaInsetTop();
      sky.resize();
      scheduleLayoutAndKeypad();
    });

    window.addEventListener('orientationchange', () => {
      resetCardLayout(false);
      refreshSafeAreaInsetTop();
      setTimeout(() => {
        sky.resize();
        scheduleLayoutAndKeypad();
      }, 120);
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleLayoutAndKeypad);
      window.visualViewport.addEventListener('scroll', scheduleLayoutAndKeypad);
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
    });

    window.addEventListener('appinstalled', () => {
      state.appInstalled = true;
      state.deferredInstallPrompt = null;
      showToast('Added to Home Screen.', { duration: 2600 });
    });

    window.addEventListener('online', () => {
      syncOfflineBadge();
      showToast('Connection restored.', { duration: 2200 });
    });

    window.addEventListener('offline', () => {
      syncOfflineBadge();
      showToast('You are offline — cached screening remains ready.', { duration: 3200 });
    });

    bindVaultInteractions();
    bindExitCeremony();
    bindDoubleTapFullscreenReentry();
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js')
        .then((reg) => {
          if (reg.waiting) {
            state.swWaitingWorker = reg.waiting;
            showToast('A fresh screening update is ready.', {
              actionLabel: 'Refresh',
              onAction: () => state.swWaitingWorker?.postMessage({ type: 'SKIP_WAITING' }),
              duration: 0,
            });
          }
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                state.swWaitingWorker = installing;
                showToast('A fresh screening update is ready.', {
                  actionLabel: 'Refresh',
                  onAction: () => state.swWaitingWorker?.postMessage({ type: 'SKIP_WAITING' }),
                  duration: 0,
                });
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
    });
  }

  function init() {
    runMatcherSelfCheck();
    refreshSafeAreaInsetTop();
    syncOfflineBadge();

    state.muted = safeGetStorage(STORAGE_KEYS.muted) === '1';
    state.isNicknameVerified = safeGetStorage(STORAGE_KEYS.verified) === '1';
    syncMuteUI();

    renderMagicVisual();
    bindEvents();
    registerServiceWorker();
    sky.resize();

    const savedScreen = safeGetStorage(STORAGE_KEYS.screen);
    let initialScreen = 'intro';
    if (savedScreen === 'feature' && state.isNicknameVerified) {
      initialScreen = 'feature';
    } else if (savedScreen === 'gate') {
      initialScreen = 'gate';
    }

    try {
      window.history.replaceState({ screen: initialScreen }, '', `#${initialScreen}`);
    } catch {}

    showScreen(initialScreen, {
      pushHistory: false,
      skipBurn: true,
      silent: true,
      force: true,
    });

    delete document.documentElement.dataset.bootScreen;
  }

  init();
})();
