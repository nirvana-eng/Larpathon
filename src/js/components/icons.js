/* ==========================================================================
   Eclipse Oath: Focus Siege — SVG Emblem & Icon Registry
   ========================================================================== */
(function (root) {
  'use strict';

  const ns = root.EclipseOath = root.EclipseOath || {};

  const SVG_MAP = {
    eclipseCrest: `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="eo-corona" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffe08a"/>
            <stop offset="55%" stop-color="#f6c453"/>
            <stop offset="100%" stop-color="#dc263b"/>
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="24" stroke="url(#eo-corona)" stroke-width="2.5"/>
        <circle cx="32" cy="32" r="18" fill="#06060b" stroke="#dc263b" stroke-opacity="0.55" stroke-width="1.25"/>
        <path d="M32 6L35 15L32 13L29 15L32 6Z" fill="#ffe08a"/>
        <path d="M32 58L35 49L32 51L29 49L32 58Z" fill="#dc263b"/>
        <path d="M6 32L15 29L13 32L15 35L6 32Z" fill="#f6c453"/>
        <path d="M58 32L49 29L51 32L49 35L58 32Z" fill="#f6c453"/>
        <path d="M32 17V47M24 27L32 21L40 27" stroke="#ffe08a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,

    kingdom: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 18h18"/>
        <path d="M5 18L3.5 8l5.5 4 3-6 3 6 5.5-4L19 18H5Z"/>
      </svg>`,

    focus: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8"/>
        <path d="M12 9v4l2.5 2.5"/>
        <path d="M9 2h6"/>
        <path d="M12 2v3"/>
      </svg>`,

    summoning: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3Z"/>
        <path d="M19 4v3M20.5 5.5h-3"/>
      </svg>`,

    collection: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="4" y="5" width="11" height="15" rx="2"/>
        <path d="M9 3h9a2 2 0 0 1 2 2v13"/>
        <path d="M9.5 11.5l1.5 1.5 2.5-3"/>
      </svg>`,

    siege: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M14.5 17.5L3 6V3h3l11.5 11.5"/>
        <path d="M13 19l6-6"/>
        <path d="M16 16l4 4"/>
        <path d="M9.5 14.5L4 20"/>
        <path d="M14.5 6.5L18 3h3v3l-3.5 3.5"/>
      </svg>`,

    level: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4Z"/>
        <path d="M12 8v8M9 11l3-3 3 3"/>
      </svg>`,

    token: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polygon points="12 2 20 7 20 17 12 22 4 17 4 7 12 2"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>`,

    gold: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="8"/>
        <path d="M12 7v10M9.5 9.5c0-1 1.1-1.5 2.5-1.5s2.5.6 2.5 1.7-1 1.6-2.5 2c-1.5.4-2.5.9-2.5 2.1s1.1 1.7 2.5 1.7 2.5-.6 2.5-1.6"/>
      </svg>`,

    luck: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3a9 9 0 1 0 9 9"/>
        <path d="M15 3.5A7 7 0 0 0 20.5 9"/>
        <path d="M12 8l1.2 2.8L16 12l-2.8 1.2L12 16l-1.2-2.8L8 12l2.8-1.2L12 8Z"/>
      </svg>`,

    arrowRight: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M5 12h14"/>
        <path d="M13 6l6 6-6 6"/>
      </svg>`,

    menu: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16"/>
      </svg>`,

    pause: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path d="M9 6v12M15 6v12"/>
      </svg>`,

    play: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polygon points="7 5 19 12 7 19 7 5"/>
      </svg>`,

    shieldEmpty: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z"/>
        <path d="M12 9v4M12 16h.01"/>
      </svg>`,

    check: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 6L9 17l-5-5"/>
      </svg>`,

    alert: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3l9 16H3L12 3Z"/>
        <path d="M12 10v4M12 17h.01"/>
      </svg>`,

    eyeGuard: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/>
        <circle cx="12" cy="12" r="2.5"/>
      </svg>`
  };

  function getIconMarkup(name) {
    return SVG_MAP[name] || '';
  }

  function createIconElement(name, className) {
    const wrapper = document.createElement('span');
    if (className) {
      wrapper.className = className;
    }
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.innerHTML = getIconMarkup(name);
    return wrapper;
  }

  ns.icons = {
    getIconMarkup,
    createIconElement
  };
})(window);

