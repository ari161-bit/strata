<div align="center">

# Strata

**A ⌘K command palette in one dependency-free custom element.**

[**Live demo and docs ↗**](https://ari161-bit.github.io/strata/) &nbsp;·&nbsp; ~8 KB gzipped &nbsp;·&nbsp; zero dependencies &nbsp;·&nbsp; MIT

<img src="media/palette.png" alt="The Strata command palette open over its documentation site, showing grouped commands" width="100%" />

</div>

---

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/ari161-bit/strata@main/src/strata.js"></script>

<strata-palette recents></strata-palette>

<script type="module">
  document.querySelector('strata-palette').commands = [
    { id: 'new', title: 'New document', group: 'File', run: () => createDoc() },
    { id: 'theme', title: 'Change theme…', group: 'View', children: [
      { id: 'dark', title: 'Dark', run: () => setTheme('dark') },
      { id: 'light', title: 'Light', run: () => setTheme('light') },
    ] },
  ];
</script>
```

Press <kbd>⌘</kbd> <kbd>K</kbd> (or <kbd>Ctrl</kbd> <kbd>K</kbd>). That's the whole integration.

## Why Strata

- **Ranking that reads like you do.** The fuzzy matcher is an O(m·n) dynamic program. It rewards word starts, camelCase humps and consecutive runs, and penalises gaps, so `gs` finds *Git Status* before *settin**gs***. It is tested on its own in [`test/fuzzy.test.js`](test/fuzzy.test.js).
- **Nested pages.** Give a command `children`, or an async function that returns them, and it opens a sub-page with a breadcrumb. <kbd>Backspace</kbd> on an empty input goes back.
- **Recents.** Add the `recents` attribute and the last five commands show first, stored in `localStorage`.
- **Accessible by default.** It is built on a native modal `<dialog>` with an ARIA combobox and listbox, `aria-activedescendant`, a polite live region for result counts, a focus trap, and focus returned to the trigger.
- **Themeable.** Ten CSS custom properties, plus `::part()` hooks on every element. It respects `prefers-reduced-motion`.
- **Framework-free.** One ES module that works in plain HTML, React, Vue, Svelte, Astro or server-rendered views.

## API

| Name | Kind | Description |
| --- | --- | --- |
| `commands` | property | Array of commands. Setting it while open re-renders. |
| `open()` · `close()` · `toggle()` | method | Show or hide the palette. |
| `isOpen` | property | Read-only boolean. |
| `clearRecents()` | method | Forget stored recent commands. |
| `hotkey` | attribute | Comma-separated combos. Default `mod+k`, where `mod` is ⌘ on macOS and Ctrl elsewhere. |
| `placeholder` | attribute | Root-page input placeholder. |
| `recents` | attribute | Enables recents. An optional value sets the `localStorage` key. |
| `strata-select` | event | Fires before a command runs, with `detail.command` and `detail.path`. Cancelable. |
| `strata-open` · `strata-close` | event | Lifecycle events. Both bubble and are composed. |
| `slot="footer"` | slot | Content at the right of the footer. |

### Command shape

```ts
interface StrataCommand {
  id: string;                 // stable, used for recents and events
  title: string;              // shown and fuzzy-searched
  subtitle?: string;
  group?: string;             // section heading when the query is empty
  keywords?: string[];        // extra search terms (not highlighted)
  shortcut?: string[];        // display only, e.g. ['⌘', 'T']
  icon?: string;              // trusted SVG markup
  disabled?: boolean;
  children?: StrataCommand[] | (() => StrataCommand[] | Promise<StrataCommand[]>);
  placeholder?: string;       // input placeholder on the child page
  run?: (cmd: StrataCommand, palette: HTMLElement) => void | false | Promise<void | false>; // false keeps it open
}
```

### Keyboard

| Key | Action |
| --- | --- |
| <kbd>↑</kbd> <kbd>↓</kbd>, <kbd>Tab</kbd>, <kbd>Ctrl</kbd> <kbd>N</kbd> / <kbd>P</kbd> | Move (wraps) |
| <kbd>PgUp</kbd> <kbd>PgDn</kbd> | Jump by five |
| <kbd>Enter</kbd> | Run the command or open its page |
| <kbd>Esc</kbd> | Go back a page, or close |
| <kbd>Backspace</kbd> on an empty input | Go back a page |

## Theming

```css
strata-palette {
  --strata-bg: #101113;
  --strata-fg: #f2efe9;
  --strata-muted: #8c8a85;
  --strata-accent: #d8b46a;
  --strata-border: rgba(255, 255, 255, .08);
  --strata-hover: rgba(255, 255, 255, .055);
  --strata-radius: 16px;
  --strata-width: 640px;
  --strata-backdrop: rgba(6, 6, 8, .55);
  --strata-font: Inter, system-ui, sans-serif;
}
strata-palette::part(item) { min-height: 48px; }
```

Parts: `dialog`, `header`, `breadcrumbs`, `breadcrumb`, `input`, `list`, `group`, `item`, `empty`, `footer`.

The fuzzy matcher can also be used on its own:

```js
import { match, rank } from './src/fuzzy.js';
match('gs', 'Git Status'); // { score: 95, indices: [0, 4] }
```

## Develop

```bash
npm test          # node:test suite for the matcher
npm run size      # raw and gzipped size of the shipped source
npx serve .       # docs site at http://localhost:3000
```

## License

[MIT](LICENSE)
