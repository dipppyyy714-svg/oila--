/* Оила — серверная нормализация и проверка данных семейной книги. */
'use strict';

var crypto = require('crypto');
var DEFAULTS = require('../public/js/data.js');
var Portraits = require('../public/js/portraits.js');

var LIMITS = {
  name: 80,
  fullName: 120,
  role: 100,
  relation: 60,
  years: 40,
  born: 20,
  city: 80,
  bio: 6000,
  quote: 400,
  tags: 12,
  tag: 40,
  factLabel: 60,
  factValue: 160,
  branchOrder: 60,
  branchSince: 20,
  branchLocation: 80,
  branchTagline: 200,
  branchDescription: 2000,
  branchHeroNote: 120,
  branchMotto: 240,
  traditionTitle: 100,
  traditionText: 1200,
  membersPerBranch: 60,
  photoLength: 700000,
  photoPathLength: 200,
  generationLabel: 60,
  preset: 32
};

var BRANCH_IDS = ['yaqubovlar', 'yusupovlar'];
var PRESETS = ['elderMan', 'elderWoman', 'man', 'woman', 'boy', 'girl', 'elderManYusup', 'elderWomanYusup'];

var LOOK_STRINGS = [
  'skin', 'skinShade', 'hair', 'hairStyle', 'facialHair', 'glassesColor', 'eyeColor',
  'outfit', 'outfitShade', 'shirt', 'accent', 'accent2',
  'headwear', 'headwearColor', 'headwearDark', 'headwearLight', 'palette'
];
var LOOK_BOOLEANS = ['female', 'elder', 'glasses', 'earrings'];

function bad(message) {
  var err = new Error(message || 'Некорректные данные');
  err.status = 400;
  err.code = 'invalid_data';
  err.expose = true;
  return err;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function text(value, max, fallback) {
  if (value === undefined || value === null) return fallback === undefined ? '' : fallback;
  var s;
  if (typeof value === 'string') s = value;
  else if (typeof value === 'number' || typeof value === 'boolean') s = String(value);
  else return fallback === undefined ? '' : fallback;
  s = s.replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim();
  if (s.length > max) s = s.slice(0, max);
  return s;
}

function shortText(value, max, fallback) {
  return text(value, max, fallback).replace(/\s+/g, ' ').trim();
}

/* Фото может быть либо data URL (загрузка через редактор), либо путём к файлу
   в public/assets/img/members/... — так стартовые фотографии не раздувают JSON. */
var ASSET_PHOTO_RE = /^assets\/img\/members\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.(?:jpe?g|png|webp)$/;

function normalizePhoto(value, memberName) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') throw bad('Некорректный формат фото' + (memberName ? ' у участника «' + memberName + '»' : ''));
  var photo = value.trim();
  if (!photo) return '';
  if (/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(photo)) {
    if (photo.length > LIMITS.photoLength) {
      throw bad('Фото слишком большое' + (memberName ? ' у участника «' + memberName + '»' : '') + ' — допустимо до ' + Math.round(LIMITS.photoLength / 1024) + ' КБ');
    }
    return photo;
  }
  var assetPath = photo.replace(/^\.?\//, '');
  if (assetPath.length <= LIMITS.photoPathLength && ASSET_PHOTO_RE.test(assetPath)) return assetPath;
  throw bad('Фото должно быть в формате JPEG, PNG или WebP (data URL или путь assets/img/members/…)' + (memberName ? ' — проверьте участника «' + memberName + '»' : ''));
}

function normalizeId(raw, prefix, used) {
  var id = typeof raw === 'string' ? raw.trim() : '';
  id = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!id) id = prefix + '-' + crypto.randomBytes(4).toString('hex');
  var base = id;
  var n = 2;
  while (used[id]) {
    id = base.slice(0, 58) + '-' + n;
    n += 1;
  }
  used[id] = true;
  return id;
}

