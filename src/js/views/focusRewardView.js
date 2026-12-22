/* ==========================================================================
   Eclipse Oath: Focus Siege — Focus Reward View (Foundation Empty State)
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const {
    el,
    getFocusProgressPercent,
    createSectionBanner,
    createStatCrest,
    createEmptySanctum,
    createOathButton
  } = ns.ui;

  function renderFocusRewardView(state, { sectionMeta, onNavigate }) {
    const focusPercent = getFocusProgressPercent(state.focusProgress);

    const banner = createSectionBanner({
      eyebrow: sectionMeta.eyebrow,
      title: sectionMeta.label,
      subtitle: sectionMeta.subtitle,
      actionNode: createOathButton({
        label: 'Return to Kingdom',
        variant: 'secondary',
        navSection: 'kingdom',
        onClick: () => onNavigate('kingdom')
      })
    });

    const telemetry = el(
      'section',
      { className: 'chamber-telemetry', attrs: { 'aria-label': 'Focus Chamber Telemetry' } },
      createStatCrest({
        label: 'Completed Sessions',
        value: state.completedFocusSessions,
        hint: 'Recorded focus rituals',
        icon: 'focus',
        tone: 'emerald',
        mono: true
      }),
      createStatCrest({
        label: 'Focus Progress',
        value: `${focusPercent}%`,
        hint: `${state.focusProgress.currentXp} / ${state.focusProgress.xpToNextLevel} Oath XP`,
        icon: 'level',
        mono: true
      }),
      createStatCrest({
        label: 'Pack Tokens',
        value: state.packTokens,
        hint: 'Earned from focus',
        icon: 'token',
        tone: 'gold',
        mono: true
      }),
      createStatCrest({
        label: 'Gold',
        value: state.gold,
        hint: 'Sanctum treasury',
        icon: 'gold',
        tone: 'gold',
        mono: true
      })
    );

    const emptyChamber = createEmptySanctum({
      icon: 'focus',
      statusLabel: 'No Focus Rituals Completed',
      statusTone: 'emerald',
      title: 'Focus Timer & Reward System — Foundation Ready',
      body: 'Zero completed focus sessions are recorded in your sanctum. The live focus timer and reward forging mechanics will be activated in the next development phase—no simulated timers or placeholder rewards are enabled here.',
      actions: [
        createOathButton({
          label: 'Return to Kingdom',
          variant: 'primary',
          icon: 'kingdom',
          navSection: 'kingdom',
          onClick: () => onNavigate('kingdom')
        }),
        createOathButton({
          label: 'Inspect Summoning',
          variant: 'secondary',
          navSection: 'summoning',
          onClick: () => onNavigate('summoning')
        })
      ]
    });

    return el('div', { className: 'view-enter' }, banner, telemetry, emptyChamber);
  }

  ns.views = ns.views || {};
  ns.views['focus-reward'] = renderFocusRewardView;
})(window);

