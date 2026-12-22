/* ==========================================================================
   Eclipse Oath: Focus Siege — 20 Hero Card Database & Enemy Counter System
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};

  const COUNTER_MULTIPLIER = 2;

  const FACTIONS = Object.freeze([
    'Humans',
    'Elementals',
    'Demons',
    'Angels',
    'Urban Legends'
  ]);

  const RARITIES = Object.freeze([
    'Common',
    'Rare',
    'Epic',
    'Legendary'
  ]);

  const ENEMIES = Object.freeze([
    'Reel Wraith',
    'Notification Imp',
    '5 More Minutes Goblin',
    'Hostel Noise Banshee',
    'Noctharos'
  ]);

  const HERO_DATA = [
    // ========================================================================
    // HUMANS (4 Heroes: 3 Common, 1 Rare)
    // ========================================================================
    {
      id: 'hero_human_brute',
      image: 'assets/Brute.png',
      artSource: 'existing',
      name: 'Human Brute',
      faction: 'Humans',
      rarity: 'Common',
      role: 'Brute',
      description: 'A broad-shouldered bastion guard who shatters excuses with relentless iron blows.',
      stats: { maxHp: 132, attack: 21, defense: 15, speed: 9 },
      activeAbility: {
        id: 'act_iron_rampart_bash',
        name: 'Iron Rampart Bash',
        description: 'Deals heavy melee damage with a reinforced tower shield.',
        type: 'damage',
        damageValue: 44,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_unyielding_stance',
        name: 'Unyielding Stance',
        description: 'Reduces incoming physical damage taken by 10% while above half HP.',
        effectType: 'damage_reduction',
        value: 10
      },
      counterEnemy: '5 More Minutes Goblin',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_human_archer',
      image: 'assets/Archer.png',
      artSource: 'existing',
      name: 'Human Archer',
      faction: 'Humans',
      rarity: 'Common',
      role: 'Archer',
      description: 'A sharp-eyed sentinel whose arrows cut straight through drifting distraction.',
      stats: { maxHp: 104, attack: 24, defense: 9, speed: 15 },
      activeAbility: {
        id: 'act_piercing_volley',
        name: 'Piercing Volley',
        description: 'Fires a focused arrow aimed directly at an enemy weak point.',
        type: 'damage',
        damageValue: 48,
        healingValue: 0,
        cooldown: 2
      },
      passiveAbility: {
        id: 'pas_steady_breath',
        name: 'Steady Breath',
        description: 'Increases Attack by 12% on the opening turn of battle.',
        effectType: 'opening_attack_bonus',
        value: 12
      },
      counterEnemy: 'Notification Imp',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_human_mage',
      image: 'assets/generated/hero_human_mage.svg',
      artSource: 'generated',
      name: 'Human Mage',
      faction: 'Humans',
      rarity: 'Common',
      role: 'Mage',
      description: 'A disciplined scholar who turns quiet study hours into searing arcane bolts.',
      stats: { maxHp: 100, attack: 23, defense: 8, speed: 13 },
      activeAbility: {
        id: 'act_focus_bolt',
        name: 'Sigil Bolt',
        description: 'Launches a condensed rune bolt that deals crisp arcane damage.',
        type: 'damage',
        damageValue: 46,
        healingValue: 0,
        cooldown: 2
      },
      passiveAbility: {
        id: 'pas_mindful_reserve',
        name: 'Mindful Reserve',
        description: 'Restores 8 HP at the start of every turn spent channeling focus.',
        effectType: 'regen_hp',
        value: 8
      },
      counterEnemy: 'Reel Wraith',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_sable_mercer',
      image: 'assets/generated/hero_sable_mercer.svg',
      artSource: 'generated',
      name: 'Sable Mercer',
      faction: 'Humans',
      rarity: 'Rare',
      role: 'Assassin',
      description: 'A night-cloaked infiltrator who silences chaos before it can spread across the hall.',
      stats: { maxHp: 146, attack: 37, defense: 16, speed: 21 },
      activeAbility: {
        id: 'act_silent_severance',
        name: 'Silent Severance',
        description: 'Strikes from the shadows with precision for high burst damage.',
        type: 'damage',
        damageValue: 82,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_quiet_predator',
        name: 'Quiet Predator',
        description: 'Gains +18% bonus damage against enemies with lower Speed.',
        effectType: 'speed_advantage_damage',
        value: 18
      },
      counterEnemy: 'Hostel Noise Banshee',
      counterMultiplier: COUNTER_MULTIPLIER
    },

    // ========================================================================
    // ELEMENTALS (4 Heroes: 2 Common, 1 Rare, 1 Epic)
    // ========================================================================
    {
      id: 'hero_fire_elemental',
      image: 'assets/generated/hero_fire_elemental.svg',
      artSource: 'generated',
      name: 'Fire Elemental',
      faction: 'Elementals',
      rarity: 'Common',
      role: 'Mage',
      description: 'A living ember forged from urgent momentum that incinerates sluggish doubt.',
      stats: { maxHp: 108, attack: 25, defense: 10, speed: 14 },
      activeAbility: {
        id: 'act_ember_surge',
        name: 'Ember Surge',
        description: 'Unleashes a scorching wave of flame for strong single-target damage.',
        type: 'damage',
        damageValue: 50,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_kindled_core',
        name: 'Kindled Core',
        description: 'Burns attackers for 10% of their own Attack when struck.',
        effectType: 'reflect_burn',
        value: 10
      },
      counterEnemy: '5 More Minutes Goblin',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_stone_elemental',
      image: 'assets/generated/hero_stone_elemental.svg',
      artSource: 'generated',
      name: 'Stone Elemental',
      faction: 'Elementals',
      rarity: 'Common',
      role: 'Brute',
      description: 'An unmovable monolith that dampens howling distractions into harmless dust.',
      stats: { maxHp: 135, attack: 17, defense: 16, speed: 8 },
      activeAbility: {
        id: 'act_granite_pulse',
        name: 'Granite Pulse',
        description: 'Slams the ground to deal solid damage while fortifying resolve.',
        type: 'damage',
        damageValue: 38,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_basalt_shell',
        name: 'Basalt Shell',
        description: 'Grants +14% Defense while HP stays above 40%.',
        effectType: 'defense_bonus',
        value: 14
      },
      counterEnemy: 'Hostel Noise Banshee',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_zephyra_gale',
      image: 'assets/generated/hero_zephyra_gale.svg',
      artSource: 'generated',
      name: 'Zephyra Gale',
      faction: 'Elementals',
      rarity: 'Rare',
      role: 'Strategist',
      description: 'A tempest sovereign who sweeps away endless feeds with surgical wind currents.',
      stats: { maxHp: 158, attack: 32, defense: 19, speed: 20 },
      activeAbility: {
        id: 'act_cyclone_vector',
        name: 'Cyclone Vector',
        description: 'Calls a cutting gale that deals brisk wind damage and disrupts enemy rhythm.',
        type: 'damage',
        damageValue: 74,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_tailwind_tempo',
        name: 'Tailwind Tempo',
        description: 'Raises allied Speed by 12% during combat.',
        effectType: 'ally_speed_aura',
        value: 12
      },
      counterEnemy: 'Reel Wraith',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_glacian_sovereign',
      image: 'assets/generated/hero_glacian_sovereign.svg',
      artSource: 'generated',
      name: 'Glacian Sovereign',
      faction: 'Elementals',
      rarity: 'Epic',
      role: 'Mage',
      description: 'An ancient frost monarch whose absolute stillness halts even Noctharos in its tracks.',
      stats: { maxHp: 224, attack: 51, defense: 30, speed: 18 },
      activeAbility: {
        id: 'act_permafrost_lance',
        name: 'Permafrost Lance',
        description: 'Impales the target with a glacier spear for devastating elemental damage.',
        type: 'damage',
        damageValue: 118,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_crystalline_calm',
        name: 'Crystalline Calm',
        description: 'Reduces the damage of incoming enemy active abilities by 18%.',
        effectType: 'ability_resistance',
        value: 18
      },
      counterEnemy: 'Noctharos',
      counterMultiplier: COUNTER_MULTIPLIER
    },

    // ========================================================================
    // DEMONS (4 Heroes: 1 Common, 2 Rare, 1 Epic)
    // ========================================================================
    {
      id: 'hero_cinder_fiend',
      image: 'assets/generated/hero_cinder_fiend.svg',
      artSource: 'generated',
      name: 'Cinder Fiend',
      faction: 'Demons',
      rarity: 'Common',
      role: 'Assassin',
      description: 'A mischievous oathbound imp that devours stray pings before they echo twice.',
      stats: { maxHp: 112, attack: 22, defense: 11, speed: 16 },
      activeAbility: {
        id: 'act_spite_spark',
        name: 'Spite Spark',
        description: 'Scorches the target with a crackling claw swipe.',
        type: 'damage',
        damageValue: 45,
        healingValue: 0,
        cooldown: 2
      },
      passiveAbility: {
        id: 'pas_ember_instinct',
        name: 'Ember Instinct',
        description: 'Gains +10% critical strike chance when below 60% HP.',
        effectType: 'low_hp_crit',
        value: 10
      },
      counterEnemy: 'Notification Imp',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_malakor_voss',
      image: 'assets/generated/hero_malakor_voss.svg',
      artSource: 'generated',
      name: 'Malakor Voss',
      faction: 'Demons',
      rarity: 'Rare',
      role: 'Brute',
      description: 'A scarred pit warlord who turned his rage against every siren of procrastination.',
      stats: { maxHp: 184, attack: 35, defense: 24, speed: 13 },
      activeAbility: {
        id: 'act_hellfire_cleave',
        name: 'Hellfire Cleave',
        description: 'Delivers a brutal greatsword arc wreathed in crimson ash.',
        type: 'damage',
        damageValue: 79,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_crimson_momentum',
        name: 'Crimson Momentum',
        description: 'Each attack increases Malakor Voss Attack by 6% (up to 3 stacks).',
        effectType: 'stacking_attack',
        value: 6
      },
      counterEnemy: '5 More Minutes Goblin',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_vexis_night',
      image: 'assets/generated/hero_vexis_night.svg',
      artSource: 'generated',
      name: 'Vexis Night',
      faction: 'Demons',
      rarity: 'Rare',
      role: 'Assassin',
      description: 'A phantom duelist who severs hypnotic loops inside the midnight abyss.',
      stats: { maxHp: 142, attack: 38, defense: 15, speed: 22 },
      activeAbility: {
        id: 'act_eclipse_rend',
        name: 'Eclipse Rend',
        description: 'Lunges with twin obsidian blades for piercing single-target damage.',
        type: 'damage',
        damageValue: 86,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_shadow_siphon',
        name: 'Shadow Siphon',
        description: 'Heals for 15% of damage dealt by basic and active strikes.',
        effectType: 'lifesteal',
        value: 15
      },
      counterEnemy: 'Reel Wraith',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_nyxara_chainbinder',
      image: 'assets/generated/hero_nyxara_chainbinder.svg',
      artSource: 'generated',
      name: 'Nyxara, Chainbinder',
      faction: 'Demons',
      rarity: 'Epic',
      role: 'Mage',
      description: 'A sovereign binder of dark iron whose sigils lock away relentless night-borne dread.',
      stats: { maxHp: 210, attack: 55, defense: 26, speed: 21 },
      activeAbility: {
        id: 'act_shackles_of_obsidian',
        name: 'Shackles of Obsidian',
        description: 'Binds the enemy in abyssal chains, dealing crushing dark damage.',
        type: 'damage',
        damageValue: 126,
        healingValue: 0,
        cooldown: 4
      },
      passiveAbility: {
        id: 'pas_dread_harvest',
        name: 'Dread Harvest',
        description: 'Lowers enemy Defense by 16% after Nyxara lands an active ability.',
        effectType: 'enemy_defense_shred',
        value: 16
      },
      counterEnemy: 'Noctharos',
      counterMultiplier: COUNTER_MULTIPLIER
    },

    // ========================================================================
    // ANGELS (4 Heroes: 1 Common, 1 Rare, 1 Epic, 1 Legendary)
    // ========================================================================
    {
      id: 'hero_choir_sentinel',
      image: 'assets/generated/hero_choir_sentinel.svg',
      artSource: 'generated',
      name: 'Choir Sentinel',
      faction: 'Angels',
      rarity: 'Common',
      role: 'Healer',
      description: 'A winged guardian whose calm hymn quiets frantic echoes across crowded halls.',
      stats: { maxHp: 120, attack: 16, defense: 13, speed: 12 },
      activeAbility: {
        id: 'act_serene_hymn',
        name: 'Serene Hymn',
        description: 'Channels radiant light to restore HP to the weakest ally.',
        type: 'heal',
        damageValue: 0,
        healingValue: 48,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_hushed_feathers',
        name: 'Hushed Feathers',
        description: 'Grants +8% healing power to all restorative effects.',
        effectType: 'healing_bonus',
        value: 8
      },
      counterEnemy: 'Hostel Noise Banshee',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_aurelia_dawn',
      image: 'assets/generated/hero_aurelia_dawn.svg',
      artSource: 'generated',
      name: 'Aurelia Dawn',
      faction: 'Angels',
      rarity: 'Rare',
      role: 'Healer',
      description: 'A dawn-crowned seraph who purifies fatigue and restores unbroken clarity.',
      stats: { maxHp: 168, attack: 28, defense: 21, speed: 17 },
      activeAbility: {
        id: 'act_sunlit_mending',
        name: 'Sunlit Mending',
        description: 'Bathes the Vanguard in golden warmth, restoring significant HP.',
        type: 'heal',
        damageValue: 0,
        healingValue: 96,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_mercy_aura',
        name: 'Mercy Aura',
        description: 'Heals the lowest-HP ally for 14 HP whenever a turn begins.',
        effectType: 'ally_regen_hp',
        value: 14
      },
      counterEnemy: 'Notification Imp',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_caelum_solar_warden',
      image: 'assets/generated/hero_caelum_solar_warden.svg',
      artSource: 'generated',
      name: 'Caelum, Solar Warden',
      faction: 'Angels',
      rarity: 'Epic',
      role: 'Brute',
      description: 'An armored archon bearing a blazing halberd that burns away sleep-born excuses.',
      stats: { maxHp: 248, attack: 45, defense: 36, speed: 17 },
      activeAbility: {
        id: 'act_dawnbreaker_judgment',
        name: 'Dawnbreaker Judgment',
        description: 'Calls down a pillar of solar fire for monumental radiant damage.',
        type: 'damage',
        damageValue: 112,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_aegis_of_vows',
        name: 'Aegis of Vows',
        description: 'Reduces all incoming damage to Caelum by 16% and boosts team Defense by 10%.',
        effectType: 'team_defense_ward',
        value: 16
      },
      counterEnemy: '5 More Minutes Goblin',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_god_of_heroes',
      image: 'assets/generated/hero_god_of_heroes.svg',
      artSource: 'generated',
      name: 'God of Heroes',
      faction: 'Angels',
      rarity: 'Legendary',
      role: 'Sovereign',
      description: 'The transcendent apex of all sworn champions, wielding absolute judgment against Noctharos and despair.',
      stats: { maxHp: 386, attack: 88, defense: 50, speed: 26 },
      activeAbility: {
        id: 'act_sovereign_eclipse_edict',
        name: 'Sovereign Eclipse Edict',
        description: 'Descends in radiant gold to obliterate the target with supreme divine damage while restoring Vanguard vigor.',
        type: 'damage',
        damageValue: 235,
        healingValue: 95,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_immortal_anthem',
        name: 'Immortal Anthem',
        description: 'Empowerment aura granting the entire team +25% Attack and +20% Defense in battle.',
        effectType: 'team_sovereign_aura',
        value: 25
      },
      counterEnemy: 'Noctharos',
      counterMultiplier: COUNTER_MULTIPLIER
    },

    // ========================================================================
    // URBAN LEGENDS (4 Heroes: 1 Common, 1 Rare, 1 Epic, 1 Legendary)
    // ========================================================================
    {
      id: 'hero_tunnel_echo',
      image: 'assets/generated/hero_tunnel_echo.svg',
      artSource: 'generated',
      name: 'Tunnel Echo',
      faction: 'Urban Legends',
      rarity: 'Common',
      role: 'Strategist',
      description: 'A flickering silhouette from forgotten late-night corridors that unravels endless loops.',
      stats: { maxHp: 116, attack: 20, defense: 12, speed: 15 },
      activeAbility: {
        id: 'act_static_snare',
        name: 'Static Snare',
        description: 'Disrupts the target with a sharp burst of spectral static.',
        type: 'damage',
        damageValue: 42,
        healingValue: 0,
        cooldown: 2
      },
      passiveAbility: {
        id: 'pas_afterimage_drift',
        name: 'Afterimage Drift',
        description: 'Grants a 10% chance to halve incoming single-target damage.',
        effectType: 'glancing_blow',
        value: 10
      },
      counterEnemy: 'Reel Wraith',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_mira_glass',
      image: 'assets/generated/hero_mira_glass.svg',
      artSource: 'generated',
      name: 'Mira Glass',
      faction: 'Urban Legends',
      rarity: 'Rare',
      role: 'Assassin',
      description: 'The reflection stepped free of cracked screens, shattering buzzing alerts into silver shards.',
      stats: { maxHp: 150, attack: 36, defense: 17, speed: 19 },
      activeAbility: {
        id: 'act_shattered_mirror',
        name: 'Shattered Mirror',
        description: 'Slices through illusion with razor-bright glass fragments.',
        type: 'damage',
        damageValue: 81,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_refraction_veil',
        name: 'Refraction Veil',
        description: 'Reflects 16% of received direct damage back onto the attacker.',
        effectType: 'thorns_reflect',
        value: 16
      },
      counterEnemy: 'Notification Imp',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_vesper_hollow',
      image: 'assets/generated/hero_vesper_hollow.svg',
      artSource: 'generated',
      name: 'Vesper Hollow',
      faction: 'Urban Legends',
      rarity: 'Epic',
      role: 'Strategist',
      description: 'Keeper of the Midnight Bell whose resonant toll swallows chaotic hostel noise whole.',
      stats: { maxHp: 198, attack: 48, defense: 25, speed: 24 },
      activeAbility: {
        id: 'act_midnight_toll',
        name: 'Midnight Toll',
        description: 'Strikes with a deafening chime that overwhelms distracted foes.',
        type: 'damage',
        damageValue: 116,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_dead_hour_cadence',
        name: 'Dead-Hour Cadence',
        description: 'Reduces Vesper Hollow active ability cooldowns by 1 every 4 turns and grants +15% Speed.',
        effectType: 'tempo_cooldown',
        value: 15
      },
      counterEnemy: 'Hostel Noise Banshee',
      counterMultiplier: COUNTER_MULTIPLIER
    },
    {
      id: 'hero_anomaly',
      image: 'assets/Anomaly.png',
      artSource: 'existing',
      name: 'Anomaly',
      faction: 'Urban Legends',
      rarity: 'Legendary',
      role: 'Reality Breaker',
      description: 'An impossible glitch outside the Eclipse itself—bending time, stats, and fate into a weapon against Noctharos.',
      stats: { maxHp: 354, attack: 92, defense: 44, speed: 30 },
      activeAbility: {
        id: 'act_chronicle_overwrite',
        name: 'Chronicle Overwrite',
        description: 'Tears apart enemy logic to deal catastrophic true damage that ignores 40% Defense.',
        type: 'damage',
        damageValue: 260,
        healingValue: 0,
        cooldown: 3
      },
      passiveAbility: {
        id: 'pas_fractured_causality',
        name: 'Fractured Causality',
        description: 'Grants +30% bonus Attack and lets Anomaly act first every battle while cutting enemy Speed by 20%.',
        effectType: 'reality_dominance',
        value: 30
      },
      counterEnemy: 'Noctharos',
      counterMultiplier: COUNTER_MULTIPLIER
    }
  ];

  // Freeze nested objects cleanly for immutability across future systems
  const HEROES = Object.freeze(
    HERO_DATA.map((hero) =>
      Object.freeze({
        ...hero,
        stats: Object.freeze({ ...hero.stats }),
        activeAbility: Object.freeze({ ...hero.activeAbility }),
        passiveAbility: Object.freeze({ ...hero.passiveAbility })
      })
    )
  );

  const heroMap = new Map(HEROES.map((hero) => [hero.id, hero]));

  function getHeroById(id) {
    return heroMap.get(id) || null;
  }

  function getHeroesByFaction(faction) {
    return HEROES.filter((hero) => hero.faction === faction);
  }

  function getHeroesByRarity(rarity) {
    return HEROES.filter((hero) => hero.rarity === rarity);
  }

  function getHeroesByCounter(enemyName) {
    return HEROES.filter((hero) => hero.counterEnemy === enemyName);
  }

  function resolveHero(heroOrId) {
    if (!heroOrId) return null;
    if (typeof heroOrId === 'string') return getHeroById(heroOrId);
    return heroOrId;
  }

  function isCounterMatch(heroOrId, enemyName) {
    const hero = resolveHero(heroOrId);
    if (!hero || typeof enemyName !== 'string') return false;
    return hero.counterEnemy === enemyName;
  }

  function calculateDamageAgainstEnemy(heroOrId, enemyName, rawDamage) {
    const base = Number(rawDamage);
    if (!Number.isFinite(base) || base < 0) {
      return 0;
    }
    return isCounterMatch(heroOrId, enemyName) ? base * COUNTER_MULTIPLIER : base;
  }

  function validateHeroDatabase() {
    const errors = [];
    const ids = new Set();
    const names = new Set();
    const activeIds = new Set();
    const activeNames = new Set();
    const passiveIds = new Set();
    const passiveNames = new Set();
    const statSigs = new Set();

    const rarityCounts = { Common: 0, Rare: 0, Epic: 0, Legendary: 0 };
    const factionCounts = Object.fromEntries(FACTIONS.map((f) => [f, 0]));
    const enemyCounts = Object.fromEntries(ENEMIES.map((e) => [e, 0]));

    if (HEROES.length !== 20) {
      errors.push(`Expected 20 heroes, found ${HEROES.length}`);
    }

    HEROES.forEach((hero, index) => {
      const label = hero.name || `Hero[${index}]`;
      if (!hero.id || ids.has(hero.id)) errors.push(`Duplicate/missing ID: ${hero.id}`);
      ids.add(hero.id);

      if (!hero.name || names.has(hero.name)) errors.push(`Duplicate/missing name: ${hero.name}`);
      names.add(hero.name);

      if (!FACTIONS.includes(hero.faction)) errors.push(`Invalid faction for ${label}: ${hero.faction}`);
      else factionCounts[hero.faction] += 1;

      if (!RARITIES.includes(hero.rarity)) errors.push(`Invalid rarity for ${label}: ${hero.rarity}`);
      else rarityCounts[hero.rarity] += 1;

      if (!ENEMIES.includes(hero.counterEnemy)) {
        errors.push(`Invalid counterEnemy for ${label}: ${hero.counterEnemy}`);
      } else {
        enemyCounts[hero.counterEnemy] += 1;
      }

      if (hero.counterMultiplier !== COUNTER_MULTIPLIER) {
        errors.push(`Invalid counterMultiplier for ${label}: ${hero.counterMultiplier}`);
      }

      if (!hero.role || !hero.description) {
        errors.push(`Missing role/description for ${label}`);
      }

      const s = hero.stats;
      if (
        !s ||
        !Number.isInteger(s.maxHp) || s.maxHp <= 0 ||
        !Number.isInteger(s.attack) || s.attack <= 0 ||
        !Number.isInteger(s.defense) || s.defense <= 0 ||
        !Number.isInteger(s.speed) || s.speed <= 0
      ) {
        errors.push(`Invalid stats for ${label}`);
      } else {
        const sig = `${s.maxHp}|${s.attack}|${s.defense}|${s.speed}`;
        if (statSigs.has(sig)) errors.push(`Duplicate stat distribution for ${label}: ${sig}`);
        statSigs.add(sig);
      }

      const act = hero.activeAbility;
      if (!act || !act.id || !act.name || !Number.isInteger(act.cooldown) || act.cooldown < 1) {
        errors.push(`Invalid activeAbility for ${label}`);
      } else {
        if (activeIds.has(act.id)) errors.push(`Duplicate activeAbility ID: ${act.id}`);
        if (activeNames.has(act.name)) errors.push(`Duplicate activeAbility name: ${act.name}`);
        activeIds.add(act.id);
        activeNames.add(act.name);
        if ((act.damageValue || 0) <= 0 && (act.healingValue || 0) <= 0) {
          errors.push(`Active ability for ${label} has neither damageValue nor healingValue > 0`);
        }
      }

      const pas = hero.passiveAbility;
      if (!pas || !pas.id || !pas.name || !Number.isFinite(pas.value)) {
        errors.push(`Invalid passiveAbility for ${label}`);
      } else {
        if (passiveIds.has(pas.id)) errors.push(`Duplicate passiveAbility ID: ${pas.id}`);
        if (passiveNames.has(pas.name)) errors.push(`Duplicate passiveAbility name: ${pas.name}`);
        passiveIds.add(pas.id);
        passiveNames.add(pas.name);
      }
    });

    const expectedRarities = { Common: 8, Rare: 6, Epic: 4, Legendary: 2 };
    Object.entries(expectedRarities).forEach(([rarity, count]) => {
      if (rarityCounts[rarity] !== count) {
        errors.push(`Rarity ${rarity}: expected ${count}, got ${rarityCounts[rarity]}`);
      }
    });

    FACTIONS.forEach((faction) => {
      if (factionCounts[faction] !== 4) {
        errors.push(`Faction ${faction}: expected 4, got ${factionCounts[faction]}`);
      }
    });

    const legendaries = HEROES.filter((h) => h.rarity === 'Legendary').map((h) => h.name).sort();
    if (legendaries.join(',') !== 'Anomaly,God of Heroes') {
      errors.push(`Unexpected Legendaries: ${legendaries.join(', ')}`);
    }

    return {
      valid: errors.length === 0,
      errors,
      total: HEROES.length,
      rarityCounts,
      factionCounts,
      enemyCounts
    };
  }

  ns.heroDb = {
    COUNTER_MULTIPLIER,
    FACTIONS,
    RARITIES,
    ENEMIES,
    HEROES,
    getHeroById,
    getHeroesByFaction,
    getHeroesByRarity,
    getHeroesByCounter,
    isCounterMatch,
    calculateDamageAgainstEnemy,
    validateHeroDatabase
  };
})(window);

