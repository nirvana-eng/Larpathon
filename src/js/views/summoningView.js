/* ==========================================================================
   Eclipse Oath: Focus Siege — Summoning View (Foundation Empty State)
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const {
    el,
    formatLuck,
    createSectionBanner,
    createStatCrest,
    createEmptySanctum,
    createOathButton
  } = ns.ui;

  function renderSummoningView(state, { sectionMeta, onNavigate }) {
    const banner = createSectionBanner({
      eyebrow: sectionMeta.eyebrow,
      title: sectionMeta.label,
      subtitle: sectionMeta.subtitle,
      actionNode: createOathButton({
        label: 'Visit Collection',
        variant: 'secondary',
        navSection: 'collection',
        onClick: () => onNavigate('collection')
      })
    });

    const telemetry = el(
      'section',
      { className: 'chamber-telemetry', attrs: { 'aria-label': 'Summoning Altar Telemetry' } },
      createStatCrest({
        label: 'Pack Tokens',
        value: state.packTokens,
        hint: 'Available for summoning',
        icon: 'token',
        tone: 'gold',
        mono: true
      }),
      createStatCrest({
        label: 'Current Luck',
        value: formatLuck(state.luck),
        hint: 'Starting summon odds',
        icon: 'luck',
        tone: 'emerald',
        mono: true
      }),
      createStatCrest({
        label: 'Heroes Owned',
        value: state.collection.length,
        hint: 'Current vault count',
        icon: 'collection',
        mono: true
      })
    );

    const emptyAltar = createEmptySanctum({
      icon: 'summoning',
      statusLabel: `${state.packTokens} Pack Tokens Available`,
      statusTone: 'gold',
      title: 'The Astral Altar Awaits Your First Pack',
      body: 'You currently hold 0 Pack Tokens. Card pack opening and hero summoning rituals are reserved for a later phase and are intentionally inactive in this foundation build.',
      actions: [
        createOathButton({
          label: 'Go to Focus Reward',
          variant: 'primary',
          icon: 'focus',
          navSection: 'focus-reward',
          onClick: () => onNavigate('focus-reward')
        }),
        createOathButton({
          label: 'Return to Kingdom',
          variant: 'secondary',
          navSection: 'kingdom',
          onClick: () => onNavigate('kingdom')
        })
      ]
    });

    return el('div', { className: 'view-enter' }, banner, telemetry, emptyAltar);
  }

  ns.views = ns.views || {};
  ns.views.summoning = renderSummoningView;
})(window);

