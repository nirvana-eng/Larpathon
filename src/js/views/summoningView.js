/* ==========================================================================
   Eclipse Oath: Focus Siege — Summoning Altar & Cinematic Pack Opening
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

  const RARITY_RANK = { Common: 0, Rare: 1, Epic: 2, Legendary: 3 };
  const RARITY_COLORS = {
    Common: '#b7bcc9',
    Rare: '#4e9fff',
    Epic: '#b65aff',
    Legendary: '#ffd35d'
  };

  function rarityClass(rarity) {
    return `rarity-${String(rarity || 'common').toLowerCase()}`;
  }

  function prefersReducedMotion() {
    return Boolean(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Lightweight procedural Web Audio synthesizer (no external audio assets)
  const packAudio = (() => {
    let ctx = null;
    function getCtx() {
      if (ns.store.getState().preferences.soundMuted) return null;
      const AudioCtor = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtor) return null;
      if (!ctx) ctx = new AudioCtor();
      if (ctx.state === 'suspended') ctx.resume().catch(() => { });
      return ctx;
    }

    function playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
      const ac = getCtx();
      if (!ac) return;
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    function playTear() {
      const ac = getCtx();
      if (!ac) return;
      const len = Math.floor(ac.sampleRate * 0.22);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, ac.currentTime);
      filter.frequency.exponentialRampToValueAtTime(3200, ac.currentTime + 0.2);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.14, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.22);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start();
    }

    function playFlip(rarity) {
      playTone(260, 0.08, 'triangle', 0.05, 0);
      if (rarity === 'Common') {
        playTone(440, 0.16, 'sine', 0.05, 0.04);
      } else if (rarity === 'Rare') {
        playTone(523.25, 0.2, 'sine', 0.07, 0.04);
        playTone(659.25, 0.26, 'sine', 0.07, 0.12);
      } else if (rarity === 'Epic') {
        playTone(440, 0.25, 'triangle', 0.08, 0.04);
        playTone(659.25, 0.3, 'sine', 0.08, 0.12);
        playTone(880, 0.38, 'sine', 0.08, 0.2);
      } else if (rarity === 'Legendary') {
        playTone(130.81, 0.5, 'triangle', 0.1, 0.02);
        playTone(523.25, 0.25, 'sine', 0.08, 0.06);
        playTone(659.25, 0.25, 'sine', 0.08, 0.15);
        playTone(783.99, 0.3, 'sine', 0.09, 0.24);
        playTone(1046.5, 0.55, 'sine', 0.1, 0.34);
      }
    }

    return { playTear, playFlip };
  })();

  function triggerRevealFx(rarity, stageEl) {
    const flashEl = document.getElementById('summon-flash');
    if (rarity !== 'Epic' && rarity !== 'Legendary') return;
    const isLeg = rarity === 'Legendary';

    if (flashEl) {
      flashEl.className = 'summon-flash';
      void flashEl.offsetWidth;
      flashEl.classList.add(isLeg ? 'is-legendary' : 'is-epic');
    }

    if (stageEl && isLeg && !prefersReducedMotion()) {
      stageEl.classList.remove('summon-shake');
      void stageEl.offsetWidth;
      stageEl.classList.add('summon-shake');
    }
  }

  function renderSummoningView(state, { sectionMeta, onNavigate, registerCleanup }) {
    const { summonEngine, store } = ns;
    const inv = state.packInventory;
    const activeSummon = state.activeSummonSession;
    const odds = summonEngine.getAdjustedOdds(state.luck);
    const pity = state.pityCounter || 0;
    const pityPct = Math.min(100, Math.round((pity / summonEngine.PITY_THRESHOLD) * 100));

    let autoTimer = null;
    let holdTimer = null;
    let fxRaf = null;
    if (registerCleanup) {
      registerCleanup(() => {
        if (autoTimer) clearTimeout(autoTimer);
        if (holdTimer) clearInterval(holdTimer);
        if (fxRaf) cancelAnimationFrame(fxRaf);
        if (ns.ui.hideAbilityBar) ns.ui.hideAbilityBar();
      });
    }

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

    if (activeSummon) {
      const revealPanel = buildRevealPanel(activeSummon, { onNavigate });
      return el('div', { className: 'view-enter' }, banner, telemetry, pityCard, revealPanel);
    }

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

    const confirmDialog = el('dialog', { className: 'oath-dialog pack-confirm-dialog' });

    function openConfirmDialog(group) {
      const label = getPackLabel(group);
      const guarantee = getGuaranteeLabel(group) || 'Standard drop rates';
      confirmDialog.replaceChildren(
        el(
          'div',
          { className: 'oath-dialog__inner' },
          el(
            'div',
            { className: 'oath-dialog__head' },
            el(
              'div',
              null,
              el('span', { className: 'summon-card__rarity', text: 'CONFIRM SUMMONING' }),
              el('h2', { text: label })
            ),
            el('button', {
              className: 'oath-btn oath-btn--secondary',
              attrs: { type: 'button' },
              text: 'Cancel',
              onClick: () => closeConfirmDialog()
            })
          ),
          el(
            'div',
            { className: 'oath-dialog__stats' },
            el('div', { className: 'dialog-stat-box' }, el('div', { className: 'dialog-stat-box__label', text: 'Cards' }), el('div', { className: 'dialog-stat-box__val', text: group.cards })),
            el('div', { className: 'dialog-stat-box' }, el('div', { className: 'dialog-stat-box__label', text: 'Luck' }), el('div', { className: 'dialog-stat-box__val', text: formatLuck(state.luck) })),
            el('div', { className: 'dialog-stat-box' }, el('div', { className: 'dialog-stat-box__label', text: 'Pity' }), el('div', { className: 'dialog-stat-box__val', text: `${pity}/100` }))
          ),
          el('p', { className: 'portal-card__desc', text: `Guarantee: ${guarantee}` }),
          el(
            'div',
            { className: 'reveal-toolbar__actions' },
            createOathButton({
              label: 'Open Pack',
              variant: 'primary',
              icon: 'summoning',
              onClick: () => {
                closeConfirmDialog();
                summonEngine.openPack(group.packId);
              }
            }),
            createOathButton({
              label: 'Cancel',
              variant: 'secondary',
              onClick: () => closeConfirmDialog()
            })
          )
        )
      );
      if (typeof confirmDialog.showModal === 'function') confirmDialog.showModal();
      else confirmDialog.setAttribute('open', '');
    }

    function closeConfirmDialog() {
      if (typeof confirmDialog.close === 'function') confirmDialog.close();
      else confirmDialog.removeAttribute('open');
    }

    // Group identical packs
    const groups = new Map();
    (Array.isArray(inv) ? inv : []).forEach((pack) => {
      if (!pack || typeof pack !== 'object') return;
      const cards = Math.max(1, Math.round(Number(pack.cards)) || 10);
      const isDemo = Boolean(pack.isDemo);
      const guaranteeEpicPlus = !isDemo && Boolean(pack.guaranteeEpicPlus);
      const guaranteeRarePlus = !isDemo && (guaranteeEpicPlus || Boolean(pack.guaranteeRarePlus));
      const key = `${cards}|${isDemo ? 'demo' : 'standard'}|${guaranteeEpicPlus ? 'epic' : guaranteeRarePlus ? 'rare' : 'none'}`;
      const existing = groups.get(key);
      if (existing) existing.count += 1;
      else groups.set(key, { count: 1, packId: pack.id, cards, isDemo, guaranteeRarePlus, guaranteeEpicPlus });
    });

    const packGroups = Array.from(groups.values()).sort((a, b) => {
      if (a.isDemo !== b.isDemo) return a.isDemo ? 1 : -1;
      if (a.cards !== b.cards) return a.cards - b.cards;
      return Number(b.guaranteeEpicPlus) - Number(a.guaranteeEpicPlus) || Number(b.guaranteeRarePlus) - Number(a.guaranteeRarePlus);
    });

    const tiles = packGroups.map((group) => {
      const label = getPackLabel(group);
      const guarantee = getGuaranteeLabel(group);
      return el(
        'article',
        { className: 'pack-tile pack-tile--available' },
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
        createOathButton({
          label: `Open ${label}`,
          variant: 'primary',
          icon: 'summoning',
          onClick: () => openConfirmDialog(group)
        })
      );
    });

    const packGrid = el('section', { className: 'pack-open-grid', attrs: { 'aria-label': 'Available Card Packs' } }, tiles);
    return el('div', { className: 'view-enter' }, banner, telemetry, pityCard, packGrid, confirmDialog);

    function buildRevealPanel(summonSession, { onNavigate: goTo }) {
      ns.preloadCardImages(summonSession.cards);
      const stageWrapper = el('section', { className: 'pack-stage', attrs: { 'aria-label': 'Pack Reveal Stage' } });
      const fxCanvas = el('canvas', { className: 'pack-fx-canvas', attrs: { 'aria-hidden': 'true' } });
      const particles = [];
      let autoRevealing = false;

      function showAbilityFor(card, anchor) {
        const cardData = card.kind === 'support'
          ? ns.supportDb.getSupportById(card.id)
          : ns.heroDb.getHeroById(card.id);
        if (!cardData) return;
        ns.ui.showAbilityBar(cardData, anchor, { level: card.levelAfter || 1 });
      }

      function spawnBurst(color, count = 28) {
        if (prefersReducedMotion() || !fxCanvas.getContext) return;
        const w = fxCanvas.width = fxCanvas.offsetWidth || 600;
        const h = fxCanvas.height = fxCanvas.offsetHeight || 420;
        for (let i = 0; i < count; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.5 + Math.random() * 5.5;
          particles.push({
            x: w / 2,
            y: h / 2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            size: 2 + Math.random() * 4,
            alpha: 1,
            color
          });
        }
        if (!fxRaf) {
          const ctx = fxCanvas.getContext('2d');
          const tick = () => {
            ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
            for (let i = particles.length - 1; i >= 0; i -= 1) {
              const p = particles[i];
              p.x += p.vx;
              p.y += p.vy;
              p.vy += 0.08;
              p.alpha -= 0.022;
              if (p.alpha <= 0) {
                particles.splice(i, 1);
                continue;
              }
              ctx.globalAlpha = p.alpha;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
            if (particles.length > 0) fxRaf = requestAnimationFrame(tick);
            else fxRaf = null;
          };
          fxRaf = requestAnimationFrame(tick);
        }
      }

      function makeMuteButton() {
        const muted = store.getState().preferences.soundMuted;
        const btn = el('button', {
          className: 'oath-btn oath-btn--secondary pack-mute-btn',
          attrs: { type: 'button', 'aria-pressed': String(muted) },
          text: muted ? '🔇 Muted' : '🔊 Sound',
          onClick: () => {
            const next = store.toggleSoundMuted();
            btn.textContent = next ? '🔇 Muted' : '🔊 Sound';
            btn.setAttribute('aria-pressed', String(next));
          }
        });
        return btn;
      }

      function renderStage() {
        if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
        if (holdTimer) { clearInterval(holdTimer); holdTimer = null; }

        const current = store.getState().activeSummonSession || summonSession;
        const unrevealed = current.cards.filter((c) => !c.revealed);

        // 1. Sealed Pack Stage
        if (!current.packTorn && unrevealed.length > 0) {
          let tearProgress = 0;
          let dragging = false;
          let startX = 0;

          const packEl = el('div', { className: 'sealed-pack' },
            el('div', {
              className: 'sealed-pack__tear-zone',
              attrs: { role: 'slider', 'aria-label': 'Drag across or hold to tear open pack', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 },
              text: '⟶ DRAG OR HOLD TO TEAR ⟶'
            }),
            el('div', { className: 'sealed-pack__body' },
              el('span', { className: 'sealed-pack__sigil', text: '✦' }),
              el('strong', { className: 'sealed-pack__title', text: current.packLabel }),
              el('span', { className: 'sealed-pack__sub', text: `${current.cardCount} Cards Sealed` })
            )
          );

          const tearZone = packEl.querySelector('.sealed-pack__tear-zone');

          function completeTear() {
            if (holdTimer) { clearInterval(holdTimer); holdTimer = null; }
            dragging = false;
            packEl.classList.add('is-tearing');
            packAudio.playTear();
            spawnBurst('#ffd35d', 42);
            summonEngine.markPackTorn();
            current.packTorn = true;
            setTimeout(() => renderStage(), prefersReducedMotion() ? 0 : 320);
          }

          function updateTear(pct) {
            tearProgress = Math.max(0, Math.min(1, pct));
            packEl.style.setProperty('--tear', tearProgress.toFixed(2));
            tearZone.setAttribute('aria-valuenow', String(Math.round(tearProgress * 100)));
            if (tearProgress >= 0.65) completeTear();
          }

          tearZone.addEventListener('pointerdown', (e) => {
            dragging = true;
            startX = e.clientX || 0;
            if (tearZone.setPointerCapture && e.pointerId !== undefined) {
              try { tearZone.setPointerCapture(e.pointerId); } catch (_err) { }
            }
            // Tap-and-hold support for mobile
            holdTimer = setInterval(() => {
              if (!dragging) return;
              updateTear(tearProgress + 0.14);
            }, 75);
          });

          tearZone.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const width = tearZone.offsetWidth || 200;
            const dx = Math.abs((e.clientX || 0) - startX);
            if (dx > 10) updateTear(Math.max(tearProgress, dx / width));
          });

          const endDrag = () => {
            dragging = false;
            if (holdTimer) { clearInterval(holdTimer); holdTimer = null; }
          };
          tearZone.addEventListener('pointerup', endDrag);
          tearZone.addEventListener('pointercancel', endDrag);

          const toolbar = el('div', { className: 'reveal-toolbar' },
            el('div', null,
              el('h2', { className: 'focus-panel__title', text: current.packLabel }),
              el('span', { className: 'mono-num', text: `${current.cardCount} Cards · Drag top edge or tap Open` })
            ),
            el('div', { className: 'reveal-toolbar__actions' },
              makeMuteButton(),
              createOathButton({ label: 'Open', variant: 'primary', icon: 'summoning', onClick: completeTear }),
              createOathButton({
                label: 'Skip to Summary',
                variant: 'secondary',
                onClick: () => {
                  const res = summonEngine.revealAllCards();
                  if (res) triggerRevealFx(res.highestRarity, stageWrapper);
                }
              })
            )
          );

          stageWrapper.replaceChildren(
            createBezelCard({ tone: 'gold', children: [toolbar, el('div', { className: 'pack-arena' }, fxCanvas, packEl)] })
          );
          return;
        }

        // 2. Stack Reveal Stage (one card at a time)
        if (unrevealed.length > 0) {
          const nextCard = unrevealed[0];
          const revealedCount = current.cardCount - unrevealed.length;
          let flippedCard = null;

          const cardData = nextCard.kind === 'support'
            ? ns.supportDb.getSupportById(nextCard.id)
            : ns.heroDb.getHeroById(nextCard.id);
          const frontArt = ns.getCardImage({ ...nextCard, ...(cardData || {}), level: nextCard.levelAfter }, { className: 'pack-flip-card__art' });

          const infoBtn = el('button', {
            className: 'card-info-btn',
            attrs: { type: 'button', 'aria-label': `Inspect ${nextCard.name} abilities` },
            text: 'i',
            onClick: (e) => {
              if (e && e.stopPropagation) e.stopPropagation();
              showAbilityFor(nextCard, cardFlipEl);
            }
          });

          const cardFlipEl = el('button', {
            className: `pack-flip-card ${rarityClass(nextCard.rarity)}`,
            attrs: { type: 'button', 'aria-label': `Reveal card ${revealedCount + 1} of ${current.cardCount}` }
          },
            el('div', { className: 'pack-flip-card__back' },
              el('span', { className: 'summon-card__rarity', text: 'Eclipse Oath' }),
              el('span', { className: 'sealed-pack__sigil', text: '✦' }),
              el('span', { className: 'summon-card__meta', text: 'Tap to Flip' })
            ),
            el('div', { className: 'pack-flip-card__front' },
              frontArt,
              infoBtn,
              nextCard.isNew ? el('span', { className: 'card-badge-new', text: 'NEW!' }) : null,
              nextCard.leveledUp
                ? el('span', { className: 'pack-flip-card__dup', text: `Level Up! (${nextCard.copiesAfter}×)` })
                : !nextCard.isNew
                  ? el('span', { className: 'pack-flip-card__dup', text: `Duplicate · ${nextCard.copiesAfter}×` })
                  : null
            )
          );

          // 3D pointer tilt
          cardFlipEl.addEventListener('pointermove', (e) => {
            if (prefersReducedMotion()) return;
            const r = cardFlipEl.getBoundingClientRect();
            if (!r.width || !r.height) return;
            const x = ((e.clientX - r.left) / r.width - 0.5) * 20;
            const y = ((e.clientY - r.top) / r.height - 0.5) * -20;
            cardFlipEl.style.setProperty('--rx', y.toFixed(1) + 'deg');
            cardFlipEl.style.setProperty('--ry', x.toFixed(1) + 'deg');
          });
          cardFlipEl.addEventListener('pointerleave', () => {
            cardFlipEl.style.setProperty('--rx', '0deg');
            cardFlipEl.style.setProperty('--ry', '0deg');
          });

          function doFlip() {
            if (flippedCard) {
              renderStage();
              return;
            }
            flippedCard = summonEngine.revealCard(nextCard.index);
            if (!flippedCard) return;
            cardFlipEl.classList.add('is-flipped');
            if (flippedCard.rarity === 'Legendary') cardFlipEl.classList.add('is-holo-legendary');
            packAudio.playFlip(flippedCard.rarity);
            if (flippedCard.rarity !== 'Common') {
              spawnBurst(RARITY_COLORS[flippedCard.rarity] || '#fff', flippedCard.rarity === 'Legendary' ? 50 : 24);
            }
            triggerRevealFx(flippedCard.rarity, stageWrapper);
            if (autoRevealing) {
              const isLarge = current.cardCount >= 20;
              const delay = flippedCard.rarity === 'Legendary' ? 1650
                : flippedCard.rarity === 'Epic' ? 1200
                  : flippedCard.rarity === 'Rare' ? 850
                    : isLarge ? 320 : 650;
              autoTimer = setTimeout(renderStage, prefersReducedMotion() ? 180 : delay);
            }
          }

          cardFlipEl.addEventListener('click', doFlip);

          const autoBtn = createOathButton({
            label: autoRevealing ? 'Pause Auto' : 'Auto-reveal',
            variant: autoRevealing ? 'secondary' : 'primary',
            onClick: () => {
              autoRevealing = !autoRevealing;
              autoBtn.textContent = autoRevealing ? 'Pause Auto' : 'Auto-reveal';
              if (autoRevealing) doFlip();
              else if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
            }
          });

          const toolbar = el('div', { className: 'reveal-toolbar' },
            el('div', null,
              el('h2', { className: 'focus-panel__title', text: `${current.packLabel}` }),
              el('span', { className: 'mono-num', text: `${revealedCount} / ${current.cardCount} Revealed` })
            ),
            el('div', { className: 'reveal-toolbar__actions' },
              makeMuteButton(),
              autoBtn,
              createOathButton({
                label: 'Skip to Summary',
                variant: 'secondary',
                onClick: () => {
                  autoRevealing = false;
                  const res = summonEngine.revealAllCards();
                  if (res) triggerRevealFx(res.highestRarity, stageWrapper);
                }
              })
            )
          );

          const stack = el('div', { className: 'pack-stack' },
            unrevealed.length > 1 ? el('div', { className: 'pack-stack__backdrop', attrs: { 'aria-hidden': 'true' } }) : null,
            cardFlipEl
          );

          stageWrapper.replaceChildren(
            createBezelCard({ tone: 'gold', children: [toolbar, el('div', { className: 'pack-arena' }, fxCanvas, stack)] })
          );

          if (autoRevealing) {
            autoTimer = setTimeout(doFlip, prefersReducedMotion() ? 120 : 240);
          }
          return;
        }

        // 3. Summary Grid (all cards revealed)
        const newCount = current.cards.filter((c) => c.isNew).length;
        const bestPull = current.cards.slice().sort((a, b) => (RARITY_RANK[b.rarity] || 0) - (RARITY_RANK[a.rarity] || 0))[0];
        const counts = { Legendary: 0, Epic: 0, Rare: 0, Common: 0 };
        current.cards.forEach((c) => { counts[c.rarity] = (counts[c.rarity] || 0) + 1; });

        const summaryBar = el('div', { className: 'pack-summary-bar' },
          el('span', { className: 'status-pill status-pill--emerald', text: `${newCount} New` }),
          bestPull ? el('span', { className: 'status-pill status-pill--gold', text: `Best Pull: ${bestPull.name} (${bestPull.rarity})` }) : null,
          counts.Legendary ? el('span', { className: 'status-pill status-pill--gold', text: `${counts.Legendary} Legendary` }) : null,
          counts.Epic ? el('span', { className: 'status-pill status-pill--crimson', text: `${counts.Epic} Epic` }) : null,
          counts.Rare ? el('span', { className: 'status-pill', text: `${counts.Rare} Rare` }) : null
        );

        const summaryGrid = el('div', { className: 'reveal-grid' },
          current.cards.map((card) => {
            const cardData = card.kind === 'support' ? ns.supportDb.getSupportById(card.id) : ns.heroDb.getHeroById(card.id);
            const art = ns.getCardImage({ ...card, ...(cardData || {}), level: card.levelAfter }, { className: 'summon-card__art' });
            const cardEl = el('article', { className: `summon-card summon-card--revealed ${rarityClass(card.rarity)}` },
              art,
              el('button', {
                className: 'card-info-btn',
                attrs: { type: 'button', 'aria-label': `Inspect ${card.name} abilities` },
                text: 'i',
                onClick: () => showAbilityFor(card, cardEl)
              }),
              card.isNew ? el('span', { className: 'card-badge-new', text: 'NEW!' }) : null,
              card.leveledUp ? el('span', { className: 'card-badge-lvl', text: 'Lv.Up!' }) : null
            );
            return cardEl;
          })
        );

        const hasMorePacks = store.getState().packTokens > 0;
        const toolbar = el('div', { className: 'reveal-toolbar' },
          el('div', null,
            el('h2', { className: 'focus-panel__title', text: `${current.packLabel} Summary` }),
            el('span', { className: 'mono-num', text: `${current.cardCount} / ${current.cardCount} Revealed` })
          ),
          el('div', { className: 'reveal-toolbar__actions' },
            makeMuteButton(),
            hasMorePacks ? createOathButton({
              label: 'Open Another',
              variant: 'primary',
              icon: 'summoning',
              onClick: () => summonEngine.finishSummonSession()
            }) : null,
            createOathButton({
              label: 'Collection',
              variant: 'secondary',
              icon: 'collection',
              onClick: () => { summonEngine.finishSummonSession(); goTo('collection'); }
            }),
            createOathButton({
              label: 'Build Team',
              variant: hasMorePacks ? 'secondary' : 'primary',
              icon: 'collection',
              onClick: () => { summonEngine.finishSummonSession(); goTo('collection'); }
            })
          )
        );

        stageWrapper.replaceChildren(
          createBezelCard({ tone: 'gold', children: [toolbar, summaryBar, summaryGrid] })
        );
      }

      renderStage();
      return stageWrapper;
    }
  }

  ns.views = ns.views || {};
  ns.views.summoning = renderSummoningView;
})(window);
