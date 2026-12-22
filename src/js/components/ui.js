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
        const key = `${cards}|${isDemo ? 'demo' : 'standard'}|${
          guaranteeEpicPlus ? 'epic' : guaranteeRarePlus ? 'rare' : 'none'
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
    createPortalCard
  };
})(window);

