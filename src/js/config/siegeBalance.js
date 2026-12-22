/* ==========================================================================
   Eclipse Oath: Focus Siege — Central Siege Combat & Enemy Balance Config
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};

  const BALANCE = Object.freeze({
    MAX_ROUNDS: 20,
    MAX_ACTIONS: 300,
    COUNTER_MULTIPLIER: 2,
    MAX_TOTAL_BONUS_PERCENT: 60,
    MAX_TOTAL_BONUS_MULTIPLIER: 1.6,
    BOSS_SPECIAL_INTERVAL: 3,
    BOSS_SPECIAL_MULTIPLIER: 2.3,
    WAVE_SCALING: Object.freeze({
      hpPerWave: 0.14,
      attackPerWave: 0.1,
      defensePerWave: 0.08,
      speedPerWave: 1
    }),
    ESCORT_MULTIPLIER: Object.freeze({
      hp: 0.55,
      attack: 0.78,
      defense: 0.75,
      speedBonus: 2
    }),
    STAGES: Object.freeze([
      Object.freeze({ id: 1, name: 'Reel Wraith', image: 'assets/enemy_reel_wraith.jpg', waves: 1, enemiesPerWave: 2, hp: 250, attack: 72, defense: 8, speed: 15 }),
      Object.freeze({ id: 2, name: 'Notification Imp', image: 'assets/enemy_notification_imp.jpg', waves: 1, enemiesPerWave: 3, hp: 225, attack: 54, defense: 10, speed: 16 }),
      Object.freeze({ id: 3, name: '5 More Minutes Goblin', image: 'assets/Goblin.jpg', waves: 2, enemiesPerWave: 2, hp: 220, attack: 48, defense: 12, speed: 15 }),
      Object.freeze({ id: 4, name: 'Hostel Noise Banshee', image: 'assets/enemy_hostel_noise_banshee.jpg', waves: 2, enemiesPerWave: 3, hp: 255, attack: 66, defense: 14, speed: 19 }),
      Object.freeze({ id: 5, name: 'Noctharos', image: 'assets/enemy_noctharos.jpg', waves: 1, enemiesPerWave: 2, hp: 940, attack: 64, defense: 16, speed: 24, boss: true })
    ])
  });

  ns.siegeBalance = BALANCE;
})(window);