function normalizeLook(raw, preset, theme) {
  var base = (PRESETS.indexOf(preset) >= 0 ? preset : 'man');
  var fallback = Portraits.look(base, { palette: theme === 'teal' ? 'teal' : 'amber' });
  if (!isObject(raw)) return fallback;
  var out = {};
  LOOK_STRINGS.forEach(function (key) {
    if (raw[key] !== undefined && raw[key] !== null) {
      var value = String(raw[key]).replace(/[<>"'`\\]/g, '').trim().slice(0, 40);
      if (value) out[key] = value;
    }
  });
  LOOK_BOOLEANS.forEach(function (key) {
    if (raw[key] !== undefined) out[key] = !!raw[key];
  });
  if (!out.palette && fallback.palette) out.palette = fallback.palette;
  if (!Object.keys(out).length) return fallback;
  return out;
}

function normalizeMember(raw, theme) {
  var src = isObject(raw) ? raw : {};
  var name = shortText(src.name, LIMITS.name);
  if (!name) throw bad('Укажите имя каждого члена семьи');
  var fullName = shortText(src.fullName, LIMITS.fullName) || name;
  var generation = Number(src.generation);
  if (generation !== 1 && generation !== 2 && generation !== 3) generation = 3;
  var preset = typeof src.preset === 'string' && PRESETS.indexOf(src.preset) >= 0 ? src.preset : '';

  var tags = [];
  if (Array.isArray(src.tags)) {
    src.tags.forEach(function (t) {
      if (tags.length >= LIMITS.tags) return;
      var value = shortText(t, LIMITS.tag);
      if (value) tags.push(value);
    });
  } else if (typeof src.tags === 'string') {
    src.tags.split(',').forEach(function (t) {
      if (tags.length >= LIMITS.tags) return;
      var value = shortText(t, LIMITS.tag);
      if (value) tags.push(value);
    });
  }

  var rawFacts = Array.isArray(src.facts) ? src.facts.slice(0, 3) : [];
  var facts = [];
  for (var i = 0; i < 3; i++) {
    var f = isObject(rawFacts[i]) ? rawFacts[i] : {};
    facts.push({
      label: shortText(f.label, LIMITS.factLabel),
      value: shortText(f.value, LIMITS.factValue)
    });
  }

  return {
    id: '', // назначается в normalizeBranch с проверкой уникальности
    name: name,
    fullName: fullName,
    role: shortText(src.role, LIMITS.role, 'Член семьи') || 'Член семьи',
    relation: shortText(src.relation, LIMITS.relation, 'родной человек') || 'родной человек',
    generation: generation,
    years: shortText(src.years, LIMITS.years),
    born: shortText(src.born, LIMITS.born),
    city: shortText(src.city, LIMITS.city),
    bio: text(src.bio, LIMITS.bio),
    quote: shortText(src.quote, LIMITS.quote),
    facts: facts,
    tags: tags,
    favorite: !!src.favorite,
    photo: normalizePhoto(src.photo, name),
    preset: preset,
    look: normalizeLook(src.look, preset || (generation === 3 ? 'boy' : 'man'), theme),
    _rawId: src.id
  };
}

function normalizeBranch(branchId, rawBranch) {
  var def = DEFAULTS.branches[branchId];
  var theme = def.theme;
  var src = isObject(rawBranch) ? rawBranch : {};

  var traditions;
  if (Array.isArray(src.traditions)) {
    traditions = [];
    for (var i = 0; i < 3; i++) {
      var t = isObject(src.traditions[i]) ? src.traditions[i] : {};
      var title = shortText(t.title, LIMITS.traditionTitle);
      var body = text(t.text, LIMITS.traditionText);
      if (!title && body) title = 'Семейная традиция';
      traditions.push({ title: title, text: body });
    }
  } else {
    traditions = clone(def.traditions);
  }

  var rawMembers;
  if (Array.isArray(src.members)) rawMembers = src.members;
  else if (Object.prototype.hasOwnProperty.call(src, 'members')) rawMembers = [];
  else rawMembers = def.members;
  if (rawMembers.length > LIMITS.membersPerBranch) {
    throw bad('В одной ветви может быть не больше ' + LIMITS.membersPerBranch + ' человек');
  }
  rawMembers.forEach(function (m) {
    if (!isObject(m)) throw bad('Некорректная запись члена семьи');
  });

  var used = {};
  var members = rawMembers.map(function (m) {
    var member = normalizeMember(m, theme);
    member.id = normalizeId(member._rawId, 'member', used);
    delete member._rawId;
    return member;
  });

  return {
    id: branchId,
    name: def.name,
    ruName: def.ruName,
    theme: theme,
    order: shortText(src.order, LIMITS.branchOrder, def.order) || def.order,
    since: shortText(src.since, LIMITS.branchSince),
    location: shortText(src.location, LIMITS.branchLocation),
    tagline: shortText(src.tagline, LIMITS.branchTagline, def.tagline),
    description: text(src.description, LIMITS.branchDescription, def.description),
    heroNote: shortText(src.heroNote, LIMITS.branchHeroNote, def.heroNote),
    motto: shortText(src.motto, LIMITS.branchMotto, def.motto),
    traditions: traditions,
    members: members
  };
}

function normalizeData(raw) {
  if (!isObject(raw) || !isObject(raw.branches)) {
    throw bad('Некорректная структура данных: отсутствует branches');
  }
  var rawGenerations = isObject(raw.generations) ? raw.generations : {};
  var generations = {};
  ['1', '2', '3'].forEach(function (key) {
    var label = shortText(rawGenerations[key], LIMITS.generationLabel);
    generations[key] = label || DEFAULTS.generations[key];
  });
  var branches = {};
  BRANCH_IDS.forEach(function (id) {
    branches[id] = normalizeBranch(id, raw.branches[id]);
  });
  return { version: 1, generations: generations, branches: branches };
}

function defaultData() {
  return clone(DEFAULTS);
}

module.exports = {
  BRANCH_IDS: BRANCH_IDS,
  LIMITS: LIMITS,
  normalizeData: normalizeData,
  defaultData: defaultData,
  bad: bad
};
