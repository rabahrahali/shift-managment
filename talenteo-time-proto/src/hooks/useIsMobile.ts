import { useMediaQuery, useTheme } from '@mui/material';

/** Mobile = viewport ≤ 768px. */
export const useIsMobile = () => {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
};

/** Phone = viewport < 600px: the narrowest layouts (2-column cycle, shortened names). */
export const useIsPhone = () => {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
};

/** Small desktop / tablet landscape = 769–1279px: sidebar collapsed, side columns stacked. */
export const useIsCompactDesktop = () => {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.between('md', 1280), { noSsr: true });
};

/** Wide desktop ≥ 1440px: enough room to dock a side panel next to the planning grid. */
export const useIsWideDesktop = () => {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.up(1440), { noSsr: true });
};
