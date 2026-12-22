/* ==========================================================================
   Eclipse Oath: Focus Siege — Arcane Ember Particle Canvas
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { getIconMarkup } = ns.icons;

  const PALETTE = [
    'rgba(246, 196, 83, 0.55)',  // Radiant Gold
    'rgba(220, 38, 59, 0.45)',   // Crimson Ember
    'rgba(52, 211, 153, 0.38)'   // Emerald Rune Spark
  ];

  function initParticles({ isPausedInitial, onTogglePause }) {
    const canvas = document.getElementById('arcane-particles');
    const toggleBtn = document.getElementById('motion-toggle');
    const toggleIcon = document.getElementById('motion-toggle-icon');

    if (!canvas || !canvas.getContext) {
      return { setPaused: () => {} };
    }

    const ctx = canvas.getContext('2d');
    const reducedMotionQuery = root.matchMedia('(prefers-reduced-motion: reduce)');
    let userPaused = Boolean(isPausedInitial);
    let rafId = 0;
    let width = 0;
    let height = 0;
    let motes = [];

    function createMotes(count) {
      const list = [];
      for (let i = 0; i < count; i += 1) {
        list.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 0.9 + Math.random() * 1.9,
          vy: -(0.14 + Math.random() * 0.35),
          vx: (Math.random() - 0.5) * 0.18,
          alpha: 0.22 + Math.random() * 0.5,
          color: PALETTE[i % PALETTE.length]
        });
      }
      return list;
    }

    function resize() {
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      width = root.innerWidth;
      height = root.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 768 ? 22 : 42;
      motes = createMotes(targetCount);
      drawFrame(false);
    }

    function drawFrame(advance) {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < motes.length; i += 1) {
        const m = motes[i];
        if (advance) {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < -12) {
            m.y = height + 12;
            m.x = Math.random() * width;
          }
          if (m.x < -12) m.x = width + 12;
          if (m.x > width + 12) m.x = -12;
        }
        ctx.globalAlpha = m.alpha;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function tick() {
      if (userPaused || reducedMotionQuery.matches) {
        rafId = 0;
        return;
      }
      drawFrame(true);
      rafId = root.requestAnimationFrame(tick);
    }

    function syncControlUi() {
      const paused = userPaused || reducedMotionQuery.matches;
      toggleIcon.innerHTML = getIconMarkup(paused ? 'play' : 'pause');
      const label = paused ? 'Resume ambient particles' : 'Pause ambient particles';
      toggleBtn.setAttribute('aria-label', label);
      toggleBtn.setAttribute('title', label);
    }

    function startOrStop() {
      if (rafId) {
        root.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      syncControlUi();
      if (!userPaused && !reducedMotionQuery.matches) {
        rafId = root.requestAnimationFrame(tick);
      } else {
        drawFrame(false);
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (typeof onTogglePause === 'function') {
          userPaused = Boolean(onTogglePause());
        } else {
          userPaused = !userPaused;
        }
        startOrStop();
      });
    }

    reducedMotionQuery.addEventListener('change', startOrStop);
    root.addEventListener('resize', resize);

    resize();
    startOrStop();

    return {
      setPaused(nextPaused) {
        userPaused = Boolean(nextPaused);
        startOrStop();
      }
    };
  }

  ns.particles = {
    initParticles
  };
})(window);

