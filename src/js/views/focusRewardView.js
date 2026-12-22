/* ==========================================================================
   Eclipse Oath: Focus Siege — Focus Reward View (Duration, Timer & Outcomes)
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const {
    FOCUS_DURATIONS,
    DEMO_DURATION_SECONDS,
    getRewardForFocus,
    getGuaranteeLabel
  } = ns.config;
  const { createIconElement } = ns.icons;
  const {
    el,
    getFocusProgressPercent,
    formatCountdown,
    formatPackBreakdown,
    createBezelCard,
    createSectionBanner,
    createStatCrest,
    createOathButton
  } = ns.ui;

  function formatSessionDurationLabel(session) {
    if (!session) return '';
    if (session.mode === 'demo') {
      return `${session.durationSeconds}-Second Demo Mode`;
    }
    return `${session.durationMinutes} Minutes`;
  }

  function renderFocusRewardView(state, { sectionMeta, onNavigate, registerCleanup }) {
    const { store, focusEngine } = ns;
    const focusPercent = getFocusProgressPercent(state.focusProgress);
    const session = state.activeFocusSession;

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
        hint: 'Unbroken focus rituals',
        icon: 'focus',
        tone: 'emerald',
        mono: true
      }),
      createStatCrest({
        label: 'Focus Progress',
        value: `${focusPercent}%`,
        hint: `Lv. ${state.level} · ${state.focusProgress.currentXp}/${state.focusProgress.xpToNextLevel} XP`,
        icon: 'level',
        mono: true
      }),
      createStatCrest({
        label: 'Card Packs',
        value: state.packTokens,
        hint: formatPackBreakdown(state.packInventory),
        icon: 'token',
        tone: 'gold',
        mono: true
      }),
      createStatCrest({
        label: 'Focus Time',
        value: `${state.focusProgress.totalMinutes}m`,
        hint:
          state.focusProgress.totalDemoSeconds > 0
            ? `+ ${state.focusProgress.totalDemoSeconds}s in Demo Mode`
            : 'Total deep-focus minutes',
        icon: 'gold',
        mono: true
      })
    );

    let primaryPanel;

    if (!session) {
      primaryPanel = buildIdleConfigurationPanel(state);
    } else if (session.status === 'running' || session.status === 'paused') {
      primaryPanel = buildActiveTimerPanel(session, { focusEngine, registerCleanup });
    } else if (session.status === 'completed') {
      primaryPanel = buildCompletedPanel(session, state, { focusEngine, onNavigate });
    } else {
      primaryPanel = buildInterruptedPanel(session, { focusEngine, onNavigate });
    }

    const rewardGuideCard = buildRewardGuideCard(state, session);

    const chamberGrid = el('div', { className: 'focus-chamber-grid' }, primaryPanel, rewardGuideCard);

    return el('div', { className: 'view-enter' }, banner, telemetry, chamberGrid);

    function buildIdleConfigurationPanel(currentState) {
      const mode = currentState.preferences.selectedFocusMode === 'demo' ? 'demo' : 'standard';
      const minutes = currentState.preferences.selectedFocusMinutes || 25;
      const previewReward = getRewardForFocus(mode, minutes);
      const selectedLabel =
        mode === 'demo' ? `${DEMO_DURATION_SECONDS}-Second Demo Mode` : `${minutes} Minutes`;

      const modeSwitch = el(
        'div',
        { className: 'focus-mode-switch', attrs: { role: 'group', 'aria-label': 'Focus ritual mode' } },
        el(
          'button',
          {
            className: 'focus-mode-btn',
            attrs: {
              type: 'button',
              'aria-pressed': String(mode === 'standard')
            },
            onClick: () => store.setFocusSelection({ mode: 'standard' })
          },
          el('span', { className: 'focus-mode-btn__title', text: 'Standard Focus Ritual' }),
          el('span', { className: 'focus-mode-btn__sub', text: '5 to 60 minutes · 5-min increments' })
        ),
        el(
          'button',
          {
            className: 'focus-mode-btn',
            attrs: {
              type: 'button',
              'aria-pressed': String(mode === 'demo')
            },
            onClick: () => store.setFocusSelection({ mode: 'demo' })
          },
          el('span', { className: 'focus-mode-btn__title', text: 'Demo Mode (10s)' }),
          el('span', { className: 'focus-mode-btn__sub', text: 'Quick 10-second verification run' })
        )
      );

      let durationSection = null;
      if (mode === 'standard') {
        const chips = FOCUS_DURATIONS.map((mins) => {
          const reward = getRewardForFocus('standard', mins);
          const guarantee = getGuaranteeLabel(reward);
          return el(
            'button',
            {
              className: 'duration-chip',
              attrs: {
                type: 'button',
                'aria-pressed': String(mins === minutes),
                'aria-label': `${mins} minutes, earns ${reward.cards} cards${
                  guarantee ? `, ${guarantee}` : ''
                }`
              },
              onClick: () => store.setFocusSelection({ mode: 'standard', minutes: mins })
            },
            el('span', { className: 'duration-chip__mins', text: `${mins}m` }),
            el('span', { className: 'duration-chip__tier', text: `${reward.cards} cards` })
          );
        });

        durationSection = el(
          'div',
          { className: 'duration-grid', attrs: { role: 'group', 'aria-label': 'Select focus duration in minutes' } },
          chips
        );
      }

      const previewGuarantee = getGuaranteeLabel(previewReward);
      const previewRewardText =
        mode === 'demo'
          ? `${DEMO_DURATION_SECONDS} sec → ${previewReward.cards} cards`
          : `${minutes} min → ${previewReward.cards} cards`;
      const previewStrip = el(
        'div',
        { className: 'focus-preview-strip' },
        el(
          'div',
          null,
          el('div', { className: 'focus-preview-strip__label', text: 'Selected Duration' }),
          el('div', { className: 'focus-preview-strip__value', text: selectedLabel })
        ),
        el(
          'div',
          null,
          el('div', { className: 'focus-preview-strip__label', text: 'Completion Reward' }),
          el('div', {
            className: 'focus-preview-strip__value focus-preview-strip__reward',
            text: previewRewardText
          }),
          previewGuarantee
            ? el('div', {
                className: 'focus-progress-card__sub',
                text: `Milestone Guarantee: ${previewGuarantee}`
              })
            : null
        )
      );

      const startBtn = createOathButton({
        label: mode === 'demo' ? 'Start 10s Demo Session' : `Start ${minutes}-Min Focus`,
        variant: 'primary',
        icon: 'focus',
        onClick: () => focusEngine.startSession({ mode, minutes })
      });

      const antiCheatNote = el(
        'div',
        { className: 'focus-anticheat-note' },
        createIconElement('eyeGuard'),
        el(
          'span',
          null,
          el('strong', { text: 'Oath Vigilance Active: ' }),
          'Switching browser tabs or minimizing this window during an active focus session immediately fails the ritual with zero rewards.'
        )
      );

      return createBezelCard({
        tone: 'crimson',
        children: [
          el(
            'section',
            { attrs: { 'aria-label': 'Configure Focus Session' } },
            el(
              'div',
              { className: 'focus-panel__header' },
              el('h2', { className: 'focus-panel__title', text: 'Prepare Your Focus Ritual' }),
              el('span', {
                className: mode === 'demo' ? 'status-pill status-pill--gold' : 'status-pill status-pill--emerald',
                text: mode === 'demo' ? 'Demo Mode Ready' : 'Standard Ritual'
              })
            ),
            modeSwitch,
            durationSection,
            previewStrip,
            el('div', { className: 'timer-controls', attrs: { style: 'justify-content: flex-start;' } }, startBtn),
            antiCheatNote
          )
        ]
      });
    }

    function buildActiveTimerPanel(activeSession, { focusEngine: engine, registerCleanup: addCleanup }) {
      const isPaused = activeSession.status === 'paused';
      const initialRemaining = engine.computeRemainingMs(activeSession);
      const initialProgress = Math.min(
        100,
        Math.max(0, Math.round(((activeSession.durationMs - initialRemaining) / activeSession.durationMs) * 100))
      );

      const clockEl = el('div', {
        className: 'timer-clock',
        attrs: { 'aria-live': 'off' },
        text: formatCountdown(initialRemaining)
      });

      const statusTextEl = el('div', {
        className: 'timer-state-label',
        text: isPaused ? 'Ritual Paused' : 'Channeling Focus'
      });

      const percentEl = el('span', { className: 'mono-num', text: `${initialProgress}%` });
      const fillEl = el('div', { className: 'progress-track__fill' });
      const progressTrack = el(
        'div',
        {
          className: 'progress-track',
          attrs: {
            role: 'progressbar',
            'aria-label': 'Focus session completion',
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': initialProgress,
            style: `--progress: ${initialProgress}%;`
          }
        },
        fillEl
      );

      const unsubTick = engine.subscribeTick(({ session: liveSession, remainingMs }) => {
        if (!liveSession || (liveSession.status !== 'running' && liveSession.status !== 'paused')) {
          return;
        }
        const pct = Math.min(
          100,
          Math.max(0, Math.round(((liveSession.durationMs - remainingMs) / liveSession.durationMs) * 100))
        );
        clockEl.textContent = formatCountdown(remainingMs);
        percentEl.textContent = `${pct}%`;
        progressTrack.style.setProperty('--progress', `${pct}%`);
        progressTrack.setAttribute('aria-valuenow', String(pct));
      });

      if (typeof addCleanup === 'function') {
        addCleanup(unsubTick);
      }

      const activeReward = getRewardForFocus(activeSession.mode, activeSession.durationMinutes);
      const activeGuarantee = getGuaranteeLabel(activeReward);

      const pauseOrResumeBtn = createOathButton({
        label: isPaused ? 'Resume Ritual' : 'Pause',
        variant: 'secondary',
        onClick: () => {
          if (isPaused) {
            engine.resumeSession();
          } else {
            engine.pauseSession();
          }
        }
      });

      const cancelBtn = createOathButton({
        label: 'Cancel Session',
        variant: 'secondary',
        onClick: () => engine.cancelSession()
      });

      return createBezelCard({
        tone: isPaused ? 'gold' : 'crimson',
        children: [
          el(
            'section',
            { className: 'timer-stage', attrs: { 'aria-label': 'Active Focus Timer' } },
            el(
              'span',
              { className: 'status-pill status-pill--crimson' },
              el('span', { text: activeSession.mode === 'demo' ? '10s Demo Mode · Tab Guard Active' : `${activeSession.durationMinutes}m Ritual · Tab Guard Active` })
            ),
            el(
              'div',
              { className: `timer-eclipse-ring${isPaused ? ' timer-eclipse-ring--paused' : ''}` },
              clockEl,
              statusTextEl
            ),
            el(
              'div',
              { className: 'timer-progress-wrap' },
              el(
                'div',
                { className: 'timer-progress-meta' },
                el('span', {
                  text: `Reward at Completion: ${activeReward.cards} cards${
                    activeGuarantee ? ` · ${activeGuarantee}` : ''
                  }`
                }),
                percentEl
              ),
              progressTrack
            ),
            el('div', { className: 'timer-controls' }, pauseOrResumeBtn, cancelBtn),
            el('p', {
              className: 'focus-progress-card__sub',
              text: 'Keep this browser tab visible and open. Switching tabs or minimizing immediately fails the session.'
            })
          )
        ]
      });
    }

    function buildCompletedPanel(completedSession, currentState, { focusEngine: engine, onNavigate: goTo }) {
      const durationText = formatSessionDurationLabel(completedSession);
      const completionReward = getRewardForFocus(completedSession.mode, completedSession.durationMinutes);
      const completionGuarantee = getGuaranteeLabel(completionReward);
      return createBezelCard({
        tone: 'gold',
        children: [
          el(
            'section',
            { className: 'outcome-stage', attrs: { 'aria-label': 'Focus Session Completed' } },
            createIconElement('check', 'empty-sanctum__sigil'),
            el('span', { className: 'status-pill status-pill--emerald', text: 'Focus Ritual Complete' }),
            el('h2', { className: 'empty-sanctum__title', text: 'Your Resolve Held Firm' }),
            el('p', {
              className: 'empty-sanctum__body',
              text: `You completed ${durationText} without breaking focus. Your reward has been sealed into your Sanctum Pack Inventory and Kingdom progress.`
            }),
            el(
              'div',
              { className: 'outcome-reward-box' },
              el('span', { className: 'outcome-reward-box__kicker', text: 'Pack Earned' }),
              el('span', { className: 'outcome-reward-box__name', text: `+1 ${completionReward.label}` }),
              el('span', {
                className: 'outcome-reward-box__meta',
                text: `Total Stored: ${currentState.packTokens} Packs · +${completionReward.xp} Oath XP${
                  completionGuarantee ? ` · ${completionGuarantee}` : ''
                }`
              })
            ),
            el(
              'div',
              { className: 'empty-sanctum__actions' },
              createOathButton({
                label: 'New Focus Session',
                variant: 'primary',
                icon: 'focus',
                onClick: () => engine.resetToIdle()
              }),
              createOathButton({
                label: 'Return to Kingdom',
                variant: 'secondary',
                navSection: 'kingdom',
                onClick: () => goTo('kingdom')
              }),
              createOathButton({
                label: 'Visit Summoning',
                variant: 'secondary',
                navSection: 'summoning',
                onClick: () => goTo('summoning')
              })
            )
          )
        ]
      });
    }

    function buildInterruptedPanel(endedSession, { focusEngine: engine, onNavigate: goTo }) {
      const isFailed = endedSession.status === 'failed';
      return createBezelCard({
        tone: 'crimson',
        children: [
          el(
            'section',
            { className: 'outcome-stage', attrs: { 'aria-label': isFailed ? 'Focus Session Failed' : 'Focus Session Cancelled' } },
            createIconElement('alert', 'empty-sanctum__sigil'),
            el('span', {
              className: 'status-pill status-pill--crimson',
              text: isFailed ? 'Session Failed · 0 Packs Awarded' : 'Session Cancelled · 0 Packs Awarded'
            }),
            el('h2', {
              className: 'empty-sanctum__title',
              text: isFailed ? 'The Eclipse Ritual Shattered' : 'Focus Ritual Abandoned'
            }),
            el('p', {
              className: 'empty-sanctum__body',
              text: isFailed
                ? endedSession.failReason || 'You left the sanctum tab or minimized the window before the timer finished. No card pack was awarded.'
                : 'You cancelled the focus session before completion. No card pack or Oath XP was awarded.'
            }),
            el(
              'div',
              { className: 'empty-sanctum__actions' },
              createOathButton({
                label: 'Prepare New Session',
                variant: 'primary',
                icon: 'focus',
                onClick: () => engine.resetToIdle()
              }),
              createOathButton({
                label: 'Return to Kingdom',
                variant: 'secondary',
                navSection: 'kingdom',
                onClick: () => goTo('kingdom')
              })
            )
          )
        ]
      });
    }

    function buildRewardGuideCard(currentState, activeSession) {
      const mode = activeSession ? activeSession.mode : currentState.preferences.selectedFocusMode;
      const mins = activeSession ? activeSession.durationMinutes : currentState.preferences.selectedFocusMinutes;

      const sampleMinutes = [5, 15, 25, 30, 45, 60];
      const tiers = sampleMinutes.map((sample) => {
        const reward = getRewardForFocus('standard', sample);
        const guarantee = getGuaranteeLabel(reward);
        return {
          id: `standard-${sample}`,
          duration: `${sample} Minutes`,
          pack: `${reward.cards}-Card Pack${guarantee ? ` · ${guarantee}` : ''}`,
          active: mode === 'standard' && mins === sample
        };
      });
      const demoReward = getRewardForFocus('demo', 0);
      tiers.push({
        id: 'demo',
        duration: `${DEMO_DURATION_SECONDS}-Second Demo`,
        pack: `${demoReward.cards}-Card Demo Pack`,
        active: mode === 'demo'
      });

      return createBezelCard({
        children: [
          el(
            'aside',
            { attrs: { 'aria-label': 'Focus Reward Formula' } },
            el(
              'div',
              { className: 'story-chronicle__header' },
              el('h2', { className: 'story-chronicle__title', text: 'Ritual Reward Formula' }),
              el('span', { className: 'status-pill status-pill--gold', text: 'Completion Only' })
            ),
            el('p', {
              className: 'portal-card__desc',
              text: 'Cards = 10 + 3 × ((minutes − 5) / 5), from 10 cards at 5 min to 43 cards at 60 min. 30+ min guarantees Rare or better; 45+ min guarantees Epic or better.'
            }),
            el('p', {
              className: 'portal-card__desc',
              text: 'Rewards are forged strictly upon uninterrupted completion. Leaving the tab, minimizing, or cancelling forfeits the pack.'
            }),
            el(
              'div',
              { className: 'reward-tier-list' },
              tiers.map((tier) =>
                el(
                  'div',
                  {
                    className: `reward-tier-row${tier.active ? ' reward-tier-row--active' : ''}`
                  },
                  el('span', { className: 'reward-tier-row__duration', text: tier.duration }),
                  el('span', { className: 'reward-tier-row__pack', text: tier.pack })
                )
              )
            ),
            el('div', {
              className: 'focus-progress-card__sub',
              attrs: { style: 'margin-block-start: 1.15rem;' },
              text: `Pack Vault Breakdown: ${formatPackBreakdown(currentState.packInventory)}`
            })
          )
        ]
      });
    }
  }

  ns.views = ns.views || {};
  ns.views['focus-reward'] = renderFocusRewardView;
})(window);
