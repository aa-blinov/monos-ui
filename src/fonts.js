/**
 * The faces of the kit. `family` is the CSS stack that `data-font` sets as
 * `--ui-font`; `styles/fonts.css` ships the files. All three are Medeo and carry Latin
 * and Cyrillic. A host that wants more adds its own entry and its own
 * `[data-font]` rule, and passes the list to `FontPicker`.
 */
export const fonts = {
  mono: {
    id: 'mono',
    name: 'JetBrains Mono',
    category: 'Monospace',
    note: 'The default: crisp code and prose in one grid',
    family: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  },
  sans: {
    id: 'sans',
    name: 'IBM Plex Sans',
    category: 'Sans serif',
    note: 'A warm editorial interface face for long reading',
    family: "'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
  },
  pixel: {
    id: 'pixel',
    name: 'Source Serif 4',
    category: 'Serif',
    note: 'An optical-size screen serif for long reading',
    family: "'Source Serif 4', Georgia, 'Times New Roman', serif",
  },
};

export const fontNames = Object.keys(fonts);
export const DEFAULT_FONT = 'mono';
