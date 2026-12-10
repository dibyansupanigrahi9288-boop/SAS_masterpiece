/* ============================================================================
   Secret Animation Studios — Module 1 (module1.js)
   ============================================================================ */

(() => {
  'use strict';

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
    'dummy'
  ];

  const RIDDLES = [
    'Whisper the name this studio keeps closest to its lantern.',
    'A quiet favorite — the word that turns an ordinary evening into a premiere.',
    'Think of the day our story quietly changed reels, or the name that opens every chapter.',
    'Short or sweet, spelled from the heart — the lock listens for warmth, not formality.'
  ];

  const STORAGE_KEYS = {
    unlocked: 'sas_m1_unlocked',
    stage: 'sas_m1_stage',
    muted: 'sas_m1_muted',
    iosCoachDismissed: 'sas_m1_ios_coach_v1'
  };

  const MAX_AUDIO_VOICES = 8;
  const AUTO_MASK_MS = 2600;
  const COOLDOWN_MS = 1400;
  const HEADPHONES_BEAT_MS = 3200;
  const FIXED_DT = 1 / 60;
  const MAX_FRAME_DT = 1 / 30;

  function collapseRepeats(str) {
    return str.replace(/([a-z])\1{2,}/g, '$1');
  }

  function collapseAllDoubles(str) {
    return str.replace(/([a-z])\1+/g, '$1');
  }

  function normalizeText(raw) {
    return String(raw || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const NORMALIZED_NICKNAME_SET = (() => {
    const set = new Set();
    for (const name of ACCEPTED_NICKNAMES) {
      const clean = normalizeText(name);
      if (!clean) continue;
      set.add(clean);
      set.add(clean.replace(/\s+/g, ''));
      set.add(collapseAllDoubles(clean));
      set.add(collapseAllDoubles(clean.replace(/\s+/g, '')));
    }
    return set;
  })();

  function isNicknameMatch(raw) {
    const clean = normalizeText(raw);
    if (!clean) return false;
    const compact = clean.replace(/\s+/g, '');
    const c1 = collapseRepeats(clean);
    const c1Compact = c1.replace(/\s+/g, '');
    const c2 = collapseAllDoubles(clean);
    const c2Compact = c2.replace(/\s+/g, '');

    return (
      NORMALIZED_NICKNAME_SET.has(clean) ||
      NORMALIZED_NICKNAME_SET.has(compact) ||
      NORMALIZED_NICKNAME_SET.has(c1) ||
      NORMALIZED_NICKNAME_SET.has(c1Compact) ||
      NORMALIZED_NICKNAME_SET.has(c2) ||
      NORMALIZED_NICKNAME_SET.has(c2Compact)
    );
  }

  function isAnyOrderDateMatch(raw) {
    const str = String(raw || '').toLowerCase().trim();
    if (!str) return false;

    const digitsOnly = str.replace(/\D/g, '');
    if (
      digitsOnly === '24082025' ||
      digitsOnly === '08242025' ||
      digitsOnly === '20250824' ||
      digitsOnly === '240825' ||
      digitsOnly === '082425' ||
      digitsOnly === '2482025' ||
      digitsOnly === '24825'
    ) {
      return true;
    }

    const tokens = str
      .replace(/(\d+)(st|nd|rd|th)\b/g, '$1')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (tokens.length < 2 || tokens.length > 3) return false;

    const hasDay = tokens.some((t) => t === '24');
    const hasMonthWord = tokens.some((t) => t === 'aug' || t === 'august');
    const hasMonthNum = tokens.some((t) => t === '8' || t === '08');
    const hasYear = tokens.some((t) => t === '2025' || t === '25');

    if (hasDay && hasMonthWord) {
      return tokens.length === 2 || hasYear;
    }
    if (hasDay && hasMonthNum && hasYear && tokens.length === 3) {
      return true;
    }
    return false;
  }

  function isPassphraseAccepted(raw) {
    return isNicknameMatch(raw) || isAnyOrderDateMatch(raw);
  }

  (function runPassphraseSelfCheck() {
    const required = [
      'sanskruti',
      'sanskriti',
      'sruti sanskruti',
      'panduuuu',
      'babyyyyy pandaaaa',
      '24082025',
      '24 aug',
      'aug 24'
    ];
    for (const sample of required) {
      if (!isPassphraseAccepted(sample)) {
        console.warn(`[SAS Self-Check Failed] Expected passphrase to match: "${sample}"`);
      }
    }
  })();

  const $ = (id) => document.getElementById(id);

  const dom = {
    assetErrorFallback: $('assetErrorFallback'),
    appFocusRoot: $('appFocusRoot'),
    utilResumeBtn: $('utilResumeBtn'),
    utilStartOverBtn: $('utilStartOverBtn'),
    utilMuteBtn: $('utilMuteBtn'),
    utilFsBtn: $('utilFsBtn'),
    utilInstallBtn: $('utilInstallBtn'),
    utilResetBtn: $('utilResetBtn'),

    iosCoachMark: $('iosCoachMark'),
    dismissCoachBtn: $('dismissCoachBtn'),
    toast: $('toast'),
    toastText: $('toastText'),
    toastActionBtn: $('toastActionBtn'),

    constellationSky: $('constellationSky'),
    introCanvas: $('introCanvas'),
    gateSky: $('gateSky'),
    filmBurn: $('filmBurn'),
    lensFlare: $('lensFlare'),
    unlockIris: $('unlockIris'),
    unlockShockwave: $('unlockShockwave'),

    screenIntro: $('screenIntro'),
    introTitle: $('introTitle'),
    skipIntroBtn: $('skipIntroBtn'),

    screenGate: $('screenGate'),
    gateStage: document.querySelector('.gate-stage'),
    keypadBackdrop: $('keypadBackdrop'),
    gateShell: $('gateShell'),
    gateBloom: document.querySelector('.gate-bloom'),
    gateCard: $('gateCard'),
    gateDragBar: $('gateDragBar'),
    gateBody: $('gateBody'),

    resumeBanner: $('resumeBanner'),
    resumeBtn: $('resumeBtn'),
    startOverBtn: $('startOverBtn'),
    gateMagicShell: $('gateMagicShell'),
    gateInput: $('gateInput'),
    gateVisualText: $('gateVisualText'),
    gateEyeBtn: $('gateEyeBtn'),
    autoMaskStatus: document.querySelector('.automask-status'),
    autoMaskLabel: $('autoMaskLabel'),
    autoMaskBar: $('autoMaskBar'),
    sysKeyboardBtn: $('sysKeyboardBtn'),
    riddleCounterChip: $('riddleCounterChip'),
    gateStatus: $('gateStatus'),
    gateHint: $('gateHint'),
    gateUnlockBtn: $('gateUnlockBtn'),
    gateRiddleBtn: $('gateRiddleBtn'),
    gateKeypadToggle: $('gateKeypadToggle'),
    gateKeypad: $('gateKeypad'),
    resizeHandleSE: $('resizeHandleSE'),
    resizeHintChip: $('resizeHintChip'),

    screenHeadphones: $('screenHeadphones'),
    headphonesHeading: $('headphonesHeading'),
    screenFeature: $('screenFeature'),
    featureHeading: $('featureHeading'),
    featureStage: $('featureStage')
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isCoarsePointer = () => window.matchMedia('(pointer: coarse)').matches;
  const isLandscapeCompact = () =>
    window.matchMedia('(orientation: landscape) and (max-height: 600px)').matches;

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  const state = {
    activeScreen: 'intro',
    isTransitioning: false,
    beatTimer: null,
    introAutoTimer: null,
    hasTriggeredFirstGesture: false,
    muted: false,
    lowMem: false,

    passphrase: '',
    isRevealed: false,
    keypadOpen: false,
    sysKeyboardActive: false,
    riddleIndex: -1,
    wrongAttempts: 0,
    cooldownUntil: 0,
    autoMaskDeadline: 0,
    autoMaskTimer: null,
    cooldownInterval: null,
    hintTimer: null,
    toastTimer: null,
    resizeHintTimer: null,
    shakeTimer: null,

    impactTimestamps: [],

    deferredInstallPrompt: null,
    waitingSW: null,

    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    pendingDragClientX: 0,
    pendingDragClientY: 0,
    dragMoveRaf: null,
    dragWillChangeTimer: null,
    cardX: 0,
    cardY: 0,
    targetX: 0,
    targetY: 0,
    velX: 0,
    velY: 0,
    springRaf: null,
    lastSpringTime: 0,

    resizing: false,
    resizeStartX: 0,
    resizeStartY: 0,
    resizeBaseW: 0,
    resizeBaseH: 0,

    parallaxX: 0,
    parallaxY: 0,
    orientationBound: false,

    featureVideo: null
  };

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch {
      // Private mode fallback
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }

  const audio = {
    ctx: null,
    masterGain: null,
    duckGain: null,
    noiseBuffer: null,
    activeSources: new Set(),
    mnemonicPlayed: false,

    ensureContext() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.duckGain = this.ctx.createGain();
        this.masterGain.gain.value = state.muted ? 0 : 0.72;
        this.duckGain.gain.value = 1;
        this.duckGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    createNoiseBuffer(ctx) {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.floor(sampleRate * 0.14);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
      }
      return buffer;
    },

    registerSource(node) {
      if (this.activeSources.size >= MAX_AUDIO_VOICES) {
        const oldest = this.activeSources.values().next().value;
        if (oldest) {
          try {
            oldest.stop();
          } catch {
            // Already stopped
          }
          this.activeSources.delete(oldest);
        }
      }
      this.activeSources.add(node);
      node.onended = () => {
        this.activeSources.delete(node);
      };
    },

    setMuted(muted) {
      state.muted = Boolean(muted);
      storageSet(STORAGE_KEYS.muted, state.muted ? '1' : '0');
      if (dom.utilMuteBtn) {
        dom.utilMuteBtn.setAttribute('aria-pressed', String(state.muted));
        dom.utilMuteBtn.textContent = state.muted ? 'Unmute' : 'Sound';
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(state.muted ? 0 : 0.72, now, 0.025);
      }
      if (state.featureVideo) {
        state.featureVideo.muted = state.muted;
      }
    },

    duck(durationSec = 0.55) {
      if (!this.ctx || !this.duckGain) return;
      const now = this.ctx.currentTime;
      this.duckGain.gain.cancelScheduledValues(now);
      this.duckGain.gain.setTargetAtTime(0.45, now, 0.02);
      this.duckGain.gain.setTargetAtTime(1.0, now + durationSec, 0.14);
    },

    playTone(freq, duration, type = 'sine', gainLevel = 0.16, delay = 0) {
      if (state.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainLevel, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.duckGain);
      this.registerSource(osc);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    playThock(rowIndex = 1) {
      if (state.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      const rowFreqs = [390, 340, 295, 250];
      const baseFreq = rowFreqs[Math.max(0, Math.min(rowFreqs.length - 1, rowIndex))];

      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(baseFreq * 2.4, now);
      filter.Q.value = 2.2;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.duckGain);
      this.registerSource(noise);
      noise.start(now);
      noise.stop(now + 0.05);

      this.playTone(baseFreq, 0.055, 'triangle', 0.06, 0);
    },

    playDeadboltClunk() {
      if (state.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.playTone(135, 0.14, 'sawtooth', 0.1, 0);
      this.playTone(92, 0.18, 'triangle', 0.14, 0.05);
    },

    playMnemonic() {
      if (state.muted || this.mnemonicPlayed) return;
      this.mnemonicPlayed = true;
      this.playTone(587.33, 0.42, 'sine', 0.11, 0.0);
      this.playTone(739.99, 0.48, 'sine', 0.11, 0.14);
      this.playTone(880.0, 0.72, 'triangle', 0.12, 0.28);
    },

    playUnlockSymphony() {
      if (state.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.duck(0.65);
      const notes = [
        { f: 293.66, d: 0.9, t: 'triangle', g: 0.11, w: 0.0 },
        { f: 440.0, d: 0.95, t: 'sine', g: 0.12, w: 0.07 },
        { f: 554.37, d: 1.0, t: 'sine', g: 0.12, w: 0.15 },
        { f: 659.25, d: 1.15, t: 'sine', g: 0.13, w: 0.24 },
        { f: 880.0, d: 1.35, t: 'triangle', g: 0.1, w: 0.34 }
      ];
      for (const n of notes) {
        this.playTone(n.f, n.d, n.t, n.g, n.w);
      }
    },

    suspendIfActive() {
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }
  };

  function showToast(message, { tone = 'info', duration = 3200, actionLabel = '', onAction = null } = {}) {
    if (!dom.toast || !dom.toastText) return;
    clearTimeout(state.toastTimer);
    dom.toast.dataset.tone = tone;
    dom.toastText.textContent = message;

    if (dom.toastActionBtn) {
      if (actionLabel && typeof onAction === 'function') {
        dom.toastActionBtn.textContent = actionLabel;
        dom.toastActionBtn.hidden = false;
        dom.toastActionBtn.onclick = () => {
          dom.toast.classList.remove('is-visible');
          onAction();
        };
      } else {
        dom.toastActionBtn.hidden = true;
        dom.toastActionBtn.onclick = null;
      }
    }

    dom.toast.classList.add('is-visible');
    if (duration > 0) {
      state.toastTimer = setTimeout(() => {
        dom.toast.classList.remove('is-visible');
      }, duration);
    }
  }

  function setGateStatus(message, tone = '') {
    if (!dom.gateStatus) return;
    dom.gateStatus.textContent = message;
    if (tone) {
      dom.gateStatus.dataset.tone = tone;
    } else {
      delete dom.gateStatus.dataset.tone;
    }
  }

  function isFullscreenActive() {
    return Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      isStandalone
    );
  }

  function syncFullscreenButton() {
    if (!dom.utilFsBtn) return;
    const active = isFullscreenActive();
    dom.utilFsBtn.setAttribute('aria-pressed', String(active));
    dom.utilFsBtn.textContent = active ? 'Exit Full' : 'Fullscreen';
  }

  async function enterFullscreenSafe() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (typeof req === 'function') {
      try {
        await req.call(el, { navigationUI: 'hide' });
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('any').catch(() => {});
        }
        return true;
      } catch {
        return false;
      }
    }
    if (isIOS && !isStandalone && dom.iosCoachMark && storageGet(STORAGE_KEYS.iosCoachDismissed) !== '1') {
      dom.iosCoachMark.hidden = false;
    }
    return false;
  }

  async function toggleFullscreen() {
    if (isStandalone) {
      showToast('Running in app fullscreen mode.', { tone: 'info' });
      return;
    }
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (typeof exit === 'function') {
        try {
          await exit.call(document);
        } catch {
          // Ignore
        }
      }
    } else {
      const ok = await enterFullscreenSafe();
      if (!ok && isIOS) {
        if (dom.iosCoachMark) dom.iosCoachMark.hidden = false;
        showToast('On iOS Safari, tap Share → Add to Home Screen for fullscreen.', { tone: 'info', duration: 4200 });
      }
    }
    syncFullscreenButton();
  }

  function onFirstUserGesture() {
    if (state.hasTriggeredFirstGesture) return;
    state.hasTriggeredFirstGesture = true;
    audio.ensureContext();
    audio.playMnemonic();
    if (!isFullscreenActive() && !isIOS) {
      enterFullscreenSafe();
    }
    requestParallaxOrientation();
  }

  function initPWAInstallAndSW() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      if (dom.utilInstallBtn) {
        dom.utilInstallBtn.hidden = false;
      }
    });

    window.addEventListener('appinstalled', () => {
      state.deferredInstallPrompt = null;
      if (dom.utilInstallBtn) {
        dom.utilInstallBtn.hidden = true;
      }
      showToast('Secret Animation Studios installed.', { tone: 'success' });
    });

    if (isIOS && !isStandalone && dom.utilInstallBtn) {
      dom.utilInstallBtn.hidden = false;
    }

    dom.utilInstallBtn?.addEventListener('click', async () => {
      if (state.deferredInstallPrompt) {
        state.deferredInstallPrompt.prompt();
        try {
          await state.deferredInstallPrompt.userChoice;
        } catch {
          // Dismissed
        }
        state.deferredInstallPrompt = null;
        if (dom.utilInstallBtn) dom.utilInstallBtn.hidden = true;
        return;
      }
      if (isIOS && !isStandalone) {
        if (dom.iosCoachMark) dom.iosCoachMark.hidden = false;
        showToast('Tap Share → Add to Home Screen to install.', { tone: 'info', duration: 4000 });
      }
    });

    dom.dismissCoachBtn?.addEventListener('click', () => {
      if (dom.iosCoachMark) dom.iosCoachMark.hidden = true;
      storageSet(STORAGE_KEYS.iosCoachDismissed, '1');
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          const promptUpdate = (worker) => {
            state.waitingSW = worker;
            showToast('A fresh reel update is ready.', {
              tone: 'info',
              duration: 0,
              actionLabel: 'Update',
              onAction: () => {
                if (state.waitingSW) {
                  state.waitingSW.postMessage({ type: 'SKIP_WAITING' });
                }
              }
            });
          };

          if (reg.waiting) {
            promptUpdate(reg.waiting);
          }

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
        .catch(() => {
          // Non-fatal on file:// or unsupported origins
        });

      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    }
  }

  function getFocusableInRoot() {
    if (!dom.appFocusRoot) return [];
    const selector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const nodes = Array.from(dom.appFocusRoot.querySelectorAll(selector));
    return nodes.filter((el) => {
      if (el.hidden || el.closest('[hidden]')) return false;
      const screen = el.closest('.screen');
      if (screen && !screen.classList.contains('is-active')) return false;
      return el.getClientRects().length > 0;
    });
  }

  function handleFocusTrapKeydown(e) {
    if (e.key !== 'Tab') return;
    const focusables = getFocusableInRoot();
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function renderVisual(animateNewest = false) {
    const container = dom.gateVisualText;
    if (!container) return;

    const val = state.passphrase;
    if (!val.length) {
      container.textContent = '';
      container.classList.add('is-placeholder');
      container.textContent = 'Whisper the key...';
      return;
    }

    if (container.classList.contains('is-placeholder')) {
      container.classList.remove('is-placeholder');
      container.textContent = '';
    }

    while (container.children.length > val.length) {
      container.removeChild(container.lastElementChild);
    }

    for (let i = 0; i < val.length; i++) {
      let span = container.children[i];
      const isNewest = animateNewest && i === val.length - 1;
      if (!span) {
        span = document.createElement('span');
        span.className = 'ink-char';
        container.appendChild(span);
      }

      const ch = val[i];
      const isMaskedSpace = !state.isRevealed && ch === ' ';
      const nextText = state.isRevealed ? ch : isMaskedSpace ? '·' : '•';

      if (span.textContent !== nextText) {
        span.textContent = nextText;
      }

      span.classList.toggle('ink-space', isMaskedSpace);
      span.classList.toggle('ink-dot', !state.isRevealed && !isMaskedSpace);

      if (isNewest) {
        span.classList.remove('ink-stamp');
        void span.offsetWidth;
        span.classList.add('ink-stamp');
      } else {
        span.classList.remove('ink-stamp');
      }
    }
  }

  function resetAutoMaskUI() {
    if (dom.autoMaskBar) {
      dom.autoMaskBar.style.transform = 'scaleX(0)';
    }
    if (dom.autoMaskLabel) {
      dom.autoMaskLabel.textContent = state.isRevealed ? 'Visible' : 'Masked';
    }
    if (dom.autoMaskStatus) {
      dom.autoMaskStatus.hidden = !state.isRevealed || state.passphrase.length === 0;
    }
  }

  function stopAllGateTimers() {
    clearInterval(state.autoMaskTimer);
    clearInterval(state.cooldownInterval);
    clearTimeout(state.hintTimer);
    clearTimeout(state.shakeTimer);
    state.autoMaskTimer = null;
    state.cooldownInterval = null;
    state.hintTimer = null;
    state.shakeTimer = null;
    state.autoMaskDeadline = 0;
    state.cooldownUntil = 0;
    dom.gateShell?.classList.remove('shake');
    dom.gateCard?.classList.remove('shake');
    if (dom.gateUnlockBtn) dom.gateUnlockBtn.disabled = false;
    resetAutoMaskUI();
    renderVisual(false);
  }

  function startAutoMaskCountdown() {
    clearInterval(state.autoMaskTimer);
    state.autoMaskDeadline = performance.now() + AUTO_MASK_MS;
    if (dom.autoMaskStatus) dom.autoMaskStatus.hidden = false;

    const tick = () => {
      const remaining = Math.max(0, state.autoMaskDeadline - performance.now());
      const ratio = remaining / AUTO_MASK_MS;
      if (dom.autoMaskBar) {
        dom.autoMaskBar.style.transform = `scaleX(${ratio.toFixed(3)})`;
      }
      if (dom.autoMaskLabel) {
        dom.autoMaskLabel.textContent = `Auto-masking in ${(remaining / 1000).toFixed(1)}s`;
      }
      if (remaining <= 0) {
        clearInterval(state.autoMaskTimer);
        state.autoMaskTimer = null;
        state.isRevealed = false;
        if (dom.gateEyeBtn) dom.gateEyeBtn.setAttribute('aria-pressed', 'false');
        resetAutoMaskUI();
        renderVisual(false);
      }
    };
    tick();
    state.autoMaskTimer = setInterval(tick, 100);
  }

  function setRevealed(revealed) {
    state.isRevealed = Boolean(revealed);
    if (dom.gateEyeBtn) {
      dom.gateEyeBtn.setAttribute('aria-pressed', String(state.isRevealed));
    }
    renderVisual(false);
    clearInterval(state.autoMaskTimer);
    state.autoMaskTimer = null;
    resetAutoMaskUI();

    if (state.isRevealed && state.passphrase.length > 0) {
      startAutoMaskCountdown();
    }
  }

  function syncPassphrase(nextVal, animateNewest = false) {
    const clamped = String(nextVal || '').slice(0, 42);
    state.passphrase = clamped;
    if (dom.gateInput && dom.gateInput.value !== clamped) {
      dom.gateInput.value = clamped;
    }
    renderVisual(animateNewest);
    if (state.isRevealed && clamped.length > 0) {
      startAutoMaskCountdown();
    } else {
      clearInterval(state.autoMaskTimer);
      state.autoMaskTimer = null;
      resetAutoMaskUI();
    }
  }

  function updateKeypadLayout() {
    if (!dom.gateStage || !dom.gateKeypad) return;
    const shouldDock = state.keypadOpen && isLandscapeCompact();
    dom.gateStage.classList.toggle('keypad-docked', shouldDock);

    if (state.keypadOpen && !shouldDock) {
      const h = dom.gateKeypad.getBoundingClientRect().height || 0;
      document.documentElement.style.setProperty('--keypad-offset', `${Math.round(h + 12)}px`);
    } else {
      document.documentElement.style.setProperty('--keypad-offset', '0px');
    }
  }

  function setKeypadOpen(open) {
    state.keypadOpen = Boolean(open);
    if (dom.gateKeypad) dom.gateKeypad.hidden = !state.keypadOpen;
    if (dom.keypadBackdrop) dom.keypadBackdrop.classList.toggle('is-visible', state.keypadOpen);
    if (dom.gateKeypadToggle) dom.gateKeypadToggle.setAttribute('aria-expanded', String(state.keypadOpen));
    if (dom.gateMagicShell) dom.gateMagicShell.classList.toggle('custom-typing', state.keypadOpen);

    if (state.keypadOpen && dom.gateInput) {
      dom.gateInput.readOnly = true;
      dom.gateInput.setAttribute('inputmode', 'none');
      dom.gateInput.blur();
      state.sysKeyboardActive = false;
      if (dom.sysKeyboardBtn) dom.sysKeyboardBtn.setAttribute('aria-pressed', 'false');
    }
    requestAnimationFrame(updateKeypadLayout);
  }

  function handleKeypadPress(btn) {
    if (!btn) return;
    onFirstUserGesture();

    const action = btn.dataset.action || '';
    const key = btn.dataset.key ?? '';
    const row = Number(btn.dataset.row || 1);

    btn.classList.add('is-pressed');
    setTimeout(() => btn.classList.remove('is-pressed'), 80);

    if (action === 'back' || action === 'backspace') {
      audio.playThock(0);
      syncPassphrase(state.passphrase.slice(0, -1), false);
      return;
    }
    if (action === 'clear') {
      audio.playThock(0);
      syncPassphrase('', false);
      return;
    }
    if (action === 'space') {
      audio.playThock(3);
      syncPassphrase(state.passphrase + ' ', true);
      return;
    }
    if (action === 'enter' || action === 'submit') {
      tryUnlock();
      return;
    }
    if (key) {
      audio.playThock(row);
      syncPassphrase(state.passphrase + key, true);
    }
  }

  function canTriggerImpact() {
    if (prefersReducedMotion.matches) return false;
    const now = performance.now();
    state.impactTimestamps = state.impactTimestamps.filter((t) => now - t < 1000);
    if (state.impactTimestamps.length >= 3) return false;
    state.impactTimestamps.push(now);
    return true;
  }

  function triggerCinematicFX(el, durationMs = 950) {
    if (!el || prefersReducedMotion.matches) return;
    el.classList.remove('is-active');
    void el.offsetWidth;
    el.classList.add('is-active');
    setTimeout(() => el.classList.remove('is-active'), durationMs);
  }

  function fireShockwaveFromCard() {
    if (!dom.unlockShockwave || !dom.gateCard || !canTriggerImpact()) return;
    const rect = dom.gateCard.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    dom.unlockShockwave.style.left = `${cx}px`;
    dom.unlockShockwave.style.top = `${cy}px`;
    triggerCinematicFX(dom.unlockShockwave, 900);
  }

  function triggerShake() {
    if (!dom.gateShell || prefersReducedMotion.matches) return;
    clearTimeout(state.shakeTimer);
    dom.gateShell.classList.remove('shake');
    void dom.gateShell.offsetWidth;
    dom.gateShell.classList.add('shake');
    state.shakeTimer = setTimeout(() => {
      dom.gateShell.classList.remove('shake');
      state.shakeTimer = null;
    }, 460);
  }

  function startCooldown() {
    clearInterval(state.cooldownInterval);
    state.cooldownUntil = performance.now() + COOLDOWN_MS;
    if (dom.gateUnlockBtn) dom.gateUnlockBtn.disabled = true;

    const tick = () => {
      const left = Math.max(0, state.cooldownUntil - performance.now());
      if (left <= 0) {
        clearInterval(state.cooldownInterval);
        state.cooldownInterval = null;
        if (dom.gateUnlockBtn) dom.gateUnlockBtn.disabled = false;
        setGateStatus('Try another whisper, or ask for a riddle.', '');
      } else {
        setGateStatus(`The vault remembers… ${(left / 1000).toFixed(1)}s`, 'warning');
      }
    };
    tick();
    state.cooldownInterval = setInterval(tick, 100);
  }

  function tryUnlock() {
    if (state.isTransitioning) return;
    if (performance.now() < state.cooldownUntil) return;

    onFirstUserGesture();

    const candidate = state.passphrase.trim();
    if (!candidate) {
      audio.playDeadboltClunk();
      triggerShake();
      setGateStatus('Whisper a passphrase before turning the key.', 'warning');
      return;
    }

    if (isPassphraseAccepted(candidate)) {
      stopAllGateTimers();
      setKeypadOpen(false);
      storageSet(STORAGE_KEYS.unlocked, '1');
      storageSet(STORAGE_KEYS.stage, 'headphones');

      audio.playUnlockSymphony();
      setGateStatus('Gate unlocked. Entering the screening room…', 'success');

      fireShockwaveFromCard();
      triggerCinematicFX(dom.lensFlare, 920);
      triggerCinematicFX(dom.unlockIris, 960);

      if (dom.gateCard && !prefersReducedMotion.matches && typeof dom.gateCard.animate === 'function') {
        const anim = dom.gateCard.animate(
          [
            { transform: 'scale(1)', opacity: 1 },
            { transform: 'scale(1.03)', opacity: 0.96 }
          ],
          { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        );
        anim.onfinish = () => {
          try {
            anim.commitStyles();
          } catch {
            // Detached fallback
          }
          anim.cancel();
        };
      }

      setTimeout(() => {
        transitionToScreen('headphones');
      }, prefersReducedMotion.matches ? 120 : 620);
    } else {
      state.wrongAttempts += 1;
      audio.playDeadboltClunk();
      triggerShake();
      setGateStatus('That key did not catch the latch.', 'danger');
      if (state.wrongAttempts >= 2) {
        startCooldown();
      }
    }
  }

  function syncResumeControls() {
    const unlocked = storageGet(STORAGE_KEYS.unlocked) === '1';
    if (dom.resumeBanner) {
      dom.resumeBanner.hidden = !unlocked || state.activeScreen !== 'gate';
    }
    if (dom.utilResumeBtn) {
      dom.utilResumeBtn.hidden = !unlocked || state.activeScreen === 'feature';
    }
    if (dom.utilStartOverBtn) {
      dom.utilStartOverBtn.hidden = state.activeScreen === 'intro';
    }
  }

  function transitionToScreen(target) {
    if (state.isTransitioning) return;
    state.isTransitioning = true;

    clearTimeout(state.beatTimer);
    clearTimeout(state.introAutoTimer);
    state.beatTimer = null;
    state.introAutoTimer = null;

    if (state.activeScreen === 'gate' && target !== 'gate') {
      stopAllGateTimers();
      setKeypadOpen(false);
    }

    if (state.activeScreen === 'feature' && target !== 'feature' && state.featureVideo) {
      state.featureVideo.pause();
    }

    const screenMap = {
      intro: dom.screenIntro,
      gate: dom.screenGate,
      headphones: dom.screenHeadphones,
      feature: dom.screenFeature
    };

    Object.entries(screenMap).forEach(([key, el]) => {
      if (!el) return;
      const isNext = key === target;
      if (el.hasAttribute('hidden')) {
        el.removeAttribute('hidden');
      }
      el.classList.toggle('is-active', isNext);
    });

    state.activeScreen = target;
    if (target === 'feature') {
      storageSet(STORAGE_KEYS.stage, 'feature');
      mountFeatureStage();
    }

    triggerCinematicFX(dom.filmBurn, 850);
    syncResumeControls();

    setTimeout(() => {
      state.isTransitioning = false;
    }, prefersReducedMotion.matches ? 40 : 320);

    requestAnimationFrame(() => {
      if (target === 'gate') {
        dom.gateUnlockBtn?.focus({ preventScroll: true });
      } else if (target === 'headphones') {
        dom.headphonesHeading?.setAttribute('tabindex', '-1');
        dom.headphonesHeading?.focus({ preventScroll: true });
        state.beatTimer = setTimeout(() => {
          transitionToScreen('feature');
        }, HEADPHONES_BEAT_MS);
      } else if (target === 'feature') {
        dom.featureHeading?.setAttribute('tabindex', '-1');
        dom.featureHeading?.focus({ preventScroll: true });
      }
    });
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '--:--';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function cleanupFeatureVideo() {
    if (!state.featureVideo) return;
    try {
      state.featureVideo.pause();
      state.featureVideo.removeAttribute('src');
      state.featureVideo.src = '';
      state.featureVideo.load();
    } catch {
      // Safe fallback
    }
    state.featureVideo = null;
  }

  function renderSilentTitleCard() {
    if (!dom.featureStage) return;
    cleanupFeatureVideo();
    dom.featureStage.innerHTML = '';

    const card = document.createElement('div');
    card.className = 'feature-title-card';

    const kicker = document.createElement('span');
    kicker.className = 'card-kicker';
    kicker.textContent = 'Secret Animation Studios · Feature Presentation';

    const title = document.createElement('h2');
    title.className = 'card-title';
    title.textContent = 'Moonlit Whispers';

    const dedication = document.createElement('p');
    dedication.className = 'card-dedication';
    dedication.textContent =
      'The curtains are drawn and the lantern is lit. Settle in under a quiet sky — the screening reel is ready whenever you place it in the projector.';

    card.append(kicker, title, dedication);
    dom.featureStage.appendChild(card);
  }

  function mountFeatureStage() {
    if (!dom.featureStage) return;
    cleanupFeatureVideo();

    const cfg = window.SAS_CONFIG || {};
    const src = typeof cfg.MOVIE_SRC === 'string' ? cfg.MOVIE_SRC.trim() : '';
    const poster = typeof cfg.MOVIE_POSTER === 'string' ? cfg.MOVIE_POSTER.trim() : '';

    if (!src) {
      renderSilentTitleCard();
      return;
    }

    dom.featureStage.innerHTML = '';

    const video = document.createElement('video');
    video.className = 'feature-video';
    video.src = src;
    if (poster) video.poster = poster;
    video.preload = 'metadata';
    video.playsInline = true;
    video.controls = false;
    video.muted = state.muted;
    state.featureVideo = video;

    const controls = document.createElement('div');
    controls.className = 'feature-controls';

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'feature-ctrl-btn';
    playBtn.textContent = 'Play';

    const scrubber = document.createElement('input');
    scrubber.type = 'range';
    scrubber.className = 'feature-scrubber';
    scrubber.min = '0';
    scrubber.max = '100';
    scrubber.step = '0.1';
    scrubber.value = '0';
    scrubber.setAttribute('aria-label', 'Seek video timeline');

    const timeLabel = document.createElement('span');
    timeLabel.className = 'feature-time';
    timeLabel.textContent = '--:-- / --:--';

    const fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.className = 'feature-ctrl-btn';
    fsBtn.textContent = 'Expand';

    playBtn.addEventListener('click', () => {
      if (video.paused) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });

    video.addEventListener('play', () => {
      playBtn.textContent = 'Pause';
    });

    video.addEventListener('pause', () => {
      playBtn.textContent = 'Play';
    });

    video.addEventListener('loadedmetadata', () => {
      timeLabel.textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;
    });

    video.addEventListener('timeupdate', () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      scrubber.value = String((video.currentTime / video.duration) * 100);
      timeLabel.textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;
    });

    scrubber.addEventListener('input', () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      video.currentTime = (Number(scrubber.value) / 100) * video.duration;
    });

    fsBtn.addEventListener('click', () => {
      const req = video.requestFullscreen || video.webkitEnterFullscreen;
      if (typeof req === 'function') {
        try {
          req.call(video);
        } catch {
          // Ignore
        }
      }
    });

    video.addEventListener('error', () => {
      cleanupFeatureVideo();
      renderSilentTitleCard();
    });

    controls.append(playBtn, scrubber, timeLabel, fsBtn);
    dom.featureStage.append(video, controls);
  }

  function applyCardTransform() {
    if (!dom.gateShell) return;
    dom.gateShell.style.transform = `translate3d(${state.cardX.toFixed(2)}px, ${state.cardY.toFixed(2)}px, 0)`;
  }

  function clampCardTargets() {
    if (!dom.gateShell) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = dom.gateShell.getBoundingClientRect();
    const maxX = Math.max(0, (vw - rect.width) / 2 - 12);
    const maxY = Math.max(0, (vh - rect.height) / 2 - 48);
    state.targetX = Math.max(-maxX, Math.min(maxX, state.targetX));
    state.targetY = Math.max(-maxY, Math.min(maxY, state.targetY));
  }

  function runSpringLoop(now) {
    if (!state.lastSpringTime) state.lastSpringTime = now;
    let frameDt = Math.min(MAX_FRAME_DT, (now - state.lastSpringTime) / 1000);
    state.lastSpringTime = now;

    const stiffness = 210;
    const damping = 22;

    while (frameDt > 0) {
      const step = Math.min(FIXED_DT, frameDt);
      const ax = (state.targetX - state.cardX) * stiffness - state.velX * damping;
      const ay = (state.targetY - state.cardY) * stiffness - state.velY * damping;
      state.velX += ax * step;
      state.velY += ay * step;
      state.cardX += state.velX * step;
      state.cardY += state.velY * step;
      frameDt -= step;
    }

    applyCardTransform();

    const settled =
      !state.dragging &&
      Math.abs(state.targetX - state.cardX) < 0.25 &&
      Math.abs(state.targetY - state.cardY) < 0.25 &&
      Math.abs(state.velX) < 0.5 &&
      Math.abs(state.velY) < 0.5;

    if (settled) {
      state.cardX = state.targetX;
      state.cardY = state.targetY;
      state.velX = 0;
      state.velY = 0;
      applyCardTransform();
      state.springRaf = null;
      state.lastSpringTime = 0;
      return;
    }
    state.springRaf = requestAnimationFrame(runSpringLoop);
  }

  function kickSpring() {
    if (!state.springRaf) {
      state.lastSpringTime = 0;
      state.springRaf = requestAnimationFrame(runSpringLoop);
    }
  }

  function resetCardLayout() {
    state.targetX = 0;
    state.targetY = 0;
    if (dom.gateShell) {
      dom.gateShell.style.width = '';
      dom.gateShell.style.height = '';
    }
    kickSpring();
  }

  function initDragAndResize() {
    if (dom.gateDragBar && dom.gateShell) {
      dom.gateDragBar.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        clearTimeout(state.dragWillChangeTimer);
        state.dragWillChangeTimer = null;
        dom.gateShell.style.willChange = 'transform';

        state.dragging = true;
        state.dragStartX = e.clientX - state.targetX;
        state.dragStartY = e.clientY - state.targetY;
        state.pendingDragClientX = e.clientX;
        state.pendingDragClientY = e.clientY;
        dom.gateDragBar.setPointerCapture?.(e.pointerId);
        kickSpring();
      });

      dom.gateDragBar.addEventListener('pointermove', (e) => {
        if (!state.dragging) return;
        state.pendingDragClientX = e.clientX;
        state.pendingDragClientY = e.clientY;

        if (!state.dragMoveRaf) {
          state.dragMoveRaf = requestAnimationFrame(() => {
            state.dragMoveRaf = null;
            if (!state.dragging) return;
            state.targetX = state.pendingDragClientX - state.dragStartX;
            state.targetY = state.pendingDragClientY - state.dragStartY;
            clampCardTargets();
          });
        }
      });

      const endDrag = () => {
        if (!state.dragging) return;
        state.dragging = false;
        if (state.dragMoveRaf) {
          cancelAnimationFrame(state.dragMoveRaf);
          state.dragMoveRaf = null;
        }
        clampCardTargets();
        kickSpring();

        clearTimeout(state.dragWillChangeTimer);
        state.dragWillChangeTimer = setTimeout(() => {
          if (dom.gateShell && !state.dragging) {
            dom.gateShell.style.willChange = '';
          }
          state.dragWillChangeTimer = null;
        }, 300);
      };
      dom.gateDragBar.addEventListener('pointerup', endDrag);
      dom.gateDragBar.addEventListener('pointercancel', endDrag);

      dom.gateDragBar.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          resetCardLayout();
          showToast('Gate card centered.', { tone: 'info', duration: 1800 });
        }
      });
    }

    if (dom.resizeHandleSE && dom.gateShell) {
      dom.resizeHandleSE.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const rect = dom.gateShell.getBoundingClientRect();
        state.resizing = true;
        state.resizeStartX = e.clientX;
        state.resizeStartY = e.clientY;
        state.resizeBaseW = rect.width;
        state.resizeBaseH = rect.height;
        dom.resizeHandleSE.setPointerCapture?.(e.pointerId);
        if (dom.resizeHintChip) dom.resizeHintChip.classList.add('is-visible');
      });

      dom.resizeHandleSE.addEventListener('pointermove', (e) => {
        if (!state.resizing) return;
        const maxW = Math.min(620, window.innerWidth - 24);
        const maxH = window.innerHeight - 88;
        const nextW = Math.max(300, Math.min(maxW, state.resizeBaseW + (e.clientX - state.resizeStartX)));
        const nextH = Math.max(320, Math.min(maxH, state.resizeBaseH + (e.clientY - state.resizeStartY)));
        dom.gateShell.style.width = `${Math.round(nextW)}px`;
        dom.gateShell.style.height = `${Math.round(nextH)}px`;
        if (dom.resizeHintChip) {
          dom.resizeHintChip.textContent = `${Math.round(nextW)} × ${Math.round(nextH)}`;
        }
      });

      const endResize = () => {
        if (!state.resizing) return;
        state.resizing = false;
        clearTimeout(state.resizeHintTimer);
        state.resizeHintTimer = setTimeout(() => {
          dom.resizeHintChip?.classList.remove('is-visible');
        }, 700);
        clampCardTargets();
        kickSpring();
      };
      dom.resizeHandleSE.addEventListener('pointerup', endResize);
      dom.resizeHandleSE.addEventListener('pointercancel', endResize);
    }
  }

  function requestParallaxOrientation() {
    if (state.orientationBound) return;
    state.orientationBound = true;

    const attachOrientation = () => {
      window.addEventListener(
        'deviceorientation',
        (e) => {
          if (e.gamma == null || e.beta == null) return;
          state.parallaxX = Math.max(-1, Math.min(1, e.gamma / 35));
          state.parallaxY = Math.max(-1, Math.min(1, (e.beta - 45) / 35));
        },
        { passive: true }
      );
    };

    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function'
    ) {
      DeviceOrientationEvent.requestPermission()
        .then((res) => {
          if (res === 'granted') attachOrientation();
        })
        .catch(() => {
          // Pointer parallax fallback
        });
    } else if ('DeviceOrientationEvent' in window) {
      attachOrientation();
    }

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        state.parallaxX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        state.parallaxY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      },
      { passive: true }
    );
  }

  function createStarSprite(color, size = 16) {
    const canOffscreen = typeof OffscreenCanvas !== 'undefined';
    const canvas = canOffscreen ? new OffscreenCanvas(size, size) : document.createElement('canvas');
    if (!canOffscreen) {
      canvas.width = size;
      canvas.height = size;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0.5, half, half, half);
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, 'rgba(11, 7, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return canvas;
  }

  const skyEngine = {
    rafId: null,
    running: false,
    lastTime: 0,
    slowFrames: 0,
    stars: [],
    constellationNodes: [],
    shootingStars: [],
    sprites: null,
    dpr: 1,
    width: 0,
    height: 0,

    init() {
      this.sprites = {
        gold: createStarSprite('rgba(240, 201, 117, 0.95)', 16),
        rose: createStarSprite('rgba(232, 140, 165, 0.9)', 16),
        parchment: createStarSprite('rgba(253, 243, 223, 0.95)', 14)
      };
      this.resize();
    },

    resize() {
      const prevW = this.width;
      const prevH = this.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, state.lowMem ? 1 : 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      for (const c of [dom.constellationSky, dom.gateSky, dom.introCanvas]) {
        if (!c) continue;
        c.width = Math.floor(this.width * this.dpr);
        c.height = Math.floor(this.height * this.dpr);
      }

      if (this.constellationNodes.length > 0 && prevW > 0 && prevH > 0) {
        const sx = this.width / prevW;
        const sy = this.height / prevH;
        for (const n of this.constellationNodes) {
          n.x *= sx;
          n.y *= sy;
        }
        for (const s of this.stars) {
          s.x *= sx;
          s.y *= sy;
        }
      } else {
        this.seed();
      }
    },

    seed() {
      const baseCount = state.lowMem
        ? 34
        : Math.min(90, Math.max(46, Math.floor((this.width * this.height) / 14000)));
      const palette = ['gold', 'rose', 'parchment'];
      this.stars = Array.from({ length: baseCount }, () => ({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1.4 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.4,
        depth: 0.3 + Math.random() * 0.9,
        kind: palette[Math.floor(Math.random() * palette.length)]
      }));

      const nodeCount = state.lowMem ? 8 : 14;
      this.constellationNodes = Array.from({ length: nodeCount }, (_, i) => ({
        x: ((i + 0.5) / nodeCount) * this.width + (Math.random() - 0.5) * Math.min(80, this.width * 0.08),
        y: (0.14 + Math.random() * 0.72) * this.height
      }));
    },

    halveQuality() {
      if (state.lowMem) return;
      state.lowMem = true;
      document.body.classList.add('low-mem');
      this.stars = this.stars.slice(0, Math.max(24, Math.floor(this.stars.length / 2)));
      this.constellationNodes = this.constellationNodes.slice(0, Math.max(6, Math.floor(this.constellationNodes.length / 2)));
      this.resize();
    },

    spawnShootingStar() {
      if (state.lowMem || prefersReducedMotion.matches || this.shootingStars.length >= 2) return;
      const vx = 380 + Math.random() * 220;
      const vy = 150 + Math.random() * 120;
      this.shootingStars.push({
        x: Math.random() * this.width * 0.8 + this.width * 0.1,
        y: Math.random() * this.height * 0.35,
        vx,
        vy,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35
      });
    },

    drawConstellation() {
      const canvas = dom.constellationSky;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);

      const ox = state.parallaxX * 10;
      const oy = state.parallaxY * 8;

      ctx.strokeStyle = 'rgba(240, 201, 117, 0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < this.constellationNodes.length - 1; i++) {
        const a = this.constellationNodes[i];
        const b = this.constellationNodes[i + 1];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist < Math.max(260, this.width * 0.28)) {
          ctx.moveTo(a.x + ox, a.y + oy);
          ctx.lineTo(b.x + ox, b.y + oy);
        }
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(240, 201, 117, 0.55)';
      for (const n of this.constellationNodes) {
        ctx.beginPath();
        ctx.arc(n.x + ox, n.y + oy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawParticles(dt, nowSec) {
      const canvas = state.activeScreen === 'intro' && dom.introCanvas ? dom.introCanvas : dom.gateSky;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);

      for (const s of this.stars) {
        const alpha = prefersReducedMotion.matches
          ? 0.65
          : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(nowSec * s.speed + s.phase));
        const px = s.x + state.parallaxX * 14 * s.depth;
        const py = s.y + state.parallaxY * 10 * s.depth;
        const sprite = this.sprites?.[s.kind];
        ctx.globalAlpha = alpha;
        if (sprite) {
          const sz = s.r * 3.2;
          ctx.drawImage(sprite, px - sz / 2, py - sz / 2, sz, sz);
        } else {
          ctx.fillStyle = '#fdf3df';
          ctx.fillRect(px, py, s.r, s.r);
        }
      }

      if (Math.random() < dt * 0.45) {
        this.spawnShootingStar();
      }
      if (this.shootingStars.length) {
        ctx.lineCap = 'round';
        for (let i = this.shootingStars.length - 1; i >= 0; i--) {
          const st = this.shootingStars[i];
          st.life += dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          if (st.life >= st.maxLife) {
            this.shootingStars.splice(i, 1);
            continue;
          }
          const fade = 1 - st.life / st.maxLife;
          const tailX = st.x - st.vx * 0.14;
          const tailY = st.y - st.vy * 0.14;
          const midX = st.x - st.vx * 0.06;
          const midY = st.y - st.vy * 0.06;

          ctx.globalAlpha = fade * 0.42;
          ctx.strokeStyle = '#f0c975';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          ctx.globalAlpha = fade * 0.92;
          ctx.strokeStyle = '#fdf3df';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(midX, midY);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    },

    tick(now) {
      if (!this.running) return;
      const rawMs = this.lastTime ? now - this.lastTime : 16.6;
      this.lastTime = now;

      if (rawMs > 22) {
        this.slowFrames += 1;
        if (this.slowFrames >= 30) {
          this.halveQuality();
          this.slowFrames = 0;
        }
      } else {
        this.slowFrames = 0;
      }

      const dt = Math.min(MAX_FRAME_DT, rawMs / 1000);
      this.drawConstellation();
      this.drawParticles(dt, now / 1000);
      this.rafId = requestAnimationFrame((t) => this.tick(t));
    },

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = 0;
      this.rafId = requestAnimationFrame((t) => this.tick(t));
    },

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
  };

  function wireEvents() {
    if (dom.assetErrorFallback) {
      const reloadBtn = dom.assetErrorFallback.querySelector('[data-action="reload"]');
      const dismissBtn = dom.assetErrorFallback.querySelector('[data-action="dismiss"]');
      reloadBtn?.addEventListener('click', () => window.location.reload());
      dismissBtn?.addEventListener('click', () => {
        dom.assetErrorFallback.hidden = true;
      });
    }

    window.addEventListener('pointerdown', onFirstUserGesture, { once: true, passive: true });
    window.addEventListener('keydown', onFirstUserGesture, { once: true });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        audio.ensureContext();
        skyEngine.start();
      } else {
        skyEngine.stop();
        audio.suspendIfActive();
      }
    });

    window.addEventListener('pagehide', () => {
      skyEngine.stop();
      stopAllGateTimers();
      audio.suspendIfActive();
    });

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        audio.ensureContext();
        skyEngine.resize();
        skyEngine.start();
        syncFullscreenButton();
        syncResumeControls();
      }
    });

    document.addEventListener('keydown', handleFocusTrapKeydown);
    document.addEventListener('fullscreenchange', syncFullscreenButton);
    document.addEventListener('webkitfullscreenchange', syncFullscreenButton);

    window.addEventListener(
      'resize',
      () => {
        skyEngine.resize();
        updateKeypadLayout();
        clampCardTargets();
        kickSpring();
      },
      { passive: true }
    );

    dom.utilMuteBtn?.addEventListener('click', () => {
      onFirstUserGesture();
      audio.setMuted(!state.muted);
    });

    dom.utilFsBtn?.addEventListener('click', () => {
      onFirstUserGesture();
      toggleFullscreen();
    });

    dom.utilResetBtn?.addEventListener('click', () => {
      resetCardLayout();
      showToast('Gate position reset.', { tone: 'info', duration: 1800 });
    });

    dom.utilResumeBtn?.addEventListener('click', () => {
      onFirstUserGesture();
      transitionToScreen('feature');
    });

    const handleStartOver = () => {
      onFirstUserGesture();
      storageRemove(STORAGE_KEYS.unlocked);
      storageRemove(STORAGE_KEYS.stage);
      syncPassphrase('', false);
      state.riddleIndex = -1;
      state.wrongAttempts = 0;
      if (dom.gateHint) dom.gateHint.hidden = true;
      if (dom.riddleCounterChip) dom.riddleCounterChip.textContent = 'Tap Riddle for a hint';
      setGateStatus('', '');
      transitionToScreen('gate');
    };

    dom.utilStartOverBtn?.addEventListener('click', handleStartOver);
    dom.startOverBtn?.addEventListener('click', handleStartOver);
    dom.resumeBtn?.addEventListener('click', () => {
      onFirstUserGesture();
      transitionToScreen('feature');
    });

    dom.skipIntroBtn?.addEventListener('click', () => {
      onFirstUserGesture();
      transitionToScreen('gate');
    });

    dom.gateMagicShell?.addEventListener('click', (e) => {
      if (e.target === dom.gateEyeBtn || dom.gateEyeBtn?.contains(e.target)) return;
      if (!state.sysKeyboardActive && isCoarsePointer()) {
        setKeypadOpen(true);
      } else {
        dom.gateInput?.focus();
      }
    });

    dom.gateInput?.addEventListener('focus', () => {
      if (isCoarsePointer() && state.sysKeyboardActive) {
        setTimeout(() => {
          dom.gateMagicShell?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 180);
      }
    });

    dom.gateInput?.addEventListener('input', (e) => {
      const next = e.target.value;
      const grew = next.length > state.passphrase.length;
      if (grew) audio.playThock(1);
      syncPassphrase(next, grew);
    });

    dom.gateInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        tryUnlock();
      }
    });

    dom.gateEyeBtn?.addEventListener('click', () => {
      onFirstUserGesture();
      audio.playThock(0);
      setRevealed(!state.isRevealed);
    });

    dom.sysKeyboardBtn?.addEventListener('click', () => {
      onFirstUserGesture();
      state.sysKeyboardActive = !state.sysKeyboardActive;
      dom.sysKeyboardBtn.setAttribute('aria-pressed', String(state.sysKeyboardActive));
      if (dom.gateInput) {
        if (state.sysKeyboardActive) {
          setKeypadOpen(false);
          dom.gateInput.readOnly = false;
          dom.gateInput.setAttribute('inputmode', 'text');
          dom.gateInput.focus();
        } else {
          dom.gateInput.readOnly = true;
          dom.gateInput.setAttribute('inputmode', 'none');
          dom.gateInput.blur();
        }
      }
    });

    dom.gateUnlockBtn?.addEventListener('click', () => {
      tryUnlock();
    });

    dom.gateRiddleBtn?.addEventListener('click', () => {
      onFirstUserGesture();
      audio.playThock(2);
      state.riddleIndex = (state.riddleIndex + 1) % RIDDLES.length;
      if (dom.gateHint) {
        dom.gateHint.textContent = RIDDLES[state.riddleIndex];
        dom.gateHint.hidden = false;
      }
      if (dom.riddleCounterChip) {
        dom.riddleCounterChip.textContent = `Riddle ${state.riddleIndex + 1} of ${RIDDLES.length}`;
      }
    });

    dom.gateKeypadToggle?.addEventListener('click', () => {
      onFirstUserGesture();
      audio.playThock(0);
      setKeypadOpen(!state.keypadOpen);
    });

    dom.keypadBackdrop?.addEventListener('click', () => {
      setKeypadOpen(false);
    });

    const KEYPAD_BTN_SELECTOR = 'button.keypad-key, button[data-key], button[data-action]';

    dom.gateKeypad?.addEventListener('click', (e) => {
      const btn = e.target.closest(KEYPAD_BTN_SELECTOR);
      if (!btn) return;
      handleKeypadPress(btn);
    });

    dom.gateKeypad?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const btn = e.target.closest(KEYPAD_BTN_SELECTOR);
      if (!btn) return;
      e.preventDefault();
      handleKeypadPress(btn);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.keypadOpen) {
        setKeypadOpen(false);
        dom.gateKeypadToggle?.focus();
      }
    });
  }

  function init() {
    for (const el of [dom.screenIntro, dom.screenGate, dom.screenHeadphones, dom.screenFeature]) {
      if (el?.hasAttribute('hidden')) {
        el.removeAttribute('hidden');
      }
    }
    dom.screenIntro?.classList.add('is-active');

    state.muted = storageGet(STORAGE_KEYS.muted) === '1';
    audio.setMuted(state.muted);
    syncFullscreenButton();
    renderVisual(false);
    resetAutoMaskUI();

    if (dom.riddleCounterChip) {
      dom.riddleCounterChip.textContent = 'Tap Riddle for a hint';
    }

    initPWAInstallAndSW();
    initDragAndResize();
    wireEvents();

    skyEngine.init();
    skyEngine.start();

    syncResumeControls();
    state.introAutoTimer = setTimeout(() => {
      if (state.activeScreen === 'intro') {
        transitionToScreen('gate');
      }
    }, prefersReducedMotion.matches ? 1600 : 4200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
