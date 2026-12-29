import { createTheme, alpha, lighten } from '@mui/material/styles';
import type { PaletteOptions } from '@mui/material/styles';
import { ChevronDown } from '@untitled-ui/icons-react';

// ---- Untitled UI tokens (Talenteo), light and dark ----
// Components import the exports below. They are CSS variable references, so every colour
// follows the colour scheme set on <html data-theme="light|dark">. The raw values live in
// `lightTokens` / `darkTokens` and are written as variables by <ThemeTokens />.

type Scale = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900, string>;
type Tone = { bg: string; text: string; border: string; solid: string };
export type ShiftColorKey =
  | 'green' | 'yellow' | 'orange' | 'blueLight' | 'blue' | 'indigo' | 'fuchsia' | 'pink';
type StatusKey = 'success' | 'warning' | 'error' | 'blueLight' | 'purple' | 'grayBlue';
/** fg: brand text on neutral surfaces (dark: gray 300, as in the design) · solid: filled marks (today) · crumb: current breadcrumb. */
type BrandKey = 'main' | 'hover' | 'text' | 'focus' | 'bg' | 'border' | 'fg' | 'solid' | 'crumb';

interface Tokens {
  gray: Scale;
  surface: string; // cards, inputs, tables (white in light mode)
  page: string; // page background
  brand: Record<BrandKey, string>;
  status: Record<StatusKey, Tone>;
  shift: Record<ShiftColorKey, Tone>;
  shadowAlpha: number;
  /** text-warning-primary (600): link-style warnings ("6 modifications non publiées"). */
  warningFg: string;
  /** fg-*-secondary: outline status icons (Planning status icon). */
  statusFg: Record<'success' | 'warning' | 'error', string>;
}

const shiftSolids: Record<ShiftColorKey, string> = {
  green: '#17B26A', yellow: '#EAAA08', orange: '#EF6820', blueLight: '#0BA5EC',
  blue: '#2E90FA', indigo: '#6172F3', fuchsia: '#D444F1', pink: '#EE46BC',
};

const lightTokens: Tokens = {
  gray: { 50: '#FAFAFA', 100: '#F5F5F5', 200: '#E9EAEB', 300: '#D5D7DA', 400: '#A4A7AE', 500: '#717680', 600: '#535862', 700: '#414651', 800: '#252B37', 900: '#181D27' },
  surface: '#FFFFFF',
  page: '#FFFFFF',
  brand: { main: '#4100DC', hover: '#3500B5', text: '#4015C1', focus: '#4602F2', bg: '#F4F0FF', border: '#D6CCFF', fg: '#4015C1', solid: '#4015C1', crumb: '#431EAE' },
  status: {
    success: { bg: '#ECFDF3', text: '#067647', border: '#ABEFC6', solid: '#17B26A' },
    warning: { bg: '#FFFAEB', text: '#B54708', border: '#FEDF89', solid: '#F79009' },
    error: { bg: '#FEF3F2', text: '#D92D20', border: '#FECDCA', solid: '#F04438' },
    blueLight: { bg: '#F0F9FF', text: '#026AA2', border: '#B9E6FE', solid: '#0BA5EC' },
    purple: { bg: '#F4F3FF', text: '#5925DC', border: '#D9D6FE', solid: '#7A5AF8' },
    grayBlue: { bg: '#F8F9FC', text: '#363F72', border: '#D5D9EB', solid: '#4E5BA6' },
  },
  shift: {
    green: { bg: '#ECFDF3', text: '#067647', border: '#ABEFC6', solid: '#17B26A' },
    yellow: { bg: '#FEFBE8', text: '#A15C07', border: '#FEEE95', solid: '#EAAA08' },
    orange: { bg: '#FEF6EE', text: '#B93815', border: '#F9DBAF', solid: '#EF6820' },
    blueLight: { bg: '#F0F9FF', text: '#026AA2', border: '#B9E6FE', solid: '#0BA5EC' },
    blue: { bg: '#EFF8FF', text: '#175CD3', border: '#B2DDFF', solid: '#2E90FA' },
    indigo: { bg: '#EEF4FF', text: '#3538CD', border: '#C7D7FE', solid: '#6172F3' },
    fuchsia: { bg: '#FDF4FF', text: '#9F1AB1', border: '#F6D0FE', solid: '#D444F1' },
    pink: { bg: '#FDF2FA', text: '#C11574', border: '#FCCEEE', solid: '#EE46BC' },
  },
  shadowAlpha: 1,
  warningFg: '#DC6803',
  statusFg: { success: '#17B26A', warning: '#F79009', error: '#F04438' },
};

