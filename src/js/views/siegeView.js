/* ==========================================================================
   Eclipse Oath: Focus Siege — Siege Stages & War Map View (Foundation State)
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { GAME_META, SIEGE_HORIZON } = ns.config;
  const {
    el,
    createSectionBanner,
    createStatCrest,
    createEmptySanctum,
    createOathButton
  } = ns.ui;

  function renderSiegeView(state, { sectionMeta, onNavigate }) {
    const banner = createSectionBanner({
      eyebrow: sectionMeta.eyebrow,
      title: sectionMeta.label,
      subtitle: sectionMeta.subtitle,
      actionNode: createOathButton({
        label: 'Prepare Collection',
        variant: 'secondary',
        navSection: 'collection',
        onClick: () => onNavigate('collection')
      })
    });

    const telemetry = el(
      'section',
      { className: 'chamber-telemetry', attrs: { 'aria-label': 'Siege Readiness Telemetry' } },
      createStatCrest({
        label: 'Vanguard Ready',
        value: `${state.team.filter(Boolean).length} / 3`,
        hint: state.team.filter(Boolean).length === 0 ? 'No heroes assigned' : 'Ready for deployment',
        icon: 'siege',
        tone: 'crimson',
        mono: true
      }),
      createStatCrest({
        label: 'Collection Size',
        value: state.collection.length,
        hint: 'Available roster',
        icon: 'collection',
        mono: true
      }),
      createStatCrest({
        label: 'Focus Sessions',
        value: state.completedFocusSessions,
        hint: 'Completed rituals',
        icon: 'focus',
        tone: 'emerald',
        mono: true
      })
    );

    const emptySiege = createEmptySanctum({
      icon: 'siege',
      statusLabel: 'Vanguard Empty · Combat Locked',
      statusTone: 'crimson',
      title: 'The Siege Gates Remain Sealed',
      body: 'Your Vanguard team is empty and story combat encounters are not yet implemented. Assemble sworn heroes through Summoning before challenging the forces of procrastination.',
      actions: [
        createOathButton({
          label: 'Inspect Collection',
          variant: 'primary',
          icon: 'collection',
          navSection: 'collection',
          onClick: () => onNavigate('collection')
        }),
        createOathButton({
          label: 'Return to Kingdom',
          variant: 'secondary',
          navSection: 'kingdom',
          onClick: () => onNavigate('kingdom')
        })
      ]
    });

    const horizonSection = el(
      'section',
      { attrs: { 'aria-label': 'Siege Threat Horizon' } },
      el('div', { className: 'siege-horizon-grid' }, [
        ...SIEGE_HORIZON.map((threat) =>
          el(
            'article',
            { className: 'threat-card' },
            el('div', { className: 'threat-card__chapter', text: threat.chapter }),
            el('h3', { className: 'threat-card__name', text: threat.name }),
            el('p', { className: 'threat-card__desc', text: threat.description })
          )
        )
      ])
    );

    return el('div', { className: 'view-enter' }, banner, telemetry, emptySiege, horizonSection);
  }

  ns.views = ns.views || {};
  ns.views.siege = renderSiegeView;
})(window);

