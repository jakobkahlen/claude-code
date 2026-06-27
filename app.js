// Ræveland Guiden — App

const TRANSLATE_CACHE_KEY = 'raeveland_translations_v1';
const TRANSLATE_LANG_KEY = 'raeveland_lang';

let state = {
  lang: localStorage.getItem(TRANSLATE_LANG_KEY) || 'da',
  activeCategory: 'alle',
  translations: JSON.parse(localStorage.getItem(TRANSLATE_CACHE_KEY) || '{}'),
  translating: false
};

// --- Translation via MyMemory API ---

async function translateText(text, from = 'da', to = 'en') {
  const cacheKey = `${from}|${to}|${text}`;
  if (state.translations[cacheKey]) return state.translations[cacheKey];

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}&de=jakob@kahlenhansen.com`;
    const res = await fetch(url);
    const data = await res.json();
    const translated = data.responseData?.translatedText || text;
    state.translations[cacheKey] = translated;
    localStorage.setItem(TRANSLATE_CACHE_KEY, JSON.stringify(state.translations));
    return translated;
  } catch {
    return text;
  }
}

async function getDescription(place) {
  if (state.lang === 'da') return place.description_da;
  const cacheKey = `da|en|${place.description_da}`;
  if (state.translations[cacheKey]) return state.translations[cacheKey];
  return translateText(place.description_da);
}

// --- UI Strings ---

const UI = {
  da: {
    heroLabel:   'Sommerhusguide',
    heroSub:     'Udvalgte steder i og omkring Gilleleje',
    allPlaces:   'Alle steder',
    loading:     'Indlæser…',
    translating: 'Oversætter…',
    openMaps:    '→ Åbn i Google Maps',
    footerMap:   '→ Se alle steder på kort',
    places:      (n) => `${n} ${n === 1 ? 'sted' : 'steder'}`
  },
  en: {
    heroLabel:   'Holiday House Guide',
    heroSub:     'Selected places in and around Gilleleje',
    allPlaces:   'All places',
    loading:     'Loading…',
    translating: 'Translating…',
    openMaps:    '→ Open in Google Maps',
    footerMap:   '→ View all places on map',
    places:      (n) => `${n} ${n === 1 ? 'place' : 'places'}`
  }
};

function t(key, ...args) {
  const fn = UI[state.lang][key];
  return typeof fn === 'function' ? fn(...args) : fn;
}

// --- Category helpers ---

function getCategoryLabel(catId) {
  const cat = GUIDE_DATA.categories.find(c => c.id === catId);
  if (!cat) return catId;
  return state.lang === 'da' ? cat.da : cat.en;
}

function getFilteredPlaces() {
  if (state.activeCategory === 'alle') return GUIDE_DATA.places;
  return GUIDE_DATA.places.filter(p => p.category === state.activeCategory);
}

// --- Render ---

function renderCategories() {
  const bar = document.getElementById('categories-bar');
  bar.innerHTML = GUIDE_DATA.categories.map(cat => `
    <button
      class="cat-btn ${cat.id === state.activeCategory ? 'active' : ''}"
      data-cat="${cat.id}"
    >${state.lang === 'da' ? cat.da : cat.en}</button>
  `).join('');

  bar.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.cat;
      renderCategories();
      renderPlaces();
    });
  });
}

async function renderPlaces() {
  const grid = document.getElementById('places-grid');
  const sectionTitle = document.getElementById('section-title');
  const sectionCount = document.getElementById('section-count');

  const places = getFilteredPlaces();
  sectionTitle.textContent = getCategoryLabel(state.activeCategory);
  sectionCount.textContent = t('places', places.length);

  if (state.lang === 'en' && !state.translating) {
    grid.innerHTML = `<div class="loading">${t('translating')}</div>`;
    state.translating = true;
    await Promise.all(places.map(p => getDescription(p)));
    state.translating = false;
  }

  grid.innerHTML = places.map(place => {
    const desc = state.lang === 'da'
      ? place.description_da
      : (state.translations[`da|en|${place.description_da}`] || place.description_da);

    const catLabel = getCategoryLabel(place.category);

    return `
      <div class="place-card" data-id="${place.id}">
        <div class="place-category-tag">${catLabel}</div>
        <div class="place-name">${place.name}</div>
        <div class="place-description">${desc}</div>
        <div class="place-footer">
          <span class="place-address">${place.address}</span>
          <a class="place-link" href="${place.maps_url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${t('openMaps')}</a>
        </div>
      </div>
    `;
  }).join('');
}

function renderStaticUI() {
  document.getElementById('hero-label').textContent = t('heroLabel');
  document.getElementById('hero-subtitle').textContent = t('heroSub');
  document.getElementById('footer-map-link').textContent = t('footerMap');
  document.documentElement.lang = state.lang;

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === state.lang);
  });
}

async function setLang(lang) {
  state.lang = lang;
  localStorage.setItem(TRANSLATE_LANG_KEY, lang);
  renderStaticUI();
  renderCategories();
  await renderPlaces();
}

// --- Init ---

function init() {
  // Language toggle
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });

  renderStaticUI();
  renderCategories();
  renderPlaces();
}

document.addEventListener('DOMContentLoaded', init);
