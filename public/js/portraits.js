/* Оила — рисованные портреты-заглушки.
   Если у члена семьи загружена настоящая фотография (member.photo),
   приложение показывает её вместо иллюстрации. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.OilaPortraits = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var uid = 0;

  var PALETTES = {
    amber: {
      bg1: '#f9ead7', bg2: '#edc8a1', shape: '#f6d7b7', glow: '#ffe8c9',
      accent: '#b95432', accent2: '#d79a3f', deep: '#4a2c1c', cheek: '#e87862'
    },
    teal: {
      bg1: '#e7f1ed', bg2: '#bcd9d2', shape: '#d2e6e0', glow: '#f4fbf8',
      accent: '#1f6f6a', accent2: '#d2a04b', deep: '#173d3a', cheek: '#e27f6c'
    }
  };

  var BASE_LOOK = {
    palette: 'amber',
    skin: '#e7b58e',
    skinShade: '#d0956b',
    hair: '#33231b',
    hairStyle: 'short',
    female: false,
    elder: false,
    headwear: 'none',
    headwearColor: '#b95432',
    headwearDark: '#8f3d22',
    headwearLight: '#f0c7a4',
    facialHair: 'none',
    glasses: false,
    glassesColor: '#6b4a2b',
    eyeColor: '#4b2e1f',
    outfit: '#7f9275',
    outfitShade: '#5f7258',
    shirt: '#f5ead9',
    accent: '#d9a14a',
    accent2: '#d9a14a',
    earrings: false
  };

  var PRESETS = {
    elderMan: {
      skin: '#dba981', skinShade: '#bf8860', hair: '#9b938a', hairStyle: 'short',
      female: false, elder: true, facialHair: 'greyBeard', glasses: true, glassesColor: '#a27034',
      outfit: '#7d8972', outfitShade: '#5e6955', shirt: '#f3e7d5', accent: '#d9a14a', accent2: '#d9a14a'
    },
    elderWoman: {
      skin: '#e6b68f', skinShade: '#cb936c', hair: '#b9b1a8', hairStyle: 'covered',
      female: true, elder: true, headwear: 'scarf', headwearColor: '#eadbc3', headwearDark: '#d6c0a2',
      headwearLight: '#f7eddd', outfit: '#b95432', outfitShade: '#944023', shirt: '#f6ead8',
      accent: '#d9a14a', accent2: '#d9a14a', earrings: true
    },
    man: {
      skin: '#e3b088', skinShade: '#c8936b', hair: '#2e211a', hairStyle: 'short',
      female: false, elder: false, facialHair: 'moustache', glasses: false,
      outfit: '#768c71', outfitShade: '#566d53', shirt: '#f1e4d1', accent: '#d9a14a', accent2: '#d9a14a'
    },
    woman: {
      skin: '#e9b992', skinShade: '#cf9a73', hair: '#33231b', hairStyle: 'long',
      female: true, elder: false, outfit: '#b95432', outfitShade: '#954024', shirt: '#f6ead8',
      accent: '#e2b05c', accent2: '#e2b05c', earrings: true
    },
    boy: {
      skin: '#e5b38b', skinShade: '#c9946c', hair: '#2c1f18', hairStyle: 'wavy',
      female: false, elder: false, glasses: false, outfit: '#d99a3f', outfitShade: '#bd7d2a',
      shirt: '#f6ecd9', accent: '#fff0d2', accent2: '#fff0d2'
    },
    girl: {
      skin: '#ecc09b', skinShade: '#d29e78', hair: '#33231b', hairStyle: 'braids',
      female: true, elder: false, outfit: '#d9a23f', outfitShade: '#b9832c', shirt: '#f7eddc',
      accent: '#b95432', accent2: '#b95432', earrings: false
    }
  };

  PRESETS.elderManYusup = Object.assign({}, PRESETS.elderMan, {
    headwear: 'doppa', headwearColor: '#1f6f6a', headwearDark: '#155752', headwearLight: '#3c8d87',
    outfit: '#78837a', outfitShade: '#5a655d', accent: '#d9a14a'
  });

  PRESETS.elderWomanYusup = Object.assign({}, PRESETS.elderWoman, {
    headwearColor: '#2b7a75', headwearDark: '#1d5b57', headwearLight: '#4f9993',
    outfit: '#1f6f6a', outfitShade: '#165551', shirt: '#f2e7d4'
  });

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function hexToRgb(hex) {
    var h = String(hex || '#888888').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return { r: 136, g: 136, b: 136 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function shade(hex, percent) {
    var c = hexToRgb(hex);
    var t = percent < 0 ? 0 : 255;
    var p = Math.abs(percent) / 100;
    function mix(v) { return Math.round((t - v) * p + v); }
    return '#' + [mix(c.r), mix(c.g), mix(c.b)].map(function (v) {
      return ('0' + v.toString(16)).slice(-2);
    }).join('');
  }

  function look(presetName, overrides) {
    var base = PRESETS[presetName] || PRESETS.man;
    return Object.assign({}, BASE_LOOK, base, overrides || {});
  }

  function resolveLook(member) {
    if (member && member.look) return Object.assign({}, BASE_LOOK, member.look);
    var branch = member && member.branch === 'yusupovlar' ? 'teal' : 'amber';
    return Object.assign({}, BASE_LOOK, PRESETS.man, { palette: branch });
  }

  function flower(cx, cy, scale, color, opacity) {
    var petals = '';
    for (var i = 0; i < 8; i++) {
      petals += '<ellipse cx="0" cy="-17" rx="4.2" ry="9.5" transform="rotate(' + (i * 45) + ')"/>';
    }
    return '<g transform="translate(' + cx + ' ' + cy + ') scale(' + scale + ')" fill="' + color + '" opacity="' + opacity + '">' +
      petals + '<circle r="4.6" fill="#fff9ef"/><circle r="2" fill="' + color + '"/></g>';
  }

  function diamondRow(xs, y, color, size) {
    return xs.map(function (x, i) {
      return '<rect x="' + (x - size / 2) + '" y="' + (y - size / 2) + '" width="' + size + '" height="' + size +
        '" rx="1.2" transform="rotate(45 ' + x + ' ' + y + ')" fill="' + (i % 2 ? color : '#fff3df') + '" opacity=".92"/>';
    }).join('');
  }

  function braid(side, hair, accent) {
    var x = side === 'left' ? 119 : 281;
    var dir = side === 'left' ? -1 : 1;
    var d = 'M' + x + ' 322 C' + (x + dir * 12) + ' 362 ' + (x + dir * 4) + ' 420 ' + (x + dir * 10) + ' 472';
    var segs = '';
    for (var i = 0; i < 5; i++) {
      var yy = 350 + i * 26;
      var xx = x + dir * (4 + i * 1.2);
      segs += '<ellipse cx="' + xx + '" cy="' + yy + '" rx="13" ry="16" transform="rotate(' + (dir * (14 + i * 2)) + ' ' + xx + ' ' + yy +
        ')" fill="' + (i % 2 ? shade(hair, 10) : hair) + '"/>';
    }
    return '<path d="' + d + '" fill="none" stroke="' + hair + '" stroke-width="24" stroke-linecap="round"/>' + segs +
      '<rect x="' + (x + dir * 12 - 10) + '" y="462" width="20" height="9" rx="4.5" fill="' + accent + '"/>' +
      '<path d="M' + (x + dir * 12 - 5) + ' 470l-3 16m8-15 1 17m6-17 4 15" stroke="' + hair + '" stroke-width="3" stroke-linecap="round"/>';
  }

  function svg(member, opts) {
    opts = opts || {};
    var l = resolveLook(member);
    var pal = PALETTES[l.palette] || PALETTES.amber;
    if (l.palette === 'teal' && l.outfit === BASE_LOOK.outfit) {
      l.outfit = '#3c7f79';
      l.outfitShade = '#2a635e';
    }
    var id = 'p' + (++uid);
    var hair = l.hair;
    var hairLight = shade(hair, 16);
    var scarf = l.headwearColor || '#eadbc3';
    var scarfDark = l.headwearDark || shade(scarf, -14);
    var scarfLight = l.headwearLight || shade(scarf, 18);
    var covered = l.headwear === 'scarf';
    var name = member && member.name ? member.name : 'Портрет';

    var defs = '<defs>' +
      '<linearGradient id="' + id + '-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + pal.bg1 + '"/><stop offset="1" stop-color="' + pal.bg2 + '"/></linearGradient>' +
      '<radialGradient id="' + id + '-glow" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="' + pal.glow + '" stop-opacity=".9"/><stop offset="1" stop-color="' + pal.glow + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + '-skin" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="' + shade(l.skin, 8) + '"/><stop offset=".55" stop-color="' + l.skin + '"/><stop offset="1" stop-color="' + l.skinShade + '"/></linearGradient>' +
      '<linearGradient id="' + id + '-skin2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + l.skin + '"/><stop offset="1" stop-color="' + l.skinShade + '"/></linearGradient>' +
      '<linearGradient id="' + id + '-cloth" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="' + shade(l.outfit, 10) + '"/><stop offset="1" stop-color="' + l.outfitShade + '"/></linearGradient>' +
      '<linearGradient id="' + id + '-hair" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="' + hairLight + '"/><stop offset=".5" stop-color="' + hair + '"/><stop offset="1" stop-color="' + shade(hair, -10) + '"/></linearGradient>' +
      '<linearGradient id="' + id + '-scarf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + scarfLight + '"/><stop offset=".55" stop-color="' + scarf + '"/><stop offset="1" stop-color="' + scarfDark + '"/></linearGradient>' +
      '<radialGradient id="' + id + '-cheek"><stop offset="0" stop-color="' + pal.cheek + '" stop-opacity=".42"/><stop offset="1" stop-color="' + pal.cheek + '" stop-opacity="0"/></radialGradient>' +
      '</defs>';

    var bg = '<rect width="400" height="500" fill="url(#' + id + '-bg)"/>' +
      '<path d="M72 500V224a128 128 0 0 1 256 0v276Z" fill="' + pal.shape + '" opacity=".72"/>' +
      '<path d="M60 500V220a140 140 0 0 1 280 0v280" fill="none" stroke="' + pal.accent + '" stroke-width="1.6" opacity=".26"/>' +
      '<ellipse cx="200" cy="212" rx="168" ry="156" fill="url(#' + id + '-glow)"/>' +
      flower(48, 64, 1.05, pal.accent, 0.42) + flower(352, 58, 0.72, pal.accent2, 0.5) +
      flower(356, 430, 1.15, pal.accent, 0.3) + flower(44, 368, 0.62, pal.accent2, 0.42) +
      '<g fill="' + pal.accent + '" opacity=".38"><circle cx="86" cy="98" r="3"/><circle cx="320" cy="112" r="2.4"/><circle cx="333" cy="150" r="1.8"/><circle cx="62" cy="132" r="2"/><circle cx="70" cy="286" r="2.2"/><circle cx="336" cy="312" r="2.6"/></g>';

    // --- Торс и одежда ---
    var body = '<path d="M-16 512C4 434 80 392 153 367L247 367C320 392 396 434 416 512Z" fill="url(#' + id + '-cloth)"/>' +
      '<path d="M58 512C66 454 98 420 140 398" fill="none" stroke="' + shade(l.outfit, 20) + '" stroke-width="3" opacity=".28" stroke-linecap="round"/>' +
      '<path d="M342 512C334 454 302 420 260 398" fill="none" stroke="' + shade(l.outfit, -22) + '" stroke-width="3" opacity=".32" stroke-linecap="round"/>';

    if (covered) {
      body += '<path d="M152 368C170 382 184 398 200 432C216 398 230 382 248 368Z" fill="' + l.shirt + '"/>' +
        '<path d="M154 370C176 392 224 392 246 370" fill="none" stroke="' + l.accent + '" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round" opacity=".9"/>' +
        '<path d="M188 404l6-6 6 6-6 6Zm12 4 6-6 6 6-6 6Z" fill="' + l.accent + '" opacity=".7"/>';
    } else {
      body += '<path d="M152 368C170 382 184 398 200 432C216 398 230 382 248 368Z" fill="' + l.shirt + '"/>' +
        '<path d="M152 369C174 390 226 390 248 369" fill="none" stroke="' + l.accent + '" stroke-width="7" stroke-dasharray="2 11" stroke-linecap="round" opacity=".95"/>' +
        '<path d="M160 372C178 390 222 390 240 372" fill="none" stroke="' + shade(l.outfit, -25) + '" stroke-width="1.4" opacity=".45"/>' +
        '<g opacity=".85">' + diamondRow([187, 200, 213], 413, l.accent, 5) + '</g>';
    }

    // --- Шея ---
    var neck = covered ? '' :
      '<path d="M172 288h56v66c0 20-13 31-28 31s-28-11-28-31Z" fill="url(#' + id + '-skin2)"/>' +
      '<path d="M176 300c8 12 40 12 48 0" fill="none" stroke="' + shade(l.skinShade, -12) + '" stroke-width="2.4" opacity=".5" stroke-linecap="round"/>';

    // --- Волосы (задний слой) ---
    var hairBack = '';
    if (!covered) {
      if (l.hairStyle === 'long' || l.hairStyle === 'braids') {
        var endY = l.hairStyle === 'braids' ? 420 : 458;
        hairBack = '<path d="M106 214C82 282 86 388 100 ' + endY + 'h200c14-' + (endY - 214) + ' 18-' + (endY - 132) + ' -6-' + (endY - 214) +
          ' 2-62-34-114-94-114s-96 52-94 114Z" fill="url(#' + id + '-hair)"/>';
      } else if (l.hairStyle === 'bob') {
        hairBack = '<path d="M108 210C90 270 96 326 122 356c10 12 26 10 30-2V198h96v156c4 12 20 14 30 2 26-30 32-86 14-146 0-64-38-112-92-112s-92 48-92 112Z" fill="url(#' + id + '-hair)"/>';
      } else if (l.hairStyle === 'bun') {
        hairBack = '<circle cx="200" cy="92" r="37" fill="url(#' + id + '-hair)"/>' +
          '<path d="M166 104c8-22 60-22 68 0" fill="none" stroke="' + hairLight + '" stroke-width="3" opacity=".5" stroke-linecap="round"/>' +
          '<path d="M177 106h46" stroke="' + l.accent + '" stroke-width="5" stroke-linecap="round" opacity=".9"/>';
      }
    }

    // --- Платок (задняя часть) ---
    var scarfBack = '';
    if (covered) {
      scarfBack = '<path d="M104 264C88 190 112 126 154 100C178 86 222 86 246 100C288 126 312 190 296 264C284 304 258 326 200 326s-84-22-96-62Z" fill="url(#' + id + '-scarf)"/>' +
        '<path d="M108 292C84 360 78 440 68 512H152C144 444 150 386 172 356Z" fill="' + scarfDark + '"/>' +
        '<path d="M292 292C316 360 322 440 332 512H248C256 444 250 386 228 356Z" fill="' + shade(scarfDark, -8) + '"/>' +
        '<path d="M104 330C94 390 92 450 86 506" fill="none" stroke="' + scarfLight + '" stroke-width="3" opacity=".45" stroke-linecap="round"/>' +
        '<path d="M296 330c10 60 12 120 18 176" fill="none" stroke="' + scarfLight + '" stroke-width="3" opacity=".32" stroke-linecap="round"/>' +
        '<g opacity=".8">' + diamondRow([104, 122, 140], 420, l.accent, 6) + diamondRow([262, 280, 298], 420, l.accent, 6) + '</g>' +
        '<path d="M90 468h56M254 468h58" stroke="' + l.accent + '" stroke-width="2" opacity=".55"/>';
    }

    // --- Уши ---
    var ears = covered ? '' :
      '<ellipse cx="115" cy="236" rx="14" ry="24" fill="' + l.skinShade + '"/><path d="M114 226c-5 4-6 14 0 20" fill="none" stroke="' + shade(l.skinShade, -22) + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<ellipse cx="285" cy="236" rx="14" ry="24" fill="' + l.skinShade + '"/><path d="M286 226c5 4 6 14 0 20" fill="none" stroke="' + shade(l.skinShade, -22) + '" stroke-width="2.4" stroke-linecap="round"/>';

    // --- Лицо ---
    var face = '<path d="M200 112C254 112 286 152 284 214C282 268 256 324 200 335C144 324 118 268 116 214C114 152 146 112 200 112Z" fill="url(#' + id + '-skin)"/>' +
      '<path d="M124 230C130 282 154 314 200 329C158 322 128 282 124 230Z" fill="' + shade(l.skinShade, -10) + '" opacity=".22"/>' +
      '<ellipse cx="151" cy="270" rx="27" ry="15" fill="url(#' + id + '-cheek)"/>' +
      '<ellipse cx="249" cy="270" rx="27" ry="15" fill="url(#' + id + '-cheek)"/>' +
      '<path d="M184 150C192 144 208 144 216 150" fill="none" stroke="' + shade(l.skin, 18) + '" stroke-width="5" opacity=".35" stroke-linecap="round"/>';

    // --- Волосы (передний слой) ---
    var hairFront = '';
    if (!covered) {
      if (l.hairStyle === 'wavy') {
        hairFront = '<path d="M119 206C110 146 150 98 200 98C252 98 292 146 281 206C272 170 252 150 230 144C218 155 198 155 186 144C164 150 132 170 119 206Z" fill="url(#' + id + '-hair)"/>' +
          '<path d="M119 192c8-4 12 8 10 30l-6 8c-4-14-6-26-4-38Zm162 0c-8-4-12 8-10 30l6 8c4-14 6-26 4-38Z" fill="' + hair + '"/>' +
          '<path d="M155 122c10-10 24-16 38-17M222 111c12 3 24 10 32 21" fill="none" stroke="' + hairLight + '" stroke-width="3" opacity=".45" stroke-linecap="round"/>';
      } else if (l.hairStyle === 'long' || l.hairStyle === 'braids') {
        hairFront = '<path d="M120 196C130 142 162 104 200 100C240 104 272 142 280 196C272 158 246 130 200 128C154 130 128 158 120 196Z" fill="url(#' + id + '-hair)"/>' +
          '<path d="M200 100C166 100 134 128 120 188C118 166 124 138 146 118C164 102 184 98 200 102Z" fill="' + hair + '"/>' +
          '<path d="M200 100C234 100 266 128 280 188C282 166 276 138 254 118C236 102 216 98 200 102Z" fill="' + hair + '"/>' +
          '<path d="M200 100v28" stroke="' + shade(l.skinShade, -8) + '" stroke-width="2" opacity=".35" stroke-linecap="round"/>' +
          '<path d="M140 142c16-16 38-26 60-28M220 114c22 4 42 16 56 34" fill="none" stroke="' + hairLight + '" stroke-width="3" opacity=".4" stroke-linecap="round"/>';
      } else if (l.hairStyle === 'bob') {
        hairFront = '<path d="M118 214C112 148 150 100 200 100C250 100 288 148 282 214C276 168 252 140 214 134C190 156 156 166 132 196C126 202 122 208 118 214Z" fill="url(#' + id + '-hair)"/>' +
          '<path d="M278 190c8 8 8 24 2 40l-6 4c4-16 6-30 4-44Z" fill="' + hair + '"/>' +
          '<path d="M150 128c16-12 34-18 52-18M222 113c18 4 34 14 44 30" fill="none" stroke="' + hairLight + '" stroke-width="3.2" opacity=".45" stroke-linecap="round"/>';
      } else if (l.hairStyle === 'bun') {
        hairFront = '<path d="M121 200C116 146 150 106 200 106C250 106 284 146 279 200C272 166 248 142 200 140C152 142 128 166 121 200Z" fill="url(#' + id + '-hair)"/>' +
          '<path d="M121 192c7-4 10 6 8 24l-5 8c-4-12-5-22-3-32Zm158 0c-7-4-10 6-8 24l5 8c4-12 5-22 3-32Z" fill="' + hair + '"/>' +
          '<path d="M150 132c14-10 30-16 50-16M222 118c16 5 30 14 40 28" fill="none" stroke="' + hairLight + '" stroke-width="3" opacity=".42" stroke-linecap="round"/>';
      } else {
        hairFront = '<path d="M120 202C114 144 150 102 200 100C254 100 288 146 281 202C270 164 246 142 206 140C168 140 138 160 120 202Z" fill="url(#' + id + '-hair)"/>' +
          '<path d="M120 192c7-4 10 6 8 24l-5 8c-4-12-5-22-3-32Zm160 0c-7-4-10 6-8 24l5 8c4-12 5-22 3-32Z" fill="' + hair + '"/>' +
          '<path d="M150 132c14-12 32-18 52-18M226 116c18 4 34 14 44 30" fill="none" stroke="' + hairLight + '" stroke-width="3" opacity=".38" stroke-linecap="round"/>';
      }
    } else {
      hairFront = '<path d="M118 208C112 154 150 108 200 108C250 108 288 154 282 208C274 172 250 146 200 144C150 146 126 172 118 208Z" fill="url(#' + id + '-scarf)"/>' +
        '<path d="M124 192C134 152 164 124 200 122C236 122 266 152 276 192" fill="none" stroke="' + scarfLight + '" stroke-width="2.4" opacity=".65"/>' +
        '<g opacity=".9">' + diamondRow([154, 178, 200, 222, 246], 134, l.accent, 6) + '</g>' +
        '<path d="M118 208C126 220 128 238 126 252M282 208C274 220 272 238 274 252" fill="none" stroke="' + scarfDark + '" stroke-width="3" opacity=".55" stroke-linecap="round"/>';
    }

    // --- Черты лица ---
    var browColor = shade(hair, -12);
    var browW = l.female ? 4 : 5.4;
    var brows = '<path d="M139 207Q161 195 184 206" fill="none" stroke="' + browColor + '" stroke-width="' + browW + '" stroke-linecap="round"/>' +
      '<path d="M261 207Q239 195 216 206" fill="none" stroke="' + browColor + '" stroke-width="' + browW + '" stroke-linecap="round"/>';

    var eyes = '<g>' +
      '<path d="M142 227Q162 213 182 227Q162 240 142 227Z" fill="#fffaf3"/>' +
      '<circle cx="163" cy="227" r="8" fill="' + l.eyeColor + '"/><circle cx="163" cy="227" r="3.6" fill="#1f120c"/><circle cx="165.6" cy="224" r="2.1" fill="#fff"/>' +
      '<path d="M142 227Q162 213 182 227" fill="none" stroke="#3a2419" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M218 227Q238 213 258 227Q238 240 218 227Z" fill="#fffaf3"/>' +
      '<circle cx="237" cy="227" r="8" fill="' + l.eyeColor + '"/><circle cx="237" cy="227" r="3.6" fill="#1f120c"/><circle cx="239.6" cy="224" r="2.1" fill="#fff"/>' +
      '<path d="M218 227Q238 213 258 227" fill="none" stroke="#3a2419" stroke-width="3.2" stroke-linecap="round"/>' +
      (l.female ? '<path d="M142 227l-5-4M182 227l5-4M258 227l5-4M218 227l-5-4" fill="none" stroke="#3a2419" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>' : '') +
      (l.elder ? '<path d="M139 232l-7 3M141 237l-6 6M261 232l7 3M259 237l6 6" fill="none" stroke="' + shade(l.skinShade, -18) + '" stroke-width="2" stroke-linecap="round" opacity=".65"/>' : '') +
      '</g>';

    var nose = '<path d="M201 230C198 247 192 258 194 265C197 272 208 272 213 265" fill="none" stroke="' + shade(l.skinShade, -22) + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M193 266q7 5 15 0" fill="none" stroke="' + shade(l.skinShade, -32) + '" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>';

    // Борода (под ртом)
    var beard = '';
    if (l.facialHair === 'beard' || l.facialHair === 'greyBeard') {
      var beardColor = l.facialHair === 'greyBeard' ? '#d8d2c8' : hair;
      var beardShade = l.facialHair === 'greyBeard' ? '#b9b1a5' : shade(hair, -18);
      beard = '<path d="M117 236C120 302 152 350 200 352C248 350 280 302 283 236C276 286 248 318 200 318C154 318 122 286 117 236Z" fill="' + beardColor + '"/>' +
        '<path d="M124 272c8 40 34 66 76 70 42-4 68-30 76-70" fill="none" stroke="' + beardShade + '" stroke-width="2.2" opacity=".45"/>' +
        '<path d="M162 326c10 10 24 16 38 18M238 326c-10 10-24 16-38 18M148 308c6 10 14 18 24 24M252 308c-6 10-14 18-24 24" fill="none" stroke="' + beardShade + '" stroke-width="2" stroke-linecap="round" opacity=".55"/>' +
        '<path d="M174 342c8 6 16 8 26 8s18-2 26-8" fill="none" stroke="' + beardShade + '" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>';
    }

    var mouthW = l.female ? 24 : 21;
    var mouth = '<path d="M' + (200 - mouthW) + ' 287Q200 280 ' + (200 + mouthW) + ' 287Q200 303 ' + (200 - mouthW) + ' 287Z" fill="#b76055"/>' +
      '<path d="M' + (200 - mouthW) + ' 287Q200 293 ' + (200 + mouthW) + ' 287" fill="none" stroke="#8e4038" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M188 297Q200 301 212 297" fill="none" stroke="#f2b6a8" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>' +
      (l.elder ? '<path d="M172 283c-4-3-7-4-10-3M228 283c4-3 7-4 10-3" fill="none" stroke="' + shade(l.skinShade, -22) + '" stroke-width="2" stroke-linecap="round" opacity=".65"/>' : '');

    var moustache = '';
    if (l.facialHair === 'moustache' || l.facialHair === 'beard' || l.facialHair === 'greyBeard') {
      var mCol = l.facialHair === 'greyBeard' ? '#ddd7cd' : hair;
      moustache = '<path d="M169 282C181 270 193 273 200 279C207 273 219 270 231 282C220 287 209 285 200 285C191 285 180 287 169 282Z" fill="' + mCol + '"/>';
    }

    var glasses = '';
    if (l.glasses) {
      var gc = l.glassesColor || '#6b4a2b';
      glasses = '<g fill="rgba(255,255,255,.14)" stroke="' + gc + '" stroke-width="3.6">' +
        '<circle cx="162" cy="228" r="25"/><circle cx="238" cy="228" r="25"/>' +
        '<path d="M187 225Q200 215 213 225M137 223L117 217M263 223L283 217" fill="none" stroke-linecap="round"/>' +
        '</g><path d="M150 218c4-7 12-11 20-12M226 218c4-7 12-11 20-12" fill="none" stroke="#fff" stroke-width="2.4" opacity=".55" stroke-linecap="round"/>';
    }

    var earrings = '';
    if (l.earrings) {
      var er = l.accent || '#e2b05c';
      earrings = '<g>' +
        '<circle cx="109" cy="258" r="5" fill="' + er + '"/><path d="M109 264c-5 8-5 14 0 18 5-4 5-10 0-18Z" fill="' + er + '"/>' +
        '<circle cx="291" cy="258" r="5" fill="' + er + '"/><path d="M291 264c-5 8-5 14 0 18 5-4 5-10 0-18Z" fill="' + er + '"/>' +
        '<circle cx="108" cy="256" r="1.6" fill="#fff3d6"/><circle cx="290" cy="256" r="1.6" fill="#fff3d6"/>' +
        '</g>';
    }

    var doppa = '';
    if (l.headwear === 'doppa') {
      doppa = '<g>' +
        '<path d="M128 156C126 114 154 82 200 80C246 82 274 114 272 156C238 142 162 142 128 156Z" fill="' + l.headwearColor + '"/>' +
        '<path d="M142 124C158 104 178 94 200 92C222 94 242 104 258 124" fill="none" stroke="' + l.headwearLight + '" stroke-width="3" opacity=".7" stroke-linecap="round"/>' +
        '<path d="M128 154C162 140 238 140 272 154L270 174C236 159 164 159 130 174Z" fill="' + l.headwearDark + '"/>' +
        '<path d="M131 168C164 155 236 155 269 168" fill="none" stroke="' + l.accent + '" stroke-width="2.6" opacity=".95"/>' +
        '<g opacity=".95">' + diamondRow([154, 178, 200, 222, 246], 150, l.accent, 7) + '</g>' +
        '<g opacity=".85">' + diamondRow([166, 190, 210, 234], 123, l.accent, 5) + '</g>' +
        '<circle cx="200" cy="79" r="5" fill="' + l.accent + '"/><path d="M200 74c2-6 7-8 11-7" fill="none" stroke="' + l.accent + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '</g>';
    }

    var braids = (!covered && l.hairStyle === 'braids') ? braid('left', hair, l.accent) + braid('right', hair, l.accent) : '';

    var content = bg + body + neck + hairBack + scarfBack + ears + face + hairFront +
      brows + eyes + nose + beard + mouth + moustache + glasses + earrings + braids + doppa;

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" role="img" aria-label="Портрет: ' + esc(name) + '" preserveAspectRatio="xMidYMid slice" class="portrait-svg">' +
      defs + content + '</svg>';
  }

  function markup(member, opts) {
    if (member && member.photo) {
      var alt = member.name ? 'Фотография: ' + esc(member.name) : 'Семейное фото';
      return '<img class="portrait-photo" src="' + esc(member.photo) + '" alt="' + alt + '" loading="lazy" decoding="async">';
    }
    return svg(member, opts);
  }

  return {
    svg: svg,
    markup: markup,
    look: look,
    presets: PRESETS,
    palette: function (palette) { return PALETTES[palette] || PALETTES.amber; },
    shade: shade
  };
});
