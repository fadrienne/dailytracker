/* Hand-drawn style marks. Everything strokes with currentColor, so it follows light and dark mode. */
(function (root) {
  'use strict';

  const ICONS = {
    fish: '<path d="M5 24c6-9 18-12 26-4l9-6v20l-9-6c-8 8-20 5-26-4z"/><circle cx="14" cy="22" r="1.6" fill="currentColor" stroke="none"/><path d="M21 16.5v15M27 16v16"/>',
    microscope: '<path d="M19 5l8-2.5 6.5 17-8 2.5z"/><path d="M22 22l-3 9"/><path d="M12 31h13"/><path d="M31 25c7 3 6 14-6 16"/><path d="M9 43h30"/>',
    seaweed: '<path d="M24 44c-7-8 7-12 0-21s7-12 0-19"/><path d="M24 33c-6-1-9-5-9-9"/><path d="M24 20c6-1 9-5 9-10"/>',
    heart: '<path d="M24 41C8 30 6 18 13 13c5-3 9 0 11 4 2-4 6-7 11-4 7 5 5 17-11 28z"/>',
    bubble: '<circle cx="23" cy="26" r="14"/><path d="M15 22a9 9 0 0 1 7-7"/><circle cx="38" cy="10" r="3"/><circle cx="43" cy="19" r="1.6"/>',
    starfish: '<path d="M24 5l5.5 12 13 1.5-9.5 9 2.5 13L24 33.5 12.5 40.5 15 27.5 5.5 18.5l13-1.5z" stroke-linejoin="round"/><circle cx="24" cy="22" r="1.4" fill="currentColor" stroke="none"/>',
  };

  const ICON_NAMES = Object.keys(ICONS);

  function icon(name, size) {
    const body = ICONS[name] || ICONS.fish;
    const px = size || 28;
    return '<svg class="doodle" width="' + px + '" height="' + px + '" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">' + body + '</svg>';
  }

  /* Pattern tiles for charts. Colour comes from CSS (#patterns rules in styles.css). */
  const PATTERN_COUNT = 8;
  function patternDefs() {
    const p = (i, inner) => '<pattern id="pat-' + i + '" width="8" height="8" patternUnits="userSpaceOnUse">' + inner + '</pattern>';
    return '<svg id="patterns" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
      p(0, '<rect width="8" height="8" class="fill"/>') +
      p(1, '<path d="M-1 9L9-1M-1 5L5-1M3 9L9 3" class="line"/>') +
      p(2, '<circle cx="2" cy="2" r="1.3" class="fill"/><circle cx="6" cy="6" r="1.3" class="fill"/>') +
      p(3, '<path d="M0 2h8M0 6h8" class="line"/>') +
      p(4, '<path d="M0 0l8 8M8 0L0 8" class="line"/>') +
      p(5, '<path d="M2 0v8M6 0v8" class="line"/>') +
      p(6, '<path d="M-1-1L9 9M-1 3L5 9M3-1L9 5" class="line"/>') +
      p(7, '<rect width="8" height="8" class="paper"/>') +
      '</defs></svg>';
  }

  function swatch(i, w, h) {
    const W = w || 28;
    const H = h || 16;
    return '<svg class="swatch" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
      '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" rx="4" fill="url(#pat-' + (i % PATTERN_COUNT) + ')" class="swatch-edge"/></svg>';
  }

  /* Header scatter: small fish, bubbles and hearts. */
  function scatter() {
    return '<svg class="scatter" viewBox="0 0 320 90" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">' +
      '<g transform="translate(8 6) scale(.62)">' + ICONS.fish + '</g>' +
      '<g transform="translate(150 42) scale(.5)">' + ICONS.fish + '</g>' +
      '<g transform="translate(250 4) scale(.55)">' + ICONS.fish + '</g>' +
      '<circle cx="84" cy="14" r="2.6"/><circle cx="104" cy="34" r="1.6"/><circle cx="214" cy="20" r="2.2"/><circle cx="292" cy="62" r="2"/><circle cx="60" cy="62" r="1.8"/>' +
      '<path d="M120 12c-3-4-9-1-6 4 2 3 6 5 6 5s4-2 6-5c3-5-3-8-6-4z" fill="currentColor" stroke="none"/>' +
      '<path d="M226 58c-2-3-6-1-4 3 1.5 2 4 3.5 4 3.5s2.500-1.500 4-3.500c2-4-2-6-4-3z" fill="currentColor" stroke="none"/>' +
      '</svg>';
  }

  /* Seaweed that sits in the page corners. */
  function weed() {
    return '<svg class="weed" viewBox="0 0 70 120" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
      '<path d="M30 118c-10-24 6-34 0-56s6-36 0-58"/><path d="M30 86c-12-4-18-14-18-26"/><path d="M30 52c11-3 18-12 18-24"/>' +
      '<path d="M52 118c-6-16 5-24 1-38"/><path d="M52 98c8-3 12-9 12-16"/></svg>';
  }

  /* The big microscope on the timer card. */
  function microscope() {
    return '<svg class="scope" viewBox="0 0 120 140" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M44 14l24-8 20 52-24 8z"/><path d="M50 22l12-4M56 36l12-4"/>' +
      '<path d="M58 66l-9 26"/><path d="M34 92h40"/><path d="M26 108h58"/>' +
      '<path d="M84 74c22 10 20 40-14 50"/><path d="M24 126h74"/></svg>';
  }

  root.Doodles = { ICONS, ICON_NAMES, icon, PATTERN_COUNT, patternDefs, swatch, scatter, weed, microscope };
})(window);
