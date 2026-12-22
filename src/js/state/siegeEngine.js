/* Automatic Siege combat rules. Kept independent from the view for deterministic tests. */
(function (root) {
  'use strict';
  const ns = root.EclipseOath = root.EclipseOath || {};
  const BALANCE = ns.siegeBalance;
  const STAGES = BALANCE.STAGES;
  const MAX_ROUNDS = BALANCE.MAX_ROUNDS;
  const MAX_ACTIONS = BALANCE.MAX_ACTIONS;
  const alive = (units) => units.filter((unit) => unit.hp > 0);
  const passiveOf = (unit) => unit.passive || { effectType: '', value: 0 };

  function makeEnemy(stage, wave, index) {
    const spec = STAGES[stage - 1];
    const ws = BALANCE.WAVE_SCALING;
    const em = BALANCE.ESCORT_MULTIPLIER;
    const waveHpMult = 1 + (wave - 1) * ws.hpPerWave;
    const waveAtkMult = 1 + (wave - 1) * ws.attackPerWave;
    const waveDefMult = 1 + (wave - 1) * ws.defensePerWave;
    const shade = index > 0;
    const isBossUnit = Boolean(spec.boss) && !shade && wave === spec.waves;
    const hp = Math.round(spec.hp * waveHpMult * (shade ? em.hp : 1));
    return {
      id: 'enemy_' + stage + '_' + wave + '_' + index,
      name: spec.name + (shade ? ' Shade' : ''),
      counterName: spec.name,
      image: spec.image || null,
      hp,
      maxHp: hp,
      attack: Math.round(spec.attack * waveAtkMult * (shade ? em.attack : 1)),
      defense: Math.round(spec.defense * waveDefMult * (shade ? em.defense : 1)),
      speed: spec.speed + (shade ? em.speedBonus : 0) + (wave - 1) * ws.speedPerWave,
      boss: isBossUnit,
      shield: 0,
      poison: 0,
      intent: 'Preparing a strike'
    };
  }

  function makeWave(stage, wave) {
    const spec = STAGES[stage - 1];
    const count = spec.enemiesPerWave || 1;
    return Array.from({ length: count }, (_, index) => makeEnemy(stage, wave, index));
  }

  function setIntents(battle) {
    alive(battle.enemies).forEach((enemy) => {
      enemy.intent = enemy.boss
        ? (battle.round % BALANCE.BOSS_SPECIAL_INTERVAL === 0 ? 'Eclipse Rend' : 'Heavy Strike')
        : 'Strike';
    });
  }

  function actionCards(unit) {
    const ability = unit.hero.activeAbility || {};
    const healer = unit.hero.role === 'Healer' || ability.type === 'heal';
    return [
      { id: unit.hero.id + ':basic', kind: 'attack', name: 'Basic Attack', value: unit.stats.attack, rarity: unit.hero.rarity, image: unit.hero.image },
      { id: unit.hero.id + ':ability', kind: ability.type === 'heal' ? 'heal' : 'ability', name: ability.name || 'Active Ability', value: ability.type === 'heal' ? (ability.healingValue || 18) : (ability.damageValue || unit.stats.attack), rarity: unit.hero.rarity, image: unit.hero.image },
      { id: unit.hero.id + ':guard', kind: healer ? 'heal' : 'buff', name: healer ? 'Mend' : 'Defend', value: healer ? Math.max(10, Math.round(unit.stats.defense * 1.6)) : Math.max(8, Math.round(unit.stats.defense * 1.5)), rarity: unit.hero.rarity, image: unit.hero.image }
    ];
  }

  function createQueue(battle) {
    const entries = [
      ...alive(battle.heroes).map((unit) => ({ side: 'hero', id: unit.hero.id, speed: unit.stats.speed, first: unit.passive.effectType === 'reality_dominance' })),
      ...alive(battle.enemies).map((unit) => ({ side: 'enemy', id: unit.id, speed: unit.speed, first: false }))
    ];
    entries.sort((a, b) => (b.first ? 1 : 0) - (a.first ? 1 : 0) || b.speed - a.speed || (a.side === 'hero' ? -1 : 1));
    battle.queue = entries;
    battle.queueIndex = 0;
  }

  function beginRound(battle) {
    battle.heroes.forEach((hero) => {
      hero.cooldown = Math.max(0, hero.cooldown - 1);
      if (hero.passive.effectType === 'tempo_cooldown' && battle.round % 4 === 0) {
        hero.cooldown = Math.max(0, hero.cooldown - 1);
      }
      hero.shield = Math.max(0, hero.shield - 2);
      if (hero.hp > 0 && passiveOf(hero).effectType === 'regen_hp') hero.hp = Math.min(hero.maxHp, hero.hp + (passiveOf(hero).value || 5));
    });
    alive(battle.heroes).forEach((hero) => {
      if (passiveOf(hero).effectType !== 'ally_regen_hp') return;
      const target = alive(battle.heroes).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (target) target.hp = Math.min(target.maxHp, target.hp + (passiveOf(hero).value || 14));
    });
    setIntents(battle);
    createQueue(battle);
  }

  function startBattle(teamSummary, stage) {
    if (!STAGES[stage - 1]) throw new Error('Unknown Siege stage.');
    const heroes = teamSummary.slots.filter((slot) => slot.hero).map((slot) => {
      const stats = { ...slot.effectiveStats };
      const p = slot.hero.passiveAbility || {};
      if (p.effectType === 'tempo_cooldown') stats.speed = Math.round(stats.speed * 1.15);
      if (p.effectType === 'reality_dominance') stats.attack = Math.round(stats.attack * (1 + (p.value || 30) / 100));
      return { hero: slot.hero, stats, hp: stats.maxHp, maxHp: stats.maxHp, shield: 0, poison: 0, buff: 0, cooldown: 0, passive: p, support: slot.support, stacks: 0 };
    });
    if (!heroes.length) throw new Error('A saved hero team is required.');
    const battle = {
      id: root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID() : 'siege_' + Date.now() + '_' + Math.random().toString(36).slice(2),
      stage,
      wave: 1,
      waves: STAGES[stage - 1].waves,
      round: 1,
      heroes,
      enemies: makeWave(stage, 1),
      result: null,
      log: 'The vanguard enters the arena.',
      actionsTaken: 0,
      queue: [],
      queueIndex: 0
    };
    const speedAura = heroes.find((hero) => hero.passive.effectType === 'ally_speed_aura');
    if (speedAura) heroes.forEach((hero) => { hero.stats.speed = Math.round(hero.stats.speed * (1 + (speedAura.passive.value || 12) / 100)); });
    const sovereign = heroes.find((hero) => hero.passive.effectType === 'team_sovereign_aura');
    if (sovereign) heroes.forEach((hero) => { hero.stats.attack = Math.round(hero.stats.attack * 1.25); hero.stats.defense = Math.round(hero.stats.defense * 1.2); });
    if (heroes.some((hero) => hero.passive.effectType === 'reality_dominance')) battle.enemies.forEach((enemy) => { enemy.speed = Math.max(1, Math.round(enemy.speed * 0.8)); });
    beginRound(battle);
    battle.actionCards = heroes.flatMap(actionCards);
    return battle;
  }

  function damage(source, target, base) {
    const raw = Math.max(1, Math.round(base) - target.defense);
    const counter = Boolean(source.hero && source.hero.counterEnemy === target.counterName);
    const amount = counter ? raw * BALANCE.COUNTER_MULTIPLIER : raw;
    const absorbed = Math.min(target.shield || 0, amount);
    target.shield = (target.shield || 0) - absorbed;
    const dealt = amount - absorbed;
    target.hp = Math.max(0, target.hp - dealt);
    return { damage: dealt, counter };
  }

  function lowestHp(units) { return alive(units).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.hp - b.hp)[0]; }

  function checkWave(battle) {
    if (alive(battle.heroes).length === 0) { battle.result = 'defeat'; return; }
    if (alive(battle.enemies).length) return;
    if (battle.wave < battle.waves) {
      battle.wave += 1;
      battle.enemies = makeWave(battle.stage, battle.wave);
      if (battle.heroes.some((hero) => hero.passive.effectType === 'reality_dominance')) battle.enemies.forEach((enemy) => { enemy.speed = Math.max(1, Math.round(enemy.speed * 0.8)); });
      setIntents(battle);
      battle.log = 'Wave ' + battle.wave + ' approaches.';
    } else battle.result = 'victory';
  }

  function resolveHero(battle, actor, rng = Math.random) {
    const lowAlly = lowestHp(battle.heroes);
    const healer = actor.hero.role === 'Healer';
    const shouldHeal = healer && lowAlly && lowAlly.hp < lowAlly.maxHp * 0.5;
    const ability = actor.hero.activeAbility || {};
    const healMult = actor.passive.effectType === 'healing_bonus' ? 1 + (actor.passive.value || 8) / 100 : 1;
    let card;
    let target;
    let outcome;
    if (shouldHeal) {
      target = lowAlly;
      if (ability.type === 'heal' && actor.cooldown <= 0) {
        card = battle.actionCards.find((item) => item.id === actor.hero.id + ':ability');
        const heal = Math.round((ability.healingValue || card.value) * healMult);
        outcome = { heal: Math.min(heal, target.maxHp - target.hp) };
        actor.cooldown = Math.max(1, ability.cooldown || 1);
      } else {
        card = battle.actionCards.find((item) => item.id === actor.hero.id + ':guard');
        const heal = Math.round(card.value * healMult);
        outcome = { heal: Math.min(heal, target.maxHp - target.hp) };
      }
      target.hp += outcome.heal;
      battle.log = actor.hero.name + ' restored ' + outcome.heal + ' HP to ' + target.hero.name + '.';
      return { actor, card, target, outcome, side: 'ally' };
    }
    target = alive(battle.enemies).find((enemy) => enemy.counterName === actor.hero.counterEnemy) || lowestHp(battle.enemies);
    if (!target) return null;
    const useAbility = actor.cooldown <= 0 && ability.type !== 'heal';
    card = battle.actionCards.find((item) => item.id === actor.hero.id + (useAbility ? ':ability' : ':basic'));
    let base = useAbility ? (ability.damageValue || actor.stats.attack) : actor.stats.attack;
    base += actor.buff;
    if (actor.passive.effectType === 'opening_attack_bonus' && battle.round === 1) base = Math.round(base * 1.12);
    if (actor.passive.effectType === 'speed_advantage_damage' && actor.stats.speed > target.speed) base = Math.round(base * (1 + (actor.passive.value || 18) / 100));
    if (actor.passive.effectType === 'low_hp_crit' && actor.hp < actor.maxHp * 0.6 && rng() * 100 < (actor.passive.value || 10)) base = Math.round(base * 1.5);
    outcome = damage(actor, target, base);
    if (useAbility) actor.cooldown = Math.max(1, ability.cooldown || 1);
    if (actor.passive.effectType === 'lifesteal') actor.hp = Math.min(actor.maxHp, actor.hp + Math.max(1, Math.round(outcome.damage * (actor.passive.value || 10) / 100)));
    if (actor.passive.effectType === 'stacking_attack') { actor.stacks = Math.min(3, actor.stacks + 1); actor.buff = Math.round(actor.stats.attack * (actor.passive.value || 6) / 100) * actor.stacks; }
    if (useAbility && actor.passive.effectType === 'enemy_defense_shred' && !target.defenseShredded) { target.defense = Math.max(0, Math.round(target.defense * 0.84)); target.defenseShredded = true; }
    battle.log = (outcome.counter ? 'COUNTER! ' : '') + actor.hero.name + ' dealt ' + outcome.damage + ' to ' + target.name + '.';
    checkWave(battle);
    return { actor, card, target, outcome, side: 'enemy' };
  }

  function resolveEnemy(battle, enemy, rng) {
    const target = alive(battle.heroes)[Math.floor(rng() * alive(battle.heroes).length)];
    if (!target) return null;
    const special = enemy.boss && battle.round % BALANCE.BOSS_SPECIAL_INTERVAL === 0;
    let defense = target.stats.defense;
    if (target.passive.effectType === 'defense_bonus' && target.hp > target.maxHp * 0.4) defense = Math.round(defense * 1.14);
    if (alive(battle.heroes).some((hero) => hero.passive.effectType === 'team_defense_ward')) defense = Math.round(defense * 1.1);
    let amount = Math.max(1, (special ? Math.round(enemy.attack * BALANCE.BOSS_SPECIAL_MULTIPLIER) : enemy.attack) - defense);
    if (target.passive.effectType === 'damage_reduction' && target.hp > target.maxHp / 2) amount = Math.max(1, Math.round(amount * 0.9));
    if (target.passive.effectType === 'team_defense_ward') amount = Math.max(1, Math.round(amount * 0.84));
    if (special && target.passive.effectType === 'ability_resistance') amount = Math.max(1, Math.round(amount * 0.82));
    if (target.passive.effectType === 'glancing_blow' && rng() * 100 < (target.passive.value || 10)) amount = Math.max(1, Math.round(amount / 2));
    const absorbed = Math.min(target.shield, amount);
    target.shield -= absorbed;
    const dealt = amount - absorbed;
    target.hp = Math.max(0, target.hp - dealt);
    if (target.passive.effectType === 'thorns_reflect' || target.passive.effectType === 'reflect_burn') enemy.hp = Math.max(0, enemy.hp - Math.max(1, Math.round(dealt * (target.passive.value || 10) / 100)));
    battle.log = enemy.name + (special ? ' used Eclipse Rend on ' : ' struck ') + target.hero.name + ' for ' + dealt + '.';
    checkWave(battle);
    return { actor: enemy, card: null, target, outcome: { damage: dealt, special }, side: 'ally' };
  }

  function advanceBattle(battle, rng = Math.random) {
    if (!battle || battle.result) return { done: true, battle };
    if (battle.actionsTaken >= MAX_ACTIONS) { battle.result = 'defeat'; battle.log = 'The battle reached its safety turn limit.'; return { done: true, battle }; }
    while (battle.queueIndex < battle.queue.length) {
      const entry = battle.queue[battle.queueIndex++];
      const actor = entry.side === 'hero' ? battle.heroes.find((unit) => unit.hero.id === entry.id && unit.hp > 0) : battle.enemies.find((unit) => unit.id === entry.id && unit.hp > 0);
      if (!actor) continue;
      battle.actionsTaken += 1;
      const event = entry.side === 'hero' ? resolveHero(battle, actor, rng) : resolveEnemy(battle, actor, rng);
      if (event) { event.done = Boolean(battle.result); event.battle = battle; return event; }
    }
    if (battle.round >= MAX_ROUNDS) { battle.result = 'defeat'; battle.log = 'The vanguard ran out of time at round 20.'; return { done: true, battle }; }
    battle.round += 1;
    beginRound(battle);
    return { roundStarted: true, battle, done: false };
  }

  function simulateBattle(battle, rng = Math.random) {
    let steps = 0;
    while (!battle.result && steps < MAX_ACTIONS) { advanceBattle(battle, rng); steps += 1; }
    if (!battle.result) battle.result = 'defeat';
    return battle;
  }

  // Console-only balance simulator (200 battles per stage across 3 team tiers)
  function runBalanceSimulator(runsPerStage = 200, rng = Math.random) {
    const heroes = ns.heroDb.HEROES;
    const byRarity = (r) => heroes.filter((h) => h.rarity === r);
    const pick = (list) => list[Math.floor(rng() * list.length)];
    const buildSummary = (selected) => {
      const ownedHeroes = {};
      selected.forEach((h) => { ownedHeroes[h.id] = { id: h.id, copies: 1, level: 2 }; });
      return ns.teamEngine.computeTeamSummary({
        ownedHeroes,
        ownedSupports: {},
        team: [selected[0].id, selected[1].id, selected[2].id],
        supportTeam: [null, null, null]
      });
    };
    const pickTeam = (tier) => {
      const commons = byRarity('Common');
      const rares = byRarity('Rare');
      const epics = byRarity('Epic');
      const legs = byRarity('Legendary');
      if (tier === 'Common-only') {
        const pool = commons.slice().sort(() => rng() - 0.5);
        return buildSummary(pool.slice(0, 3));
      }
      if (tier === 'Mixed') {
        return buildSummary([pick(commons), pick(rares), pick(epics)]);
      }
      return buildSummary([pick(legs), pick(epics), pick(rares)]);
    };

    const tiers = ['Common-only', 'Mixed', 'With Legendary'];
    const rows = [];
    for (const stageSpec of STAGES) {
      for (const tier of tiers) {
        let wins = 0;
        let survivors = 0;
        let totalRounds = 0;
        for (let i = 0; i < runsPerStage; i += 1) {
          const b = startBattle(pickTeam(tier), stageSpec.id);
          simulateBattle(b, rng);
          if (b.result === 'victory') wins += 1;
          survivors += alive(b.heroes).length;
          totalRounds += b.round;
        }
        rows.push({
          stage: stageSpec.id + ' (' + stageSpec.name + ')',
          tier,
          winRate: Math.round((wins / runsPerStage) * 100) + '%',
          avgSurvivors: (survivors / runsPerStage).toFixed(2),
          avgRounds: (totalRounds / runsPerStage).toFixed(1)
        });
      }
    }
    if (console.table) console.table(rows);
    return rows;
  }

  ns.siegeEngine = { STAGES, MAX_ROUNDS, MAX_ACTIONS, startBattle, actionCards, advanceBattle, simulateBattle, makeWave, runBalanceSimulator };
})(window);
