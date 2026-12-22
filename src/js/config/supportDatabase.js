/* ==========================================================================
   Eclipse Oath: Focus Siege — Support Cards Database (6 Cards)
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};

  const SUPPORT_TYPES = Object.freeze(['Staff', 'Sword', 'Grimoire']);

  const SUPPORT_DATA = [
    // 2 Staffs (Magical Boosts)
    {
      id: 'sup_ashen_conduit_staff',
      image: 'assets/generated/sup_ashen_conduit_staff.svg',
      artSource: 'generated',
      name: 'Ashen Conduit Staff',
      type: 'Staff',
      rarity: 'Common',
      matchingRoles: ['Mage', 'Healer'],
      statBonus: { stat: 'attack', percent: 12 },
      description: 'An ember-tipped staff that sharpens spellcraft. Grants +12% Attack (+24% for Mage or Healer).'
    },
    {
      id: 'sup_astral_prism_staff',
      image: 'assets/generated/sup_astral_prism_staff.svg',
      artSource: 'generated',
      name: 'Astral Prism Staff',
      type: 'Staff',
      rarity: 'Rare',
      matchingRoles: ['Mage', 'Healer'],
      statBonus: { stat: 'attack', percent: 18 },
      description: 'A starlit catalyst channeling lunar focus. Grants +18% Attack (+36% for Mage or Healer).'
    },

    // 2 Swords (Physical Boosts)
    {
      id: 'sup_vowkeeper_blade',
      image: 'assets/generated/sup_vowkeeper_blade.svg',
      artSource: 'generated',
      name: 'Vowkeeper Blade',
      type: 'Sword',
      rarity: 'Common',
      matchingRoles: ['Brute', 'Assassin', 'Archer'],
      statBonus: { stat: 'attack', percent: 15 },
      description: 'Tempered steel sworn to break delay. Grants +15% Attack (+30% for Brute, Assassin, or Archer).'
    },
    {
      id: 'sup_eclipse_fang_sword',
      image: 'assets/generated/sup_eclipse_fang_sword.svg',
      artSource: 'generated',
      name: 'Eclipse Fang Sword',
      type: 'Sword',
      rarity: 'Rare',
      matchingRoles: ['Brute', 'Sovereign', 'Assassin'],
      statBonus: { stat: 'defense', percent: 16 },
      description: 'An obsidian guard-blade forged in shadow. Grants +16% Defense (+32% for Brute, Sovereign, or Assassin).'
    },

    // 2 Grimoires (Ability Boosts)
    {
      id: 'sup_tome_of_quiet_hours',
      image: 'assets/generated/sup_tome_of_quiet_hours.svg',
      artSource: 'generated',
      name: 'Tome of Quiet Hours',
      type: 'Grimoire',
      rarity: 'Common',
      matchingRoles: ['Strategist', 'Mage', 'Reality Breaker'],
      statBonus: { stat: 'speed', percent: 14 },
      description: 'Margins filled with rapid battle ciphers. Grants +14% Speed (+28% for Strategist, Mage, or Reality Breaker).'
    },
    {
      id: 'sup_grimoire_of_sealed_oaths',
      image: 'assets/generated/sup_grimoire_of_sealed_oaths.svg',
      artSource: 'generated',
      name: 'Grimoire of Sealed Oaths',
      type: 'Grimoire',
      rarity: 'Rare',
      matchingRoles: ['Strategist', 'Healer', 'Reality Breaker'],
      statBonus: { stat: 'maxHp', percent: 18 },
      description: 'Ancient vows that fortify body and will. Grants +18% Max HP (+36% for Strategist, Healer, or Reality Breaker).'
    }
  ];

  const SUPPORT_CARDS = Object.freeze(
    SUPPORT_DATA.map((card) =>
      Object.freeze({
        ...card,
        matchingRoles: Object.freeze(card.matchingRoles.slice()),
        statBonus: Object.freeze({ ...card.statBonus })
      })
    )
  );

  const supportMap = new Map(SUPPORT_CARDS.map((card) => [card.id, card]));

  function getSupportById(id) {
    return supportMap.get(id) || null;
  }

  function getSupportsByRarity(rarity) {
    return SUPPORT_CARDS.filter((card) => card.rarity === rarity);
  }

  function isMatchingClass(supportCardOrId, hero) {
    const card = typeof supportCardOrId === 'string' ? getSupportById(supportCardOrId) : supportCardOrId;
    if (!card || !hero || !hero.role) return false;
    return card.matchingRoles.includes(hero.role);
  }

  function getEffectiveBonusPercent(supportCardOrId, hero, supportLevel = 1) {
    const card = typeof supportCardOrId === 'string' ? getSupportById(supportCardOrId) : supportCardOrId;
    if (!card) return 0;
    const levelMult = 1 + Math.max(0, supportLevel - 1) * 0.1;
    const basePct = card.statBonus.percent * levelMult;
    return isMatchingClass(card, hero) ? Math.round(basePct * 2) : Math.round(basePct);
  }

  function formatStatLabel(statKey) {
    const map = { maxHp: 'Max HP', attack: 'Attack', defense: 'Defense', speed: 'Speed' };
    return map[statKey] || statKey;
  }

  ns.supportDb = {
    SUPPORT_TYPES,
    SUPPORT_CARDS,
    getSupportById,
    getSupportsByRarity,
    isMatchingClass,
    getEffectiveBonusPercent,
    formatStatLabel
  };
})(window);

