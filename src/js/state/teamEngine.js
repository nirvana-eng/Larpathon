/* ==========================================================================
   Eclipse Oath: Focus Siege — Team Builder Rules & Stat Scaling Engine
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { getHeroById } = ns.heroDb;
  const { getSupportById, isMatchingClass, getEffectiveBonusPercent } = ns.supportDb;

  const TEAM_SIZE = 3;
  const FACTION_BONUS_THRESHOLD = 2;
  const FACTION_BONUS_PERCENT = 10;

  function getMaxBonusMultiplier() {
    return (ns.siegeBalance && ns.siegeBalance.MAX_TOTAL_BONUS_MULTIPLIER) || 1.6;
  }

  function getLevelMultiplier(level) {
    return 1 + Math.max(0, (Number(level) || 1) - 1) * 0.1;
  }

  function computeHeroScaledStats(hero, ownedEntry) {
    const level = ownedEntry ? ownedEntry.level : 1;
    const mult = getLevelMultiplier(level);
    return {
      level,
      maxHp: Math.round(hero.stats.maxHp * mult),
      attack: Math.round(hero.stats.attack * mult),
      defense: Math.round(hero.stats.defense * mult),
      speed: Math.round(hero.stats.speed * mult)
    };
  }

  function computePowerScore(stats) {
    return Math.round(stats.maxHp * 0.4 + stats.attack * 3 + stats.defense * 2 + stats.speed * 1.5);
  }

  function getActiveFactionBonuses(teamSlots) {
    const counts = {};
    teamSlots.forEach((heroId) => {
      if (!heroId) return;
      const hero = getHeroById(heroId);
      if (hero) {
        counts[hero.faction] = (counts[hero.faction] || 0) + 1;
      }
    });
    return Object.entries(counts)
      .filter(([, count]) => count >= FACTION_BONUS_THRESHOLD)
      .map(([faction, count]) => ({ faction, count, bonusPercent: FACTION_BONUS_PERCENT }));
  }

  function computeTeamSummary(state) {
    const teamSlots = state.team || [null, null, null];
    const supportSlots = state.supportTeam || [null, null, null];
    const activeFactions = getActiveFactionBonuses(teamSlots);
    const factionBonusSet = new Set(activeFactions.map((f) => f.faction));

    let totalPower = 0;
    const slotDetails = [];

    for (let i = 0; i < TEAM_SIZE; i += 1) {
      const heroId = teamSlots[i] || null;
      const supportId = supportSlots[i] || null;
      const hero = heroId ? getHeroById(heroId) : null;
      const support = supportId ? getSupportById(supportId) : null;

      if (!hero) {
        slotDetails.push({
          index: i,
          hero: null,
          heroOwned: null,
          support,
          supportOwned: support ? state.ownedSupports[supportId] || { id: supportId, copies: 1, level: 1 } : null,
          effectiveStats: null,
          classMatched: false,
          effectiveSupportPercent: 0,
          factionBoosted: false,
          slotPower: 0
        });
        continue;
      }

      const heroOwned = state.ownedHeroes[heroId] || { id: heroId, copies: 1, level: 1 };
      const stats = computeHeroScaledStats(hero, heroOwned);

      let classMatched = false;
      let effectiveSupportPercent = 0;
      const supportOwned = support
        ? state.ownedSupports[supportId] || { id: supportId, copies: 1, level: 1 }
        : null;

      if (support) {
        classMatched = isMatchingClass(support, hero);
        effectiveSupportPercent = getEffectiveBonusPercent(support, hero, supportOwned.level);
        const statKey = support.statBonus.stat;
        if (statKey in stats) {
          stats[statKey] = Math.round(stats[statKey] * (1 + effectiveSupportPercent / 100));
        }
      }

      const factionBoosted = factionBonusSet.has(hero.faction);
      if (factionBoosted) {
        const fMult = 1 + FACTION_BONUS_PERCENT / 100;
        stats.maxHp = Math.round(stats.maxHp * fMult);
        stats.attack = Math.round(stats.attack * fMult);
        stats.defense = Math.round(stats.defense * fMult);
        stats.speed = Math.round(stats.speed * fMult);
      }

      // Cap total support + level + faction bonus at +60% per hero
      const capMult = getMaxBonusMultiplier();
      stats.maxHp = Math.min(stats.maxHp, Math.round(hero.stats.maxHp * capMult));
      stats.attack = Math.min(stats.attack, Math.round(hero.stats.attack * capMult));
      stats.defense = Math.min(stats.defense, Math.round(hero.stats.defense * capMult));
      stats.speed = Math.min(stats.speed, Math.round(hero.stats.speed * capMult));

      const slotPower = computePowerScore(stats);
      totalPower += slotPower;

      slotDetails.push({
        index: i,
        hero,
        heroOwned,
        support,
        supportOwned,
        effectiveStats: stats,
        classMatched,
        effectiveSupportPercent,
        factionBoosted,
        slotPower
      });
    }

    return {
      totalPower,
      activeFactions,
      assignedHeroesCount: teamSlots.filter(Boolean).length,
      assignedSupportsCount: supportSlots.filter(Boolean).length,
      slots: slotDetails
    };
  }

  function assignHeroToSlot(slotIndex, heroId) {
    const { store } = ns;
    if (slotIndex < 0 || slotIndex >= TEAM_SIZE) {
      return { ok: false, message: 'Invalid team slot.' };
    }
    const state = store.getState();
    const hero = getHeroById(heroId);
    if (!hero || !state.ownedHeroes[heroId]) {
      return { ok: false, message: 'You do not own this hero yet.' };
    }

    const nextTeam = state.team.slice();
    const nextSupport = state.supportTeam.slice();

    // Rule 1: No duplicate heroes on the team
    const duplicateIndex = nextTeam.findIndex((id, idx) => idx !== slotIndex && id === heroId);
    if (duplicateIndex !== -1) {
      return { ok: false, message: `${hero.name} is already deployed in Attack Slot ${duplicateIndex + 1}. Duplicate heroes are not allowed.` };
    }

    // Rule 2: Only one Legendary hero allowed on the team
    if (hero.rarity === 'Legendary') {
      const otherLegendaryIndex = nextTeam.findIndex((id, idx) => {
        if (idx === slotIndex || !id) return false;
        const otherHero = getHeroById(id);
        return otherHero && otherHero.rarity === 'Legendary';
      });
      if (otherLegendaryIndex !== -1) {
        const existingLeg = getHeroById(nextTeam[otherLegendaryIndex]);
        return {
          ok: false,
          message: `Only one Legendary hero is allowed on a team. Remove ${existingLeg.name} (Slot ${otherLegendaryIndex + 1}) first.`
        };
      }
    }

    nextTeam[slotIndex] = heroId;
    store.setTeamSlots(nextTeam, nextSupport);
    return { ok: true };
  }

  function removeHeroFromSlot(slotIndex) {
    const { store } = ns;
    const state = store.getState();
    const nextTeam = state.team.slice();
    const nextSupport = state.supportTeam.slice();
    nextTeam[slotIndex] = null;
    store.setTeamSlots(nextTeam, nextSupport);
  }

  function assignSupportToSlot(slotIndex, supportId) {
    const { store } = ns;
    if (slotIndex < 0 || slotIndex >= TEAM_SIZE) {
      return { ok: false, message: 'Invalid support slot.' };
    }
    const state = store.getState();
    const support = getSupportById(supportId);
    if (!support || !state.ownedSupports[supportId]) {
      return { ok: false, message: 'You do not own this support card yet.' };
    }

    const nextTeam = state.team.slice();
    const nextSupport = state.supportTeam.slice();

    // Prevent equipping the same support card in multiple slots unless enough copies exist
    const copiesOwned = state.ownedSupports[supportId].copies;
    const usedElsewhere = nextSupport.filter((id, idx) => idx !== slotIndex && id === supportId).length;
    if (usedElsewhere >= copiesOwned) {
      return {
        ok: false,
        message: `You only own ${copiesOwned} ${copiesOwned === 1 ? 'copy' : 'copies'} of ${support.name}.`
      };
    }

    nextSupport[slotIndex] = supportId;
    store.setTeamSlots(nextTeam, nextSupport);
    return { ok: true };
  }

  function removeSupportFromSlot(slotIndex) {
    const { store } = ns;
    const state = store.getState();
    const nextTeam = state.team.slice();
    const nextSupport = state.supportTeam.slice();
    nextSupport[slotIndex] = null;
    store.setTeamSlots(nextTeam, nextSupport);
  }

  ns.teamEngine = {
    TEAM_SIZE,
    FACTION_BONUS_THRESHOLD,
    FACTION_BONUS_PERCENT,
    getLevelMultiplier,
    computeHeroScaledStats,
    computePowerScore,
    getActiveFactionBonuses,
    computeTeamSummary,
    assignHeroToSlot,
    removeHeroFromSlot,
    assignSupportToSlot,
    removeSupportFromSlot
  };
})(window);

