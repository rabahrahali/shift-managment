import { createTheme, alpha } from '@mui/material/styles';

// ---- Untitled UI tokens (Talenteo) ----
export const gray = {
  50: '#FAFAFA',
  100: '#F5F5F5',
  200: '#E9EAEB',
  300: '#D5D7DA',
  400: '#A4A7AE',
  500: '#717680',
  600: '#535862',
  700: '#414651',
  800: '#252B37',
  900: '#181D27',
};

export const white = '#FFFFFF';

export const brand = {
  main: '#4100DC', // buttons
  hover: '#3500B5',
  text: '#4015C1',
  focus: '#4602F2',
  bg: '#F4F0FF', // selected nav / soft brand surfaces
  border: '#D6CCFF',
};

/** Very light brand wash for the selected day column / day tab. */
export const brandTint = alpha(brand.focus, 0.04);

export const status = {
  success: { bg: '#ECFDF3', text: '#067647', border: '#ABEFC6', solid: '#17B26A' },
  warning: { bg: '#FFFAEB', text: '#B54708', border: '#FEDF89', solid: '#F79009' },
  error: { bg: '#FEF3F2', text: '#D92D20', border: '#FECDCA', solid: '#F04438' },
  blueLight: { bg: '#F0F9FF', text: '#026AA2', border: '#B9E6FE', solid: '#0BA5EC' },
};

// Shift colours (used by ShiftChip, previews and distribution bars)
export type ShiftColorKey =
  | 'green' | 'yellow' | 'orange' | 'blueLight' | 'blue' | 'indigo' | 'fuchsia' | 'pink';

export const shiftColors: Record<ShiftColorKey, { bg: string; text: string; border: string; solid: string }> = {
  green: { bg: '#ECFDF3', text: '#067647', border: '#ABEFC6', solid: '#17B26A' },
  yellow: { bg: '#FEFBE8', text: '#A15C07', border: '#FEEE95', solid: '#EAAA08' },
  orange: { bg: '#FEF6EE', text: '#B93815', border: '#F9DBAF', solid: '#EF6820' },
  blueLight: { bg: '#F0F9FF', text: '#026AA2', border: '#B9E6FE', solid: '#0BA5EC' },
  blue: { bg: '#EFF8FF', text: '#175CD3', border: '#B2DDFF', solid: '#2E90FA' },
  indigo: { bg: '#EEF4FF', text: '#3538CD', border: '#C7D7FE', solid: '#6172F3' },
  fuchsia: { bg: '#FDF4FF', text: '#9F1AB1', border: '#F6D0FE', solid: '#D444F1' },
  pink: { bg: '#FDF2FA', text: '#C11574', border: '#FCCEEE', solid: '#EE46BC' },
};

export const shadows = {
  xs: '0px 1px 2px rgba(10, 13, 18, 0.05)',
  sm: '0px 1px 3px rgba(10, 13, 18, 0.1), 0px 1px 2px -1px rgba(10, 13, 18, 0.1)',
  lg: '0px 12px 16px -4px rgba(10, 13, 18, 0.08), 0px 4px 6px -2px rgba(10, 13, 18, 0.03)',
  xl: '0px 20px 24px -4px rgba(10, 13, 18, 0.08), 0px 8px 8px -4px rgba(10, 13, 18, 0.03)',
};

/** Talenteo AI mark (top bar and sidebar). */
export const aiGradient = 'conic-gradient(from 200deg, #F63D68, #FDB022, #47CD89, #2E90FA, #7A5AF8, #F63D68)';

export const focusRing = `0 0 0 4px ${alpha(brand.focus, 0.16)}`;
export const hatch = `repeating-linear-gradient(135deg, ${gray[100]} 0 4px, ${gray[200]} 4px 5px)`;

declare module '@mui/material/styles' {
  interface Palette {
    brand: typeof brand;
    blueLight: typeof status.blueLight;
  }
  interface PaletteOptions {
    brand?: typeof brand;
    blueLight?: typeof status.blueLight;
  }
}

const font = '"Albert Sans", system-ui, -apple-system, "Segoe UI", sans-serif';

export const theme = createTheme({
  breakpoints: { values: { xs: 0, sm: 600, md: 769, lg: 1200, xl: 1536 } }, // mobile ≤ 768
  spacing: 4,
  shape: { borderRadius: 8 },
  palette: {
    primary: { main: brand.main, dark: brand.hover, contrastText: '#FFFFFF' },
    brand,
    blueLight: status.blueLight,
    success: { main: status.success.solid, dark: status.success.text, light: status.success.bg },
    warning: { main: status.warning.solid, dark: status.warning.text, light: status.warning.bg },
    error: { main: status.error.text, dark: '#B42318', light: status.error.bg },
    grey: gray,
    text: { primary: gray[900], secondary: gray[600], disabled: gray[400] },
    divider: gray[200],
    background: { default: '#FFFFFF', paper: '#FFFFFF' },
    action: { hover: gray[50], selected: brand.bg },
  },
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
    MuiCssBaseline: { styleOverrides: { body: { color: gray[900], fontSize: 14 } } },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 8, padding: '10px 14px', gap: 4, '&:focus-visible': { boxShadow: focusRing } },
        sizeSmall: { padding: '8px 12px' },
        containedPrimary: { boxShadow: shadows.xs, '&:hover': { backgroundColor: brand.hover } },
        outlined: {
          borderColor: gray[300], color: gray[700], backgroundColor: '#FFFFFF', boxShadow: shadows.xs,
          '&:hover': { borderColor: gray[300], backgroundColor: gray[50] },
        },
        text: { color: gray[600], '&:hover': { backgroundColor: gray[50] } },
        startIcon: { marginRight: 2, '& svg': { width: 20, height: 20 } },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: 8, color: gray[500], '& svg': { width: 20, height: 20 } } },
    },
    MuiOutlinedInput: {
      defaultProps: { notched: false },
      styleOverrides: {
        root: {
          borderRadius: 8, backgroundColor: '#FFFFFF', boxShadow: shadows.xs, fontSize: 16,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: gray[300] },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: gray[300] },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: brand.focus, borderWidth: 1 },
          '&.Mui-focused': { boxShadow: focusRing },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: status.error.text },
        },
        input: { padding: '10px 14px' },
        inputSizeSmall: { padding: '8px 12px', fontSize: 14 },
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
      styleOverrides: { root: { fontSize: 14, fontWeight: 500, color: gray[700], '&.Mui-focused': { color: gray[700] } } },
    },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 0, fontSize: 14, color: gray[600] } } },
    MuiTableCell: {
      styleOverrides: {
        root: { padding: '0 16px', borderColor: gray[200], fontSize: 14, color: gray[600] },
        head: { height: 44, fontSize: 12, fontWeight: 500, color: gray[600], backgroundColor: '#FFFFFF' },
      },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 12, boxShadow: shadows.xl } } },
    MuiMenu: {
      styleOverrides: { paper: { borderRadius: 8, border: `1px solid ${gray[200]}`, boxShadow: shadows.lg } },
    },
    MuiMenuItem: {
      styleOverrides: { root: { fontSize: 14, fontWeight: 500, color: gray[700], gap: 8, minHeight: 40, '& svg': { width: 16, height: 16 } } },
    },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, fontSize: 14, minHeight: 44 } } },
    MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: gray[900], fontSize: 12, fontWeight: 600 } } },
    MuiCheckbox: {
      defaultProps: { size: 'small' },
      styleOverrides: { root: { color: gray[300], '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: brand.main } } },
    },
    MuiPaper: { styleOverrides: { outlined: { borderColor: gray[200] } } },
  },
});
