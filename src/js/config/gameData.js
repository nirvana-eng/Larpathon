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
      subtitle: 'Channel real-world concentration into Pack Tokens, Gold, and Oath XP.'
    },
    {
      id: 'summoning',
      label: 'Summoning',
      icon: 'summoning',
      title: 'Summoning | Eclipse Oath: Focus Siege',
      eyebrow: 'Astral Altar',
      subtitle: 'Offer earned Pack Tokens to call sworn heroes and arcane support cards.'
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
      'By swearing the Eclipse Oath, you bind real-world discipline to ancient summoning steel. Every completed focus ritual refines your concentration into Pack Tokens, Gold, and Fate.',
      'Gather sworn heroes into your Vanguard, temper your collection, and reclaim each bastion from the creeping Fog of Sloth.'
    ],
    pillars: [
      {
        label: '1. Focus',
        text: 'Complete real focus rituals to forge Pack Tokens and Gold.'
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
      version: 1,
      level: 1,
      rankTitle: 'Initiate of the Oath',
      gold: 0,
      packTokens: 0,
      luck: 1.0,
      collection: [],
      team: [],
      completedFocusSessions: 0,
      focusProgress: {
        currentXp: 0,
        xpToNextLevel: 100,
        totalMinutes: 0
      },
      preferences: {
        activeSection: 'kingdom',
        particlesPaused: false
      }
    };
  }

  ns.config = {
    GAME_META,
    SECTIONS,
    STORY_LORE,
    SIEGE_HORIZON,
    createInitialPlayerState
  };
})(window);

