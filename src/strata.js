// <strata-palette>: a ⌘K command palette as a single dependency-free custom element.
// https://github.com/ari161-bit/strata · MIT License

import { rank } from './fuzzy.js';

/**
 * @typedef {object} StrataCommand
 * @property {string} id               Stable id. Used for recents and events.
 * @property {string} title            Text shown and searched.
 * @property {string} [subtitle]       Secondary text, shown dimmed.
 * @property {string} [group]          Section heading when the query is empty.
 * @property {string[]} [keywords]     Extra search terms (not highlighted).
 * @property {string[]} [shortcut]     Keys to display, e.g. ['⌘', 'T'].
 * @property {string} [icon]           Trusted SVG markup for the leading icon.
 * @property {StrataCommand[] | (() => StrataCommand[] | Promise<StrataCommand[]>)} [children]
 *                                     Opens a nested page instead of running.
 * @property {string} [placeholder]    Input placeholder on the nested page.
 * @property {(cmd: StrataCommand, palette: StrataPalette) => (void | boolean | Promise<void | boolean>)} [run]
 *                                     Called on select. Return false to keep the palette open.
 * @property {boolean} [disabled]
 */

const STYLE = /* css */ `
:host {
  --_bg: var(--strata-bg, #101113);
  --_fg: var(--strata-fg, #f2efe9);
  --_muted: var(--strata-muted, #8c8a85);
  --_accent: var(--strata-accent, #d8b46a);
  --_border: var(--strata-border, rgba(255, 255, 255, 0.08));
  --_hover: var(--strata-hover, rgba(255, 255, 255, 0.055));
  --_radius: var(--strata-radius, 16px);
  --_width: var(--strata-width, 640px);
  --_backdrop: var(--strata-backdrop, rgba(6, 6, 8, 0.55));
  --_font: var(--strata-font, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  --_shadow: var(--strata-shadow, 0 24px 80px -12px rgba(0, 0, 0, 0.6), 0 2px 6px rgba(0, 0, 0, 0.25));
}
dialog {
  width: min(var(--_width), calc(100vw - 24px));
  max-height: min(560px, calc(100dvh - 24px));
  margin: 12vh auto auto;
  padding: 0;
  border: 1px solid var(--_border);
  border-radius: var(--_radius);
  background: var(--_bg);
  color: var(--_fg);
  font: 14px/1.4 var(--_font);
  box-shadow: var(--_shadow);
  overflow: hidden;
  display: none;
  flex-direction: column;
  opacity: 0;
  transform: translateY(-6px) scale(0.985);
  transition: opacity 140ms ease, transform 180ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
}
dialog[open] { display: flex; }
dialog.is-visible { opacity: 1; transform: none; }
dialog::backdrop { background: var(--_backdrop); backdrop-filter: blur(3px); opacity: 0; transition: opacity 160ms ease; }
dialog.is-visible::backdrop { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  dialog, dialog::backdrop { transition: none; transform: none; }
}
.head { display: flex; align-items: center; gap: 8px; padding: 0 18px; border-bottom: 1px solid var(--_border); min-height: 58px; }
.crumbs { display: flex; gap: 6px; flex-shrink: 0; }
.crumbs:empty { display: none; }
.crumb { font-size: 12px; color: var(--_fg); background: var(--_hover); border: 1px solid var(--_border); border-radius: 6px; padding: 3px 8px; white-space: nowrap; }
input {
  flex: 1; min-width: 0; height: 58px; border: 0; outline: 0; background: transparent;
  color: var(--_fg); font: inherit; font-size: 16px; caret-color: var(--_accent);
}
input::placeholder { color: var(--_muted); }
.list { overflow-y: auto; overscroll-behavior: contain; padding: 6px; scroll-padding: 6px; flex: 1;
  scrollbar-width: thin; scrollbar-color: var(--_border) transparent; }
.list::-webkit-scrollbar { width: 10px; }
.list::-webkit-scrollbar-thumb { background: var(--_border); border-radius: 10px; border: 3px solid var(--_bg); }
.group { padding: 12px 12px 6px; font-size: 11px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; color: var(--_muted); }
.item {
  display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px;
  border-radius: calc(var(--_radius) - 8px); cursor: pointer; user-select: none; position: relative;
}
.item[aria-selected="true"] { background: var(--_hover); }
.item[aria-selected="true"]::before {
  content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 2px; border-radius: 2px; background: var(--_accent);
}
.item[aria-disabled="true"] { opacity: 0.4; cursor: default; }
.icon { width: 18px; height: 18px; flex-shrink: 0; color: var(--_muted); display: grid; place-items: center; }
.icon svg { width: 18px; height: 18px; }
.item[aria-selected="true"] .icon { color: var(--_fg); }
.text { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 10px; overflow: hidden; }
.title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.title mark { background: none; color: var(--_accent); font-weight: 600; }
.sub { color: var(--_muted); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta { display: flex; gap: 4px; align-items: center; color: var(--_muted); font-size: 12px; flex-shrink: 0; }
kbd {
  font: 11px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; min-width: 20px; height: 20px; padding: 0 5px;
  display: inline-grid; place-items: center; border: 1px solid var(--_border); border-radius: 5px; color: var(--_muted);
}
.chev { font-size: 16px; line-height: 1; }
.empty { padding: 36px 16px; text-align: center; color: var(--_muted); }
.foot {
  display: flex; gap: 16px; align-items: center; padding: 10px 16px; border-top: 1px solid var(--_border);
  color: var(--_muted); font-size: 12px;
}
.foot span { display: inline-flex; gap: 6px; align-items: center; }
.foot slot.brand { display: block; margin-left: auto; letter-spacing: 0.02em; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (max-width: 520px) {
  dialog { margin-top: 8px; }
  .foot .hint-nav { display: none; }
}
`;

