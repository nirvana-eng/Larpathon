/* ==========================================================================
   Eclipse Oath: Focus Siege — Collection & Vanguard View (Empty States)
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { GAME_META } = ns.config;
  const { createIconElement } = ns.icons;
  const {
    el,
    createBezelCard,
    createSectionBanner,
    createStatCrest,
    createEmptySanctum,
    createOathButton
  } = ns.ui;

  function renderCollectionView(state, { sectionMeta, onNavigate }) {
    const banner = createSectionBanner({
      eyebrow: sectionMeta.eyebrow,
      title: sectionMeta.label,
      subtitle: sectionMeta.subtitle,
      actionNode: createOathButton({
        label: 'Visit Summoning',
        variant: 'secondary',
        navSection: 'summoning',
        onClick: () => onNavigate('summoning')
      })
    });

    const telemetry = el(
      'section',
      { className: 'chamber-telemetry', attrs: { 'aria-label': 'Collection Telemetry' } },
      createStatCrest({
        label: 'Collection Count',
        value: state.collection.length,
        hint: 'Heroes & support cards',
        icon: 'collection',
        tone: 'gold',
        mono: true
      }),
      createStatCrest({
        label: 'Active Vanguard',
        value: `${state.team.length} / ${GAME_META.maxVanguardSize}`,
        hint: state.team.length === 0 ? 'Team is empty' : 'Deployed for Siege',
        icon: 'siege',
        tone: 'crimson',
        mono: true
      }),
      createStatCrest({
        label: 'Pack Tokens',
        value: state.packTokens,
        hint: 'Available to summon',
        icon: 'token',
        mono: true
      })
    );

    // Active Vanguard Team Pedestals (4 Empty Slots)
    const slots = [];
    for (let i = 0; i < GAME_META.maxVanguardSize; i += 1) {
      slots.push(
        el(
          'div',
          { className: 'vanguard-slot' },
          createIconElement('shieldEmpty', 'vanguard-slot__ring'),
          el('div', { className: 'vanguard-slot__title', text: `Vanguard Slot ${i + 1}` }),
          el('div', { className: 'vanguard-slot__sub', text: 'Empty — Unassigned' })
        )
      );
    }

    const vanguardSection = createBezelCard({
      children: [
        el(
          'section',
          { attrs: { 'aria-label': 'Active Vanguard Formation' } },
          el(
            'div',
            { className: 'story-chronicle__header' },
            el('h2', { className: 'story-chronicle__title', text: 'Active Vanguard Team' }),
            el('span', { className: 'status-pill status-pill--crimson', text: '0 / 4 Assigned' })
          ),
          el('p', {
            className: 'portal-card__desc',
            text: 'Your active team is currently empty. Once heroes are summoned in future updates, up to four sworn champions can be stationed here.'
          }),
          el('div', { className: 'vanguard-slots-grid' }, slots)
        )
      ]
    });

    // Empty Card Vault State
    const emptyArchive = createEmptySanctum({
      icon: 'collection',
      statusLabel: 'Collection Empty',
      statusTone: 'gold',
      title: 'No Heroes or Support Cards Summoned Yet',
      body: 'Your Oathbound Vault holds 0 cards. Card roster inspection, support cards, and team assignment will unlock alongside the Summoning system.',
      actions: [
        createOathButton({
          label: 'Visit Summoning Altar',
          variant: 'primary',
          icon: 'summoning',
          navSection: 'summoning',
          onClick: () => onNavigate('summoning')
        }),
        createOathButton({
          label: 'Return to Kingdom',
          variant: 'secondary',
          navSection: 'kingdom',
          onClick: () => onNavigate('kingdom')
        })
      ]
    });

    return el(
      'div',
      { className: 'view-enter' },
      banner,
      telemetry,
      el('div', { className: 'collection-split' }, vanguardSection, emptyArchive)
    );
  }

  ns.views = ns.views || {};
  ns.views.collection = renderCollectionView;
})(window);

