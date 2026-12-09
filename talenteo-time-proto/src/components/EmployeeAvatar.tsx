import { Avatar } from '@mui/material';
import { shiftColors } from '../theme';
import type { ShiftColorKey } from '../theme';

const palette: ShiftColorKey[] = ['blueLight', 'orange', 'green', 'indigo', 'fuchsia', 'yellow', 'pink', 'blue'];

const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** Initials avatar with a stable colour per name (no photos in the prototype). */
export default function EmployeeAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const c = shiftColors[palette[hash(name) % palette.length]];
  return (
    <Avatar
      sx={{
        width: size, height: size, fontSize: size >= 64 ? 24 : size >= 40 ? 14 : 12, fontWeight: 600, flexShrink: 0,
        bgcolor: c.bg, color: c.text, border: `1px solid ${c.border}`,
      }}
    >
      {initials(name)}
    </Avatar>
  );
}
