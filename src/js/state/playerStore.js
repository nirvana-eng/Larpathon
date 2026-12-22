/* ==========================================================================
   Eclipse Oath: Focus Siege — LocalStorage Player State Store
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const {
    GAME_META,
    FOCUS_DURATIONS,
    SECTIONS,
    LEGACY_PACK_CATALOG,
    getRewardForFocus,
    createInitialPlayerState
  } = ns.config;

  const validSectionIds = new Set(SECTIONS.map((section) => section.id));
  const validDurations = new Set(FOCUS_DURATIONS);
  const validSessionStatuses = new Set(['running', 'paused', 'completed', 'failed', 'cancelled']);
  const listeners = new Set();
  let state = createInitialPlayerState();

  const TEAM_SIZE = 3;

  function generatePackId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') {
      return `pack_${root.crypto.randomUUID()}`;
    }
    return `pack_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function sanitizePackEntry(raw) {
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    const rawCards = Number(raw.cards);
    const cards = Number.isFinite(rawCards) && rawCards >= 1 ? Math.round(rawCards) : 10;
    const isDemo = Boolean(raw.isDemo);
    const guaranteeEpicPlus = !isDemo && Boolean(raw.guaranteeEpicPlus);
    const guaranteeRarePlus = !isDemo && (guaranteeEpicPlus || Boolean(raw.guaranteeRarePlus));
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : generatePackId(),
      cards,
      guaranteeRarePlus,
      guaranteeEpicPlus,
      isDemo
    };
  }

  function migratePackInventory(rawInv) {
    const packs = [];
    if (Array.isArray(rawInv)) {
      const seenIds = new Set();
      rawInv.forEach((raw) => {
        const pack = sanitizePackEntry(raw);
        if (!pack) return;
        if (seenIds.has(pack.id)) {
          pack.id = generatePackId();
        }
        seenIds.add(pack.id);
        packs.push(pack);
      });
      return packs;
    }
    if (rawInv && typeof rawInv === 'object') {
      Object.entries(rawInv).forEach(([key, value]) => {
        if (!Object.prototype.hasOwnProperty.call(LEGACY_PACK_CATALOG, key)) {
          return;
        }
        const legacy = LEGACY_PACK_CATALOG[key];
        const count = toNonNegativeInt(value, 0);
        for (let i = 0; i < count; i += 1) {
          packs.push({
            id: generatePackId(),
            cards: legacy.cards,
            guaranteeRarePlus: false,
            guaranteeEpicPlus: false,
            isDemo: legacy.isDemo
          });
        }
      });
    }
    return packs;
  }

  function toNonNegativeInt(value, fallback) {
    return Number.isInteger(value) && value >= 0 ? value : fallback;
  }

  function toNullableFiniteNum(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  function computeCardLevelFromCopies(copies) {
    const safeCopies = Math.max(1, toNonNegativeInt(copies, 1));
    // Every 2 duplicates raise level by 1 (max level 10)
    return Math.min(10, 1 + Math.floor((safeCopies - 1) / 2));
  }

  function sanitizeOwnedMap(rawMap) {
    const out = {};
    if (!rawMap || typeof rawMap !== 'object') {
      return out;
    }
    Object.entries(rawMap).forEach(([id, entry]) => {
      if (!entry || typeof entry !== 'object') return;
      const copies = toNonNegativeInt(entry.copies, 0);
      if (copies <= 0) return;
      const bonusLevels = toNonNegativeInt(entry.bonusLevels, 0);
      out[id] = {
        id,
        copies,
        bonusLevels,
        level: Math.min(10, computeCardLevelFromCopies(copies) + bonusLevels)
      };
    });
    return out;
  }

  function normalizeTeamSlots(rawSlots) {
    const slots = [null, null, null];
    if (!Array.isArray(rawSlots)) {
      return slots;
    }
    for (let i = 0; i < TEAM_SIZE; i += 1) {
      slots[i] = typeof rawSlots[i] === 'string' && rawSlots[i] ? rawSlots[i] : null;
    }
    return slots;
  }

  function sanitizeActiveSummon(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cards)) {
      return null;
    }
    return {
      id: typeof raw.id === 'string' ? raw.id : `sum_${Date.now()}`,
      packId: typeof raw.packId === 'string' ? raw.packId : 'pack10',
      packLabel: typeof raw.packLabel === 'string' ? raw.packLabel : '10-Card Pack',
      cardCount: toNonNegativeInt(raw.cardCount, raw.cards.length),
      createdAt: toNullableFiniteNum(raw.createdAt) || Date.now(),
      packTorn: Boolean(raw.packTorn),
      cards: raw.cards.map((card, index) => ({
        index: Number.isInteger(card.index) ? card.index : index,
        kind: card.kind === 'support' ? 'support' : 'hero',
        id: String(card.id || ''),
        name: String(card.name || 'Unknown'),
        rarity: String(card.rarity || 'Common'),
        faction: card.faction ? String(card.faction) : null,
        role: card.role ? String(card.role) : null,
        type: card.type ? String(card.type) : null,
        isNew: Boolean(card.isNew),
        copiesAfter: toNonNegativeInt(card.copiesAfter, 1),
        levelAfter: Math.min(10, Math.max(1, toNonNegativeInt(card.levelAfter, 1))),
        leveledUp: Boolean(card.leveledUp),
        revealed: Boolean(card.revealed)
      }))
    };
  }

  function getRankTitleForLevel(level) {
    if (level >= 10) return 'Sovereign of the Eclipse';
    if (level >= 6) return 'Vanguard Paladin';
    if (level >= 3) return 'Oathbearer Sentinel';
    return 'Initiate of the Oath';
  }

  function countTotalPacks(packInventory) {
    if (Array.isArray(packInventory)) {
      return packInventory.length;
    }
    if (packInventory && typeof packInventory === 'object') {
      return Object.keys(LEGACY_PACK_CATALOG).reduce(
        (total, key) => total + toNonNegativeInt(packInventory[key], 0),
        0
      );
    }
    return 0;
  }

  function sanitizeReward(rawReward) {
    if (!rawReward || typeof rawReward !== 'object') {
      return null;
    }
    if (Object.prototype.hasOwnProperty.call(LEGACY_PACK_CATALOG, rawReward.id)) {
      const legacy = LEGACY_PACK_CATALOG[rawReward.id];
      const isDemo = legacy.isDemo;
      const cards = legacy.cards;
      return {
        id: rawReward.id,
        cards,
        guaranteeRarePlus: false,
        guaranteeEpicPlus: false,
        isDemo,
        label: isDemo ? `${cards}-Card Demo Pack` : `${cards}-Card Pack`,
        shortLabel: isDemo ? `${cards}-Card Demo` : `${cards}-Card`,
        xp: toNonNegativeInt(rawReward.xp, 0)
      };
    }
    const rawCards = Number(rawReward.cards);
    if (!Number.isFinite(rawCards) || rawCards < 1) {
      return null;
    }
    const cards = Math.round(rawCards);
    const isDemo = Boolean(rawReward.isDemo);
    const guaranteeEpicPlus = !isDemo && Boolean(rawReward.guaranteeEpicPlus);
    const guaranteeRarePlus = !isDemo && (guaranteeEpicPlus || Boolean(rawReward.guaranteeRarePlus));
    return {
      id: typeof rawReward.id === 'string' && rawReward.id ? rawReward.id : `pack_${cards}`,
      cards,
      guaranteeRarePlus,
      guaranteeEpicPlus,
      isDemo,
      label:
        typeof rawReward.label === 'string' && rawReward.label
          ? rawReward.label
          : isDemo
            ? `${cards}-Card Demo Pack`
            : `${cards}-Card Pack`,
      shortLabel:
        typeof rawReward.shortLabel === 'string' && rawReward.shortLabel
          ? rawReward.shortLabel
          : isDemo
            ? `${cards}-Card Demo`
            : `${cards}-Card`,
      xp: toNonNegativeInt(rawReward.xp, 0)
    };
  }

  function sanitizeFocusSession(rawSession) {
    if (!rawSession || typeof rawSession !== 'object') {
      return null;
    }
    if (typeof rawSession.id !== 'string' || !rawSession.id) {
      return null;
    }
    const mode = rawSession.mode === 'demo' ? 'demo' : 'standard';
    const status = validSessionStatuses.has(rawSession.status) ? rawSession.status : 'failed';
    const durationMs = toNonNegativeInt(rawSession.durationMs, 0);
    if (durationMs <= 0) {
      return null;
    }

    const reward = sanitizeReward(rawSession.reward);
    if (!reward) {
      return null;
    }

    return {
      id: rawSession.id,
      mode,
      durationMinutes: toNonNegativeInt(rawSession.durationMinutes, 0),
      durationSeconds: toNonNegativeInt(rawSession.durationSeconds, Math.round(durationMs / 1000)),
      durationMs,
      startedAt: toNullableFiniteNum(rawSession.startedAt),
      endAt: toNullableFiniteNum(rawSession.endAt),
      pausedAt: toNullableFiniteNum(rawSession.pausedAt),
      remainingMs: toNonNegativeInt(rawSession.remainingMs, durationMs),
      lastActiveAt: toNullableFiniteNum(rawSession.lastActiveAt),
      completedAt: toNullableFiniteNum(rawSession.completedAt),
      status,
      reward,
      rewardClaimed: Boolean(rawSession.rewardClaimed),
      failReason: typeof rawSession.failReason === 'string' ? rawSession.failReason : null
    };
  }

  function sanitizeState(raw) {
    const defaults = createInitialPlayerState();
    if (!raw || typeof raw !== 'object') {
      return defaults;
    }

    const rawProgress = raw.focusProgress && typeof raw.focusProgress === 'object' ? raw.focusProgress : {};
    const rawPrefs = raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {};
    const rawInv = raw.packInventory && typeof raw.packInventory === 'object' ? raw.packInventory : {};

    const packInventory = migratePackInventory(rawInv);
    const inventorySum = countTotalPacks(packInventory);
    const level = Number.isInteger(raw.level) && raw.level >= 1 ? raw.level : defaults.level;
    const ownedHeroes = sanitizeOwnedMap(raw.ownedHeroes);
    const ownedSupports = sanitizeOwnedMap(raw.ownedSupports);
    const teamSlots = normalizeTeamSlots(raw.team);
    const supportSlots = normalizeTeamSlots(raw.supportTeam);

    return {
      version: 5,
      level,
      rankTitle: typeof raw.rankTitle === 'string' && raw.rankTitle.trim() ? raw.rankTitle : getRankTitleForLevel(level),
      gold: toNonNegativeInt(raw.gold, defaults.gold),
      packTokens: inventorySum,
      packInventory,
      luck: typeof raw.luck === 'number' && Number.isFinite(raw.luck) && raw.luck >= 1 ? raw.luck : defaults.luck,
      pityCounter: Math.min(100, toNonNegativeInt(raw.pityCounter, 0)),
      ownedHeroes,
      ownedSupports,
      collection: Object.keys(ownedHeroes),
      team: teamSlots,
      supportTeam: supportSlots,
      siegeProgress: {
        unlockedStage: Math.min(5, Math.max(1, toNonNegativeInt(raw.siegeProgress?.unlockedStage, 1))),
        claimedRewards: Array.isArray(raw.siegeProgress?.claimedRewards) ? raw.siegeProgress.claimedRewards.filter((id) => typeof id === 'string').slice(-100) : []
      },
      activeSummonSession: sanitizeActiveSummon(raw.activeSummonSession),
      completedFocusSessions: toNonNegativeInt(raw.completedFocusSessions, defaults.completedFocusSessions),
      claimedSessionIds: Array.isArray(raw.claimedSessionIds)
        ? raw.claimedSessionIds.filter((id) => typeof id === 'string').slice(-100)
        : [],
      activeFocusSession: sanitizeFocusSession(raw.activeFocusSession),
      focusProgress: {
        currentXp: toNonNegativeInt(rawProgress.currentXp, defaults.focusProgress.currentXp),
        xpToNextLevel:
          Number.isInteger(rawProgress.xpToNextLevel) && rawProgress.xpToNextLevel > 0
            ? rawProgress.xpToNextLevel
            : defaults.focusProgress.xpToNextLevel,
        totalMinutes: toNonNegativeInt(rawProgress.totalMinutes, defaults.focusProgress.totalMinutes),
        totalDemoSeconds: toNonNegativeInt(rawProgress.totalDemoSeconds, defaults.focusProgress.totalDemoSeconds)
      },
      preferences: {
        activeSection: validSectionIds.has(rawPrefs.activeSection)
          ? rawPrefs.activeSection
          : defaults.preferences.activeSection,
        particlesPaused: Boolean(rawPrefs.particlesPaused),
        selectedFocusMinutes: validDurations.has(rawPrefs.selectedFocusMinutes)
          ? rawPrefs.selectedFocusMinutes
          : defaults.preferences.selectedFocusMinutes,
        selectedFocusMode: rawPrefs.selectedFocusMode === 'demo' ? 'demo' : 'standard',
        soundMuted: Boolean(rawPrefs.soundMuted)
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
        const fresh = sanitizeState(createInitialPlayerState());
        saveToStorage(fresh);
        return fresh;
      }
      const parsed = JSON.parse(serialized);
      const clean = sanitizeState(parsed);
      saveToStorage(clean);
      return clean;
    } catch (_error) {
      const fallback = sanitizeState(createInitialPlayerState());
      saveToStorage(fallback);
      return fallback;
    }
  }

  function cloneSession(session) {
    if (!session) return null;
    return {
      ...session,
      reward: session.reward ? { ...session.reward } : null
    };
  }

  function cloneOwnedMap(map) {
    const out = {};
    if (!map || typeof map !== 'object') return out;
    Object.entries(map).forEach(([k, v]) => {
      out[k] = { ...v };
    });
    return out;
  }

  function cloneActiveSummon(summon) {
    if (!summon) return null;
    return {
      ...summon,
      cards: summon.cards.map((c) => ({ ...c }))
    };
  }

  function getState() {
    const safeOwnedHeroes = cloneOwnedMap(state.ownedHeroes);
    return {
      ...state,
      packInventory: state.packInventory.map((pack) => ({ ...pack })),
      ownedHeroes: safeOwnedHeroes,
      ownedSupports: cloneOwnedMap(state.ownedSupports),
      collection: Object.keys(safeOwnedHeroes),
      team: normalizeTeamSlots(state.team),
      supportTeam: normalizeTeamSlots(state.supportTeam),
      siegeProgress: { ...state.siegeProgress, claimedRewards: state.siegeProgress.claimedRewards.slice() },
      activeSummonSession: cloneActiveSummon(state.activeSummonSession),
      claimedSessionIds: state.claimedSessionIds.slice(),
      activeFocusSession: cloneSession(state.activeFocusSession),
      focusProgress: { ...state.focusProgress },
      preferences: { ...state.preferences }
    };
  }

  function notify() {
    const snapshot = getState();
    listeners.forEach((listener) => listener(snapshot));
  }

  function init() {
    state = loadFromStorage();
    return getState();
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

  function toggleSoundMuted() {
    const nextMuted = !state.preferences.soundMuted;
    state = sanitizeState({
      ...state,
      preferences: { ...state.preferences, soundMuted: nextMuted }
    });
    saveToStorage(state);
    return nextMuted;
  }

  function setFocusSelection({ mode, minutes }) {
    const patch = {};
    if (mode === 'standard' || mode === 'demo') {
      patch.selectedFocusMode = mode;
    }
    if (validDurations.has(minutes)) {
      patch.selectedFocusMinutes = minutes;
    }
    if (Object.keys(patch).length > 0) {
      updatePreferences(patch);
    }
  }

  function setActiveFocusSession(session, { silent = false } = {}) {
    state = sanitizeState({
      ...state,
      activeFocusSession: session
    });
    saveToStorage(state);
    if (!silent) {
      notify();
    }
    return cloneSession(state.activeFocusSession);
  }

  function claimFocusReward(session) {
    if (!session || !session.id || !session.reward) {
      return false;
    }
    // Strict anti-duplication guard: prevent claiming twice in memory or across reloads
    if (session.rewardClaimed || state.claimedSessionIds.includes(session.id)) {
      return false;
    }
    if (state.activeFocusSession && state.activeFocusSession.id === session.id && state.activeFocusSession.rewardClaimed) {
      return false;
    }

    const reward = getRewardForFocus(
      session.mode === 'demo' ? 'demo' : 'standard',
      session.durationMinutes
    );
    const pack = {
      id: generatePackId(),
      cards: reward.cards,
      guaranteeRarePlus: reward.guaranteeRarePlus,
      guaranteeEpicPlus: reward.guaranteeEpicPlus,
      isDemo: reward.isDemo
    };
    const nextInventory = [...state.packInventory, pack];

    // Advance Oath XP and handle level-up progression cleanly
    let nextLevel = state.level;
    let nextXp = state.focusProgress.currentXp + toNonNegativeInt(reward.xp, 0);
    let xpNeeded = state.focusProgress.xpToNextLevel;

    while (nextXp >= xpNeeded) {
      nextXp -= xpNeeded;
      nextLevel += 1;
      xpNeeded = Math.round(xpNeeded * 1.25);
    }

    const completedSession = {
      ...session,
      status: 'completed',
      remainingMs: 0,
      pausedAt: null,
      completedAt: session.completedAt || Date.now(),
      reward,
      rewardClaimed: true
    };

    state = sanitizeState({
      ...state,
      level: nextLevel,
      rankTitle: getRankTitleForLevel(nextLevel),
      packInventory: nextInventory,
      packTokens: countTotalPacks(nextInventory),
      completedFocusSessions: state.completedFocusSessions + 1,
      claimedSessionIds: [...state.claimedSessionIds, session.id].slice(-100),
      activeFocusSession: completedSession,
      focusProgress: {
        ...state.focusProgress,
        currentXp: nextXp,
        xpToNextLevel: xpNeeded,
        totalMinutes:
          session.mode === 'standard'
            ? state.focusProgress.totalMinutes + toNonNegativeInt(session.durationMinutes, 0)
            : state.focusProgress.totalMinutes,
        totalDemoSeconds:
          session.mode === 'demo'
            ? state.focusProgress.totalDemoSeconds + toNonNegativeInt(session.durationSeconds, 0)
            : state.focusProgress.totalDemoSeconds
      }
    });

    saveToStorage(state);
    notify();
    return true;
  }

  function commitSummonResult({ packId, cards, nextPityCounter, ownedHeroes, ownedSupports, activeSummonSession }) {
    const packIndex = state.packInventory.findIndex((pack) => pack.id === packId);
    if (packIndex < 0) {
      return false;
    }
    const nextInventory = state.packInventory.filter((_pack, index) => index !== packIndex);

    state = sanitizeState({
      ...state,
      packInventory: nextInventory,
      packTokens: countTotalPacks(nextInventory),
      pityCounter: Math.min(100, toNonNegativeInt(nextPityCounter, 0)),
      ownedHeroes,
      ownedSupports,
      activeSummonSession
    });

    saveToStorage(state);
    notify();
    return true;
  }

  function setActiveSummonSession(activeSummonSession, { silent = false } = {}) {
    state = sanitizeState({
      ...state,
      activeSummonSession
    });
    saveToStorage(state);
    if (!silent) {
      notify();
    }
  }

  function setTeamSlots(teamSlots, supportSlots) {
    state = sanitizeState({
      ...state,
      team: normalizeTeamSlots(teamSlots),
      supportTeam: normalizeTeamSlots(supportSlots)
    });
    saveToStorage(state);
    notify();
  }

  function awardSiegeVictory(stage, claimId, { silent = false } = {}) {
    const safeStage = Math.min(5, Math.max(1, Math.round(Number(stage) || 1)));
    const safeClaimId = String(claimId || 'stage-' + safeStage);
    if (state.siegeProgress.claimedRewards.includes(safeClaimId)) return false;
    state = sanitizeState({
      ...state,
      gold: state.gold + safeStage * 100,
      luck: state.luck + 1,
      siegeProgress: {
        unlockedStage: Math.min(5, Math.max(state.siegeProgress.unlockedStage, safeStage + 1)),
        claimedRewards: [...state.siegeProgress.claimedRewards, safeClaimId]
      }
    });
    saveToStorage(state);
    if (!silent) notify();
    return true;
  }

  function upgradeHeroWithGold(heroId) {
    const existing = state.ownedHeroes[heroId];
    if (!existing) return { ok: false, message: 'You do not own this hero.' };
    if (existing.level >= 10) return { ok: false, message: 'Hero is already at max level (10).' };
    const cost = 100 * existing.level;
    if (state.gold < cost) return { ok: false, message: `Need ${cost} Gold to upgrade.` };

    const nextBonus = toNonNegativeInt(existing.bonusLevels, 0) + 1;
    const nextLevel = Math.min(10, computeCardLevelFromCopies(existing.copies) + nextBonus);
    const nextOwnedHeroes = {
      ...state.ownedHeroes,
      [heroId]: { ...existing, bonusLevels: nextBonus, level: nextLevel }
    };

    state = sanitizeState({
      ...state,
      gold: state.gold - cost,
      ownedHeroes: nextOwnedHeroes
    });
    saveToStorage(state);
    notify();
    return { ok: true, level: state.ownedHeroes[heroId].level, gold: state.gold };
  }

  function buySupportWithGold(supportId) {
    const support = ns.supportDb && ns.supportDb.getSupportById(supportId);
    if (!support) return { ok: false, message: 'Support card not found.' };
    const price = support.rarity === 'Rare' ? 400 : 150;
    if (state.gold < price) return { ok: false, message: `Need ${price} Gold to buy ${support.name}.` };

    const existing = state.ownedSupports[supportId];
    const nextCopies = existing ? existing.copies + 1 : 1;
    const nextBonus = existing ? toNonNegativeInt(existing.bonusLevels, 0) : 0;
    const nextLevel = Math.min(10, computeCardLevelFromCopies(nextCopies) + nextBonus);
    const nextOwnedSupports = {
      ...state.ownedSupports,
      [supportId]: { id: supportId, copies: nextCopies, bonusLevels: nextBonus, level: nextLevel }
    };

    state = sanitizeState({
      ...state,
      gold: state.gold - price,
      ownedSupports: nextOwnedSupports
    });
    saveToStorage(state);
    notify();
    return { ok: true, support, gold: state.gold };
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function resetState() {
    state = sanitizeState(createInitialPlayerState());
    saveToStorage(state);
    notify();
    return getState();
  }

  ns.store = {
    TEAM_SIZE,
    init,
    getState,
    computeCardLevelFromCopies,
    setActiveSection,
    toggleParticlesPaused,
    toggleSoundMuted,
    setFocusSelection,
    setActiveFocusSession,
    claimFocusReward,
    commitSummonResult,
    setActiveSummonSession,
    setTeamSlots,
    awardSiegeVictory,
    upgradeHeroWithGold,
    buySupportWithGold,
    subscribe,
    resetState
  };
})(window);
