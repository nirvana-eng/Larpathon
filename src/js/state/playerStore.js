/* ==========================================================================
   Eclipse Oath: Focus Siege — LocalStorage Player State Store
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { GAME_META, SECTIONS, createInitialPlayerState } = ns.config;

  const validSectionIds = new Set(SECTIONS.map((section) => section.id));
  const listeners = new Set();
  let state = createInitialPlayerState();

  function toNonNegativeInt(value, fallback) {
    return Number.isInteger(value) && value >= 0 ? value : fallback;
  }

  function sanitizeState(raw) {
    const defaults = createInitialPlayerState();
    if (!raw || typeof raw !== 'object') {
      return defaults;
    }

    const rawProgress = raw.focusProgress && typeof raw.focusProgress === 'object' ? raw.focusProgress : {};
    const rawPrefs = raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {};

    return {
      version: 1,
      level: Number.isInteger(raw.level) && raw.level >= 1 ? raw.level : defaults.level,
      rankTitle: typeof raw.rankTitle === 'string' && raw.rankTitle.trim() ? raw.rankTitle : defaults.rankTitle,
      gold: toNonNegativeInt(raw.gold, defaults.gold),
      packTokens: toNonNegativeInt(raw.packTokens, defaults.packTokens),
      luck: typeof raw.luck === 'number' && Number.isFinite(raw.luck) && raw.luck >= 1 ? raw.luck : defaults.luck,
      collection: Array.isArray(raw.collection) ? raw.collection.slice() : [],
      team: Array.isArray(raw.team) ? raw.team.slice(0, GAME_META.maxVanguardSize) : [],
      completedFocusSessions: toNonNegativeInt(raw.completedFocusSessions, defaults.completedFocusSessions),
      focusProgress: {
        currentXp: toNonNegativeInt(rawProgress.currentXp, defaults.focusProgress.currentXp),
        xpToNextLevel:
          Number.isInteger(rawProgress.xpToNextLevel) && rawProgress.xpToNextLevel > 0
            ? rawProgress.xpToNextLevel
            : defaults.focusProgress.xpToNextLevel,
        totalMinutes: toNonNegativeInt(rawProgress.totalMinutes, defaults.focusProgress.totalMinutes)
      },
      preferences: {
        activeSection: validSectionIds.has(rawPrefs.activeSection)
          ? rawPrefs.activeSection
          : defaults.preferences.activeSection,
        particlesPaused: Boolean(rawPrefs.particlesPaused)
      }
    };
  }

  function saveToStorage(nextState) {
    try {
      root.localStorage.setItem(GAME_META.storageKey, JSON.stringify(nextState));
      return true;
    } catch (_error) {
      return false;
    }
  }

  function loadFromStorage() {
    try {
      const serialized = root.localStorage.getItem(GAME_META.storageKey);
      if (!serialized) {
        const fresh = createInitialPlayerState();
        saveToStorage(fresh);
        return fresh;
      }
      const parsed = JSON.parse(serialized);
      const clean = sanitizeState(parsed);
      saveToStorage(clean);
      return clean;
    } catch (_error) {
      const fallback = createInitialPlayerState();
      saveToStorage(fallback);
      return fallback;
    }
  }

  function notify() {
    const snapshot = getState();
    listeners.forEach((listener) => listener(snapshot));
  }

  function init() {
    state = loadFromStorage();
    return getState();
  }

  function getState() {
    return {
      ...state,
      collection: state.collection.slice(),
      team: state.team.slice(),
      focusProgress: { ...state.focusProgress },
      preferences: { ...state.preferences }
    };
  }

  function updatePreferences(patch) {
    state = sanitizeState({
      ...state,
      preferences: {
        ...state.preferences,
        ...patch
      }
    });
    saveToStorage(state);
    notify();
  }

  function setActiveSection(sectionId) {
    if (!validSectionIds.has(sectionId)) {
      return false;
    }
    if (state.preferences.activeSection === sectionId) {
      return false;
    }
    updatePreferences({ activeSection: sectionId });
    return true;
  }

  function toggleParticlesPaused() {
    updatePreferences({ particlesPaused: !state.preferences.particlesPaused });
    return state.preferences.particlesPaused;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function resetState() {
    state = createInitialPlayerState();
    saveToStorage(state);
    notify();
    return getState();
  }

  ns.store = {
    init,
    getState,
    setActiveSection,
    toggleParticlesPaused,
    subscribe,
    resetState
  };
})(window);

