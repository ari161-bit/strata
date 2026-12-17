import '../src/strata.js';

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
if (!isMac) document.querySelectorAll('.mod').forEach((el) => { el.textContent = 'Ctrl'; });


const palette = document.querySelector('strata-palette');

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  hash: svg('<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>'),
  swatch: svg('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/>'),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  github: svg('<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>'),
  book: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>'),
  clock: svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'),
  flask: svg('<path d="M9 3h6M10 3v6L4.5 18.5A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/>'),
  top: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
};

const toastEl = document.querySelector('.toast');
let toastTimer;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

function go(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ block: 'start' });
  if (el.tagName === 'TR') {
    el.classList.remove('flash');
    void el.offsetWidth; // restart the animation
    el.classList.add('flash');
  }
}

function setTheme(name) {
  if (name === 'noir') palette.removeAttribute('data-theme');
  else palette.setAttribute('data-theme', name);
  document.querySelectorAll('[data-theme-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeBtn === name)));
}

async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`Copied ${label}`);
  } catch {
    toast('Clipboard is blocked in this browser');
  }
}

const apiRows = [...document.querySelectorAll('#api tbody tr')].map((tr) => ({
  id: tr.id,
  title: tr.cells[0].textContent.trim(),
  subtitle: tr.cells[1].textContent.trim(),
  keywords: [tr.cells[2].textContent.trim()],
  icon: ICON.book,
  run: () => go(tr.id),
}));

palette.commands = [
  { id: 'nav-features', title: 'Go to Features', group: 'Navigate', icon: ICON.hash, run: () => go('features') },
  { id: 'nav-install', title: 'Go to Install', group: 'Navigate', icon: ICON.hash, run: () => go('install') },
  { id: 'nav-api', title: 'Go to API reference', group: 'Navigate', icon: ICON.hash, run: () => go('api') },
  { id: 'nav-theming', title: 'Go to Theming', group: 'Navigate', icon: ICON.hash, run: () => go('theming') },
  { id: 'nav-top', title: 'Back to top', group: 'Navigate', icon: ICON.top, keywords: ['home', 'start'], run: () => scrollTo({ top: 0 }) },

  {
    id: 'api-search', title: 'Search the API…', group: 'Docs', icon: ICON.book, placeholder: 'Properties, methods, attributes, events…',
    keywords: ['reference', 'docs', 'methods', 'events'], children: apiRows,
  },
  {
    id: 'theme', title: 'Change palette theme…', group: 'Appearance', icon: ICON.swatch, keywords: ['color', 'dark', 'light', 'style'],
    placeholder: 'Pick a theme',
    children: [
      { id: 'theme-noir', title: 'Noir', subtitle: 'Warm black, gold', icon: ICON.swatch, run: () => { setTheme('noir'); toast('Theme: Noir'); } },
      { id: 'theme-ivory', title: 'Ivory', subtitle: 'Paper, ink, bronze', icon: ICON.swatch, run: () => { setTheme('ivory'); toast('Theme: Ivory'); } },
      { id: 'theme-tide', title: 'Tide', subtitle: 'Deep teal, mint', icon: ICON.swatch, run: () => { setTheme('tide'); toast('Theme: Tide'); } },
    ],
  },

  { id: 'copy-cdn', title: 'Copy CDN script tag', group: 'Actions', icon: ICON.copy, keywords: ['install', 'snippet'],
    run: () => copy(document.getElementById('install-snippet').textContent, 'the script tag') },
  { id: 'copy-tag', title: 'Copy <strata-palette> element', group: 'Actions', icon: ICON.copy, keywords: ['html', 'usage'],
    run: () => copy('<strata-palette recents></strata-palette>', 'the element') },
  { id: 'clear-recents', title: 'Clear recent commands', group: 'Actions', icon: ICON.clock, keywords: ['history', 'reset'],
    run: () => { palette.clearRecents(); toast('Recents cleared'); } },

  { id: 'gh-repo', title: 'View source on GitHub', group: 'Links', icon: ICON.github, subtitle: 'ari161-bit/strata',
    run: () => window.open('https://github.com/ari161-bit/strata', '_blank', 'noopener') },
  { id: 'gh-tests', title: 'Read the fuzzy matcher tests', group: 'Links', icon: ICON.flask, keywords: ['spec', 'node test'],
    run: () => window.open('https://github.com/ari161-bit/strata/blob/main/test/fuzzy.test.js', '_blank', 'noopener') },
  { id: 'gh-tidal', title: 'Open Tidal', subtitle: 'Another project: GPU particles', group: 'Links', icon: ICON.arrow,
    run: () => window.open('https://ari161-bit.github.io/tidal/', '_blank', 'noopener') },
];

document.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', () => palette.open()));
document.querySelectorAll('[data-theme-btn]').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.themeBtn)));

// Press the on-page keycaps when the real shortcut is used.
const stage = document.querySelector('.keycap-stage');
palette.addEventListener('strata-open', () => {
  stage.classList.add('pressed');
  setTimeout(() => stage.classList.remove('pressed'), 180);
});

// ?open opens the palette on load (used for screenshots and deep links).
if (new URLSearchParams(location.search).has('open')) palette.open();
