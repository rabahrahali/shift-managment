import { InputAdornment, TextField } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { SearchLg } from '@untitled-ui/icons-react';

interface Props { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean; onBlur?: () => void; sx?: SxProps<Theme> }

export default function SearchField({ value, onChange, placeholder, autoFocus, onBlur, sx }: Props) {
  return (
    <TextField
      size="small"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      autoFocus={autoFocus}
      onBlur={onBlur}
      inputProps={{ 'aria-label': placeholder }}
      sx={[{ '& .MuiOutlinedInput-root': { height: 40 }, '& input': { textOverflow: 'ellipsis' } }, ...(Array.isArray(sx) ? sx : [sx])]}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start" sx={{ color: 'grey.500', '& svg': { width: 20, height: 20 } }}>
            <SearchLg />
          </InputAdornment>
        ),
      }}
    />
  );
}