const darkTokens: Tokens = {
  // Untitled UI dark grays, mapped so each step keeps its role (50 = subtle fill, 900 = strongest text).
  gray: { 50: '#1A1D24', 100: '#20242C', 200: '#2C303A', 300: '#373A41', 400: '#61656C', 500: '#85888E', 600: '#94979C', 700: '#CECFD2', 800: '#ECECED', 900: '#F7F7F7' },
  surface: '#13161B',
  page: '#0C0E12',
  brand: { main: '#4F12E8', hover: '#5F2BF0', text: '#B9A6FF', focus: '#8B6CFF', bg: '#221A45', border: '#3E2D8F', fg: '#CECFD2', solid: '#4015C1', crumb: '#FFFFFF' },
  status: {
    success: { bg: '#0A2A1C', text: '#47CD89', border: '#085D3A', solid: '#17B26A' },
    warning: { bg: '#33200A', text: '#FDB022', border: '#93370D', solid: '#F79009' },
    error: { bg: '#3A1410', text: '#F97066', border: '#912018', solid: '#F04438' },
    blueLight: { bg: '#0A2434', text: '#7CD4FD', border: '#065986', solid: '#0BA5EC' },
    purple: { bg: '#1E1A3B', text: '#BDB4FE', border: '#4A1FB8', solid: '#7A5AF8' },
    grayBlue: { bg: '#161B2D', text: '#B3B8DB', border: '#363F72', solid: '#4E5BA6' },
  },
  shift: Object.fromEntries(Object.entries(shiftSolids).map(([k, solid]) => [k, {
    bg: alpha(solid, 0.14), text: lighten(solid, 0.4), border: alpha(solid, 0.4), solid,
  }])) as Record<ShiftColorKey, Tone>,
  shadowAlpha: 3,
  warningFg: '#FDB022',
  statusFg: { success: '#47CD89', warning: '#FDB022', error: '#F97066' },
};

const v = (name: string) => `var(--tal-${name})`;

