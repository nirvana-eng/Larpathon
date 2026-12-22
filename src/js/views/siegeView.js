/* Eclipse Oath: Focus Siege map and automatic arena. */
(function (root) {
  'use strict';
  const ns = root.EclipseOath = root.EclipseOath || {};
  const { el, createSectionBanner, createStatCrest, createOathButton } = ns.ui;
  const engine = ns.siegeEngine;

  function renderSiegeView(state, { sectionMeta, onNavigate, registerCleanup }) {
    let summary = ns.teamEngine.computeTeamSummary(state);
    let progress = state.siegeProgress || { unlockedStage: 1, claimedRewards: [] };
    let battle = null;
    let floating = null;
    let activeCardId = null;
    let lastEvent = null;
    let viewNode = null;
    let timer = null;
    let fxRaf = null;
    let speed = 1;
    let running = false;
    const prevHp = new Map();

    const FACTION_COLORS = {
      Humans: '#e8bd69',
      Elementals: '#2ad4c9',
      Demons: '#e63956',
      Angels: '#fff1c4',
      'Urban Legends': '#b66eff'
    };

    function appendClean(parent, ...nodes) {
      nodes.flat().forEach((n) => {
        if (n !== null && n !== undefined && n !== false) parent.appendChild(n);
      });
    }

    function reducedMotion() {
      return Boolean(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function clearFlights() {
      document.querySelectorAll('.battle-card--flight').forEach((node) => node.remove());
    }

    if (registerCleanup) {
      registerCleanup(() => {
        running = false;
        if (timer) clearTimeout(timer);
        if (fxRaf) cancelAnimationFrame(fxRaf);
        if (ns.ui.hideAbilityBar) ns.ui.hideAbilityBar();
        clearFlights();
      });
    }

    const shell = el('section', { className: 'siege-game-shell' });
    const banner = createSectionBanner({
      eyebrow: sectionMeta.eyebrow,
      title: sectionMeta.label,
      subtitle: 'Defend your focus across five enemy siege fronts.',
      actionNode: createOathButton({ label: 'Prepare Team', variant: 'secondary', navSection: 'collection', onClick: () => onNavigate('collection') })
    });
    const telemetry = el('section', { className: 'chamber-telemetry', attrs: { 'aria-label': 'Siege Readiness' } });

    function updateTelemetry() {
      const latest = ns.store.getState();
      summary = ns.teamEngine.computeTeamSummary(latest);
      progress = latest.siegeProgress || { unlockedStage: 1, claimedRewards: [] };
      telemetry.replaceChildren(
        createStatCrest({ label: 'Vanguard Ready', value: summary.assignedHeroesCount + ' / 3', hint: summary.assignedHeroesCount ? 'Saved formation deployed' : 'Assign heroes to begin', icon: 'siege', tone: 'crimson', mono: true }),
        createStatCrest({ label: 'Stage Unlocked', value: progress.unlockedStage + ' / 5', hint: 'Siege progress saved', icon: 'collection', mono: true }),
        createStatCrest({ label: 'Gold', value: latest.gold, hint: 'Upgrade & Shop currency', icon: 'token', tone: 'gold', mono: true }),
        createStatCrest({ label: 'Battle Rewards', value: (progress.claimedRewards || []).length, hint: 'Victories claimed', icon: 'luck', tone: 'emerald', mono: true })
      );
    }

    function hpBar(unit, id) {
      const outer = el('span', { className: 'battle-hp' });
      const fill = el('span', { className: 'battle-hp__fill' });
      const nextPct = Math.max(0, Math.min(100, Math.round((unit.hp / unit.maxHp) * 100)));
      const oldPct = prevHp.has(id) ? prevHp.get(id) : nextPct;
      fill.style.width = oldPct + '%';
      if (oldPct !== nextPct) {
        requestAnimationFrame(() => { fill.style.width = nextPct + '%'; });
      }
      prevHp.set(id, nextPct);
      outer.appendChild(fill);
      return outer;
    }

    function drawMap() {
      if (ns.ui.hideAbilityBar) ns.ui.hideAbilityBar();
      clearFlights();
      shell.classList.remove('siege-game-shell--battle');
      if (viewNode) viewNode.classList.remove('siege-view--battle');
      updateTelemetry();
      shell.replaceChildren();
      if (!summary.assignedHeroesCount) {
        shell.appendChild(
          el('div', { className: 'siege-empty' },
            el('span', { className: 'siege-empty__sigil', text: '✦' }),
            el('h2', { text: 'The gates await your vanguard' }),
            el('p', { text: 'Save at least one hero in the Team Builder to enter the Siege.' }),
            createOathButton({ label: 'Open Team Builder', variant: 'primary', navSection: 'collection', onClick: () => onNavigate('collection') })
          )
        );
        return;
      }
      shell.appendChild(
        el('div', { className: 'siege-map-heading' },
          el('div', {}, el('span', { className: 'siege-kicker', text: 'THE FIVE FRONTS' }), el('h2', { text: 'Choose your siege' })),
          el('span', { className: 'siege-map-heading__reward', text: 'Victory · Gold + Luck' })
        )
      );
      const map = el('div', { className: 'siege-stage-grid' });
      engine.STAGES.forEach((stage) => {
        const locked = stage.id > progress.unlockedStage;
        const card = el(
          'article',
          { className: 'siege-stage' + (locked ? ' siege-stage--locked' : '') + (stage.boss ? ' siege-stage--boss' : '') },
          el('span', { className: 'siege-stage__number', text: '0' + stage.id }),
          el('span', { className: 'siege-stage__state', text: locked ? 'SEALED' : stage.id < progress.unlockedStage ? 'CLEARED' : 'READY' }),
          el('h3', { text: stage.name }),
          el('p', { text: stage.waves + (stage.waves === 1 ? ' wave' : ' waves') + (stage.boss ? ' · Eclipse boss' : ' · Focus enemy') }),
          createOathButton({ label: locked ? 'Locked' : 'Start Battle', variant: locked ? 'secondary' : 'primary', onClick: () => { if (!locked) start(stage.id); } })
        );
        if (locked) card.setAttribute('aria-disabled', 'true');
        map.appendChild(card);
      });
      shell.appendChild(map);
    }

    function unitArt(card, className) {
      return ns.getCardImage ? ns.getCardImage(card, { className, showCaption: false, showBadges: false }) : el('div', { className: 'battle-placeholder', text: (card.name || '?').charAt(0) });
    }

    function start(stage) {
      if (timer) clearTimeout(timer);
      clearFlights();
      prevHp.clear();
      const latestTeam = ns.teamEngine.computeTeamSummary(ns.store.getState());
      if (!latestTeam.assignedHeroesCount) {
        battle = null;
        drawMap();
        return;
      }
      battle = engine.startBattle(latestTeam, stage);
      battle.vsShown = false;
      battle.paused = false;
      battle.rewarded = false;
      floating = null;
      activeCardId = null;
      lastEvent = null;
      speed = 1;
      running = true;
      if (root.scrollTo) root.scrollTo({ top: 0, behavior: 'auto' });
      renderBattle();
      scheduleNext(700);
    }

    function rewardVictory() {
      if (!battle || battle.rewarded) return;
      battle.rewarded = true;
      ns.store.awardSiegeVictory(battle.stage, battle.id, { silent: true });
      progress = ns.store.getState().siegeProgress || progress;
    }

    function scheduleNext(delay) {
      if (!running || !battle || battle.paused || battle.result) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(step, delay);
    }

    function step() {
      if (!running || !battle || battle.paused || battle.result) return;
      const event = engine.advanceBattle(battle);
      if (event.roundStarted) {
        floating = null;
        activeCardId = null;
        lastEvent = null;
        renderBattle();
        scheduleNext(600 / speed);
        return;
      }
      lastEvent = event;
      activeCardId = event.card ? event.card.id : null;
      if (event.actor && event.target && event.card) animateCard(event);
      if (event.outcome && event.target) {
        floating = {
          id: event.side === 'enemy' ? event.target.id : event.target.hero.id,
          side: event.side,
          counter: Boolean(event.outcome.counter),
          amount: event.outcome.damage || event.outcome.heal || 0,
          type: event.outcome.heal ? 'heal' : 'damage',
          special: Boolean(event.outcome.special || ['Epic', 'Legendary'].includes(event.card?.rarity))
        };
      } else {
        floating = null;
      }
      renderBattle();
      if (battle.result) {
        running = false;
        return;
      }
      scheduleNext(850 / speed);
    }

    function animateCard(event) {
      const from = shell.querySelector('[data-card-id="' + event.card.id + '"]');
      const targetId = event.side === 'enemy' ? event.target.id : event.target.hero.id;
      const destination = shell.querySelector('[data-target-id="' + targetId + '"]');
      if (!from || !destination || !from.animate) return;
      const a = from.getBoundingClientRect();
      const b = destination.getBoundingClientRect();
      if (!a.width || !b.width) return;
      const flight = from.cloneNode(true);
      flight.classList.add('battle-card--flight');
      Object.assign(flight.style, {
        position: 'fixed',
        left: a.left + 'px',
        top: a.top + 'px',
        width: a.width + 'px',
        height: a.height + 'px',
        margin: '0',
        zIndex: '1000',
        pointerEvents: 'none'
      });
      document.body.appendChild(flight);
      const motion = flight.animate(
        [
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: 'translate(' + (b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(.45)', opacity: 0.15 }
        ],
        { duration: Math.max(140, Math.min(390, 390 / speed)), easing: 'cubic-bezier(.2,.75,.25,1)' }
      );
      motion.onfinish = () => flight.remove();
      motion.oncancel = () => flight.remove();
    }

    function pause() {
      if (!battle || battle.result) return;
      battle.paused = !battle.paused;
      if (battle.paused && timer) {
        clearTimeout(timer);
        timer = null;
      }
      renderBattle();
      if (!battle.paused) scheduleNext(250 / speed);
    }

    function skip() {
      if (!battle || battle.result) return;
      if (timer) clearTimeout(timer);
      if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = null; }
      running = false;
      clearFlights();
      engine.simulateBattle(battle);
      floating = null;
      activeCardId = null;
      lastEvent = null;
      renderBattle();
    }

    function playAttackCanvasFx(arena, event) {
      if (!event || !event.actor || !event.target || reducedMotion()) return;
      const canvas = arena.querySelector('.battle-fx-canvas');
      if (!canvas || !canvas.getContext) return;
      const actorId = event.actor.hero ? event.actor.hero.id : event.actor.id;
      const targetId = event.target.hero ? event.target.hero.id : event.target.id;
      const fromEl = arena.querySelector('[data-target-id="' + actorId + '"]');
      const toEl = arena.querySelector('[data-target-id="' + targetId + '"]');
      if (!fromEl || !toEl) return;

      const ar = arena.getBoundingClientRect();
      const fr = fromEl.getBoundingClientRect();
      const tr = toEl.getBoundingClientRect();
      if (!ar.width || !fr.width || !tr.width) return;

      const w = canvas.width = ar.width;
      const h = canvas.height = ar.height;
      const sx = fr.left - ar.left + fr.width / 2;
      const sy = fr.top - ar.top + fr.height / 2;
      const tx = tr.left - ar.left + tr.width / 2;
      const ty = tr.top - ar.top + tr.height / 2;

      const role = event.actor.hero ? event.actor.hero.role : 'Brute';
      const faction = event.actor.hero ? event.actor.hero.faction : null;
      const color = event.outcome?.heal ? '#44e68f' : (FACTION_COLORS[faction] || '#ff5b77');
      const dur = Math.max(120, Math.round(440 / speed));
      const start = performance.now ? performance.now() : Date.now();
      const ctx = canvas.getContext('2d');
      const sparks = [];
      const count = event.target.hp <= 0 ? 28 : event.outcome?.counter ? 22 : 14;
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1 + Math.random() * 4;
        sparks.push({ x: tx, y: ty, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - (event.outcome?.heal ? 2.2 : 0.4), size: 2 + Math.random() * 3 });
      }

      if (fxRaf) cancelAnimationFrame(fxRaf);
      const tick = (now) => {
        const t = Math.min(1, ((now || Date.now()) - start) / dur);
        ctx.clearRect(0, 0, w, h);

        if (event.outcome?.heal) {
          sparks.forEach((p) => {
            p.x += p.vx * 0.4;
            p.y += p.vy;
            ctx.globalAlpha = 1 - t;
            ctx.fillStyle = '#44e68f';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          });
        } else if (role === 'Mage' || role === 'Reality Breaker' || role === 'Archer') {
          const px = sx + (tx - sx) * Math.min(1, t * 1.4);
          const py = sy + (ty - sy) * Math.min(1, t * 1.4);
          ctx.globalAlpha = 1 - t * 0.3;
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          if (role === 'Archer') {
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(px - (tx - sx) * 0.1, py - (ty - sy) * 0.1);
            ctx.lineTo(px, py);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(px, py, 7, 0, Math.PI * 2);
            ctx.fill();
          }
          if (t > 0.5) {
            sparks.forEach((p) => {
              p.x += p.vx;
              p.y += p.vy;
              ctx.globalAlpha = Math.max(0, 1 - (t - 0.5) * 2);
              ctx.fillStyle = color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
            });
          }
        } else if (role === 'Assassin') {
          ctx.globalAlpha = 1 - t;
          ctx.strokeStyle = color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(tx - 28, ty + 28);
          ctx.lineTo(tx + 28, ty - 28);
          ctx.stroke();
          sparks.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          });
        } else {
          // Brute / Sovereign / Enemy slam + dust burst
          sparks.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            ctx.globalAlpha = 1 - t;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 1.2, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.globalAlpha = 1;
        if (t < 1) fxRaf = requestAnimationFrame(tick);
        else { ctx.clearRect(0, 0, w, h); fxRaf = null; }
      };
      fxRaf = requestAnimationFrame(tick);
    }

    function targetFeedback(id, side) {
      if (!floating || floating.id !== id || floating.side !== side) return null;
      const cls = 'battle-float battle-float--' + floating.type + (floating.counter ? ' battle-float--counter' : '');
      return el('span', {
        className: cls,
        text: (floating.counter ? 'COUNTER! ' : '') + (floating.type === 'damage' ? '−' : '+') + floating.amount
      });
    }

    function renderBattle() {
      shell.classList.add('siege-game-shell--battle');
      if (viewNode) viewNode.classList.add('siege-view--battle');
      shell.replaceChildren();

      if (battle.result) {
        if (ns.ui.hideAbilityBar) ns.ui.hideAbilityBar();
        clearFlights();
        if (battle.result === 'victory') rewardVictory();
        const stageName = engine.STAGES[battle.stage - 1].name;
        const counter = battle.heroes.find((hero) => hero.hero.counterEnemy === stageName);
        shell.appendChild(
          el('section', { className: 'battle-result battle-result--' + battle.result },
            el('span', { className: 'battle-result__sigil', text: battle.result === 'victory' ? '✦' : '☾' }),
            el('span', { className: 'siege-kicker', text: battle.result === 'victory' ? 'FRONT SECURED' : 'VANGUARD FALLEN' }),
            el('h2', { text: battle.result === 'victory' ? 'Victory' : 'Defeat' }),
            el('p', {
              text: battle.result === 'victory'
                ? 'The enemy front is broken. Your reward is sealed to the Sanctum.'
                : 'The Siege holds. ' + (counter ? 'Your ' + counter.hero.name + ' counters ' + stageName + ' (2× damage); protect that hero and retry.' : 'Tip: Deploy a hero that counters ' + stageName + ' for 2× damage, or upgrade your team.')
            }),
            battle.result === 'victory'
              ? el('div', { className: 'battle-reward' }, el('b', { text: '+' + battle.stage * 100 + ' Gold' }), el('b', { text: '+1 Luck' }))
              : null,
            el('div', { className: 'battle-result__actions' },
              createOathButton({
                label: battle.result === 'victory' && battle.stage < 5 ? 'Next Stage' : battle.result === 'victory' ? 'Return to Siege Map' : 'Retry Stage',
                variant: 'primary',
                onClick: () => {
                  if (battle.result === 'victory' && battle.stage < 5) start(battle.stage + 1);
                  else if (battle.result === 'victory') { battle = null; drawMap(); }
                  else start(battle.stage);
                }
              }),
              battle.result === 'defeat'
                ? createOathButton({
                  label: 'Team Builder',
                  variant: 'secondary',
                  navSection: 'collection',
                  onClick: () => { if (timer) clearTimeout(timer); running = false; battle = null; onNavigate('collection'); }
                })
                : null,
              createOathButton({
                label: 'Siege Map',
                variant: 'secondary',
                onClick: () => { if (timer) clearTimeout(timer); running = false; battle = null; drawMap(); }
              })
            )
          )
        );
        return;
      }

      const stage = engine.STAGES[battle.stage - 1];
      const showIntro = !battle.vsShown;
      battle.vsShown = true;

      const top = el('header', { className: 'battle-topbar' },
        el('div', { className: 'battle-topbar__chapter' },
          el('div', { className: 'battle-topbar__meta' },
            el('span', { text: 'WAVE ' + battle.wave + ' / ' + battle.waves }),
            el('span', { className: 'battle-round', text: 'ROUND ' + battle.round + ' / 20' })
          ),
          el('b', { text: stage.name })
        ),
        el('div', { className: 'battle-speed', attrs: { role: 'group', 'aria-label': 'Battle speed' } },
          [1, 2, 3].map((value) =>
            el('button', {
              className: 'battle-speed__button' + (speed === value ? ' is-active' : ''),
              attrs: { type: 'button', 'aria-pressed': speed === value },
              text: value + '×',
              onClick: () => {
                speed = value;
                renderBattle();
                if (!battle.paused) scheduleNext(250 / speed);
              }
            })
          )
        ),
        el('button', { className: 'battle-pause', attrs: { type: 'button' }, text: battle.paused ? 'Resume' : 'Pause', onClick: pause })
      );

      const isAbility = Boolean(lastEvent && lastEvent.card && (lastEvent.card.kind === 'ability' || lastEvent.card.kind === 'heal'));
      const isLegendaryAbility = Boolean(isAbility && lastEvent.actor?.hero?.rarity === 'Legendary');
      const isBruteSlam = Boolean(lastEvent && lastEvent.actor?.hero?.role === 'Brute');
      const bigHit = floating && (floating.amount >= 25 || floating.counter || isBruteSlam || lastEvent?.outcome?.special);
      const actorId = lastEvent?.actor ? (lastEvent.actor.hero ? lastEvent.actor.hero.id : lastEvent.actor.id) : null;
      const hitTargetId = lastEvent?.target ? (lastEvent.target.hero ? lastEvent.target.hero.id : lastEvent.target.id) : null;

      const arena = el('div', {
        className: 'battle-arena' +
          (showIntro ? ' battle-arena--intro' : '') +
          (bigHit ? ' battle-arena--impact' : '') +
          (isAbility ? ' battle-arena--ability-flash' : '') +
          (isLegendaryAbility ? ' battle-arena--legendary-flash' : '') +
          (floating?.special ? ' battle-arena--magic' : '')
      });
      arena.style.setProperty('--fx-dur', Math.max(120, Math.round(420 / speed)) + 'ms');

      const fxCanvas = el('canvas', { className: 'battle-fx-canvas', attrs: { 'aria-hidden': 'true' } });
      const abilityBanner = isAbility && lastEvent?.card?.name
        ? el('div', { className: 'battle-ability-banner', text: lastEvent.card.name })
        : null;

      const left = el('div', { className: 'battle-side battle-side--heroes', attrs: { 'aria-label': 'Your heroes' } });
      battle.heroes.forEach((unit) => {
        const isAttacker = actorId === unit.hero.id;
        const isHit = hitTargetId === unit.hero.id && !lastEvent?.outcome?.heal;
        const statusParts = [];
        if (unit.shield > 0) statusParts.push('⬡ ' + unit.shield);
        if (unit.buff > 0) statusParts.push('✦ +' + unit.buff);
        const unitEl = el('div', {
          className: 'battle-unit battle-unit--hero' +
            (unit.hp <= 0 ? ' is-dead' : '') +
            (isAttacker ? ' battle-unit--lunge-right' : '') +
            (isHit ? ' battle-unit--hit' : ''),
          attrs: { 'data-target-id': unit.hero.id, role: 'button', tabindex: '0', 'aria-label': `Inspect ${unit.hero.name}` },
          onClick: () => {
            if (unit.hp > 0) ns.ui.showAbilityBar(unit.hero, unitEl, { level: unit.stats.level || 1, stats: unit.stats });
          }
        },
          unitArt(unit.hero, 'battle-unit__art'),
          el('span', { className: 'battle-unit__cd-badge', text: unit.cooldown > 0 ? `CD ${unit.cooldown}` : 'READY' }),
          el('span', { className: 'card-info-btn', attrs: { 'aria-hidden': 'true' }, text: 'i' }),
          el('b', { className: 'battle-unit__name', text: unit.hero.name }),
          hpBar(unit, unit.hero.id),
          el('span', { className: 'battle-unit__hptext', text: unit.hp + ' / ' + unit.maxHp }),
          statusParts.length ? el('span', { className: 'battle-status', text: statusParts.join(' · ') }) : null,
          targetFeedback(unit.hero.id, 'ally')
        );
        if (ns.ui.bindAbilityHover && unit.hp > 0) {
          ns.ui.bindAbilityHover(unitEl, { card: unit.hero, options: { level: unit.stats.level || 1, stats: unit.stats } });
        }
        left.appendChild(unitEl);
      });

      const vs = el('div', { className: 'battle-vs', text: 'VS' });

      const right = el('div', { className: 'battle-side battle-side--enemies', attrs: { 'aria-label': 'Enemies' } });
      battle.enemies.forEach((unit) => {
        const isAttacker = actorId === unit.id;
        const isHit = hitTargetId === unit.id;
        right.appendChild(
          el('div', {
            className: 'battle-unit battle-unit--enemy' +
              (unit.boss ? ' battle-unit--boss' : '') +
              (unit.hp <= 0 ? ' is-dead' : '') +
              (isAttacker ? ' battle-unit--lunge-left' : '') +
              (isHit ? ' battle-unit--hit' : ''),
            attrs: { 'data-target-id': unit.id }
          },
            unit.image
              ? el('img', { className: 'battle-enemy-art', attrs: { src: unit.image, alt: unit.name, loading: 'lazy', decoding: 'async' } })
              : el('span', { className: 'battle-enemy-sigil', text: unit.boss ? '☾' : (unit.name || '?').charAt(0) }),
            el('b', { className: 'battle-unit__name', text: unit.name || 'Enemy' }),
            unit.intent ? el('span', { className: 'battle-intent', text: '⌖ ' + unit.intent }) : null,
            hpBar(unit, unit.id),
            el('span', { className: 'battle-unit__hptext', text: unit.hp + ' / ' + unit.maxHp }),
            unit.shield > 0 ? el('span', { className: 'battle-status', text: '⬡ ' + unit.shield }) : null,
            targetFeedback(unit.id, 'enemy')
          )
        );
      });
      appendClean(arena, fxCanvas, abilityBanner, left, vs, right);
      if (lastEvent && !reducedMotion()) {
        requestAnimationFrame(() => playAttackCanvasFx(arena, lastEvent));
      }

      const hand = el('div', { className: 'battle-hand' });
      battle.heroes.forEach((unit) => {
        const row = el('section', {
          className: 'battle-hero-row' + (unit.hp <= 0 ? ' is-dead' : ''),
          onClick: () => {
            if (unit.hp > 0) ns.ui.showAbilityBar(unit.hero, row, { keySuffix: 'hand', level: unit.stats.level || 1, stats: unit.stats });
          }
        },
          el('b', { className: 'battle-hero-row__name', text: unit.hero.name }),
          el('div', { className: 'battle-hero-row__cards' },
            battle.actionCards
              .filter((card) => card.id.startsWith(unit.hero.id + ':'))
              .map((card) => {
                const isActive = activeCardId === card.id;
                const costLabel = card.kind === 'ability'
                  ? `CD ${unit.hero.activeAbility?.cooldown ?? 1}`
                  : card.kind === 'attack'
                    ? 'BASIC'
                    : card.kind === 'heal'
                      ? 'HEAL'
                      : 'GUARD';
                return el('div', {
                  className: 'battle-card' + (isActive ? ' is-active' : ''),
                  attrs: { 'data-card-id': card.id },
                  dataset: { rarity: (card.rarity || 'common').toLowerCase() }
                },
                  unitArt(unit.hero, 'battle-card__portrait'),
                  el('span', { className: 'battle-card__type', text: card.kind === 'attack' ? 'ATTACK' : card.kind === 'ability' ? 'ABILITY' : card.kind === 'heal' ? 'HEAL' : 'BUFF' }),
                  el('b', { className: 'battle-card__name', text: card.name }),
                  el('span', { className: 'battle-card__value', text: card.value }),
                  el('span', { className: 'battle-card__cost', text: costLabel })
                );
              })
          )
        );
        hand.appendChild(row);
      });

      const controls = el('footer', { className: 'battle-controls' },
        el('span', { className: 'battle-log', attrs: { 'aria-live': 'polite' }, text: battle.log || '' }),
        el('button', { className: 'battle-skip', attrs: { type: 'button' }, text: 'Skip', onClick: skip })
      );

      appendClean(
        shell,
        top,
        arena,
        el('div', { className: 'battle-hand-wrap' },
          el('div', { className: 'battle-hand-title' },
            el('span', { text: 'HERO ACTIONS' }),
            el('span', { text: 'Automatic · Speed initiative' })
          ),
          hand
        ),
        controls
      );
    }

    updateTelemetry();
    drawMap();
    viewNode = el('div', { className: 'view-enter siege-view' }, banner, telemetry, shell);
    return viewNode;
  }

  ns.views = ns.views || {};
  ns.views.siege = renderSiegeView;
})(window);
