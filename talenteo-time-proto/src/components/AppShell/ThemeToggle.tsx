import { IconButton, Tooltip } from '@mui/material';
import { useColorScheme } from '@mui/material/styles';
import { Moon01, Sun } from '@untitled-ui/icons-react';

/** Top bar switch between light and dark mode. The choice is saved by MUI in localStorage. */
export default function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme();
  const dark = (mode === 'system' ? systemMode : mode) === 'dark';
  const label = dark ? 'Passer en mode clair' : 'Passer en mode sombre';
  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={() => setMode(dark ? 'light' : 'dark')}>
        {dark ? <Sun /> : <Moon01 />}
      </IconButton>
    </Tooltip>
  );
}
