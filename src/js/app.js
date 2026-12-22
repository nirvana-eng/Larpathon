/* ==========================================================================
   Eclipse Oath: Focus Siege — Application Bootstrap & Section Router
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { SECTIONS } = ns.config;
  const { store, navbar, particles, views } = ns;

  const sectionById = new Map(SECTIONS.map((sec) => [sec.id, sec]));

  function resolveHashSection() {
    const raw = (root.location.hash || '').replace(/^#/, '').trim().toLowerCase();
    return sectionById.has(raw) ? raw : null;
  }

  function boot() {
    const mainStage = document.getElementById('main-content');
    const announcer = document.getElementById('sr-announcer');

    const initialState = store.init();
    const initialSection = resolveHashSection() || initialState.preferences.activeSection || 'kingdom';

    if (initialSection !== initialState.preferences.activeSection) {
      store.setActiveSection(initialSection);
    }

    const navController = navbar.initNavbar({
      onNavigate: (sectionId) => navigateTo(sectionId, { focusHeading: true, updateHash: true })
    });

    particles.initParticles({
      isPausedInitial: initialState.preferences.particlesPaused,
      onTogglePause: () => store.toggleParticlesPaused()
    });

    function renderActiveSection(sectionId, { focusHeading = false } = {}) {
      const sectionMeta = sectionById.get(sectionId) || sectionById.get('kingdom');
      const renderer = views[sectionMeta.id] || views.kingdom;
      const currentState = store.getState();

      document.title = sectionMeta.title;
      navController.setActiveSection(sectionMeta.id);

      const viewNode = renderer(currentState, {
        sectionMeta,
        onNavigate: (targetId) => navigateTo(targetId, { focusHeading: true, updateHash: true })
      });

      mainStage.replaceChildren(viewNode);

      if (announcer) {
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
      store.setActiveSection(targetId);

      if (updateHash && root.location.hash !== `#${targetId}`) {
        root.history.pushState({ section: targetId }, '', `#${targetId}`);
      }

      renderActiveSection(targetId, { focusHeading });
      root.scrollTo({ top: 0, behavior: 'auto' });
    }

    // Sync initial URL hash without adding duplicate history entry
    if (root.location.hash !== `#${initialSection}`) {
      root.history.replaceState({ section: initialSection }, '', `#${initialSection}`);
    }

    renderActiveSection(initialSection, { focusHeading: false });

    root.addEventListener('hashchange', () => {
      const hashSection = resolveHashSection();
      if (hashSection) {
        store.setActiveSection(hashSection);
        renderActiveSection(hashSection, { focusHeading: true });
      }
    });

    // Re-render current view if store updates externally
    store.subscribe((nextState) => {
      const activeId = nextState.preferences.activeSection;
      if (sectionById.has(activeId)) {
        navController.setActiveSection(activeId);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);

