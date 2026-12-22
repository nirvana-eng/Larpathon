/* Shared card artwork rendering and loading fallback. */
(function (root) {
  'use strict';
  const ns = root.EclipseOath = root.EclipseOath || {};
  const COLORS = {
    Humans: '#b4863c',
    Elementals: '#168b91',
    Demons: '#a72a48',
    Angels: '#b49a61',
    'Urban Legends': '#704192'
  };
  const FACTION_ICONS = {
    Humans: '⚔',
    Elementals: '✦',
    Demons: '🜂',
    Angels: '✧',
    'Urban Legends': '☾',
    Staff: '⚚',
    Sword: '🗡',
    Grimoire: '📖'
  };

  function getCardImage(card, { className = '', showCaption = true, showBadges = true } = {}) {
    const frame = document.createElement('div');
    const isSupport = card.kind === 'support' || ['Staff', 'Sword', 'Grimoire'].includes(card.type);
    frame.className = `card-art${isSupport ? ' card-art--support' : ''} ${className}`.trim();
    frame.dataset.rarity = String(card.rarity || 'Common').toLowerCase();
    const faction = card.faction || (card.kind === 'support' ? 'Elementals' : 'Urban Legends');
    frame.style.setProperty('--faction-color', COLORS[faction] || COLORS['Urban Legends']);
    frame.setAttribute('role', 'img');
    frame.setAttribute('aria-label', `${card.name || 'Card'} artwork`);

    const fallback = document.createElement('div');
    fallback.className = 'card-art__fallback';
    const initial = document.createElement('span');
    initial.className = 'card-art__initial';
    initial.textContent = String(card.name || '?').trim().charAt(0).toUpperCase() || '?';
    const fallbackName = document.createElement('span');
    fallbackName.className = 'card-art__fallback-name';
    fallbackName.textContent = String(card.name || 'Unknown');
    fallback.append(initial, fallbackName);
    frame.appendChild(fallback);

    const level = card.levelAfter || card.level;
    if (showBadges) {
      const badges = document.createElement('div');
      badges.className = 'card-art__badges';
      const factionBadge = document.createElement('span');
      factionBadge.className = 'card-art__faction';
      factionBadge.title = card.faction || card.type || 'Card';
      factionBadge.textContent = FACTION_ICONS[card.faction] || FACTION_ICONS[card.type] || '✦';
      badges.appendChild(factionBadge);
      if (level) {
        const lvlBadge = document.createElement('span');
        lvlBadge.className = 'card-art__level';
        lvlBadge.textContent = `Lv.${level}`;
        badges.appendChild(lvlBadge);
      }
      frame.appendChild(badges);
    }

    if (showCaption) {
      const power = card.power || (card.stats ? Math.round(card.stats.maxHp * 0.4 + card.stats.attack * 3 + card.stats.defense * 2 + card.stats.speed * 1.5) : '');
      const meta = power ? `PWR ${power}` : card.statBonus ? `+${card.statBonus.percent}% ${card.statBonus.stat}` : '';
      const caption = document.createElement('span');
      caption.className = 'card-art__caption';
      const strong = document.createElement('strong');
      strong.textContent = String(card.name || 'Card');
      caption.appendChild(strong);
      if (meta || level) {
        const small = document.createElement('small');
        small.textContent = [meta, level ? `Lv.${level}` : ''].filter(Boolean).join(' · ');
        caption.appendChild(small);
      }
      frame.appendChild(caption);
    }

    const src = card.image || '';
    if (src) {
      const img = document.createElement('img');
      img.className = 'card-art__image';
      img.src = src;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('load', () => frame.classList.add('card-art--loaded'), { once: true });
      img.addEventListener('error', () => { img.remove(); frame.classList.remove('card-art--loaded'); }, { once: true });
      frame.appendChild(img);
    }
    return frame;
  }

  function preloadCardImages(cards) {
    (cards || []).forEach((card) => {
      if (typeof Image !== 'function') return;
      const data = card.kind === 'support' ? ns.supportDb.getSupportById(card.id) : ns.heroDb.getHeroById(card.id);
      const image = data && data.image;
      if (!image) return;
      const preload = new Image();
      preload.decoding = 'async';
      preload.src = image;
    });
  }

  ns.getCardImage = getCardImage;
  ns.preloadCardImages = preloadCardImages;
})(window);
