/* ==========================================================================
   Eclipse Oath: Focus Siege — Summoning Altar View
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { getPackLabel, getGuaranteeLabel } = ns.config;
  const {
    el,
    formatLuck,
    formatPackBreakdown,
    createBezelCard,
    createSectionBanner,
    createStatCrest,
    createEmptySanctum,
    createOathButton
  } = ns.ui;

  function rarityClass(rarity) {
    return `rarity-${String(rarity || 'common').toLowerCase()}`;
  }

  function triggerRevealFx(rarity, stageEl) {
    const flashEl = document.getElementById('summon-flash');
    if (rarity !== 'Epic' && rarity !== 'Legendary') return;
    const isLeg = rarity === 'Legendary';

    if (flashEl) {
      flashEl.className = 'summon-flash';
      void flashEl.offsetWidth;
      flashEl.classList.add(isLeg ? 'is-legendary' : 'is-epic');
    }

    if (stageEl) {
      stageEl.classList.remove('summon-shake');
      void stageEl.offsetWidth;
      stageEl.classList.add('summon-shake');
    }
  }

  function renderSummoningView(state, { sectionMeta, onNavigate }) {
    const { summonEngine } = ns;
    const inv = state.packInventory;
    const activeSummon = state.activeSummonSession;
    const odds = summonEngine.getAdjustedOdds(state.luck);
    const pity = state.pityCounter || 0;
    const pityPct = Math.min(100, Math.round((pity / summonEngine.PITY_THRESHOLD) * 100));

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
        label: 'Total Card Packs',
        value: state.packTokens,
        hint: formatPackBreakdown(inv),
        icon: 'token',
        tone: 'gold',
        mono: true
      }),
      createStatCrest({
        label: 'Current Luck',
        value: formatLuck(state.luck),
        hint: 'Raises Rare+ odds (+8% rel/pt)',
        icon: 'luck',
        tone: 'emerald',
        mono: true
      }),
      createStatCrest({
        label: 'Pity Counter',
        value: `${pity} / ${summonEngine.PITY_THRESHOLD}`,
        hint: 'Guaranteed Legendary at 100',
        icon: 'summoning',
        tone: 'crimson',
        mono: true
      }),
      createStatCrest({
        label: 'Heroes Owned',
        value: `${state.collection.length} / 20`,
        hint: `${Object.keys(state.ownedSupports || {}).length} / 6 Support Cards`,
        icon: 'collection',
        mono: true
      })
    );

    const pityCard = createBezelCard({
      className: 'pity-bar-card',
      children: [
        el(
          'div',
          { className: 'pity-bar-card__top' },
          el('span', { className: 'pity-bar-card__title', text: 'Legendary Pity Seal' }),
          el('span', {
            className: 'mono-num',
            text: `${pity} / ${summonEngine.PITY_THRESHOLD} (${pityPct}%)`
          })
        ),
        el(
          'div',
          {
            className: 'progress-track',
            attrs: {
              role: 'progressbar',
              'aria-label': 'Legendary pity counter',
              'aria-valuemin': 0,
              'aria-valuemax': summonEngine.PITY_THRESHOLD,
              'aria-valuenow': pity,
              style: `--progress: ${pityPct}%;`
            }
          },
          el('div', { className: 'progress-track__fill' })
        ),
        el('p', {
          className: 'pity-bar-card__odds',
          text: `Live Odds: Common ${(odds.Common * 100).toFixed(1)}% · Rare ${(odds.Rare * 100).toFixed(1)}% · Epic ${(odds.Epic * 100).toFixed(1)}% · Legendary ${(odds.Legendary * 100).toFixed(1)}% · ~15% Support drop`
        })
      ]
    });

    // If a pack has already been rolled and is waiting to be revealed (survives refresh!)
    if (activeSummon) {
      const revealPanel = buildRevealPanel(activeSummon, { onNavigate });
      return el('div', { className: 'view-enter' }, banner, telemetry, pityCard, revealPanel);
    }

    // No packs owned -> Empty state linking to Focus Reward
    if (state.packTokens <= 0) {
      const emptyAltar = createEmptySanctum({
        icon: 'summoning',
        statusLabel: '0 Card Packs Available',
        statusTone: 'gold',
        title: 'No Card Packs to Summon',
        body: 'Complete a focus ritual or 10-second Demo Mode session in Focus Reward to earn card packs scaled to your focus duration for summoning.',
        actions: [
          createOathButton({
            label: 'Go to Focus Reward',
            variant: 'primary',
            icon: 'focus',
            navSection: 'focus-reward',
            onClick: () => onNavigate('focus-reward')
          }),
          createOathButton({
            label: 'Inspect Collection',
            variant: 'secondary',
            navSection: 'collection',
            onClick: () => onNavigate('collection')
          })
        ]
      });
      return el('div', { className: 'view-enter' }, banner, telemetry, pityCard, emptyAltar);
    }

    // Pack selector tiles (identical packs are grouped, but each stored pack keeps its own card count/flags)
    const groups = new Map();
    (Array.isArray(inv) ? inv : []).forEach((pack) => {
      if (!pack || typeof pack !== 'object') return;
      const cards = Math.max(1, Math.round(Number(pack.cards)) || 10);
      const isDemo = Boolean(pack.isDemo);
      const guaranteeEpicPlus = !isDemo && Boolean(pack.guaranteeEpicPlus);
      const guaranteeRarePlus = !isDemo && (guaranteeEpicPlus || Boolean(pack.guaranteeRarePlus));
      const key = `${cards}|${isDemo ? 'demo' : 'standard'}|${
        guaranteeEpicPlus ? 'epic' : guaranteeRarePlus ? 'rare' : 'none'
      }`;
      const existing = groups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        groups.set(key, {
          count: 1,
          packId: pack.id,
          cards,
          isDemo,
          guaranteeRarePlus,
          guaranteeEpicPlus
        });
      }
    });

    const packGroups = Array.from(groups.values()).sort((a, b) => {
      if (a.isDemo !== b.isDemo) return a.isDemo ? 1 : -1;
      if (a.cards !== b.cards) return a.cards - b.cards;
      return Number(b.guaranteeEpicPlus) - Number(a.guaranteeEpicPlus) ||
        Number(b.guaranteeRarePlus) - Number(a.guaranteeRarePlus);
    });

    const tiles = packGroups.map((group) => {
      const label = getPackLabel(group);
      const guarantee = getGuaranteeLabel(group);
      const available = group.count > 0;
      return el(
        'article',
        { className: `pack-tile${available ? ' pack-tile--available' : ''}` },
        el(
          'div',
          null,
          el('div', { className: 'pack-tile__count', text: `×${group.count}` }),
          el('h2', { className: 'pack-tile__name', text: label }),
          el('p', {
            className: 'pack-tile__meta',
            text: `${group.cards} cards per opening${guarantee ? ` · ${guarantee}` : ''}`
          })
        ),
        available
          ? createOathButton({
              label: `Open ${label}`,
              variant: 'primary',
              icon: 'summoning',
              onClick: () => summonEngine.openPack(group.packId)
            })
          : el('span', { className: 'status-pill status-pill--gold', text: 'None Stored' })
      );
    });

    const packGrid = el('section', { className: 'pack-open-grid', attrs: { 'aria-label': 'Available Card Packs' } }, tiles);
    return el('div', { className: 'view-enter' }, banner, telemetry, pityCard, packGrid);

    function buildRevealPanel(summonSession, { onNavigate: goTo }) {
      const stageWrapper = el('section', { attrs: { 'aria-label': 'Pack Reveal Stage' } });
      const revealedCountEl = el('span', { className: 'mono-num' });

      function updateCounter() {
        const revealed = summonSession.cards.filter((c) => c.revealed).length;
        revealedCountEl.textContent = `${revealed} / ${summonSession.cardCount} Revealed`;
      }

      const grid = el('div', { className: 'reveal-grid' });

      function renderSingleCard(card, justFlipped) {
        if (!card.revealed) {
          return el(
            'button',
            {
              className: 'summon-card summon-card--facedown',
              attrs: {
                type: 'button',
                'aria-label': `Face-down card ${card.index + 1}, tap to reveal`
              },
              onClick: () => {
                const flipped = summonEngine.revealCard(card.index);
                if (flipped) {
                  card.revealed = true;
                  const newNode = renderSingleCard(flipped, true);
                  const oldNode = grid.children[card.index];
                  if (oldNode && grid.replaceChild) {
                    grid.replaceChild(newNode, oldNode);
                  } else {
                    grid.children[card.index] = newNode;
                  }
                  updateCounter();
                  triggerRevealFx(flipped.rarity, stageWrapper);
                }
              }
            },
            el('span', { className: 'summon-card__rarity', text: 'Eclipse Seal' }),
            el('span', { className: 'summon-card__name', text: '?' }),
            el('span', { className: 'summon-card__meta', text: 'Tap to flip' })
          );
        }

        const isBigPull = justFlipped && (card.rarity === 'Epic' || card.rarity === 'Legendary');
        const classes = [
          'summon-card',
          'summon-card--revealed',
          rarityClass(card.rarity),
          justFlipped ? 'summon-card--just-flipped' : '',
          isBigPull ? 'summon-card--burst' : ''
        ]
          .filter(Boolean)
          .join(' ');

        return el(
          'article',
          { className: classes },
          el('span', { className: 'card-badge-lvl', text: `Lv.${card.levelAfter}` }),
          card.isNew ? el('span', { className: 'card-badge-new', text: 'NEW!' }) : null,
          el('span', { className: 'summon-card__rarity', text: card.rarity }),
          el('h3', { className: 'summon-card__name', text: card.name }),
          el('span', {
            className: 'summon-card__meta',
            text:
              card.kind === 'support'
                ? `Support · ${card.type}`
                : `${card.faction} · ${card.role}`
          }),
          card.leveledUp
            ? el('span', { className: 'summon-card__lvlup', text: `Level Up! (${card.copiesAfter} copies)` })
            : !card.isNew
              ? el('span', { className: 'summon-card__meta', text: `Duplicate · ${card.copiesAfter} copies` })
              : null
        );
      }

      summonSession.cards.forEach((card) => {
        grid.appendChild(renderSingleCard(card, false));
      });
      updateCounter();

      const revealAllBtn = createOathButton({
        label: 'Reveal All',
        variant: 'primary',
        icon: 'summoning',
        onClick: () => {
          const result = summonEngine.revealAllCards();
          if (result && (result.highestRarity === 'Epic' || result.highestRarity === 'Legendary')) {
            triggerRevealFx(result.highestRarity, document.getElementById('main-content'));
          }
        }
      });

      const allDone = summonSession.cards.every((c) => c.revealed);

      const toolbar = el(
        'div',
        { className: 'reveal-toolbar' },
        el(
          'div',
          null,
          el('h2', { className: 'focus-panel__title', text: `${summonSession.packLabel} (${summonSession.cardCount} Cards)` }),
          revealedCountEl
        ),
        el(
          'div',
          { className: 'reveal-toolbar__actions' },
          !allDone ? revealAllBtn : null,
          allDone
            ? createOathButton({
                label: 'Build Team in Collection',
                variant: 'primary',
                icon: 'collection',
                onClick: () => {
                  summonEngine.finishSummonSession();
                  goTo('collection');
                }
              })
            : null,
          createOathButton({
            label: allDone ? 'Done' : 'Skip',
            variant: 'secondary',
            onClick: () => summonEngine.finishSummonSession()
          })
        )
      );

      stageWrapper.appendChild(createBezelCard({ tone: 'gold', children: [toolbar, grid] }));
      return stageWrapper;
    }
  }

  ns.views = ns.views || {};
  ns.views.summoning = renderSummoningView;
})(window);
