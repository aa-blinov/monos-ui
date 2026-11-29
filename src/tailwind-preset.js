/**
 * The Tailwind bridge. It names the semantic tokens; a component writes
 * `bg-surface text-ink border-line` and never `bg-[var(--ui-surface)]`.
 *
 * Use:
 *   import preset from '@monos/ui/tailwind-preset';
 *   export default {
 *     presets: [preset],
 *     content: [ ...your source, and the kit's src directory... ],
 *   };
 *
 * Colour tokens are plain values (`var(--ui-…)`), so Tailwind's `/opacity`
 * modifier is not available on them; use `color-mix()` for a translucent
 * surface, exactly as the kit's own components do.
 */
import plugin from 'tailwindcss/plugin';

export default {
  // Width says nothing about the finger: a 1024px tablet is touch, a narrow
  // desktop window is not. `touch:` follows the pointer, so a control can be
  // dense under a mouse and 44px under a finger at any width. It is a variant,
  // not a screen: one object in `screens` switches off every `max-*` variant.
  plugins: [
    plugin(({ addVariant }) => {
      addVariant('touch', '@media (pointer: coarse)');
    }),
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--ui-bg)',
        surface: 'var(--ui-surface)',
        'surface-2': 'var(--ui-surface-2)',
        ink: {
          DEFAULT: 'var(--ui-ink)',
          soft: 'var(--ui-ink-soft)',
          faint: 'var(--ui-ink-faint)',
          muted: 'var(--ui-ink-muted)',
        },
        line: {
          DEFAULT: 'var(--ui-line)',
          strong: 'var(--ui-line-strong)',
          control: 'var(--ui-line-control)',
        },
        accent: 'var(--ui-accent)',
        danger: 'var(--ui-danger)',
        warning: 'var(--ui-warning)',
        success: 'var(--ui-success)',
        info: 'var(--ui-info)',
        'accent-text': 'var(--ui-accent-text)',
        'danger-text': 'var(--ui-danger-text)',
        'warning-text': 'var(--ui-warning-text)',
        'success-text': 'var(--ui-success-text)',
        'info-text': 'var(--ui-info-text)',
        chart: {
          1: 'var(--ui-chart-1)',
          2: 'var(--ui-chart-2)',
          3: 'var(--ui-chart-3)',
          4: 'var(--ui-chart-4)',
          5: 'var(--ui-chart-5)',
          6: 'var(--ui-chart-6)',
        },
        scrim: 'var(--ui-scrim)',
        media: 'var(--ui-media)',
      },
      borderRadius: {
        ui: 'var(--ui-radius)',
      },
      fontFamily: {
        ui: 'var(--ui-font)',
      },
      fontSize: {
        whisper: ['var(--ui-text-whisper)', { lineHeight: '1.45' }],
        'whisper-lg': ['var(--ui-text-whisper-lg)', { lineHeight: '1.45' }],
        // Large type sets tighter than body: less leading and a little negative tracking.
        'display-sm': ['var(--ui-text-display-sm)', { lineHeight: '1.15', letterSpacing: '-0.015em' }],
        'display-md': ['var(--ui-text-display-md)', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'display-lg': ['var(--ui-text-display-lg)', { lineHeight: '1.04', letterSpacing: '-0.025em' }],
      },
      spacing: {
        hair: 'var(--ui-space-hair)',
        tight: 'var(--ui-space-tight)',
        field: 'var(--ui-space-field)',
        snug: 'var(--ui-space-snug)',
        input: 'var(--ui-space-input)',
        base: 'var(--ui-space-base)',
        comfortable: 'var(--ui-space-comfortable)',
        roomy: 'var(--ui-space-roomy)',
        section: 'var(--ui-space-section)',
      },
      boxShadow: {
        rest: 'var(--ui-shadow-rest)',
        lift: 'var(--ui-shadow-lift)',
        overlay: 'var(--ui-shadow-overlay)',
      },
      transitionDuration: {
        fast: 'var(--ui-duration-fast)',
        base: 'var(--ui-duration-base)',
        exit: 'var(--ui-duration-exit)',
      },
      // New names, not Tailwind's own: a preset applies to the host's whole app,
      // and redefining `ease-out` or the default curve would retime its motion.
      transitionTimingFunction: {
        'ui-out': 'var(--ui-ease-out)',
        'ui-in': 'var(--ui-ease-in)',
        'ui-in-out': 'var(--ui-ease-in-out)',
      },
      height: {
        bar: 'var(--ui-bar-height)',
      },
      minHeight: {
        touch: 'var(--ui-control-touch)',
      },
      zIndex: {
        menu: 'var(--ui-z-menu)',
        modal: 'var(--ui-z-modal)',
        tooltip: 'var(--ui-z-tooltip)',
      },
    },
  },
};
