/* ==========================================================================
   Eclipse Oath: Focus Siege — Kingdom Dashboard View
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { GAME_META, STORY_LORE } = ns.config;
  const { createIconElement } = ns.icons;
  const {
    el,
    formatLuck,
    getFocusProgressPercent,
    createBezelCard,
    createStatCrest,
    createOathButton,
    createPortalCard
  } = ns.ui;

  function renderKingdomView(state, { onNavigate }) {
    const focusPercent = getFocusProgressPercent(state.focusProgress);

    // 1. Hero Sanctuary Showcase
    const identityCol = el(
      'div',
      { className: 'kingdom-hero__identity' },
      el(
        'div',
        null,
        el(
          'div',
          { className: 'kingdom-logo-lockup' },
          createIconElement('eclipseCrest', 'kingdom-logo-lockup__crest'),
          el(
            'div',
            null,
            el('div', { className: 'kingdom-logo-lockup__kicker', text: 'Eclipse Citadel · Sanctum Overview' }),
            el('h1', {
              className: 'kingdom-hero__title',
              attrs: { id: 'main-heading', tabindex: '-1' },
              text: GAME_META.title
            })
          )
        ),
        el('p', {
          className: 'kingdom-hero__tagline',
          attrs: { style: 'margin-block-start: 1rem;' },
          text: `"${GAME_META.tagline}"`
        }),
        el('p', {
          className: 'kingdom-hero__summary',
          attrs: { style: 'margin-block-start: 0.75rem;' },
          text: 'Stand watch over the Obsidian Citadel. Forge real focus sessions into summoning light, assemble your Vanguard, and hold the line against procrastination.'
        })
      ),
      el(
        'div',
        { className: 'kingdom-hero__cta-row' },
        createOathButton({
          label: 'Start Focus',
          variant: 'primary',
          icon: 'focus',
          navSection: 'focus-reward',
          onClick: () => onNavigate('focus-reward')
        }),
        el(
          'span',
          { className: 'kingdom-hero__rank-pill' },
          el('span', { className: 'mono-num', text: `Lv. ${state.level}` }),
          el('span', { text: '·' }),
          el('span', { text: state.rankTitle })
        )
      )
    );

    const heroArt = el('img', {
      className: 'kingdom-hero__art',
      attrs: {
        src: './assets/sanctum-hero.jpg',
        alt: 'Obsidian dark-fantasy citadel beneath a blazing crimson and gold solar eclipse with glowing emerald runes.',
        width: 1408,
        height: 768,
        fetchpriority: 'high'
      }
    });

    const artCol = el(
      'figure',
      { className: 'kingdom-hero__art-frame' },
      heroArt,
      el('div', { className: 'kingdom-hero__art-scrim', attrs: { 'aria-hidden': 'true' } }),
      el(
        'figcaption',
        { className: 'kingdom-hero__art-caption' },
        el('span', { text: 'Citadel of Resolve' }),
        el('span', { className: 'status-pill status-pill--gold', text: 'Eclipse Cycle I' })
      )
    );

    const heroCard = createBezelCard({
      tone: 'crimson',
      children: [el('div', { className: 'kingdom-hero' }, identityCol, artCol)]
    });

    // 2. Five Player Telemetry Crests
    const statsGrid = el(
      'section',
      { attrs: { 'aria-label': 'Player Progression Telemetry' }, className: 'kingdom-stats-grid' },
      createStatCrest({
        label: 'Player Level',
        value: `Level ${state.level}`,
        hint: state.rankTitle,
        icon: 'level',
        tone: 'crimson',
        mono: true
      }),
      createStatCrest({
        label: 'Pack Tokens',
        value: state.packTokens,
        hint: 'Offered at Summoning Altar',
        icon: 'token',
        tone: 'gold',
        mono: true
      }),
      createStatCrest({
        label: 'Gold',
        value: state.gold,
        hint: 'Sanctum Treasury',
        icon: 'gold',
        tone: 'gold',
        mono: true
      }),
      createStatCrest({
        label: 'Current Luck',
        value: formatLuck(state.luck),
        hint: 'Starting Fate Multiplier',
        icon: 'luck',
        tone: 'emerald',
        mono: true
      }),
      createStatCrest({
        label: 'Hero Collection',
        value: state.collection.length,
        hint: state.collection.length === 0 ? 'No heroes summoned yet' : 'Sworn to the Oath',
        icon: 'collection',
        mono: true
      })
    );

    // 3. Focus Progress Meter Card
    const progressBar = el(
      'div',
      {
        className: 'progress-track',
        attrs: {
          role: 'progressbar',
          'aria-label': 'Focus Oath Experience Progress',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': focusPercent,
          style: `--progress: ${focusPercent}%;`
        }
      },
      el('div', { className: 'progress-track__fill' })
    );

    const focusProgressCard = createBezelCard({
      tone: 'emerald',
      children: [
        el(
          'div',
          { className: 'focus-progress-card' },
          el(
            'div',
            null,
            el(
              'div',
              { className: 'focus-progress-card__meta' },
              el('h2', { className: 'focus-progress-card__title', text: 'Focus Progress' }),
              el('span', {
                className: 'focus-progress-card__numbers mono-num',
                text: `${state.completedFocusSessions} Sessions · ${state.focusProgress.currentXp} / ${state.focusProgress.xpToNextLevel} Oath XP (${focusPercent}%)`
              })
            ),
            progressBar,
            el('p', {
              className: 'focus-progress-card__sub',
              text: `${state.focusProgress.totalMinutes} total focus minutes recorded. Complete focus rituals to advance your Oath level.`
            })
          ),
          createOathButton({
            label: 'Focus Reward',
            variant: 'secondary',
            navSection: 'focus-reward',
            onClick: () => onNavigate('focus-reward')
          })
        )
      ]
    });

    // 4. Lower Split: Story Chronicle + Realm Navigation Portals
    const storyCard = createBezelCard({
      children: [
        el(
          'article',
          null,
          el(
            'div',
            { className: 'story-chronicle__header' },
            el('h2', { className: 'story-chronicle__title', text: STORY_LORE.heading }),
            el('span', { className: 'status-pill status-pill--gold', text: STORY_LORE.badge })
          ),
          el(
            'div',
            { className: 'story-chronicle__prose' },
            STORY_LORE.paragraphs.map((paragraph) => el('p', { text: paragraph }))
          ),
          el(
            'div',
            { className: 'story-chronicle__pillars' },
            STORY_LORE.pillars.map((pillar) =>
              el(
                'div',
                null,
                el('div', { className: 'lore-pillar__label', text: pillar.label }),
                el('p', { className: 'lore-pillar__text', text: pillar.text })
              )
            )
          )
        )
      ]
    });

    const portalsSection = el(
      'section',
      { attrs: { 'aria-label': 'Realms of the Oath' } },
      el(
        'div',
        { className: 'portals-header' },
        el('h2', { className: 'portals-header__title', text: 'Enter the Realms' }),
        el('span', { className: 'status-pill status-pill--emerald', text: '4 Chambers' })
      ),
      el(
        'div',
        { className: 'portals-grid' },
        createPortalCard({
          sectionId: 'focus-reward',
          icon: 'focus',
          title: 'Focus Reward',
          description: 'Enter the Chamber of Discipline to review focus milestones and ritual rewards.',
          badge: `${state.completedFocusSessions} Sessions`,
          ctaLabel: 'Open Chamber',
          onNavigate
        }),
        createPortalCard({
          sectionId: 'summoning',
          icon: 'summoning',
          title: 'Summoning',
          description: 'Visit the Astral Altar where earned Pack Tokens call forth sworn heroes.',
          badge: `${state.packTokens} Tokens`,
          ctaLabel: 'Visit Altar',
          onNavigate
        }),
        createPortalCard({
          sectionId: 'collection',
          icon: 'collection',
          title: 'Collection',
          description: 'Inspect your hero roster, support cards, and four-slot Vanguard formation.',
          badge: `${state.collection.length} Heroes · ${state.team.length}/${GAME_META.maxVanguardSize} Team`,
          ctaLabel: 'View Vault',
          onNavigate
        }),
        createPortalCard({
          sectionId: 'siege',
          icon: 'siege',
          title: 'Siege',
          description: 'Survey the story bastions occupied by manifestations of procrastination.',
          badge: state.team.length === 0 ? 'Vanguard Empty' : `${state.team.length} Ready`,
          ctaLabel: 'Survey Front',
          onNavigate
        })
      )
    );

    const lowerGrid = el('div', { className: 'kingdom-lower-grid' }, storyCard, portalsSection);

    return el('div', { className: 'kingdom-layout view-enter' }, heroCard, statsGrid, focusProgressCard, lowerGrid);
  }

  ns.views = ns.views || {};
  ns.views.kingdom = renderKingdomView;
})(window);