// Untitled icons (calendar, clock) as a CSS background for date / time inputs. Mid gray, readable in both modes.
const CALENDAR_PATH = 'M21 10H3m13-8v4M8 2v4m-.2 16h8.4c1.68 0 2.52 0 3.162-.327a3 3 0 0 0 1.311-1.311C21 19.72 21 18.88 21 17.2V8.8c0-1.68 0-2.52-.327-3.162a3 3 0 0 0-1.311-1.311C18.72 4 17.88 4 16.2 4H7.8c-1.68 0-2.52 0-3.162.327a3 3 0 0 0-1.311 1.311C3 6.28 3 7.12 3 8.8v8.4c0 1.68 0 2.52.327 3.162a3 3 0 0 0 1.311 1.311C5.28 22 6.12 22 7.8 22Z';
const CLOCK_PATH = 'M12 6v6l4 2m6-2c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10Z';
const fieldIcon = (d: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#80838a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='${d}'/></svg>`)}")`;
const tone = (prefix: string): Tone => ({ bg: v(`${prefix}-bg`), text: v(`${prefix}-text`), border: v(`${prefix}-border`), solid: v(`${prefix}-solid`) });
const mapKeys = <K extends string, T>(keys: K[], f: (k: K) => T) => Object.fromEntries(keys.map((k) => [k, f(k)])) as Record<K, T>;

export const gray = mapKeys(Object.keys(lightTokens.gray), (k) => v(`gray-${k}`)) as unknown as Scale;
/** Surface colour: white in light mode, dark gray in dark mode. */
export const white = v('surface');
export const brand = mapKeys(Object.keys(lightTokens.brand) as BrandKey[], (k) => v(`brand-${k}`));
/** Very light brand wash for the selected day column / day tab. */
export const brandTint = v('brand-tint');
export const warningFg = v('warning-fg');
export const statusFg = { success: v('fg-success'), warning: v('fg-warning'), error: v('fg-error') };
export const status = mapKeys(Object.keys(lightTokens.status) as StatusKey[], (k) => tone(`status-${k}`));
export const shiftColors = mapKeys(Object.keys(shiftSolids) as ShiftColorKey[], (k) => tone(`shift-${k}`));

export const shadows = {
  xs: '0px 1px 2px var(--tal-shadow-1)',
  sm: '0px 1px 3px var(--tal-shadow-2), 0px 1px 2px -1px var(--tal-shadow-2)',
  lg: '0px 12px 16px -4px var(--tal-shadow-3), 0px 4px 6px -2px var(--tal-shadow-1)',
  xl: '0px 20px 24px -4px var(--tal-shadow-3), 0px 8px 8px -4px var(--tal-shadow-1)',
};

/** Talenteo AI mark (top bar and sidebar). */
export const aiGradient = 'conic-gradient(from 200deg, #F63D68, #FDB022, #47CD89, #2E90FA, #7A5AF8, #F63D68)';

export const focusRing = `0 0 0 4px ${v('brand-ring')}`;
export const hatch = `repeating-linear-gradient(135deg, ${gray[100]} 0 4px, ${gray[200]} 4px 5px)`;

/** The CSS variables of one colour scheme. */
const cssVars = (t: Tokens) => {
  const out: Record<string, string> = {
    '--tal-surface': t.surface,
    '--tal-warning-fg': t.warningFg,
    '--tal-brand-tint': alpha(t.brand.focus, 0.06),
    '--tal-brand-ring': alpha(t.brand.focus, 0.24),
    '--tal-shadow-1': `rgba(0, 0, 0, ${0.05 * t.shadowAlpha})`,
    '--tal-shadow-2': `rgba(0, 0, 0, ${0.1 * t.shadowAlpha})`,
    '--tal-shadow-3': `rgba(0, 0, 0, ${0.08 * t.shadowAlpha})`,
  };
  for (const [k, c] of Object.entries(t.statusFg)) out[`--tal-fg-${k}`] = c;
  for (const [k, c] of Object.entries(t.gray)) out[`--tal-gray-${k}`] = c;
  for (const [k, c] of Object.entries(t.brand)) out[`--tal-brand-${k}`] = c;
  for (const [group, tones] of [['status', t.status], ['shift', t.shift]] as const) {
    for (const [k, x] of Object.entries(tones)) for (const [p, c] of Object.entries(x)) out[`--tal-${group}-${k}-${p}`] = c;
  }
  return out;
};

/** Global styles for <ThemeTokens />: light by default, dark under [data-theme="dark"]. */
export const tokenStyles = {
  ':root, [data-theme="light"]': { ...cssVars(lightTokens), colorScheme: 'light' },
  '[data-theme="dark"]': { ...cssVars(darkTokens), colorScheme: 'dark' },
};

declare module '@mui/material/styles' {
  interface Palette {
    brand: Record<BrandKey, string>;
    blueLight: Tone;
  }
  interface PaletteOptions {
    brand?: Record<BrandKey, string>;
    blueLight?: Tone;
  }
}

/** MUI palette for one scheme: real colour values, so MUI can derive its own shades. */
const palette = (t: Tokens): PaletteOptions => ({
  primary: { main: t.brand.main, dark: t.brand.hover, contrastText: '#FFFFFF' },
  brand: t.brand,
  blueLight: t.status.blueLight,
  success: { main: t.status.success.solid, dark: t.status.success.text, light: t.status.success.bg },
  warning: { main: t.status.warning.solid, dark: t.status.warning.text, light: t.status.warning.bg },
  error: { main: t.status.error.text, dark: t.status.error.solid, light: t.status.error.bg },
  grey: t.gray,
  text: { primary: t.gray[900], secondary: t.gray[600], disabled: t.gray[400] },
  divider: t.gray[200],
  background: { default: t.page, paper: t.surface },
  action: { hover: t.gray[50], selected: t.brand.bg },
});

const font = '"Albert Sans", system-ui, -apple-system, "Segoe UI", sans-serif';

export const theme = createTheme({
  breakpoints: { values: { xs: 0, sm: 600, md: 769, lg: 1200, xl: 1536 } }, // mobile ≤ 768
  spacing: 4,
  shape: { borderRadius: 8 },
  cssVariables: { colorSchemeSelector: 'data-theme', cssVarPrefix: 'mui' },
  colorSchemes: { light: { palette: palette(lightTokens) }, dark: { palette: palette(darkTokens) } },
  typography: {
    fontFamily: font,
    h1: { fontSize: 30, lineHeight: '38px', fontWeight: 600 },
    h2: { fontSize: 18, lineHeight: '28px', fontWeight: 600 },
    h3: { fontSize: 16, lineHeight: '24px', fontWeight: 600 },
    subtitle1: { fontSize: 16, lineHeight: '24px', fontWeight: 500 },
    subtitle2: { fontSize: 14, lineHeight: '20px', fontWeight: 600 },
    body1: { fontSize: 16, lineHeight: '24px' },
    body2: { fontSize: 14, lineHeight: '20px' },
    caption: { fontSize: 12, lineHeight: '18px' },
    overline: { fontSize: 12, lineHeight: '18px', fontWeight: 600, letterSpacing: 0.4 },
    button: { fontSize: 14, lineHeight: '20px', fontWeight: 600, textTransform: 'none' },
  },
  components: {
    MuiCssBaseline: { styleOverrides: { body: { color: gray[900], fontSize: 14 }, 'button, input, select, textarea': { fontFamily: 'inherit' } } },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 8, padding: '10px 14px', gap: 4, '&:focus-visible': { boxShadow: focusRing } },
        sizeSmall: { padding: '8px 12px' },
        containedPrimary: { boxShadow: shadows.xs, '&:hover': { backgroundColor: brand.hover }, '&.Mui-disabled': { backgroundColor: gray[100], color: gray[400] } },
        // Outlined: 1px less padding so every button is 40px (36px small) with its border.
        outlined: {
          padding: '9px 13px', '&.MuiButton-sizeSmall': { padding: '7px 11px' },
          borderColor: gray[300], color: gray[700], backgroundColor: white, boxShadow: shadows.xs,
          '&:hover': { borderColor: gray[300], backgroundColor: gray[50] },
          // Destructive secondary ("Supprimer"): Untitled "Secondary destructive".
          '&.MuiButton-colorError': { borderColor: status.error.border, color: status.error.text, '&:hover': { borderColor: status.error.border, backgroundColor: status.error.bg } },
        },
        text: { color: gray[600], '&:hover': { backgroundColor: gray[50] } },
        // Block icons: inline SVGs sit on the text baseline and add 2px to the button height.
        startIcon: { marginRight: 2, '& svg': { width: 20, height: 20, display: 'block' } },
        endIcon: { marginLeft: 2, '& svg': { width: 20, height: 20, display: 'block' } },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: 8, color: gray[500], '& svg': { width: 20, height: 20 } } },
    },
    // Select arrow: Untitled chevron-down (20 px, gray-500) instead of MUI's triangle.
    MuiSelect: {
      defaultProps: { IconComponent: ChevronDown },
      styleOverrides: { icon: { width: 20, height: 20, right: 14, top: 'calc(50% - 10px)', color: gray[500] } },
    },
    MuiOutlinedInput: {
      defaultProps: { notched: false },
      styleOverrides: {
        root: {
          borderRadius: 8, backgroundColor: white, boxShadow: shadows.xs, fontSize: 16,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: gray[300] },
          // Labels sit above the field: never open a notch in the outline (displayEmpty selects force one).
          '& .MuiOutlinedInput-notchedOutline legend': { maxWidth: '0.01px' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: gray[300] },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: brand.focus, borderWidth: 1 },
          '&.Mui-focused': { boxShadow: focusRing },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: status.error.text },
          // Disabled (Untitled input): grey field, same border, the label stays as is.
          '&.Mui-disabled': { backgroundColor: gray[50] },
          '&.Mui-disabled .MuiOutlinedInput-notchedOutline': { borderColor: gray[300] },
        },
        input: {
          padding: '10px 14px',
          // Date / time fields (Untitled "Date picker" input): leading calendar or clock icon, no native trailing icon.
          // The native picker indicator is stretched, invisible, over the whole field so a click anywhere opens it.
          '&[type="date"], &[type="time"]': { paddingLeft: 42, background: `no-repeat 14px center / 20px 20px` },
          '&[type="date"]': { backgroundImage: fieldIcon(CALENDAR_PATH) },
          '&[type="time"]': { backgroundImage: fieldIcon(CLOCK_PATH) },
          '&::-webkit-calendar-picker-indicator': { position: 'absolute', inset: 0, width: 'auto', height: 'auto', opacity: 0, cursor: 'pointer' },
        },
        // The textarea carries the padding: no second one on the root (text sat 16px too low).
        multiline: { padding: 0 },
        inputSizeSmall: { padding: '8px 12px', fontSize: 14, '&[type="date"], &[type="time"]': { paddingLeft: 38, backgroundPosition: '12px center' } },
      },
    },
    // Labels sit above the field (Untitled UI), not on the outline.
    MuiInputLabel: {
      defaultProps: { shrink: true },
      styleOverrides: {
        root: { position: 'relative', transform: 'none', marginBottom: 6, fontSize: 14, lineHeight: '20px', fontWeight: 500, color: gray[700], whiteSpace: 'normal' },
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: { fontSize: 14, fontWeight: 500, color: gray[700], '&.Mui-focused, &.Mui-disabled': { color: gray[700] } },
        // Required mark: brand colour, as in the Untitled input label.
        asterisk: { color: brand.text, '&.Mui-error': { color: brand.text } },
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 0, fontSize: 14, color: gray[600] } } },
    MuiTableCell: {
      styleOverrides: {
        root: { padding: '0 16px', borderColor: gray[200], fontSize: 14, color: gray[600] },
        head: { height: 44, fontSize: 12, fontWeight: 600, color: gray[500], backgroundColor: white },
      },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 12, boxShadow: shadows.xl, backgroundImage: 'none' } } },
    MuiDrawer: { styleOverrides: { paper: { backgroundImage: 'none' } } },
    MuiMenu: {
      styleOverrides: { paper: { borderRadius: 8, border: `1px solid ${gray[200]}`, boxShadow: shadows.lg } },
    },
    MuiMenuItem: {
      styleOverrides: { root: { fontSize: 14, fontWeight: 500, color: gray[700], gap: 8, minHeight: 40, '& svg': { width: 16, height: 16 } } },
    },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, fontSize: 14, minHeight: 44 } } },
    MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: gray[900], color: white, fontSize: 12, fontWeight: 600 } } },
    MuiCheckbox: {
      defaultProps: { size: 'small' },
      styleOverrides: { root: { color: gray[300], '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: brand.main } } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' }, outlined: { borderColor: gray[200] } } },
  },
});
