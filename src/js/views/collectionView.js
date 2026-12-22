/* ==========================================================================
   Eclipse Oath: Focus Siege — Collection Vault & Team Builder View
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { HEROES, FACTIONS, RARITIES, getHeroById } = ns.heroDb;
  const { SUPPORT_CARDS, getSupportById, isMatchingClass, formatStatLabel } = ns.supportDb;
  const {
    el,
    createBezelCard,
    createSectionBanner,
    createStatCrest,
    createOathButton
  } = ns.ui;

  // Lightweight local UI state (persists filters cleanly during browsing)
  const uiState = {
    tab: 'heroes', // 'heroes' | 'supports'
    factionFilter: 'All',
    rarityFilter: 'All',
    sortBy: 'rarity',
    teamAlert: ''
  };

  const RARITY_RANK = { Legendary: 4, Epic: 3, Rare: 2, Common: 1 };

  function rarityClass(rarity) {
    return `rarity-${String(rarity || 'common').toLowerCase()}`;
  }

  function renderCollectionView(state, { sectionMeta, onNavigate, registerCleanup }) {
    if (typeof registerCleanup === 'function' && ns.ui.hideAbilityBar) {
      registerCleanup(() => ns.ui.hideAbilityBar());
    }
    const { teamEngine, store } = ns;
    const teamSummary = teamEngine.computeTeamSummary(state);
    const ownedHeroCount = Object.keys(state.ownedHeroes || {}).length;
    const ownedSupportCount = Object.keys(state.ownedSupports || {}).length;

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
        label: 'Heroes',
        value: `${ownedHeroCount} / ${HEROES.length}`,
        hint: 'Unique heroes unlocked',
        icon: 'collection',
        tone: 'gold',
        mono: true
      }),
      createStatCrest({
        label: 'Support Cards',
        value: `${ownedSupportCount} / ${SUPPORT_CARDS.length}`,
        hint: 'Staffs, Swords & Grimoires',
        icon: 'token',
        tone: 'emerald',
        mono: true
      }),
      createStatCrest({
        label: 'Team Power',
        value: teamSummary.totalPower,
        hint: `${teamSummary.assignedHeroesCount} / 3 Heroes Deployed`,
        icon: 'siege',
        tone: 'crimson',
        mono: true
      }),
      createStatCrest({
        label: 'Gold',
        value: state.gold,
        hint: 'Upgrade heroes & buy supports',
        icon: 'token',
        tone: 'gold',
        mono: true
      }),
    );

    // Native reusable <dialog> container for Card Details and Team Slot Picker
    const dialogEl = el('dialog', { className: 'oath-dialog' });

    function openDialog(contentNode) {
      dialogEl.replaceChildren(contentNode);
      if (typeof dialogEl.showModal === 'function') {
        dialogEl.showModal();
      } else {
        dialogEl.setAttribute('open', '');
      }
    }

    function closeDialog() {
      if (typeof dialogEl.close === 'function') {
        dialogEl.close();
      } else {
        dialogEl.removeAttribute('open');
      }
    }

    function showHeroDetailModal(hero, owned) {
      const scaled = teamEngine.computeHeroScaledStats(hero, owned);
      const body = el(
        'div',
        { className: 'oath-dialog__inner' },
        el(
          'div',
          { className: 'oath-dialog__head' },
          el(
            'div',
            null,
            el('span', { className: `summon-card__rarity ${rarityClass(hero.rarity)}`, text: `${hero.rarity} · ${hero.faction} · ${hero.role}` }),
            el('h2', { text: hero.name }),
            el('p', { className: 'portal-card__desc', text: `Level ${owned.level} · ${owned.copies} ${owned.copies === 1 ? 'copy' : 'copies'} (+${(owned.level - 1) * 10}% stats)` })
          ),
          el('button', {
            className: 'oath-btn oath-btn--secondary',
            attrs: { type: 'button', 'aria-label': 'Close details' },
            text: 'Close',
            onClick: closeDialog
          })
        ),
        el('p', { className: 'focus-progress-card__numbers', text: hero.description }),
        el(
          'div',
          { className: 'oath-dialog__stats' },
          el('div', { className: 'dialog-stat-box' }, el('div', { className: 'dialog-stat-box__label', text: 'HP' }), el('div', { className: 'dialog-stat-box__val', text: scaled.maxHp })),
          el('div', { className: 'dialog-stat-box' }, el('div', { className: 'dialog-stat-box__label', text: 'ATK' }), el('div', { className: 'dialog-stat-box__val', text: scaled.attack })),
          el('div', { className: 'dialog-stat-box' }, el('div', { className: 'dialog-stat-box__label', text: 'DEF' }), el('div', { className: 'dialog-stat-box__val', text: scaled.defense })),
          el('div', { className: 'dialog-stat-box' }, el('div', { className: 'dialog-stat-box__label', text: 'SPD' }), el('div', { className: 'dialog-stat-box__val', text: scaled.speed }))
        ),
        el(
          'div',
          { className: 'team-panel' },
          el('strong', { text: `Active: ${hero.activeAbility.name} (CD: ${hero.activeAbility.cooldown})` }),
          el('p', { className: 'portal-card__desc', text: hero.activeAbility.description }),
          el('p', {
            className: 'summon-card__lvlup',
            text: `DMG: ${hero.activeAbility.damageValue} · HEAL: ${hero.activeAbility.healingValue}`
          })
        ),
        el(
          'div',
          { className: 'team-panel' },
          el('strong', { text: `Passive: ${hero.passiveAbility.name}` }),
          el('p', { className: 'portal-card__desc', text: hero.passiveAbility.description })
        ),
        el('span', { className: 'status-pill status-pill--crimson', text: `2× Counter vs ${hero.counterEnemy}` })
      );
      openDialog(body);
    }

    function showSupportDetailModal(card, owned) {
      const bonusLabel = `+${card.statBonus.percent}% ${formatStatLabel(card.statBonus.stat)} (2× on ${card.matchingRoles.join(', ')})`;
      const body = el(
        'div',
        { className: 'oath-dialog__inner' },
        el(
          'div',
          { className: 'oath-dialog__head' },
          el(
            'div',
            null,
            el('span', { className: `summon-card__rarity ${rarityClass(card.rarity)}`, text: `${card.rarity} · ${card.type}` }),
            el('h2', { text: card.name }),
            el('p', { className: 'portal-card__desc', text: `Level ${owned.level} · ${owned.copies} ${owned.copies === 1 ? 'copy' : 'copies'}` })
          ),
          el('button', {
            className: 'oath-btn oath-btn--secondary',
            attrs: { type: 'button', 'aria-label': 'Close details' },
            text: 'Close',
            onClick: closeDialog
          })
        ),
        el('p', { className: 'focus-progress-card__numbers', text: card.description }),
        el('span', { className: 'status-pill status-pill--emerald', text: bonusLabel })
      );
      openDialog(body);
    }

    function showHeroPickerModal(slotIndex) {
      const ownedIds = Object.keys(state.ownedHeroes || {});
      const list = el('div', { className: 'picker-list' });

      if (ownedIds.length === 0) {
        list.appendChild(el('p', { className: 'portal-card__desc', text: 'You do not own any heroes yet. Open packs in Summoning first.' }));
      } else {
        ownedIds
          .map((id) => ({ hero: getHeroById(id), owned: state.ownedHeroes[id] }))
          .filter((x) => x.hero)
          .sort((a, b) => (RARITY_RANK[b.hero.rarity] || 0) - (RARITY_RANK[a.hero.rarity] || 0))
          .forEach(({ hero, owned }) => {
            const btn = el(
              'button',
              {
                className: `picker-item ${rarityClass(hero.rarity)}`,
                attrs: { type: 'button' },
                onClick: () => {
                  const res = teamEngine.assignHeroToSlot(slotIndex, hero.id);
                  if (!res.ok) {
                    uiState.teamAlert = res.message;
                    closeDialog();
                    rerender();
                  } else {
                    uiState.teamAlert = '';
                    closeDialog();
                  }
                }
              },
              el(
                'div',
                null,
                ns.getCardImage(hero, { className: 'picker-item__art' }),
                el('div', { className: 'summon-card__name', text: hero.name }),
                el('div', { className: 'summon-card__meta', text: `${hero.rarity} · ${hero.faction} · ${hero.role} · Lv.${owned.level}` })
              ),
              el('span', { className: 'summon-card__rarity', text: `vs ${hero.counterEnemy}` })
            );
            list.appendChild(btn);
          });
      }

      openDialog(
        el(
          'div',
          { className: 'oath-dialog__inner' },
          el(
            'div',
            { className: 'oath-dialog__head' },
            el('h2', { text: `Select Hero — Attack Slot ${slotIndex + 1}` }),
            el('button', { className: 'oath-btn oath-btn--secondary', attrs: { type: 'button' }, text: 'Close', onClick: closeDialog })
          ),
          list
        )
      );
    }

    function showSupportPickerModal(slotIndex) {
      const pairedHeroId = state.team[slotIndex];
      const pairedHero = pairedHeroId ? getHeroById(pairedHeroId) : null;
      const ownedIds = Object.keys(state.ownedSupports || {});
      const list = el('div', { className: 'picker-list' });

      if (ownedIds.length === 0) {
        list.appendChild(el('p', { className: 'portal-card__desc', text: 'You do not own any support cards yet. Open packs in Summoning first.' }));
      } else {
        ownedIds
          .map((id) => ({ card: getSupportById(id), owned: state.ownedSupports[id] }))
          .filter((x) => x.card)
          .forEach(({ card, owned }) => {
            const matched = pairedHero && isMatchingClass(card, pairedHero);
            const btn = el(
              'button',
              {
                className: `picker-item ${rarityClass(card.rarity)}`,
                attrs: { type: 'button' },
                onClick: () => {
                  const res = teamEngine.assignSupportToSlot(slotIndex, card.id);
                  if (!res.ok) {
                    uiState.teamAlert = res.message;
                    closeDialog();
                    rerender();
                  } else {
                    uiState.teamAlert = '';
                    closeDialog();
                  }
                }
              },
              el(
                'div',
                null,
                ns.getCardImage(card, { className: 'picker-item__art' }),
                el('div', { className: 'summon-card__name', text: card.name }),
                el('div', { className: 'summon-card__meta', text: `${card.type} · +${card.statBonus.percent}% ${formatStatLabel(card.statBonus.stat)} · ${owned.copies} owned` })
              ),
              matched ? el('span', { className: 'status-pill status-pill--emerald', text: '2× Class Match' }) : null
            );
            list.appendChild(btn);
          });
      }

      openDialog(
        el(
          'div',
          { className: 'oath-dialog__inner' },
          el(
            'div',
            { className: 'oath-dialog__head' },
            el('h2', { text: `Select Support — Slot ${slotIndex + 1}` }),
            el('button', { className: 'oath-btn oath-btn--secondary', attrs: { type: 'button' }, text: 'Close', onClick: closeDialog })
          ),
          pairedHero
            ? el('p', { className: 'portal-card__desc', text: `Supporting: ${pairedHero.name} (${pairedHero.role})` })
            : el('p', { className: 'portal-card__desc', text: 'No hero in this slot yet. Equip a hero to check 2× class synergy.' }),
          list
        )
      );
    }

    // Re-render hook via store refresh (only for local filter/alert changes)
    const rootWrapper = el('div', { className: 'view-enter' });

    function rerender() {
      const freshState = store.getState();
      const freshNode = renderCollectionView(freshState, { sectionMeta, onNavigate });
      if (rootWrapper.parentNode) {
        rootWrapper.parentNode.replaceChild(freshNode, rootWrapper);
      } else {
        const mainStage = document.getElementById('main-content');
        if (mainStage) {
          mainStage.replaceChildren(freshNode);
        }
      }
    }

    // ----------------------------------------------------------------------
    // TEAM BUILDER (Red Attack Panel + Green Support Panel)
    // ----------------------------------------------------------------------
    const factionBonusPills =
      teamSummary.activeFactions.length > 0
        ? teamSummary.activeFactions.map((fb) =>
          el('span', {
            className: 'status-pill status-pill--emerald',
            text: `${fb.faction} ×${fb.count} (+${fb.bonusPercent}% All Stats)`
          })
        )
        : [el('span', { className: 'status-pill status-pill--gold', text: 'Faction Bonus: Need 2+ same faction' })];

    const attackSlots = teamSummary.slots.map((slot) => {
      if (!slot.hero) {
        return el(
          'button',
          {
            className: 'team-slot',
            attrs: { type: 'button', 'aria-label': `Attack Slot ${slot.index + 1} empty, tap to select hero` },
            onClick: () => showHeroPickerModal(slot.index)
          },
          el('span', { className: 'team-slot__index', text: `Attack ${slot.index + 1}` }),
          el('span', { className: 'team-slot__name', text: '+ Add Hero' })
        );
      }
      const power = teamEngine.computePowerScore(slot.effectiveStats);
      const slotEl = el(
        'article',
        { className: `team-slot team-slot--filled ${rarityClass(slot.hero.rarity)}` },
        el('span', { className: 'team-slot__index', text: `Attack ${slot.index + 1}` }),
        ns.getCardImage({ ...slot.hero, level: slot.heroOwned.level, power }, { className: 'team-slot__art', showCaption: false, showBadges: true }),
        el('span', { className: 'team-slot__name', text: slot.hero.name }),
        el('span', { className: 'team-slot__meta', text: `${slot.hero.faction} · Lv.${slot.heroOwned.level} · PWR ${slot.slotPower}${slot.factionBoosted ? ' +10%' : ''}` }),
        el(
          'div',
          { className: 'team-slot__actions' },
          el('button', {
            className: 'team-slot__inspect',
            attrs: { type: 'button', 'aria-label': `Inspect ${slot.hero.name} abilities`, title: 'Inspect abilities' },
            text: 'i',
            onClick: () => {
              const latest = store.getState();
              const owned = latest.ownedHeroes[slot.hero.id] || slot.heroOwned;
              ns.ui.showAbilityBar(slot.hero, slotEl, {
                keySuffix: `slot-${slot.index}`,
                level: owned.level,
                stats: teamEngine.computeHeroScaledStats(slot.hero, owned),
                supportBonus: slot.support
                  ? {
                    name: slot.support.name,
                    percent: slot.effectiveSupportPercent,
                    stat: formatStatLabel(slot.support.statBonus.stat),
                    classMatched: slot.classMatched
                  }
                  : null,
                gold: latest.gold,
                onUpgrade: () => store.upgradeHeroWithGold(slot.hero.id)
              });
            }
          }),
          el('button', {
            className: 'team-slot__remove',
            attrs: { type: 'button', title: 'Tap to remove', 'aria-label': `Remove ${slot.hero.name} from Attack Slot ${slot.index + 1}` },
            text: 'Remove',
            onClick: () => {
              if (ns.ui.hideAbilityBar) ns.ui.hideAbilityBar();
              uiState.teamAlert = '';
              teamEngine.removeHeroFromSlot(slot.index);
            }
          })
        )
      );
      return slotEl;
    });

    const supportSlots = teamSummary.slots.map((slot) => {
      if (!slot.support) {
        return el(
          'button',
          {
            className: 'team-slot',
            attrs: { type: 'button', 'aria-label': `Support Slot ${slot.index + 1} empty, tap to select support card` },
            onClick: () => showSupportPickerModal(slot.index)
          },
          el('span', { className: 'team-slot__index', text: `Support ${slot.index + 1}` }),
          el('span', { className: 'team-slot__name', text: '+ Add Support' })
        );
      }
      const supSlotEl = el(
        'article',
        { className: `team-slot team-slot--filled ${rarityClass(slot.support.rarity)}` },
        el('span', { className: 'team-slot__index', text: `Support ${slot.index + 1}` }),
        ns.getCardImage({ ...slot.support, kind: 'support', level: slot.supportOwned ? slot.supportOwned.level : 1 }, { className: 'team-slot__art', showCaption: false, showBadges: true }),
        el('span', { className: 'team-slot__name', text: slot.support.name }),
        el('span', { className: 'team-slot__meta', text: `${slot.support.type} · +${slot.effectiveSupportPercent}% ${formatStatLabel(slot.support.statBonus.stat)}${slot.classMatched ? ' · 2×' : ''}` }),
        el(
          'div',
          { className: 'team-slot__actions' },
          el('button', {
            className: 'team-slot__inspect',
            attrs: { type: 'button', 'aria-label': `Inspect ${slot.support.name}`, title: 'Inspect support card' },
            text: 'i',
            onClick: () => {
              ns.ui.showAbilityBar(slot.support, supSlotEl, {
                keySuffix: `sup-slot-${slot.index}`,
                level: slot.supportOwned ? slot.supportOwned.level : 1
              });
            }
          }),
          el('button', {
            className: 'team-slot__remove',
            attrs: { type: 'button', title: 'Tap to remove', 'aria-label': `Remove ${slot.support.name} from Support Slot ${slot.index + 1}` },
            text: 'Remove',
            onClick: () => {
              if (ns.ui.hideAbilityBar) ns.ui.hideAbilityBar();
              uiState.teamAlert = '';
              teamEngine.removeSupportFromSlot(slot.index);
            }
          })
        )
      );
      return supSlotEl;
    });

    const teamBuilderCard = createBezelCard({
      className: 'team-builder-card',
      children: [
        el(
          'div',
          { className: 'team-summary-bar' },
          el(
            'div',
            null,
            el('h2', { className: 'story-chronicle__title', text: 'Vanguard Team Builder' }),
            el('p', { className: 'portal-card__desc', text: 'Rules: No duplicate heroes · Max 1 Legendary hero · 2+ same faction = +10% all stats.' })
          ),
          el(
            'div',
            { className: 'filter-group' },
            el('span', { className: 'team-power-badge mono-num', text: `Total Power: ${teamSummary.totalPower}` }),
            ...factionBonusPills
          )
        ),
        uiState.teamAlert ? el('div', { className: 'team-alert', attrs: { role: 'alert' }, text: uiState.teamAlert }) : null,
        el(
          'div',
          { className: 'team-panels-grid' },
          el(
            'div',
            { className: 'team-panel team-panel--attack' },
            el('h3', { className: 'team-panel__title', text: 'Attack Panel (3 Heroes)' }),
            el('div', { className: 'team-slots-row' }, attackSlots)
          ),
          el(
            'div',
            { className: 'team-panel team-panel--support' },
            el('h3', { className: 'team-panel__title', text: 'Support Panel (1 per Hero)' }),
            el('div', { className: 'team-slots-row' }, supportSlots)
          )
        )
      ]
    });

    // ----------------------------------------------------------------------
    // COLLECTION TABS, FILTERS & GRID
    // ----------------------------------------------------------------------
    const tabs = el(
      'div',
      { className: 'collection-tabs', attrs: { role: 'group', 'aria-label': 'Collection tabs' } },
      el('button', {
        className: 'collection-tab',
        attrs: { type: 'button', 'aria-pressed': String(uiState.tab === 'heroes') },
        text: `Heroes (${ownedHeroCount}/${HEROES.length})`,
        onClick: () => {
          uiState.tab = 'heroes';
          rerender();
        }
      }),
      el('button', {
        className: 'collection-tab',
        attrs: { type: 'button', 'aria-pressed': String(uiState.tab === 'supports') },
        text: `Support Cards (${ownedSupportCount}/${SUPPORT_CARDS.length})`,
        onClick: () => {
          uiState.tab = 'supports';
          rerender();
        }
      }),
      el('button', {
        className: 'collection-tab',
        attrs: { type: 'button', 'aria-pressed': String(uiState.tab === 'shop') },
        text: `Shop (${state.gold}g)`,
        onClick: () => {
          uiState.tab = 'shop';
          rerender();
        }
      })
    );

    const factionSelect = el(
      'select',
      { className: 'filter-select', attrs: { 'aria-label': 'Filter by faction' } },
      ['All', ...FACTIONS].map((f) => {
        const opt = el('option', { attrs: { value: f }, text: f === 'All' ? 'All Factions' : f });
        if (uiState.factionFilter === f) opt.setAttribute('selected', '');
        return opt;
      })
    );
    factionSelect.addEventListener('change', (e) => {
      uiState.factionFilter = e.target.value;
      rerender();
    });

    const raritySelect = el(
      'select',
      { className: 'filter-select', attrs: { 'aria-label': 'Filter by rarity' } },
      ['All', ...RARITIES].map((r) => {
        const opt = el('option', { attrs: { value: r }, text: r === 'All' ? 'All Rarities' : r });
        if (uiState.rarityFilter === r) opt.setAttribute('selected', '');
        return opt;
      })
    );
    raritySelect.addEventListener('change', (e) => {
      uiState.rarityFilter = e.target.value;
      rerender();
    });

    const sortSelect = el(
      'select',
      { className: 'filter-select', attrs: { 'aria-label': 'Sort cards' } },
      [
        ['rarity', 'Sort: Rarity'],
        ['level', 'Sort: Level'],
        ['name', 'Sort: Name'],
        ['power', 'Sort: Power']
      ].map(([val, label]) => {
        const opt = el('option', { attrs: { value: val }, text: label });
        if (uiState.sortBy === val) opt.setAttribute('selected', '');
        return opt;
      })
    );
    sortSelect.addEventListener('change', (e) => {
      uiState.sortBy = e.target.value;
      rerender();
    });

    const controlsBar = el(
      'div',
      { className: 'collection-controls' },
      tabs,
      uiState.tab === 'heroes'
        ? el('div', { className: 'filter-group' }, factionSelect, raritySelect, sortSelect)
        : null
    );

    const grid = el('div', { className: 'collection-grid' });

    if (uiState.tab === 'heroes') {
      const filtered = HEROES.filter((hero) => {
        if (uiState.factionFilter !== 'All' && hero.faction !== uiState.factionFilter) return false;
        if (uiState.rarityFilter !== 'All' && hero.rarity !== uiState.rarityFilter) return false;
        return true;
      }).sort((a, b) => {
        const ownA = state.ownedHeroes[a.id];
        const ownB = state.ownedHeroes[b.id];
        if (uiState.sortBy === 'name') return a.name.localeCompare(b.name);
        if (uiState.sortBy === 'level') return (ownB ? ownB.level : 0) - (ownA ? ownA.level : 0);
        if (uiState.sortBy === 'power') {
          const pA = teamEngine.computePowerScore(teamEngine.computeHeroScaledStats(a, ownA));
          const pB = teamEngine.computePowerScore(teamEngine.computeHeroScaledStats(b, ownB));
          return pB - pA;
        }
        return (RARITY_RANK[b.rarity] || 0) - (RARITY_RANK[a.rarity] || 0);
      });

      filtered.forEach((hero) => {
        const owned = state.ownedHeroes[hero.id];
        if (!owned) {
          grid.appendChild(
            el(
              'article',
              { className: 'roster-card roster-card--unowned' },
              el('span', { className: 'summon-card__rarity', text: `${hero.rarity} · ${hero.faction}` }),
              el('div', { className: 'roster-card__silhouette', text: '?' }),
              el('span', { className: 'summon-card__meta', text: 'Unowned Hero' })
            )
          );
          return;
        }
        const scaled = teamEngine.computeHeroScaledStats(hero, owned);
        const power = teamEngine.computePowerScore(scaled);
        const getHeroOpts = () => {
          const latest = store.getState();
          const curOwned = latest.ownedHeroes[hero.id] || owned;
          return {
            card: hero,
            options: {
              level: curOwned.level,
              stats: teamEngine.computeHeroScaledStats(hero, curOwned),
              gold: latest.gold,
              onUpgrade: () => store.upgradeHeroWithGold(hero.id)
            }
          };
        };
        const cardBtn = el(
          'button',
          {
            className: `roster-card ${rarityClass(hero.rarity)}`,
            attrs: { type: 'button', 'aria-label': `Inspect ${hero.name}` },
            onClick: () => {
              const args = getHeroOpts();
              ns.ui.showAbilityBar(args.card, cardBtn, args.options);
            }
          },
          ns.getCardImage({ ...hero, level: owned.level, power }, { className: 'roster-card__art' }),
          el('span', { className: 'card-info-btn', attrs: { 'aria-hidden': 'true' }, text: 'i' })
        );
        if (ns.ui.bindAbilityHover) ns.ui.bindAbilityHover(cardBtn, getHeroOpts);
        grid.appendChild(cardBtn);
      });
    } else if (uiState.tab === 'supports') {
      SUPPORT_CARDS.forEach((card) => {
        const owned = state.ownedSupports[card.id];
        if (!owned) {
          grid.appendChild(
            el(
              'article',
              { className: 'roster-card roster-card--unowned' },
              el('span', { className: 'summon-card__rarity', text: `${card.rarity} · ${card.type}` }),
              el('div', { className: 'roster-card__silhouette', text: '?' }),
              el('span', { className: 'summon-card__meta', text: 'Unowned Support Card' })
            )
          );
          return;
        }
        const supBtn = el(
          'button',
          {
            className: `roster-card ${rarityClass(card.rarity)}`,
            attrs: { type: 'button', 'aria-label': `Inspect ${card.name}` },
            onClick: () => {
              ns.ui.showAbilityBar(card, supBtn, { level: owned.level });
            }
          },
          ns.getCardImage({ ...card, level: owned.level }, { className: 'roster-card__art' }),
          el('span', { className: 'card-info-btn', attrs: { 'aria-hidden': 'true' }, text: 'i' })
        );
        if (ns.ui.bindAbilityHover) ns.ui.bindAbilityHover(supBtn, { card, options: { level: owned.level } });
        grid.appendChild(supBtn);
      });
    } else if (uiState.tab === 'shop') {
      SUPPORT_CARDS.forEach((card) => {
        const price = card.rarity === 'Rare' ? 400 : 150;
        const canBuy = state.gold >= price;
        const owned = state.ownedSupports[card.id];
        const shopCard = el(
          'article',
          { className: `shop-card ${rarityClass(card.rarity)}` },
          ns.getCardImage({ ...card, kind: 'support', level: owned ? owned.level : 1 }, { className: 'shop-card__art' }),
          el('div', { className: 'shop-card__meta' },
            el('span', { className: 'summon-card__meta', text: `${card.type} · +${card.statBonus.percent}% ${formatStatLabel(card.statBonus.stat)}` }),
            el('span', { className: 'summon-card__meta', text: owned ? `Owned: ×${owned.copies} (Lv.${owned.level})` : 'Not yet owned' })
          ),
          el('button', {
            className: 'oath-btn oath-btn--primary shop-card__buy',
            attrs: { type: 'button', ...(canBuy ? {} : { disabled: 'true' }) },
            text: `Buy (${price} Gold)`,
            onClick: () => {
              const res = store.buySupportWithGold(card.id);
              if (!res.ok) {
                uiState.teamAlert = res.message;
                rerender();
              } else {
                uiState.teamAlert = '';
              }
            }
          })
        );
        grid.appendChild(shopCard);
      });
    }

    rootWrapper.appendChild(banner);
    rootWrapper.appendChild(telemetry);
    rootWrapper.appendChild(teamBuilderCard);
    rootWrapper.appendChild(controlsBar);
    rootWrapper.appendChild(grid);
    rootWrapper.appendChild(dialogEl);

    return rootWrapper;
  }

  ns.views = ns.views || {};
  ns.views.collection = renderCollectionView;
})(window);
