/* ==========================================================================
   Eclipse Oath: Focus Siege — Application Bootstrap & Section Router
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { SECTIONS } = ns.config;
  const { store, focusEngine, navbar, particles, views } = ns;

  const sectionById = new Map(SECTIONS.map((sec) => [sec.id, sec]));

  function resolveHashSection() {
    const raw = (root.location.hash || '').replace(/^#/, '').trim().toLowerCase();
    return sectionById.has(raw) ? raw : null;
  }

  function boot() {
    const mainStage = document.getElementById('main-content');
    const announcer = document.getElementById('sr-announcer');

    const initialState = store.init();
    focusEngine.init(store);

    const resolvedState = store.getState();
    const initialSection = resolveHashSection() || resolvedState.preferences.activeSection || 'kingdom';

    if (initialSection !== resolvedState.preferences.activeSection) {
      store.setActiveSection(initialSection);
    }

    const navController = navbar.initNavbar({
      onNavigate: (sectionId) => navigateTo(sectionId, { focusHeading: true, updateHash: true })
    });

    particles.initParticles({
      isPausedInitial: resolvedState.preferences.particlesPaused,
      onTogglePause: () => store.toggleParticlesPaused()
    });

    let currentCleanups = [];
    let currentRenderedSection = initialSection;

    function runViewCleanups() {
      while (currentCleanups.length > 0) {
        const fn = currentCleanups.pop();
        if (typeof fn === 'function') {
          fn();
        }
      }
    }

    function renderActiveSection(sectionId, { focusHeading = false, announce = true } = {}) {
      runViewCleanups();

      const sectionMeta = sectionById.get(sectionId) || sectionById.get('kingdom');
      const renderer = views[sectionMeta.id] || views.kingdom;
      const currentState = store.getState();

      currentRenderedSection = sectionMeta.id;
      document.title = sectionMeta.title;
      navController.setActiveSection(sectionMeta.id);

      const viewNode = renderer(currentState, {
        sectionMeta,
        onNavigate: (targetId) => navigateTo(targetId, { focusHeading: true, updateHash: true }),
        registerCleanup: (fn) => currentCleanups.push(fn)
      });

      mainStage.replaceChildren(viewNode);

      if (announce && announcer) {
        announcer.textContent = `${sectionMeta.label} section loaded.`;
      }

      if (focusHeading) {
        const heading = mainStage.querySelector('#main-heading');
        if (heading) {
          heading.focus({ preventScroll: false });
        } else {
          mainStage.focus({ preventScroll: false });
        }
      }
    }

    function navigateTo(sectionId, { focusHeading = false, updateHash = true } = {}) {
      const targetId = sectionById.has(sectionId) ? sectionId : 'kingdom';
      const changed = store.setActiveSection(targetId);

      if (updateHash && root.location.hash !== `#${targetId}`) {
        root.history.pushState({ section: targetId }, '', `#${targetId}`);
      }

      // If setActiveSection did not trigger store subscriber re-render, render directly
      if (!changed) {
        renderActiveSection(targetId, { focusHeading, announce: true });
      } else {
        // Focus heading after store subscriber renders the section
        if (focusHeading) {
          const heading = mainStage.querySelector('#main-heading');
          if (heading) {
            heading.focus({ preventScroll: false });
          }
        }
      }

      root.scrollTo({ top: 0, behavior: 'auto' });
    }

    // Sync initial URL hash without adding duplicate history entry
    if (root.location.hash !== `#${initialSection}`) {
      root.history.replaceState({ section: initialSection }, '', `#${initialSection}`);
    }

    renderActiveSection(initialSection, { focusHeading: false, announce: false });

    root.addEventListener('hashchange', () => {
      const hashSection = resolveHashSection();
      if (hashSection) {
        const changed = store.setActiveSection(hashSection);
        if (!changed) {
          renderActiveSection(hashSection, { focusHeading: true, announce: true });
        }
      }
    });

    // Re-render current view cleanly whenever persisted state changes (packs, focus session state, selection)
    store.subscribe((nextState) => {
      const activeId = sectionById.has(nextState.preferences.activeSection)
        ? nextState.preferences.activeSection
        : 'kingdom';
      const switchedView = activeId !== currentRenderedSection;
      renderActiveSection(activeId, {
        focusHeading: switchedView,
        announce: switchedView
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
