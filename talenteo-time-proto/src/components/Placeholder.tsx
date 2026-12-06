import { Box, Typography } from '@mui/material';
import { Tool02 } from '@untitled-ui/icons-react';

/** Temporary empty state for screens built in later milestones. */
export default function Placeholder({ text }: { text: string }) {
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', py: 16, px: 6, textAlign: 'center' }}>
      <Box sx={{ width: 48, height: 48, mx: 'auto', mb: 4, borderRadius: '10px', border: 1, borderColor: 'grey.200', display: 'grid', placeItems: 'center', color: 'grey.700' }}>
        <Tool02 width={24} height={24} />
      </Box>
      <Typography variant="subtitle2" sx={{ fontSize: 16, mb: 1 }}>Écran en construction</Typography>
      <Typography variant="body2" color="text.secondary">{text}</Typography>
    </Box>
  );
}
