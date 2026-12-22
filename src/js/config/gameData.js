/* ==========================================================================
   Eclipse Oath: Focus Siege — Core Game Configuration, Sections & Lore Data
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};

  const GAME_META = Object.freeze({
    title: 'Eclipse Oath: Focus Siege',
    shortTitle: 'Eclipse Oath',
    subtitle: 'Focus Siege',
    tagline: 'Your Focus Is Your Greatest Weapon.',
    storageKey: 'eclipse_oath_player_state_v1',
    maxVanguardSize: 4
  });

  const FOCUS_DURATIONS = Object.freeze([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
  const DEMO_DURATION_SECONDS = 10;

  // Legacy pack identifiers kept only so old LocalStorage saves can be migrated safely.
  const LEGACY_PACK_CATALOG = Object.freeze({
    pack10: { id: 'pack10', cards: 10, isDemo: false },
    pack20: { id: 'pack20', cards: 20, isDemo: false },
    pack40: { id: 'pack40', cards: 40, isDemo: false },
    demoPack10: { id: 'demoPack10', cards: 10, isDemo: true }
  });

  // Retained export for backward compatibility; new code builds rewards with getRewardForDuration.
  const PACK_CATALOG = LEGACY_PACK_CATALOG;

  function getRewardForDuration(minutes) {
    const mins = Math.max(5, Math.min(60, Number.isFinite(Number(minutes)) ? Number(minutes) : 5));
    const cards = Math.round(10 + 3 * ((mins - 5) / 5));
    const guaranteeRarePlus = mins >= 30;
    const guaranteeEpicPlus = mins >= 45;
    return {
      id: `pack_${cards}${guaranteeEpicPlus ? '_epic' : guaranteeRarePlus ? '_rare' : ''}`,
      cards,
      guaranteeRarePlus,
      guaranteeEpicPlus,
      isDemo: false,
      label: `${cards}-Card Pack`,
      shortLabel: `${cards}-Card`,
      xp: mins * 2
    };
  }

  function getRewardForFocus(mode, durationMinutes) {
    if (mode === 'demo') {
      return {
        id: 'demoPack10',
        cards: 10,
        guaranteeRarePlus: false,
        guaranteeEpicPlus: false,
        isDemo: true,
        label: '10-Card Demo Pack',
        shortLabel: '10-Card Demo',
        xp: 10
      };
    }
    return getRewardForDuration(durationMinutes);
  }

  function getPackLabel(pack) {
    const cards = Math.max(1, Math.round(Number(pack && pack.cards)) || 10);
    return pack && pack.isDemo ? `${cards}-Card Demo Pack` : `${cards}-Card Pack`;
  }

  function getGuaranteeLabel(pack) {
    if (!pack) return '';
    if (pack.guaranteeEpicPlus) return 'Epic or better guaranteed';
    if (pack.guaranteeRarePlus) return 'Rare or better guaranteed';
    return '';
  }

  const SECTIONS = Object.freeze([
    {
      id: 'kingdom',
      label: 'Kingdom',
      icon: 'kingdom',
      title: 'Kingdom | Eclipse Oath: Focus Siege',
      eyebrow: 'Sanctum Command',
      subtitle: 'Oversee your Oath progression, treasury, and paths across the realm.'
    },
    {
      id: 'focus-reward',
      label: 'Focus Reward',
      icon: 'focus',
      title: 'Focus Reward | Eclipse Oath: Focus Siege',
      eyebrow: 'Chamber of Discipline',
      subtitle: 'Channel uninterrupted real-world concentration into Card Packs and Oath XP.'
    },
    {
      id: 'summoning',
      label: 'Summoning',
      icon: 'summoning',
      title: 'Summoning | Eclipse Oath: Focus Siege',
      eyebrow: 'Astral Altar',
      subtitle: 'Offer earned Card Packs to call sworn heroes and arcane support cards.'
    },
    {
      id: 'collection',
      label: 'Collection',
      icon: 'collection',
      title: 'Collection | Eclipse Oath: Focus Siege',
      eyebrow: 'Oathbound Vault',
      subtitle: 'Inspect your summoned heroes, support cards, and active Vanguard roster.'
    },
    {
      id: 'siege',
      label: 'Siege',
      icon: 'siege',
      title: 'Siege | Eclipse Oath: Focus Siege',
      eyebrow: 'Frontline War Map',
      subtitle: 'Confront the manifestations of procrastination across escalating siege stages.'
    }
  ]);

  const STORY_LORE = Object.freeze({
    heading: 'The Chronicle of the Eclipse',
    badge: 'Prologue',
    paragraphs: [
      'When the Eternal Eclipse darkened the Citadel of Resolve, legions born of hesitation, hollow noise, and endless tomorrow laid siege to the outer gates.',
      'By swearing the Eclipse Oath, you bind real-world discipline to ancient summoning steel. Every completed focus ritual refines your concentration into Card Packs and Oath XP.',
      'Gather sworn heroes into your Vanguard, temper your collection, and reclaim each bastion from the creeping Fog of Sloth.'
    ],
    pillars: [
      {
        label: '1. Focus',
        text: 'Complete uninterrupted focus rituals to forge Card Packs.'
      },
      {
        label: '2. Summon',
        text: 'Open packs at the Altar to recruit heroes and support cards.'
      },
      {
        label: '3. Conquer',
        text: 'Assemble your Vanguard and break the Siege of Procrastination.'
      }
    ]
  });

  const SIEGE_HORIZON = Object.freeze([
    {
      chapter: 'Act I — Outer Ramparts',
      name: 'The Fog of Sloth',
      description: 'An encroaching mist that stalls momentum before the first step is taken.'
    },
    {
      chapter: 'Act II — Whispering Spire',
      name: 'Siren of Endless Scroll',
      description: 'A phantom chorus weaving fractured attention and fleeting distractions.'
    },
    {
      chapter: 'Act III — Eclipse Throne',
      name: 'Archon of Tomorrow',
      description: 'The sovereign warden of delay, guarding the shattered seal of Resolve.'
    }
  ]);

  function createInitialPlayerState() {
    return {
      version: 4,
      level: 1,
      rankTitle: 'Initiate of the Oath',
      gold: 0,
      packTokens: 0,
      packInventory: [],
      luck: 1.0,
      collection: [],
      team: [],
      completedFocusSessions: 0,
      claimedSessionIds: [],
      activeFocusSession: null,
      focusProgress: {
        currentXp: 0,
        xpToNextLevel: 100,
        totalMinutes: 0,
        totalDemoSeconds: 0
      },
      preferences: {
        activeSection: 'kingdom',
        particlesPaused: false,
        selectedFocusMinutes: 25,
        selectedFocusMode: 'standard'
      }
    };
  }

  ns.config = {
    GAME_META,
    FOCUS_DURATIONS,
    DEMO_DURATION_SECONDS,
    PACK_CATALOG,
    LEGACY_PACK_CATALOG,
    getRewardForDuration,
    getRewardForFocus,
    getPackLabel,
    getGuaranteeLabel,
    SECTIONS,
    STORY_LORE,
    SIEGE_HORIZON,
    createInitialPlayerState
  };
})(window);
