/* ============================================================================
   MODULE 1: CINEMATIC BOOT-UP & PASSPHRASE GATE (Final Production JS)
   ============================================================================ */
(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  /* 1. STATE PERSISTENCE & CUSTOM TOAST */
  const JOURNEY_KEY = 'sas_moonlit_journey_v1';

  function saveJourney(patch) {
    try {
      const current = JSON.parse(localStorage.getItem(JOURNEY_KEY) || '{}');
      localStorage.setItem(JOURNEY_KEY, JSON.stringify({ ...current, ...patch }));
    } catch { /* noop */ }
  }

  let toastTimer = null;
  function showToast(msg, duration = 2400) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function haptic(pattern = 8) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch { /* noop */ }
    }
  }

  /* 2. WEB AUDIO API SYNTHESIS (Zero external audio files) */
  let audioCtx = null;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playStudioBassSFX() {
    const ctx = ensureAudioCtx();
    if (!ctx || ctx.state === 'suspended') return;
    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(58, now);
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 2.4);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.32, now + 0.35);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 3.2);
    subOsc.connect(subGain).connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 3.3);
  }

  function playKeypadTapSFX() {
    const ctx = ensureAudioCtx();
    if (!ctx || ctx.state === 'suspended') return;
    const now = ctx.currentTime;

    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(135, now);
    thudOsc.frequency.exponentialRampToValueAtTime(62, now + 0.045);
    thudGain.gain.setValueAtTime(0.11, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    thudOsc.connect(thudGain).connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.06);

    const tickOsc = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tickOsc.type = 'triangle';
    tickOsc.frequency.setValueAtTime(1180, now);
    tickGain.gain.setValueAtTime(0.025, now);
    tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    tickOsc.connect(tickGain).connect(ctx.destination);
    tickOsc.start(now);
    tickOsc.stop(now + 0.032);
  }

  function playUnlockCinematicSFX() {
    const ctx = ensureAudioCtx();
    if (!ctx || ctx.state === 'suspended') return;
    const now = ctx.currentTime;

    const swellDur = 0.52;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * swellDur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(6200, now + swellDur);

    const swellGain = ctx.createGain();
    swellGain.gain.setValueAtTime(0.002, now);
    swellGain.gain.exponentialRampToValueAtTime(0.22, now + swellDur);

    noise.connect(filter).connect(swellGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + swellDur);

    const dropStart = now + swellDur;
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(60, dropStart);
    subOsc.frequency.exponentialRampToValueAtTime(30, dropStart + 0.9);
    subGain.gain.setValueAtTime(0.36, dropStart);
    subGain.gain.exponentialRampToValueAtTime(0.001, dropStart + 1.05);
    subOsc.connect(subGain).connect(ctx.destination);
    subOsc.start(dropStart);
    subOsc.stop(dropStart + 1.1);
  }

  function playUiTone(freq, duration = 0.14, type = 'sine') {
    const ctx = ensureAudioCtx();
    if (!ctx || ctx.state === 'suspended') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /* 3. ZERO-GPU-BLUR PARTICLE CANVAS WITH PARALLAX MOTES */
  const parallaxState = { x: 0, y: 0 };
  let introTimeout = 0;
  let introFinished = false;

  function runParticleCanvas(canvas, count = 90) {
    if (!canvas) return () => {};
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    let W = 0, H = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    function spawnParticle() {
      if (Math.random() < 0.05) {
        const angle = (Math.PI / 6) + Math.random() * (Math.PI / 6);
        const speed = 7 + Math.random() * 6;
        return {
          kind: 'star',
          x: Math.random() * W * 0.7,
          y: Math.random() * H * 0.45,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.5 + Math.random(),
          life: 1.0,
          decay: 0.018 + Math.random() * 0.012
        };
      }
      return {
        kind: 'firefly',
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.7 + Math.random() * 1.8,
        vy: -0.15 - Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.22,
        alpha: 0.2 + Math.random() * 0.65,
        twinkle: Math.random() * Math.PI * 2
      };
    }

    const particles = Array.from({ length: count }, spawnParticle);
    const motes = Array.from({ length: 7 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 16 + Math.random() * 14,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.06 - Math.random() * 0.12,
      alpha: 0.03 + Math.random() * 0.035
    }));

    let raf = 0;

    function tick() {
      ctx.clearRect(0, 0, W, H);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.kind === 'star') {
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.strokeStyle = '#fde8a6';
          ctx.lineWidth = p.r;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 6, p.y - p.vy * 6);
          ctx.stroke();

          p.x += p.vx;
          p.y += p.vy;
          p.life -= p.decay;
          if (p.life <= 0 || p.x > W + 60 || p.y > H + 60) particles[i] = spawnParticle();
          continue;
        }

        p.x += p.vx;
        p.y += p.vy;
        p.twinkle += 0.03;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;

        ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(p.twinkle));
        ctx.fillStyle = '#f0c975';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#fde8a6';
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -40) { m.y = H + 40; m.x = Math.random() * W; }
        if (m.x < -40) m.x = W + 40;
        if (m.x > W + 40) m.x = -40;

        ctx.globalAlpha = m.alpha;
        ctx.beginPath();
        ctx.arc(m.x + parallaxState.x, m.y + parallaxState.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }

  let stopIntroParticles = () => {};
  let stopGateParticles = () => {};

  function transitionToGate() {
    if (introFinished) return;
    introFinished = true;
    clearTimeout(introTimeout);
    stopIntroParticles();

    const wipe = $('#projectorWipe');
    wipe?.classList.add('active');

    setTimeout(() => {
      $('#screenIntro')?.classList.remove('active');
      const gate = $('#screenGate');
      gate?.classList.add('active', 'gate-fade-in');
      stopGateParticles = runParticleCanvas($('#gateSky'), 80);
    }, 220);

    setTimeout(() => wipe?.classList.remove('active'), 800);
  }

  function initIntro() {
    stopIntroParticles = runParticleCanvas($('#introCanvas'), 115);
    playStudioBassSFX();

    window.addEventListener('pointerdown', () => {
      ensureAudioCtx();
      if (!introFinished) playStudioBassSFX();
    }, { once: true });

    introTimeout = setTimeout(transitionToGate, 4200);

    $('#screenIntro')?.addEventListener('click', () => {
      ensureAudioCtx();
      transitionToGate();
    });
  }

  /* 4. DRAG, RESIZE, GLASS REFRACTION & DYNAMIC iOS MAX-HEIGHT PROTECTION */
  function initCardDragResizeAndViewport() {
    const card = $('#gateCard');
    const dragBar = $('#gateDragBar');
    if (!card || !dragBar) return;

    let offsetX = 0;
    let offsetY = 0;
    let keyboardLiftY = 0;

    function applyCardTransform() {
      card.style.setProperty('--tx', `${offsetX}px`);
      card.style.setProperty('--ty', `${offsetY - keyboardLiftY}px`);
      parallaxState.x = -offsetX * 0.14;
      parallaxState.y = -offsetY * 0.14;
    }

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--mouse-y', `${(e.clientY - rect.top).toFixed(1)}px`);
    });

    function clampCardToViewport() {
      const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
      const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;

      card.style.maxHeight = `${Math.max(220, vh - 24)}px`;

      if (card.style.width) {
        const curW = parseFloat(card.style.width);
        if (curW > vw - 16) card.style.width = `${Math.max(280, vw - 16)}px`;
      }
      if (card.style.height) {
        const curH = parseFloat(card.style.height);
        if (curH > vh - 24) card.style.height = `${Math.max(220, vh - 24)}px`;
      }

      const w = card.offsetWidth;
      const h = card.offsetHeight;
      const safeMarginX = w > vw ? (w - vw) / 2 + 40 : (vw - w) / 2;
      const safeMarginY = h > vh ? (h - vh) / 2 + 40 : (vh - h) / 2;

      offsetX = Math.max(-safeMarginX, Math.min(safeMarginX, offsetX));
      offsetY = Math.max(-safeMarginY, Math.min(safeMarginY, offsetY));
      applyCardTransform();
    }

    if (window.visualViewport) {
      const updateForKeyboard = () => {
        const vv = window.visualViewport;
        const occludedBottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        const maxSafeLift = Math.max(0, (vv.height - card.offsetHeight) / 2);
        keyboardLiftY = occludedBottom > 90
          ? Math.min(occludedBottom * 0.4, maxSafeLift + 24)
          : 0;
        clampCardToViewport();
      };
      window.visualViewport.addEventListener('resize', updateForKeyboard);
      window.visualViewport.addEventListener('scroll', updateForKeyboard);
    }
    window.addEventListener('resize', clampCardToViewport);

    dragBar.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragBar.setPointerCapture(e.pointerId);
      card.classList.add('is-dragging');

      const startX = e.clientX;
      const startY = e.clientY;
      const baseX = offsetX;
      const baseY = offsetY;

      function onMove(ev) {
        offsetX = baseX + (ev.clientX - startX);
        offsetY = baseY + (ev.clientY - startY);
        clampCardToViewport();
      }

      function onUp(ev) {
        card.classList.remove('is-dragging');
        try { dragBar.releasePointerCapture(ev.pointerId); } catch { /* noop */ }
        dragBar.removeEventListener('pointermove', onMove);
        dragBar.removeEventListener('pointerup', onUp);
        dragBar.removeEventListener('pointercancel', onUp);
      }

      dragBar.addEventListener('pointermove', onMove);
      dragBar.addEventListener('pointerup', onUp);
      dragBar.addEventListener('pointercancel', onUp);
    });

    card.querySelectorAll('.resize-handle').forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        handle.setPointerCapture(e.pointerId);
        card.classList.add('is-dragging');

        const dir = handle.dataset.resize;
        const startX = e.clientX;
        const startY = e.clientY;
        const startRect = card.getBoundingClientRect();

        function onMove(ev) {
          if (dir.includes('e')) {
            const nextW = Math.max(280, Math.min(window.innerWidth - 16, startRect.width + (ev.clientX - startX)));
            card.style.width = `${nextW}px`;
          }
          if (dir.includes('s')) {
            const nextH = Math.max(260, Math.min(window.innerHeight - 24, startRect.height + (ev.clientY - startY)));
            card.style.height = `${nextH}px`;
          }
          clampCardToViewport();
        }

        function onUp(ev) {
          card.classList.remove('is-dragging');
          try { handle.releasePointerCapture(ev.pointerId); } catch { /* noop */ }
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
        }

        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });
    });
  }

  /* 5. MAGIC INPUT & 3-SECOND AUTO-MASK TIMER */
  const AUTO_MASK_MS = 3000;
  let realPass = '';
  let isRevealed = false;
  let maskDeadline = 0;
  let maskRaf = 0;

  function renderMagicInput() {
    const visual = $('#gateVisualText');
    const eyeBtn = $('#gateEyeBtn');
    if (visual) {
      if (!realPass) {
        visual.textContent = 'Whisper the secret key…';
        visual.classList.add('is-placeholder');
      } else {
        visual.classList.remove('is-placeholder');
        visual.textContent = isRevealed ? realPass : '•'.repeat(realPass.length);
      }
    }
    if (eyeBtn) eyeBtn.setAttribute('aria-pressed', isRevealed ? 'true' : 'false');
  }

  function stopAutoMaskTimer() {
    cancelAnimationFrame(maskRaf);
    maskRaf = 0;
    const bar = $('#autoMaskBar');
    const label = $('#autoMaskLabel');
    if (bar) bar.style.width = '0%';
    if (label) label.textContent = 'Masked for privacy';
  }

  function startOrResetAutoMaskTimer() {
    if (!isRevealed) { stopAutoMaskTimer(); return; }
    maskDeadline = performance.now() + AUTO_MASK_MS;
    const bar = $('#autoMaskBar');
    const label = $('#autoMaskLabel');

    function tick(now) {
      if (!isRevealed) return;
      const remaining = Math.max(0, maskDeadline - now);
      if (bar) bar.style.width = `${((remaining / AUTO_MASK_MS) * 100).toFixed(1)}%`;
      if (label) label.textContent = `Auto-masking in ${(remaining / 1000).toFixed(1)}s`;

      if (remaining <= 0) {
        isRevealed = false;
        renderMagicInput();
        stopAutoMaskTimer();
        return;
      }
      maskRaf = requestAnimationFrame(tick);
    }

    cancelAnimationFrame(maskRaf);
    maskRaf = requestAnimationFrame(tick);
  }

  /* 6. PASSPHRASE VERIFICATION */
  const ACCEPTED_NICKNAMES = [
    'sruti', 'rasmalai', 'mithimalai', 'mithi malai', 'madam jii', 'madam ji',
    'madamji', 'shraddha', 'payal', 'gelu', 'pyari magu', 'pyarimagu',
    'baby panda', 'babypanda', 'panda', 'pandu', 'cutiepie', 'cutie pie',
    'honey bunny', 'honeybunny', 'baby', 'cutie', 'dummy'
  ];

  const RIDDLE_HINTS = [
    'Riddle I: No exam hall ever printed me, no roll call ever spoke me — yet one quiet voice stretches my vowels whenever you blush. What does he call you?',
    'Riddle II: Sweeter than saffron milk, softer than a monochrome bamboo-lover, or a royal title whispered with endless patience — unlock the door with what only your heart remembers ★',
    'Riddle III: A warm August evening (24 Aug 2025) that changed two worlds forever — whisper that day or your sweetest nickname.'
  ];

  const TEASE_LINES = [
    'Oho! Wrong key! Brain loading in slow motion today or what? Try again 😏',
    'Nice try! Lagta hai aap apna sabse pyara naam hi bhool gayi… want a riddle? 👀',
    'Nope! Not even close — think with your heart ✨'
  ];

  let hintIdx = 0;
  let teaseIdx = 0;

  function collapseEmotions(raw) {
    return String(raw || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(.)\1+/g, '$1');
  }

  function levDistance(a, b) {
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 2) return 3;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function isAnyOrderDateMatch(raw) {
    const normalized = String(raw || '').toLowerCase().replace(/(\d+)(?:st|nd|rd|th)\b/g, '$1').trim();
    const compact = normalized.replace(/[^a-z0-9]/g, '');
    if (/^(?:24(?:0?8|aug(?:ust)?)|(?:0?8|aug(?:ust)?)24)(?:2025|25)?$/.test(compact)) return true;
    if (/^(?:2025|25)(?:24(?:0?8|aug(?:ust)?)|(?:0?8|aug(?:ust)?)24)$/.test(compact)) return true;
    return false;
  }

  const COLLAPSED_NICKNAMES = ACCEPTED_NICKNAMES.map(collapseEmotions);

  function isPassphraseAccepted(rawInput) {
    const clean = String(rawInput || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (clean.length < 3) return false;
    if (isAnyOrderDateMatch(rawInput)) return true;

    const collapsed = collapseEmotions(rawInput);
    for (const target of COLLAPSED_NICKNAMES) {
      if (collapsed === target) return true;
      if (target.length >= 4 && collapsed.includes(target)) return true;
      const maxDist = target.length >= 7 ? 2 : target.length >= 4 ? 1 : 0;
      if (maxDist > 0 && levDistance(collapsed, target) <= maxDist) return true;
    }
    return false;
  }

  function tryUnlock() {
    ensureAudioCtx();

    const card = $('#gateCard');
    const shockwave = $('#unlockShockwave');

    if (isPassphraseAccepted(realPass)) {
      haptic([18, 36, 26]);
      playUnlockCinematicSFX();
      saveJourney({ isNicknameVerified: true });
      card?.classList.add('unlock-glow');

      if (shockwave && card) {
        const rect = card.getBoundingClientRect();
        shockwave.style.left = `${rect.left + rect.width / 2}px`;
        shockwave.style.top = `${rect.top + rect.height / 2}px`;
        shockwave.classList.remove('active');
        void shockwave.offsetWidth;
        shockwave.classList.add('active');
      }

      showToast('Aww, bilkul sahi! Welcome inside, Madam Jii ♥', 2600);
      stopGateParticles();
      window.dispatchEvent(new CustomEvent('sas:gate-unlocked'));
      return;
    }

    haptic([50, 30, 50, 30, 100]);
    playUiTone(190, 0.18, 'sawtooth');
    card?.classList.remove('shake');
    void card?.offsetWidth;
    card?.classList.add('shake');
    showToast(TEASE_LINES[teaseIdx % TEASE_LINES.length]);
    teaseIdx += 1;

    const hint = $('#gateHint');
    if (hint) {
      hint.textContent = RIDDLE_HINTS[hintIdx % RIDDLE_HINTS.length];
      hintIdx += 1;
    }
  }

  /* 7. GATE EVENT WIRING */
  function initGate() {
    const inp = $('#gateInput');
    const shell = $('#gateMagicShell');
    const eyeBtn = $('#gateEyeBtn');
    const keypad = $('#gateKeypad');
    const keypadToggle = $('#gateKeypadToggle');
    const keypadBackdrop = $('#keypadBackdrop');

    function setKeypadOpen(open) {
      if (!keypad || !keypadToggle) return;
      keypad.classList.toggle('open', open);
      shell?.classList.toggle('custom-typing', open);
      keypadBackdrop?.classList.toggle('active', open);
      keypadToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      keypad.setAttribute('aria-hidden', open ? 'false' : 'true');
    }

    function syncFromNativeInput() {
      if (!inp) return;
      const lower = inp.value.toLowerCase();
      if (inp.value !== lower) inp.value = lower;
      realPass = lower;
      renderMagicInput();
      if (isRevealed) startOrResetAutoMaskTimer();
    }

    function handleKeypadPress(btn) {
      if (!btn || !inp) return;

      ensureAudioCtx();
      playKeypadTapSFX();
      haptic(8);

      btn.classList.remove('key-halo');
      void btn.offsetWidth;
      btn.classList.add('key-halo');
      setTimeout(() => btn.classList.remove('key-halo'), 320);

      const action = btn.dataset.action;
      const key = btn.dataset.key;

      if (action === 'back') inp.value = inp.value.slice(0, -1);
      else if (action === 'clear') inp.value = '';
      else if (action === 'enter') { tryUnlock(); return; }
      else if (key !== undefined) inp.value = (inp.value + key).toLowerCase();

      inp.dispatchEvent(new Event('input', { bubbles: true }));
    }

    keypad?.querySelectorAll('button').forEach((btn) => {
      if (!btn.hasAttribute('tabindex')) btn.setAttribute('tabindex', '0');
    });

    keypadBackdrop?.addEventListener('click', () => setKeypadOpen(false));

    if (shell && inp) {
      shell.addEventListener('click', (e) => {
        if (e.target.closest('#gateEyeBtn')) return;
        inp.focus();
      });
    }

    if (inp) {
      inp.addEventListener('focus', () => {
        shell?.classList.add('focused');
        setKeypadOpen(false);
        if (window.matchMedia('(pointer: coarse)').matches) {
          setTimeout(() => shell?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 180);
        }
      });

      inp.addEventListener('blur', () => shell?.classList.remove('focused'));
      inp.addEventListener('input', syncFromNativeInput);
      inp.addEventListener('change', syncFromNativeInput);

      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          tryUnlock();
        }
      });
    }

    eyeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      ensureAudioCtx();
      playKeypadTapSFX();
      isRevealed = !isRevealed;
      renderMagicInput();
      if (isRevealed) startOrResetAutoMaskTimer();
      else stopAutoMaskTimer();
    });

    keypadToggle?.addEventListener('click', () => {
      ensureAudioCtx();
      const willOpen = !keypad?.classList.contains('open');
      if (willOpen) inp?.blur();
      setKeypadOpen(willOpen);
    });

    keypad?.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (btn) handleKeypadPress(btn);
    });

    keypad?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const btn = e.target.closest('button');
      if (!btn) return;
      e.preventDefault();
      btn.classList.add('key-pressed');
      setTimeout(() => btn.classList.remove('key-pressed'), 100);
      handleKeypadPress(btn);
    });

    $('#gateUnlockBtn')?.addEventListener('click', tryUnlock);

    $('#gateRiddleBtn')?.addEventListener('click', () => {
      ensureAudioCtx();
      playKeypadTapSFX();
      const hint = $('#gateHint');
      if (hint) {
        hint.textContent = RIDDLE_HINTS[hintIdx % RIDDLE_HINTS.length];
        hintIdx += 1;
      }
    });

    renderMagicInput();
    initCardDragResizeAndViewport();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initIntro();
    initGate();
  });
})();
