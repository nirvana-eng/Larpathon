/* ==========================================================================
   Eclipse Oath: Focus Siege — Reusable DOM Component Builders
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { createIconElement } = ns.icons;

  function el(tag, options, ...children) {
    const node = document.createElement(tag);
    if (options && typeof options === 'object') {
      if (options.className) {
        node.className = options.className;
      }
      if (options.text !== undefined) {
        node.textContent = String(options.text);
      }
      if (options.attrs) {
        Object.entries(options.attrs).forEach(([key, val]) => {
          if (val !== undefined && val !== null) {
            node.setAttribute(key, String(val));
          }
        });
      }
      if (options.dataset) {
        Object.entries(options.dataset).forEach(([key, val]) => {
          if (val !== undefined && val !== null) {
            node.dataset[key] = String(val);
          }
        });
      }
      if (options.onClick) {
        node.addEventListener('click', options.onClick);
      }
    }

    children.flat().forEach((child) => {
      if (child === null || child === undefined || child === false) {
        return;
      }
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(document.createTextNode(String(child)));
      } else {
        node.appendChild(child);
      }
    });

    return node;
  }

  function formatLuck(luckValue) {
    const num = Number.isFinite(luckValue) ? luckValue : 1;
    return `${num.toFixed(2)}\u00d7`;
  }

  function getFocusProgressPercent(focusProgress) {
    if (!focusProgress || !focusProgress.xpToNextLevel) {
      return 0;
    }
    const raw = (focusProgress.currentXp / focusProgress.xpToNextLevel) * 100;
    return Math.max(0, Math.min(100, Math.round(raw)));
  }

  function formatCountdown(remainingMs) {
    const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function formatPackBreakdown(packInventory) {
    if (!packInventory) return '0 Packs';
    const groups = new Map();

    if (Array.isArray(packInventory)) {
      packInventory.forEach((pack) => {
        if (!pack || typeof pack !== 'object') return;
        const cards = Math.max(1, Math.round(Number(pack.cards)) || 10);
        const isDemo = Boolean(pack.isDemo);
        const guaranteeEpicPlus = !isDemo && Boolean(pack.guaranteeEpicPlus);
        const guaranteeRarePlus = !isDemo && (guaranteeEpicPlus || Boolean(pack.guaranteeRarePlus));
        const key = `${cards}|${isDemo ? 'demo' : 'standard'}|${guaranteeEpicPlus ? 'epic' : guaranteeRarePlus ? 'rare' : 'none'
          }`;
        const existing = groups.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          groups.set(key, { count: 1, cards, isDemo, guaranteeRarePlus, guaranteeEpicPlus });
        }
      });
    } else {
      const legacy = [
        ['pack10', 10, false],
        ['pack20', 20, false],
        ['pack40', 40, false],
        ['demoPack10', 10, true]
      ];
      legacy.forEach(([key, cards, isDemo]) => {
        const count = Number(packInventory[key]) || 0;
        if (count > 0) {
          groups.set(key, { count, cards, isDemo, guaranteeRarePlus: false, guaranteeEpicPlus: false });
        }
      });
    }

    const parts = [];
    groups.forEach((group) => {
      if (group.isDemo) {
        parts.push(`${group.count}\u00d7 ${group.cards}-Card Demo`);
      } else {
        const tag = group.guaranteeEpicPlus ? ' Epic+' : group.guaranteeRarePlus ? ' Rare+' : '';
        parts.push(`${group.count}\u00d7 ${group.cards}-Card${tag}`);
      }
    });
    return parts.length > 0 ? parts.join(' · ') : 'No packs stored yet';
  }

  function createBezelCard({ tone = '', className = '', coreClassName = '', children = [] }) {
    const toneClass = tone ? ` bezel-card--${tone}` : '';
    const outerClass = `bezel-card${toneClass}${className ? ` ${className}` : ''}`;
    const innerClass = `bezel-card__core${coreClassName ? ` ${coreClassName}` : ''}`;

    const core = el('div', { className: innerClass }, children);
    return el('div', { className: outerClass }, core);
  }

  function createStatCrest({ label, value, hint, icon, tone = '', mono = false }) {
    const toneClass = tone ? ` stat-crest--${tone}` : '';
    const valueClass = `stat-crest__value${mono ? ' mono-num' : ''}`;

    return el(
      'article',
      { className: `stat-crest${toneClass}` },
      el(
        'div',
        { className: 'stat-crest__top' },
        el('span', { className: 'stat-crest__label', text: label }),
        createIconElement(icon, 'stat-crest__icon')
      ),
      el('div', { className: valueClass, text: String(value) }),
      hint ? el('div', { className: 'stat-crest__hint', text: hint }) : null
    );
  }

  function createOathButton({
    label,
    variant = 'primary',
    icon = 'arrowRight',
    onClick,
    navSection
  }) {
    const attrs = { type: 'button' };
    const dataset = {};
    if (navSection) {
      dataset.navSection = navSection;
    }

    const children = [el('span', { text: label })];
    if (variant === 'primary' && icon) {
      children.push(createIconElement(icon, 'oath-btn__badge'));
    }

    return el(
      'button',
      {
        className: `oath-btn oath-btn--${variant}`,
        attrs,
        dataset,
        onClick
      },
      children
    );
  }

  function createSectionBanner({ eyebrow, title, subtitle, actionNode = null }) {
    return el(
      'header',
      { className: 'section-banner' },
      el(
        'div',
        null,
        eyebrow ? el('span', { className: 'section-banner__eyebrow', text: eyebrow }) : null,
        el('h1', {
          className: 'section-banner__title',
          attrs: { id: 'main-heading', tabindex: '-1' },
          text: title
        }),
        subtitle ? el('p', { className: 'section-banner__subtitle', text: subtitle }) : null
      ),
      actionNode
    );
  }

  function createEmptySanctum({ icon, title, body, statusLabel = '', statusTone = 'gold', actions = [] }) {
    return createBezelCard({
      children: [
        el(
          'div',
          { className: 'empty-sanctum' },
          createIconElement(icon, 'empty-sanctum__sigil'),
          statusLabel
            ? el('span', { className: `status-pill status-pill--${statusTone}`, text: statusLabel })
            : null,
          el('h2', { className: 'empty-sanctum__title', text: title }),
          el('p', { className: 'empty-sanctum__body', text: body }),
          actions.length > 0 ? el('div', { className: 'empty-sanctum__actions' }, actions) : null
        )
      ]
    });
  }

  function createPortalCard({ sectionId, icon, title, description, badge, ctaLabel, onNavigate }) {
    return el(
      'button',
      {
        className: 'portal-card',
        attrs: { type: 'button' },
        dataset: { navSection: sectionId },
        onClick: () => {
          if (typeof onNavigate === 'function') {
            onNavigate(sectionId);
          }
        }
      },
      el(
        'div',
        { className: 'portal-card__head' },
        createIconElement(icon, 'portal-card__emblem'),
        badge ? el('span', { className: 'portal-card__badge', text: badge }) : null
      ),
      el(
        'div',
        null,
        el('h3', { className: 'portal-card__title', text: title }),
        el('p', { className: 'portal-card__desc', text: description })
      ),
      el(
        'div',
        { className: 'portal-card__foot' },
        el('span', { text: ctaLabel }),
        createIconElement('arrowRight', 'portal-card__arrow')
      )
    );
  }

  const ENEMY_ICONS = {
    'Reel Wraith': 'assets/enemy_reel_wraith.jpg',
    'Notification Imp': 'assets/enemy_notification_imp.jpg',
    '5 More Minutes Goblin': 'assets/Goblin.jpg',
    'Hostel Noise Banshee': 'assets/enemy_hostel_noise_banshee.jpg',
    Noctharos: 'assets/enemy_noctharos.jpg'
  };

  function createAbilityBar(card, { level = 1, stats = null, supportBonus = null, gold = null, onUpgrade = null, onClose = null } = {}) {
    if (!card) return null;
    const isSupport = card.kind === 'support' || Boolean(card.statBonus);
    const s = stats || card.stats || {};
    const power = !isSupport && s.maxHp ? Math.round(s.maxHp * 0.4 + s.attack * 3 + s.defense * 2 + s.speed * 1.5) : null;
    const cardFrame = ns.getCardImage
      ? ns.getCardImage({ ...card, level, power }, { className: 'ability-inspector__art' })
      : null;

    if (isSupport) {
      const pct = card.statBonus ? card.statBonus.percent : 0;
      const stat = card.statBonus ? card.statBonus.stat : '';
      const roles = Array.isArray(card.matchingRoles) ? card.matchingRoles.join(', ') : '';
      const bar = el(
        'div',
        { className: 'ability-bar__content' },
        el(
          'div',
          { className: 'ability-bar__head' },
          el(
            'div',
            { className: 'ability-bar__identity' },
            el('span', { className: 'ability-bar__meta', text: `${card.rarity} · Support · ${card.type} · Lv.${level}` }),
            el('h3', { className: 'ability-bar__title', text: card.name })
          ),
          onClose
            ? el('button', {
              className: 'ability-bar__close',
              attrs: { type: 'button', 'aria-label': 'Close ability bar' },
              text: '✕',
              onClick: onClose
            })
            : null
        ),
        card.description ? el('p', { className: 'ability-bar__desc', text: card.description }) : null,
        el(
          'div',
          { className: 'ability-bar__abilities' },
          el(
            'div',
            { className: 'ability-bar__block' },
            el('strong', { text: `Bonus: +${pct}% ${stat}` }),
            el('p', { text: `Applies to equipped hero's ${stat}.` })
          ),
          el(
            'div',
            { className: 'ability-bar__block' },
            el('strong', { text: '2× Class Synergy' }),
            el('p', { text: roles ? `Double bonus for: ${roles}` : 'All classes' })
          )
        )
      );
      return el(
        'aside',
        { className: 'ability-bar ability-bar--support ability-inspector', attrs: { 'aria-label': `${card.name} details` } },
        cardFrame ? el('div', { className: 'ability-inspector__card' }, cardFrame) : null,
        bar
      );
    }

    const active = card.activeAbility || {};
    const passive = card.passiveAbility || {};
    const valLabel = active.type === 'heal'
      ? `Heal ${active.healingValue || 0}`
      : `DMG ${active.damageValue || 0}`;
    const enemyIconSrc = ENEMY_ICONS[card.counterEnemy];
    const upgradeCost = 100 * level;
    const isMax = level >= 10;
    const canAfford = gold === null ? true : gold >= upgradeCost;

    const upgradeBtn = typeof onUpgrade === 'function'
      ? el('button', {
        className: 'ability-upgrade-btn',
        attrs: { type: 'button', ...(isMax || !canAfford ? { disabled: 'true' } : {}) },
        text: isMax ? 'Max Level (10)' : `Upgrade (${upgradeCost} Gold)`,
        onClick: onUpgrade
      })
      : null;

    const bar = el(
      'div',
      { className: 'ability-bar__content' },
      el(
        'div',
        { className: 'ability-bar__head' },
        el(
          'div',
          { className: 'ability-bar__identity' },
          el('span', { className: 'ability-bar__meta', text: `${card.rarity} · ${card.faction} · ${card.role} · Lv.${level}` }),
          el('h3', { className: 'ability-bar__title', text: card.name })
        ),
        upgradeBtn,
        onClose
          ? el('button', {
            className: 'ability-bar__close',
            attrs: { type: 'button', 'aria-label': 'Close ability bar' },
            text: '✕',
            onClick: onClose
          })
          : null
      ),
      card.description ? el('p', { className: 'ability-bar__desc', text: card.description }) : null,
      el(
        'div',
        { className: 'ability-bar__stats' },
        el('span', { className: 'ability-bar__stat', text: `HP ${s.maxHp ?? '-'}` }),
        el('span', { className: 'ability-bar__stat', text: `ATK ${s.attack ?? '-'}` }),
        el('span', { className: 'ability-bar__stat', text: `DEF ${s.defense ?? '-'}` }),
        el('span', { className: 'ability-bar__stat', text: `SPD ${s.speed ?? '-'}` })
      ),
      el(
        'div',
        { className: 'ability-bar__abilities' },
        el(
          'div',
          { className: 'ability-bar__block' },
          el('strong', { text: `Active: ${active.name || 'Skill'} (${valLabel} · CD ${active.cooldown ?? 1})` }),
          el('p', { text: active.description || '' })
        ),
        el(
          'div',
          { className: 'ability-bar__block' },
          el('strong', { text: `Passive: ${passive.name || 'Trait'}` }),
          el('p', { text: passive.description || '' })
        )
      ),
      el(
        'div',
        { className: 'ability-bar__counter-row' },
        enemyIconSrc
          ? el('img', { className: 'ability-bar__enemy-icon', attrs: { src: enemyIconSrc, alt: card.counterEnemy, loading: 'lazy' } })
          : el('span', { className: 'ability-bar__enemy-sigil', text: (card.counterEnemy || '?').charAt(0) }),
        el('span', { className: 'status-pill status-pill--crimson ability-bar__counter', text: `2× damage vs ${card.counterEnemy}` })
      ),
      supportBonus
        ? el(
          'div',
          { className: 'ability-bar__support-bonus' },
          el('strong', { text: `Equipped Support: ${supportBonus.name}` }),
          el('span', { text: `+${supportBonus.percent}% ${supportBonus.stat}${supportBonus.classMatched ? ' (2× Class Match!)' : ''}` })
        )
        : null
    );

    return el(
      'aside',
      { className: 'ability-bar', attrs: { 'aria-label': `${card.name} ability details` } },
      bar
    );
  }

  let activePopover = null;
  let activeAnchor = null;
  let activeCardKey = null;

  function hideAbilityBar() {
    if (activePopover) {
      activePopover.remove();
      activePopover = null;
    }
    if (activeAnchor && activeAnchor.classList) {
      activeAnchor.classList.remove('is-ability-selected');
    }
    activeAnchor = null;
    activeCardKey = null;
    if (activePopoverCleanup) {
      activePopoverCleanup();
      activePopoverCleanup = null;
    }
  }

  let activePopoverCleanup = null;

  function positionAbilityPopover(popover, anchor) {
    if (!popover || !anchor || !anchor.getBoundingClientRect) return;
    const vw = root.innerWidth || 1280;
    const vh = root.innerHeight || 800;
    const pad = 8;
    const gap = 10;
    const ar = anchor.getBoundingClientRect();
    const pr = popover.getBoundingClientRect();
    const pw = pr.width || Math.min(320, vw - pad * 2);
    const ph = pr.height || Math.min(360, vh * 0.7);

    let placement = 'right';
    let left = ar.right + gap;
    let top = ar.top + ar.height / 2 - ph / 2;

    if (left + pw <= vw - pad) {
      placement = 'right';
    } else if (ar.left - gap - pw >= pad) {
      placement = 'left';
      left = ar.left - gap - pw;
    } else if (ar.bottom + gap + ph <= vh - pad) {
      placement = 'bottom';
      left = ar.left + ar.width / 2 - pw / 2;
      top = ar.bottom + gap;
    } else if (ar.top - gap - ph >= pad) {
      placement = 'top';
      left = ar.left + ar.width / 2 - pw / 2;
      top = ar.top - gap - ph;
    } else {
      // Narrow mobile fallback: compact sheet below anchor if room, else clamped
      placement = ar.bottom + 8 < vh * 0.72 ? 'bottom' : 'top';
      left = pad;
      top = placement === 'bottom'
        ? Math.min(vh - ph - pad, ar.bottom + 8)
        : Math.max(pad, ar.top - ph - 8);
    }

    left = Math.max(pad, Math.min(vw - pw - pad, left));
    top = Math.max(pad, Math.min(vh - ph - pad, top));

    popover.style.left = Math.round(left) + 'px';
    popover.style.top = Math.round(top) + 'px';
    popover.dataset.placement = placement;

    const arrowX = Math.max(16, Math.min(pw - 16, ar.left + ar.width / 2 - left));
    const arrowY = Math.max(16, Math.min(ph - 16, ar.top + ar.height / 2 - top));
    popover.style.setProperty('--arrow-x', Math.round(arrowX) + 'px');
    popover.style.setProperty('--arrow-y', Math.round(arrowY) + 'px');
  }

  function showAbilityBar(card, anchorElement, options = {}) {
    if (!card || !anchorElement) return null;
    const cardKey = `${card.id}:${options.keySuffix || ''}`;
    if (activeAnchor === anchorElement && activeCardKey === cardKey && activePopover) {
      hideAbilityBar();
      return null;
    }
    hideAbilityBar();

    const content = createAbilityBar(card, { ...options, onClose: hideAbilityBar });
    if (!content) return null;

    const arrow = el('span', { className: 'ability-popover__arrow', attrs: { 'aria-hidden': 'true' } });
    const popover = el('div', { className: 'ability-popover', attrs: { role: 'dialog', 'aria-label': `${card.name} details` } }, arrow, content);

    if (document.body) document.body.appendChild(popover);
    if (anchorElement.classList) anchorElement.classList.add('is-ability-selected');
    activePopover = popover;
    activeAnchor = anchorElement;
    activeCardKey = cardKey;

    positionAbilityPopover(popover, anchorElement);

    const onReposition = () => {
      if (!activePopover || !activeAnchor) return;
      if (activeAnchor.isConnected === false) {
        hideAbilityBar();
        return;
      }
      positionAbilityPopover(activePopover, activeAnchor);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') hideAbilityBar();
    };
    const onPointerDown = (e) => {
      if (!activePopover) return;
      const t = e.target;
      if (activePopover.contains && activePopover.contains(t)) return;
      if (activeAnchor && activeAnchor.contains && activeAnchor.contains(t)) return;
      hideAbilityBar();
    };

    if (root.addEventListener) {
      root.addEventListener('resize', onReposition);
      root.addEventListener('scroll', onReposition, true);
    }
    if (document.addEventListener) {
      document.addEventListener('keydown', onKeyDown);
      document.addEventListener('pointerdown', onPointerDown, true);
    }
    activePopoverCleanup = () => {
      if (root.removeEventListener) {
        root.removeEventListener('resize', onReposition);
        root.removeEventListener('scroll', onReposition, true);
      }
      if (document.removeEventListener) {
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('pointerdown', onPointerDown, true);
      }
    };

    return popover;
  }

  function bindAbilityHover(element, getArgs) {
    if (!element || !element.addEventListener) return;
    let hoverTimer = null;
    element.addEventListener('pointerenter', (e) => {
      if (e && e.pointerType === 'touch') return;
      if (hoverTimer) clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        const args = typeof getArgs === 'function' ? getArgs() : getArgs;
        if (args && args.card) showAbilityBar(args.card, element, args.options || {});
      }, 220);
    });
    element.addEventListener('pointerleave', () => {
      if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
    });
  }

  ns.ui = {
    el,
    formatLuck,
    getFocusProgressPercent,
    formatCountdown,
    formatPackBreakdown,
    createBezelCard,
    createStatCrest,
    createOathButton,
    createSectionBanner,
    createEmptySanctum,
    createPortalCard,
    createAbilityBar,
    showAbilityBar,
    hideAbilityBar,
    bindAbilityHover
  };
})(window);

