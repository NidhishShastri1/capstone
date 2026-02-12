import { Chip } from '@mui/material';

interface StatusChipProps {
  status: 'Approved' | 'Rejected' | 'Needs Manual Review' | 'Processing' | 'Pending';
}

export const StatusChip = ({ status }: StatusChipProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved':
        return { bgColor: '#e8f5e9', textColor: '#2e7d32' };
      case 'Rejected':
        return { bgColor: '#ffebee', textColor: '#c62828' };
      case 'Needs Manual Review':
        return { bgColor: '#fff3e0', textColor: '#e65100' };
      case 'Processing':
        return { bgColor: '#e3f2fd', textColor: '#1565c0' };
      case 'Pending':
        return { bgColor: '#f5f5f5', textColor: '#616161' };
      default:
        return { bgColor: '#f5f5f5', textColor: '#616161' };
    }
  };

  const { bgColor, textColor } = getStatusColor(status);

  return (
    <Chip
      label={status}
      sx={{
        backgroundColor: bgColor,
        color: textColor,
        fontWeight: 600,
        fontSize: '0.75rem',
      }}
    />
  );
};
