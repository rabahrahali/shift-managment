import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Link, Typography } from '@mui/material';
import { ArrowLeft, ChevronRight } from '@untitled-ui/icons-react';
import { useIsMobile } from '../../hooks/useIsMobile';

export interface Crumb { label: string; to?: string }

interface Props {
  title: string;
  /** Defaults to "Accueil › <title>". */
  crumbs?: Crumb[];
  actions?: ReactNode;
  /** No title row: the actions sit on the breadcrumb line (the page shows its own heading, e.g. a profile card). */
  hideTitle?: boolean;
}

/** Breadcrumb + page title + primary actions. On mobile the actions wrap under the title. */
export default function PageHeader({ title, crumbs, actions, hideTitle }: Props) {
  const isMobile = useIsMobile();
  const trail = crumbs ?? [{ label: 'Accueil' }, { label: title }];
  const back = [...trail].reverse().find((c) => c.to);

  const nav = isMobile ? (
    back && (
      <Link component={RouterLink} to={back.to!} underline="none"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 2, mb: 4, fontSize: 14, fontWeight: 600, color: 'grey.600' }}>
        <ArrowLeft width={20} height={20} />{back.label}
      </Link>
    )
  ) : (
    <Box component="nav" aria-label="Fil d’Ariane" sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 5 }}>
      {trail.map((c, i) => {
        const last = i === trail.length - 1;
        return (
          <Box key={c.label} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {c.to && !last ? (
              <Link component={RouterLink} to={c.to} underline="none" sx={{ px: 2, py: 1, borderRadius: '6px', fontSize: 14, lineHeight: '20px', fontWeight: 600, color: 'grey.600', '&:hover': { bgcolor: 'grey.50', color: 'grey.700' } }}>{c.label}</Link>
            ) : (
              <Typography sx={{ px: 2, py: 1, fontSize: 14, lineHeight: '20px', fontWeight: 600, color: last ? 'brand.crumb' : 'grey.600' }}>{c.label}</Typography>
            )}
            {!last && <Box component={ChevronRight} sx={{ width: 16, height: 16, color: 'grey.300' }} />}
          </Box>
        );
      })}
    </Box>
  );

  if (hideTitle) {
    return (
      <Box sx={{ mb: isMobile ? 4 : 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3, '& nav, & > a': { mb: 0 } }}>
        {nav}
        {actions && <Box sx={{ display: 'flex', gap: 3, ml: 'auto' }}>{actions}</Box>}
      </Box>
    );
  }

  return (
    <Box sx={{ mb: isMobile ? 4 : 8 }}>
      {nav}
      {isMobile ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <Typography variant="h1" sx={{ fontSize: 20, lineHeight: '30px' }}>{title}</Typography>
          {actions && <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', width: '100%' }}>{actions}</Box>}
        </Box>
      ) : (
        // Figma "Page header" · Content: wraps, aligned right and bottom. The title keeps at least 320 px; when the
        // actions don't fit beside it (e.g. side panel open) they drop to their own line, right-aligned (20 px row gap).
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'flex-end', columnGap: 4, rowGap: 5 }}>
          <Typography variant="h1" sx={{ flex: '1 0 0', minWidth: 320 }}>{title}</Typography>
          {actions && <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>{actions}</Box>}
        </Box>
      )}
    </Box>
  );
}
