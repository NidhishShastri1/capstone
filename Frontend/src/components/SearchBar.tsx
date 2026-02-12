import { TextField, Box, InputAdornment } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

interface SearchBarProps {
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const SearchBar = ({ onChange, disabled = false }: SearchBarProps) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value.toLowerCase());
  };

  return (
    <Box sx={{ mb: 2 }}>
      <TextField
        fullWidth
        placeholder="Search by Claim ID or Policy Number..."
        variant="outlined"
        size="small"
        onChange={handleChange}
        disabled={disabled}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
          },
        }}
        sx={{
          backgroundColor: '#fff',
          '& .MuiTextField-root': {
            backgroundColor: '#fff',
          },
        }}
      />
    </Box>
  );
};
