import { Avatar } from '@mui/material';
import { shiftColors } from '../theme';
import type { ShiftColorKey } from '../theme';

const palette: ShiftColorKey[] = ['blueLight', 'orange', 'green', 'indigo', 'fuchsia', 'yellow', 'pink', 'blue'];

const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** Employee photo; initials with a stable colour per name when there is none (or it fails to load). */
export default function EmployeeAvatar({ name, src, size = 40 }: { name: string; src?: string; size?: number }) {
  const c = shiftColors[palette[hash(name) % palette.length]];
  return (
    <Avatar
      src={src}
      alt={src ? name : undefined}
      sx={{
        width: size, height: size, fontSize: size >= 64 ? 24 : size >= 40 ? 14 : size >= 24 ? 12 : 7, fontWeight: 600, flexShrink: 0,
        bgcolor: c.bg, color: c.text, border: `1px solid ${c.border}`,
        // Photos get the Untitled UI hairline instead of the coloured ring.
        ...(src && { border: 'none', outline: '1px solid rgba(0, 0, 0, 0.08)', outlineOffset: -1 }),
      }}
    >
      {initials(name)}
    </Avatar>
  );
}
