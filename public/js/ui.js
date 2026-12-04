// AtmosDash client-side script:
// view navigation, search form behaviour, search history and temperature unit.

const HISTORY_KEY = 'wv_history';
const UNIT_KEY = 'wv_unit';
const MAX_HISTORY = 8;

// localStorage helpers (try/catch in case storage is blocked by the browser)
function load(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (err) {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // Ignore: preferences just won't persist
  }
}

// Small helper for building elements safely (textContent, not innerHTML)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

let unit = load(UNIT_KEY, 'C') === 'F' ? 'F' : 'C';
let history = load(HISTORY_KEY, []);

/* ---------- Temperature unit ---------- */

// Temperatures from the server are Celsius; convert if the user prefers Fahrenheit
function convert(celsius) {
  return Math.round(unit === 'F' ? (celsius * 9) / 5 + 32 : celsius);
}

// Update every element that has a data-temp (Celsius) value
function applyUnit() {
  document.querySelectorAll('[data-temp]').forEach((node) => {
    node.textContent = convert(Number(node.dataset.temp)) + '°' + unit;
  });
}

/* ---------- Search history ---------- */

// If a weather result is on the page, save it to the history (newest first)
const currentWeather = document.getElementById('current-weather');
if (currentWeather) {
  const w = JSON.parse(currentWeather.dataset.weather);
  history = history.filter((h) => !(h.city === w.city && h.country === w.country));
  history.unshift(w);
  history = history.slice(0, MAX_HISTORY);
  save(HISTORY_KEY, history);
}

// Locations view: each city links back to the normal search route
function renderLocations() {
  const list = document.getElementById('locations-list');
  list.replaceChildren();
  document.getElementById('locations-empty').hidden = history.length > 0;
  document.getElementById('clear-history').hidden = history.length === 0;

  history.forEach((h) => {
    const item = el('li');
    const link = el('a', 'location-link', h.city + ', ' + h.country);
    link.href = '/?city=' + encodeURIComponent(h.city + ',' + h.country);
    item.appendChild(link);
    list.appendChild(item);
  });
}

document.getElementById('clear-history').addEventListener('click', () => {
  history = [];
  save(HISTORY_KEY, history);
  renderLocations();
  renderAnalytics();
});

/* ---------- Analytics ---------- */

// Builds a summary from the cities already searched (no extra API calls)
function renderAnalytics() {
  const box = document.getElementById('analytics-content');
  box.replaceChildren();

  if (history.length === 0) {
    box.appendChild(el('p', 'hint', 'Search for a city to see a weather summary.'));
    return;
  }

  const average = (key) => history.reduce((sum, h) => sum + Number(h[key]), 0) / history.length;

  // Summary tiles
  const summary = el('div', 'summary');
  const tiles = [
    ['Cities searched', String(history.length)],
    ['Average temperature', null, average('temp')],
    ['Average humidity', Math.round(average('humidity')) + '%'],
    ['Average wind speed', average('windSpeed').toFixed(1) + ' m/s']
  ];
  tiles.forEach(([label, text, celsius]) => {
    const tile = el('div', 'summary-tile');
    tile.appendChild(el('h3', '', label));
    const value = el('p', '', text || '');
    if (celsius !== undefined) value.dataset.temp = celsius;
    tile.appendChild(value);
    summary.appendChild(tile);
  });
  box.appendChild(summary);

  // Table with one row per searched city
  const wrap = el('div', 'table-wrap');
  const table = el('table', 'data-table');
  const headRow = el('tr');
  ['City', 'Condition', 'Temperature', 'Humidity', 'Wind'].forEach((title) => {
    const th = el('th', '', title);
    th.scope = 'col';
    headRow.appendChild(th);
  });
  table.appendChild(el('thead')).appendChild(headRow);

  const body = el('tbody');
  history.forEach((h) => {
    const row = el('tr');
    row.appendChild(el('td', '', h.city + ', ' + h.country));
    row.appendChild(el('td', '', h.condition));
    const temp = el('td');
    temp.dataset.temp = h.temp;
    row.appendChild(temp);
    row.appendChild(el('td', '', h.humidity + '%'));
    row.appendChild(el('td', '', h.windSpeed + ' m/s'));
    body.appendChild(row);
  });
  table.appendChild(body);
  wrap.appendChild(table);
  box.appendChild(wrap);
}

/* ---------- Settings ---------- */

document.querySelectorAll('input[name="unit"]').forEach((radio) => {
  radio.checked = radio.value === unit;
  radio.addEventListener('change', () => {
    unit = radio.value;
    save(UNIT_KEY, unit);
    applyUnit();
    document.getElementById('unit-status').textContent =
      'Saved. Temperatures are now shown in °' + unit + '.';
  });
});

/* ---------- Sidebar navigation ---------- */

const VIEWS = ['dashboard', 'locations', 'analytics', 'settings'];

// Show the view named in the URL hash (default: dashboard) and mark its link as selected
function showView() {
  let name = location.hash.slice(1);
  if (!VIEWS.includes(name)) name = 'dashboard';

  VIEWS.forEach((view) => {
    document.getElementById('view-' + view).hidden = view !== name;
    const link = document.querySelector('[data-nav="' + view + '"]');
    link.classList.toggle('active', view === name);
    if (view === name) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

window.addEventListener('hashchange', showView);

/* ---------- Search form ---------- */

const form = document.getElementById('search-form');
const input = document.getElementById('city-input');
const button = document.getElementById('search-btn');
const message = document.getElementById('search-msg');
const label = button.querySelector('.btn-label');

form.addEventListener('submit', (event) => {
  // Prevent empty (or whitespace-only) searches
  if (input.value.trim() === '') {
    event.preventDefault();
    input.value = '';
    message.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }

  // Show that the search is being submitted
  button.disabled = true;
  label.textContent = 'Searching…';
  form.setAttribute('aria-busy', 'true');
});

// Hide the message as soon as the user starts typing again
input.addEventListener('input', () => {
  message.hidden = true;
  input.removeAttribute('aria-invalid');
});

// If the user comes back with the browser's Back button, reset the button
window.addEventListener('pageshow', () => {
  button.disabled = false;
  label.textContent = 'Search';
  form.removeAttribute('aria-busy');
});

/* ---------- City clock ---------- */

// Shows the searched city's local time, using its UTC offset (seconds) from data-offset
const clockEl = document.getElementById('clock');
if (clockEl) {
  const offsetMs = (Number(clockEl.dataset.offset) || 0) * 1000;
  const tick = () => {
    // Shift "now" by the city's offset and format as UTC so the browser's timezone is ignored
    clockEl.textContent = new Date(Date.now() + offsetMs).toLocaleTimeString('en-US', { timeZone: 'UTC' });
  };
  tick();
  setInterval(tick, 1000);
}

/* ---------- Start ---------- */

renderLocations();
renderAnalytics();
applyUnit();
showView();
