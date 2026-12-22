/* ==========================================================================
   Eclipse Oath: Focus Siege — Summoning Engine (Luck, Pity & Duplicates)
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { getPackLabel } = ns.config;
  const { getHeroesByRarity } = ns.heroDb;
  const { getSupportsByRarity } = ns.supportDb;

  const PITY_THRESHOLD = 100;
  const SUPPORT_CARD_CHANCE = 0.15;
  const RARITY_RANK = Object.freeze({ Common: 0, Rare: 1, Epic: 2, Legendary: 3 });

  const BASE_ODDS = Object.freeze({
    Common: 0.74,
    Rare: 0.20,
    Epic: 0.05,
    Legendary: 0.01
  });

  function getAdjustedOdds(luckValue) {
    const bonusLuckPoints = Math.max(0, (Number(luckValue) || 1) - 1);
    const relativeMult = 1 + bonusLuckPoints * 0.08;

    const rare = Math.min(0.35, BASE_ODDS.Rare * relativeMult);
    const epic = Math.min(0.15, BASE_ODDS.Epic * relativeMult);
    const legendary = Math.min(0.08, BASE_ODDS.Legendary * relativeMult);
    const common = Math.max(0.42, 1 - rare - epic - legendary);

    return { Common: common, Rare: rare, Epic: epic, Legendary: legendary };
  }

  function rollRarity(odds, rng) {
    const r = rng();
    if (r < odds.Legendary) return 'Legendary';
    if (r < odds.Legendary + odds.Epic) return 'Epic';
    if (r < odds.Legendary + odds.Epic + odds.Rare) return 'Rare';
    return 'Common';
  }

  function pickRandom(list, rng) {
    return list[Math.floor(rng() * list.length)];
  }

  function applyCardToMap(ownedMap, cardId, computeLevel) {
    const existing = ownedMap[cardId];
    if (!existing) {
      ownedMap[cardId] = { id: cardId, copies: 1, level: 1 };
      return { isNew: true, copiesAfter: 1, levelAfter: 1, leveledUp: false };
    }
    const nextCopies = existing.copies + 1;
    const nextLevel = computeLevel(nextCopies);
    const leveledUp = nextLevel > existing.level;
    ownedMap[cardId] = { id: cardId, copies: nextCopies, level: nextLevel };
    return { isNew: false, copiesAfter: nextCopies, levelAfter: nextLevel, leveledUp };
  }

  function openPack(packId, { rng = Math.random } = {}) {
    const { store } = ns;
    const state = store.getState();

    // Prevent opening a second pack while an unrevealed session is still active
    if (state.activeSummonSession) {
      return { ok: false, reason: 'Reveal or close your current pack first.' };
    }

    const packIndex = Array.isArray(state.packInventory)
      ? state.packInventory.findIndex((pack) => pack && pack.id === packId)
      : -1;
    if (packIndex < 0) {
      return { ok: false, reason: 'No packs of that type available.' };
    }

    const packMeta = state.packInventory[packIndex];
    const cardCount = Math.max(1, Math.round(Number(packMeta.cards)) || 10);
    const floorRarity = packMeta.guaranteeEpicPlus
      ? 'Epic'
      : packMeta.guaranteeRarePlus
        ? 'Rare'
        : null;

    const odds = getAdjustedOdds(state.luck);
    const ownedHeroes = { ...state.ownedHeroes };
    const ownedSupports = { ...state.ownedSupports };
    let pityCounter = state.pityCounter || 0;
    const rolledCards = [];

    for (let i = 0; i < cardCount; i += 1) {
      let isPityTriggered = false;
      let rarity;

      if (pityCounter >= PITY_THRESHOLD) {
        rarity = 'Legendary';
        isPityTriggered = true;
      } else {
        rarity = rollRarity(odds, rng);
      }

      const isGuaranteeCard = floorRarity !== null && i === cardCount - 1;
      if (isGuaranteeCard && RARITY_RANK[rarity] < RARITY_RANK[floorRarity]) {
        rarity = floorRarity;
      }

      // Guaranteed cards are always heroes so the milestone rarity floor is honoured.
      // Guaranteed pity Legendary is always a Legendary Hero; otherwise ~15% Support card chance
      const isSupport =
        !isPityTriggered && !isGuaranteeCard && rarity !== 'Legendary' && rng() < SUPPORT_CARD_CHANCE;

      if (isSupport) {
        const supRarity = rarity === 'Common' ? 'Common' : 'Rare';
        const supPool = getSupportsByRarity(supRarity);
        const chosen = pickRandom(supPool, rng);
        const grant = applyCardToMap(ownedSupports, chosen.id, store.computeCardLevelFromCopies);
        pityCounter += 1;

        rolledCards.push({
          index: i,
          kind: 'support',
          id: chosen.id,
          name: chosen.name,
          rarity: chosen.rarity,
          faction: null,
          role: null,
          type: chosen.type,
          isNew: grant.isNew,
          copiesAfter: grant.copiesAfter,
          levelAfter: grant.levelAfter,
          leveledUp: grant.leveledUp,
          revealed: false
        });
      } else {
        const heroPool = getHeroesByRarity(rarity);
        const chosen = pickRandom(heroPool, rng);
        const grant = applyCardToMap(ownedHeroes, chosen.id, store.computeCardLevelFromCopies);

        if (rarity === 'Legendary') {
          pityCounter = 0;
        } else {
          pityCounter += 1;
        }

        rolledCards.push({
          index: i,
          kind: 'hero',
          id: chosen.id,
          name: chosen.name,
          rarity: chosen.rarity,
          faction: chosen.faction,
          role: chosen.role,
          type: null,
          isNew: grant.isNew,
          copiesAfter: grant.copiesAfter,
          levelAfter: grant.levelAfter,
          leveledUp: grant.leveledUp,
          revealed: false
        });
      }
    }

    const sessionId =
      root.crypto && typeof root.crypto.randomUUID === 'function'
        ? `sum_${root.crypto.randomUUID()}`
        : `sum_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const activeSummonSession = {
      id: sessionId,
      packId: packMeta.id,
      packLabel: getPackLabel(packMeta),
      cardCount,
      createdAt: Date.now(),
      packTorn: false,
      cards: rolledCards
    };

    const committed = store.commitSummonResult({
      packId: packMeta.id,
      cards: rolledCards,
      nextPityCounter: pityCounter,
      ownedHeroes,
      ownedSupports,
      activeSummonSession
    });

    if (!committed) {
      return { ok: false, reason: 'Failed to consume pack.' };
    }

    return { ok: true, session: activeSummonSession };
  }

  function markPackTorn() {
    const { store } = ns;
    const session = store.getState().activeSummonSession;
    if (!session || session.packTorn) return session;
    const updated = { ...session, packTorn: true };
    store.setActiveSummonSession(updated, { silent: true });
    return updated;
  }

  function revealCard(index) {
    const { store } = ns;
    const session = store.getState().activeSummonSession;
    if (!session || !session.cards[index] || session.cards[index].revealed) {
      return null;
    }
    const nextCards = session.cards.map((card, i) =>
      i === index ? { ...card, revealed: true } : card
    );
    const updated = { ...session, cards: nextCards };
    store.setActiveSummonSession(updated, { silent: true });
    return nextCards[index];
  }

  function revealAllCards() {
    const { store } = ns;
    const session = store.getState().activeSummonSession;
    if (!session) return null;
    const unrevealed = session.cards.filter((c) => !c.revealed);
    const hasLegendary = unrevealed.some((c) => c.rarity === 'Legendary');
    const hasEpic = unrevealed.some((c) => c.rarity === 'Epic');
    const nextCards = session.cards.map((card) => ({ ...card, revealed: true }));
    store.setActiveSummonSession({ ...session, packTorn: true, cards: nextCards });
    return { highestRarity: hasLegendary ? 'Legendary' : hasEpic ? 'Epic' : 'Common' };
  }

  function finishSummonSession() {
    const { store } = ns;
    store.setActiveSummonSession(null);
  }

  ns.summonEngine = {
    PITY_THRESHOLD,
    SUPPORT_CARD_CHANCE,
    BASE_ODDS,
    getAdjustedOdds,
    openPack,
    markPackTorn,
    revealCard,
    revealAllCards,
    finishSummonSession
  };
})(window);

