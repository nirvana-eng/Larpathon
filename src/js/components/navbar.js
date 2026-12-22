/* ==========================================================================
   Eclipse Oath: Focus Siege — Single-Tree Responsive Navigation Bar
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};
  const { SECTIONS } = ns.config;
  const { createIconElement, getIconMarkup } = ns.icons;
  const { el } = ns.ui;

  const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');

  function initNavbar({ onNavigate }) {
    const header = document.getElementById('site-header');
    const headerInner = header.querySelector('.header-inner');
    const menuList = document.getElementById('site-menu');
    const menuButton = document.getElementById('nav-menu-btn');
    const brandCrest = document.getElementById('header-brand-crest');
    const menuBtnIcon = document.getElementById('menu-btn-icon');
    const brandLink = header.querySelector('.brand-mark');

    brandCrest.innerHTML = getIconMarkup('eclipseCrest');
    menuBtnIcon.innerHTML = getIconMarkup('menu');

    // Render navigation links once in a single semantic <ul>
    const linkMap = new Map();
    menuList.replaceChildren();

    SECTIONS.forEach((section) => {
      const link = el(
        'a',
        {
          className: 'nav-link',
          attrs: { href: `#${section.id}` },
          dataset: { navSection: section.id },
          onClick: (event) => {
            event.preventDefault();
            closeCollapsedMenu();
            onNavigate(section.id);
          }
        },
        createIconElement(section.icon, 'nav-link__icon'),
        el('span', { text: section.label })
      );

      linkMap.set(section.id, link);
      menuList.appendChild(el('li', null, link));
    });

    if (brandLink) {
      brandLink.addEventListener('click', (event) => {
        event.preventDefault();
        closeCollapsedMenu();
        onNavigate('kingdom');
      });
    }

    function closeCollapsedMenu() {
      if (header.classList.contains('is-wide')) {
        return;
      }
      if (supportsPopover && menuList.matches(':popover-open')) {
        menuList.hidePopover();
      } else {
        menuList.classList.remove(':popover-open');
        menuButton.setAttribute('aria-expanded', 'false');
      }
    }

    // Native popover toggle sync + lightweight fallback if popover isn't supported
    if (supportsPopover) {
      menuList.addEventListener('toggle', (event) => {
        menuButton.setAttribute('aria-expanded', String(event.newState === 'open'));
      });
    } else {
      menuButton.addEventListener('click', () => {
        const isOpen = menuList.classList.toggle(':popover-open');
        menuButton.setAttribute('aria-expanded', String(isOpen));
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menuList.classList.contains(':popover-open')) {
          closeCollapsedMenu();
          menuButton.focus();
        }
      });
    }

    // Measure whether inline nav fits cleanly without wrapping or overflowing
    let lastCollapsedWidth = 0;

    function updateNavLayout() {
      const currentlyWide = header.classList.contains('is-wide');
      const currentWidth = header.clientWidth;

      // Avoid layout thrashing while collapsed unless width increased
      if (!currentlyWide && currentWidth <= lastCollapsedWidth) {
        return;
      }

      const wasOpen =
        !currentlyWide &&
        (supportsPopover ? menuList.matches(':popover-open') : menuList.classList.contains(':popover-open'));

      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      menuList.removeAttribute('popover');

      const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 1;

      if (fitsInline) {
        menuList.classList.remove(':popover-open');
        menuButton.setAttribute('aria-expanded', 'false');
        lastCollapsedWidth = 0;
      } else {
        header.classList.remove('is-wide');
        menuList.setAttribute('popover', 'auto');
        lastCollapsedWidth = currentWidth;

        if (wasOpen) {
          if (supportsPopover) {
            try {
              menuList.showPopover();
            } catch (_err) {
              // Ignore if element is detached
            }
          } else {
            menuList.classList.add(':popover-open');
            menuButton.setAttribute('aria-expanded', 'true');
          }
        }
      }

      root.requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    }

    if ('ResizeObserver' in root) {
      const observer = new ResizeObserver(() => updateNavLayout());
      observer.observe(header);
      observer.observe(menuList);
    } else {
      root.addEventListener('resize', updateNavLayout);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        lastCollapsedWidth = 0;
        updateNavLayout();
      });
    }

    updateNavLayout();

    function setActiveSection(activeId) {
      linkMap.forEach((linkEl, id) => {
        if (id === activeId) {
          linkEl.setAttribute('aria-current', 'page');
        } else {
          linkEl.removeAttribute('aria-current');
        }
      });
    }

    return {
      setActiveSection,
      closeCollapsedMenu
    };
  }

  ns.navbar = {
    initNavbar
  };
})(window);

