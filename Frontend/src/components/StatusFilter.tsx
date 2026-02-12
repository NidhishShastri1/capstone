import { FormControl, InputLabel, Select, MenuItem, Box } from '@mui/material';

interface StatusFilterProps {
  value: string;
  onChange: (status: string) => void;
  disabled?: boolean;
}

export const StatusFilter = ({ value, onChange, disabled = false }: StatusFilterProps) => {
  const handleChange = (event: any) => {
    onChange(event.target.value);
  };

  return (
    <Box sx={{ minWidth: 220 }}>
      <FormControl fullWidth size="small" disabled={disabled}>
        <InputLabel>Filter by Status</InputLabel>
        <Select
          value={value}
          label="Filter by Status"
          onChange={handleChange}
        >
          <MenuItem value="All">All</MenuItem>
          <MenuItem value="Approved">Approved</MenuItem>
          <MenuItem value="Rejected">Rejected</MenuItem>
          <MenuItem value="Needs Manual Review">Needs Manual Review</MenuItem>
        </Select>
      </FormControl>
    </Box>
  );
};