const RECENT_LIMIT = 5;
const RESULT_LIMIT = 50;
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

let uid = 0;

function parseHotkeys(value) {
  return (value || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .map((combo) => {
      const parts = combo.split('+');
      const key = parts.pop();
      const mods = new Set(parts);
      return {
        key,
        meta: mods.has('meta') || (mods.has('mod') && IS_MAC),
        ctrl: mods.has('ctrl') || (mods.has('mod') && !IS_MAC),
        shift: mods.has('shift'),
        alt: mods.has('alt'),
      };
    });
}

function isEditable(el) {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export class StrataPalette extends HTMLElement {
  static observedAttributes = ['placeholder', 'hotkey'];

  /** @type {StrataCommand[]} */
  #commands = [];
  /** @type {{ title: string, placeholder?: string, items: StrataCommand[] }[]} */
  #stack = [];
  #results = [];
  #active = 0;
  #hotkeys = parseHotkeys('mod+k');
  #returnFocus = null;
  #closing = null;
  #id = `strata-${++uid}`;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>${STYLE}</style>
      <dialog part="dialog" aria-label="Command palette">
        <div class="head" part="header">
          <div class="crumbs" part="breadcrumbs"></div>
          <input part="input" type="text" role="combobox" aria-expanded="true" aria-autocomplete="list"
                 aria-controls="${this.#id}-list" autocomplete="off" autocorrect="off" spellcheck="false" />
        </div>
        <div class="list" part="list" role="listbox" id="${this.#id}-list" aria-label="Commands"></div>
        <div class="foot" part="footer">
          <span class="hint-nav"><kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
          <span><kbd>↵</kbd> to select</span>
          <span><kbd>esc</kbd> <span class="esc-label">to close</span></span>
          <slot name="footer" class="brand"></slot>
        </div>
        <div class="sr" aria-live="polite"></div>
      </dialog>`;
    this.$dialog = root.querySelector('dialog');
    this.$input = root.querySelector('input');
    this.$list = root.querySelector('.list');
    this.$crumbs = root.querySelector('.crumbs');
    this.$live = root.querySelector('[aria-live]');
    this.$esc = root.querySelector('.esc-label');

    this.$input.addEventListener('input', () => this.#update());
    this.$input.addEventListener('keydown', (e) => this.#onKey(e));
    this.$dialog.addEventListener('cancel', (e) => { e.preventDefault(); this.#back(); });
    this.$dialog.addEventListener('click', (e) => { if (e.target === this.$dialog) this.close(); });
    this.$list.addEventListener('pointermove', (e) => {
      const el = e.target.closest('.item');
      if (el) this.#setActive(Number(el.dataset.index), false);
    });
    this.$list.addEventListener('click', (e) => {
      const el = e.target.closest('.item');
      if (el) this.#select(Number(el.dataset.index));
    });
    this.$list.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the input
  }

  connectedCallback() {
    this.#syncPlaceholder();
    document.addEventListener('keydown', this.#onGlobalKey);
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this.#onGlobalKey);
  }

  attributeChangedCallback(name, _old, value) {
    if (name === 'hotkey') this.#hotkeys = parseHotkeys(value ?? 'mod+k');
    if (name === 'placeholder') this.#syncPlaceholder();
  }

  /** @param {StrataCommand[]} list */
  set commands(list) {
    this.#commands = Array.isArray(list) ? list : [];
    if (this.isOpen) this.#update();
  }

  get commands() { return this.#commands; }

  get isOpen() { return this.$dialog.open; }

  open() {
    if (this.isOpen && !this.#closing) return;
    this.#cancelClose();
    this.#returnFocus = document.activeElement;
    this.#stack = [];
    this.#renderCrumbs();
    this.$input.value = '';
    this.#syncPlaceholder();
    if (!this.$dialog.open) this.$dialog.showModal();
    this.#update();
    requestAnimationFrame(() => this.$dialog.classList.add('is-visible'));
    this.$input.focus();
    this.dispatchEvent(new CustomEvent('strata-open', { bubbles: true, composed: true }));
  }

  close() {
    if (!this.isOpen || this.#closing) return;
    this.$dialog.classList.remove('is-visible');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finish = () => {
      this.#closing = null;
      this.$dialog.close();
      const target = this.#returnFocus;
      this.#returnFocus = null;
      if (target && target.isConnected && typeof target.focus === 'function') target.focus();
      this.dispatchEvent(new CustomEvent('strata-close', { bubbles: true, composed: true }));
    };
    if (reduce) finish();
    else this.#closing = setTimeout(finish, 150);
  }

  toggle() { this.isOpen && !this.#closing ? this.close() : this.open(); }

  /** Forget the stored recent commands. */
  clearRecents() {
    const key = this.#recentKey();
    if (key) localStorage.removeItem(key);
    if (this.isOpen) this.#update();
  }

  // ---------- internals ----------

  #cancelClose() {
    if (this.#closing) {
      clearTimeout(this.#closing);
      this.#closing = null;
    }
  }

  #onGlobalKey = (e) => {
    if (e.defaultPrevented || e.isComposing) return;
    const key = e.key.toLowerCase();
    for (const hk of this.#hotkeys) {
      if (key !== hk.key) continue;
      if (e.metaKey !== hk.meta || e.ctrlKey !== hk.ctrl || e.altKey !== hk.alt || e.shiftKey !== hk.shift) continue;
      const plain = !hk.meta && !hk.ctrl && !hk.alt;
      if (plain && !this.isOpen && isEditable(e.composedPath()[0])) continue;
      e.preventDefault();
      this.toggle();
      return;
    }
  };

  #syncPlaceholder() {
    const page = this.#stack[this.#stack.length - 1];
    this.$input.placeholder = page?.placeholder || this.getAttribute('placeholder') || 'Type a command or search…';
    this.$esc.textContent = this.#stack.length ? 'to go back' : 'to close';
  }

  #recentKey() {
    if (!this.hasAttribute('recents')) return null;
    return this.getAttribute('recents') || 'strata:recents';
  }

  #recentIds() {
    const key = this.#recentKey();
    if (!key) return [];
    try { return JSON.parse(localStorage.getItem(key) || '[]').slice(0, RECENT_LIMIT); } catch { return []; }
  }

  #remember(cmd) {
    const key = this.#recentKey();
    if (!key || this.#stack.length || !cmd.id) return;
    const ids = [cmd.id, ...this.#recentIds().filter((id) => id !== cmd.id)].slice(0, RECENT_LIMIT);
    try { localStorage.setItem(key, JSON.stringify(ids)); } catch { /* storage full or blocked */ }
  }

  #pageItems() {
    const page = this.#stack[this.#stack.length - 1];
    return page ? page.items : this.#commands;
  }

  #update() {
    const query = this.$input.value;
    const items = this.#pageItems().filter(Boolean);
    let rows;
    if (query.trim()) {
      rows = rank(query, items, (c) => ({ title: c.title, keywords: c.keywords }), RESULT_LIMIT)
        .map((r) => ({ cmd: r.item, indices: r.indices }));
    } else {
      rows = [];
      const recentIds = this.#stack.length ? [] : this.#recentIds();
      const recent = recentIds.map((id) => items.find((c) => c.id === id)).filter(Boolean);
      const recentSet = new Set(recent);
      for (const cmd of recent) rows.push({ cmd, indices: [], group: 'Recent' });
      for (const cmd of items) if (!recentSet.has(cmd)) rows.push({ cmd, indices: [], group: cmd.group || '' });
      // Stable grouping: keep groups in first-seen order.
      const order = new Map();
      rows.forEach((r) => { if (!order.has(r.group)) order.set(r.group, order.size); });
      rows = rows.map((r, i) => ({ ...r, i })).sort((a, b) => order.get(a.group) - order.get(b.group) || a.i - b.i);
    }
    this.#results = rows;
    this.#active = rows.findIndex((r) => !r.cmd.disabled);
    this.#render(query);
  }

  #render(query) {
    const list = this.$list;
    list.textContent = '';
    if (!this.#results.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.setAttribute('part', 'empty');
      empty.textContent = query.trim() ? `No results for “${query.trim()}”` : 'Nothing here yet';
      list.append(empty);
      this.$input.removeAttribute('aria-activedescendant');
      this.$live.textContent = 'No results';
      return;
    }
    const frag = document.createDocumentFragment();
    let lastGroup;
    this.#results.forEach((row, index) => {
      if (!query.trim() && row.group !== lastGroup) {
        lastGroup = row.group;
        if (row.group) {
          const g = document.createElement('div');
          g.className = 'group';
          g.setAttribute('part', 'group');
          g.setAttribute('role', 'presentation');
          g.textContent = row.group;
          frag.append(g);
        }
      }
      frag.append(this.#renderItem(row, index, !!query.trim()));
    });
    list.append(frag);
    this.$live.textContent = `${this.#results.length} result${this.#results.length === 1 ? '' : 's'}`;
    this.#setActive(this.#active, true);
  }

  #renderItem({ cmd, indices }, index, searching) {
    const el = document.createElement('div');
    el.className = 'item';
    el.id = `${this.#id}-opt-${index}`;
    el.dataset.index = String(index);
    el.setAttribute('role', 'option');
    el.setAttribute('part', 'item');
    el.setAttribute('aria-selected', 'false');
    if (cmd.disabled) el.setAttribute('aria-disabled', 'true');

    if (cmd.icon) {
      const icon = document.createElement('span');
      icon.className = 'icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = cmd.icon; // trusted, developer-supplied SVG
      el.append(icon);
    }

    const text = document.createElement('span');
    text.className = 'text';
    const title = document.createElement('span');
    title.className = 'title';
    const hits = new Set(indices);
    let run = '';
    let marking = false;
    const flush = () => {
      if (!run) return;
      if (marking) {
        const m = document.createElement('mark');
        m.textContent = run;
        title.append(m);
      } else {
        title.append(run);
      }
      run = '';
    };
    for (let i = 0; i < cmd.title.length; i++) {
      const hit = hits.has(i);
      if (hit !== marking) { flush(); marking = hit; }
      run += cmd.title[i];
    }
    flush();
    text.append(title);
    if (cmd.subtitle) {
      const sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = cmd.subtitle;
      text.append(sub);
    }
    el.append(text);

    const meta = document.createElement('span');
    meta.className = 'meta';
    if (searching && cmd.group) {
      const g = document.createElement('span');
      g.textContent = cmd.group;
      meta.append(g);
    }
    if (cmd.shortcut?.length) {
      for (const k of cmd.shortcut) {
        const kbd = document.createElement('kbd');
        kbd.textContent = k;
        meta.append(kbd);
      }
    }
    if (cmd.children) {
      const chev = document.createElement('span');
      chev.className = 'chev';
      chev.setAttribute('aria-hidden', 'true');
      chev.textContent = '›';
      meta.append(chev);
    }
    if (meta.childNodes.length) el.append(meta);
    return el;
  }

  #setActive(index, scroll) {
    if (index < 0 || index >= this.#results.length) {
      this.$input.removeAttribute('aria-activedescendant');
      return;
    }
    const prev = this.$list.querySelector('.item[aria-selected="true"]');
    if (prev) prev.setAttribute('aria-selected', 'false');
    this.#active = index;
    const el = this.$list.querySelector(`[data-index="${index}"]`);
    if (!el) return;
    el.setAttribute('aria-selected', 'true');
    this.$input.setAttribute('aria-activedescendant', el.id);
    if (scroll) el.scrollIntoView({ block: 'nearest' });
  }

  #move(delta) {
    const n = this.#results.length;
    if (!n) return;
    let i = this.#active;
    for (let step = 0; step < n; step++) {
      i = (i + delta + n) % n;
      if (!this.#results[i].cmd.disabled) break;
    }
    this.#setActive(i, true);
  }

  #onKey(e) {
    if (e.isComposing) return;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); this.#move(1); break;
      case 'ArrowUp': e.preventDefault(); this.#move(-1); break;
      case 'PageDown': e.preventDefault(); this.#jump(5); break;
      case 'PageUp': e.preventDefault(); this.#jump(-5); break;
      case 'Enter': e.preventDefault(); this.#select(this.#active); break;
      case 'Escape': e.preventDefault(); this.#back(); break;
      case 'Tab': e.preventDefault(); this.#move(e.shiftKey ? -1 : 1); break;
      case 'Backspace':
        if (!this.$input.value && this.#stack.length) { e.preventDefault(); this.#pop(); }
        break;
      default:
        if ((e.ctrlKey && !e.metaKey) && (e.key === 'n' || e.key === 'p')) {
          e.preventDefault();
          this.#move(e.key === 'n' ? 1 : -1);
        }
    }
  }

  #jump(delta) {
    const n = this.#results.length;
    if (!n) return;
    this.#setActive(Math.max(0, Math.min(n - 1, this.#active + delta)), true);
  }

  #back() {
    if (this.#stack.length) this.#pop();
    else this.close();
  }

  #pop() {
    this.#stack.pop();
    this.#renderCrumbs();
    this.$input.value = '';
    this.#syncPlaceholder();
    this.#update();
  }

  #renderCrumbs() {
    this.$crumbs.textContent = '';
    for (const page of this.#stack) {
      const c = document.createElement('span');
      c.className = 'crumb';
      c.setAttribute('part', 'breadcrumb');
      c.textContent = page.title;
      this.$crumbs.append(c);
    }
  }

  async #select(index) {
    const row = this.#results[index];
    if (!row || row.cmd.disabled) return;
    const cmd = row.cmd;

    if (cmd.children) {
      const items = typeof cmd.children === 'function' ? await cmd.children() : cmd.children;
      this.#stack.push({ title: cmd.title, placeholder: cmd.placeholder, items: items || [] });
      this.#renderCrumbs();
      this.$input.value = '';
      this.#syncPlaceholder();
      this.#update();
      return;
    }

    const event = new CustomEvent('strata-select', {
      bubbles: true, composed: true, cancelable: true, detail: { command: cmd, path: this.#stack.map((p) => p.title) },
    });
    if (!this.dispatchEvent(event)) return;
    this.#remember(cmd);
    let keepOpen = false;
    if (typeof cmd.run === 'function') {
      try {
        keepOpen = (await cmd.run(cmd, this)) === false;
      } catch (err) {
        console.error('[strata] command failed:', cmd.id, err);
      }
    }
    if (!keepOpen) this.close();
  }
}

if (!customElements.get('strata-palette')) customElements.define('strata-palette', StrataPalette);
