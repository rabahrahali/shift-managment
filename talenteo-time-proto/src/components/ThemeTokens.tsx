import { GlobalStyles } from '@mui/material';
import { tokenStyles } from '../theme';

/** Writes the Talenteo colour tokens as CSS variables, for light and dark mode. */
export default function ThemeTokens() {
  return <GlobalStyles styles={tokenStyles} />;
}
