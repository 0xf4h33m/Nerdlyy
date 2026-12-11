import { writeFileSync } from 'node:fs';
import { defineTheme, generateThemeCSS } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

const nerdlyyTheme = defineTheme({
  name: 'nerdlyy',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#8DB5F4', '#8DB5F4'],
    '--color-accent-muted': ['#EAF2FF', '#203B57'],
    '--color-on-accent': ['#132B45', '#132B45'],
    '--color-background-body': ['#F4F7FB', '#0A1422'],
    '--color-background-surface': ['#FFFFFF', '#111F31'],
    '--color-background-card': ['#FFFFFF', '#111F31'],
    '--color-background-muted': ['#EFF4FA', '#17283D'],
    '--color-text-primary': ['#182D45', '#E4EDF8'],
    '--color-text-secondary': ['#718096', '#A5B5C8'],
    '--color-text-accent': ['#355E8A', '#B8D4F7'],
    '--color-border': ['#E5EBF2', '#26384F'],
    '--color-border-emphasized': ['#C8D8EA', '#405873'],
    '--color-background-blue': ['#EAF2FF', '#203B57'],
    '--color-text-blue': ['#315D9B', '#A9CBFF'],
    '--color-border-blue': ['#D5E5FA', '#355675'],
    '--color-background-orange': ['#FFF0EC', '#3A2725'],
    '--color-text-orange': ['#B84B3A', '#FFB3A5'],
    '--color-border-orange': ['#F4D2CA', '#65463F'],
    '--radius-container': '0.85rem',
  },
  // Component style overrides (documented defineTheme API). The library's
  // compiled base layer ships a press-paint class that resolves to a gradient
  // inside `background-color` (invalid → transparent), which erases the
  // primary/secondary button backgrounds wherever the base layer wins. The
  // theme layer outranks the base layer, so restating those backgrounds here
  // restores the documented appearance using Nerdlyy's own tokens.
  components: {
    button: {
      'variant:primary': {
        backgroundColor: 'var(--color-accent)',
        color: 'var(--color-on-accent)',
      },
      'variant:secondary': {
        backgroundColor: 'transparent',
        color: 'var(--color-text-primary)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--color-border-emphasized)',
      },
      'variant:ghost': {
        color: 'var(--color-text-primary)',
      },
    },
  },
});

const { component } = generateThemeCSS(nerdlyyTheme);
writeFileSync(new URL('../src/styles/astryx-nerdlyy-theme.css', import.meta.url), `${component}\n`);
console.log('Generated scoped Nerdlyy Astryx component theme.');
