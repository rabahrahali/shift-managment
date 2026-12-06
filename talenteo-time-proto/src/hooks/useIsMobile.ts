import { useMediaQuery, useTheme } from '@mui/material';

/** Mobile = viewport ≤ 768px. */
export const useIsMobile = () => {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
};
