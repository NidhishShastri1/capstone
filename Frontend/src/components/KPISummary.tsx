import { Card, CardContent, Typography, Box } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import { memo } from 'react';

import type { Claim } from '../services/api';

interface KPISummaryProps {
  claims: Claim[];
  loading?: boolean;
}

const KPICard = memo(({ icon: Icon, label, value, bgColor, textColor }: any) => (
  <Card
    sx={{
      height: '100%',
      backgroundColor: '#fff',
      boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
      transition: 'all 0.3s ease',
      '&:hover': {
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
        transform: 'translateY(-2px)',
      },
    }}
  >
    <CardContent sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography color="text.secondary" sx={{ fontSize: '0.875rem', fontWeight: 500, mb: 1 }}>
            {label}
          </Typography>
          <Typography
            sx={{
              fontSize: '2rem',
              fontWeight: 700,
              color: textColor,
            }}
          >
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            backgroundColor: bgColor,
            borderRadius: '12px',
            p: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon sx={{ fontSize: '2rem', color: '#fff' }} />
        </Box>
      </Box>
    </CardContent>
  </Card>
));

KPICard.displayName = 'KPICard';

export const KPISummary = memo(({ claims, loading = false }: KPISummaryProps) => {
  const totalClaims = claims.length;
  const approvedClaims = claims.filter((c) => c.status === 'Approved').length;
  const rejectedClaims = claims.filter((c) => c.status === 'Rejected').length;
  const reviewClaims = claims.filter((c) => c.status === 'Needs Manual Review').length;

  const kpis = [
    {
      label: 'Total Claims',
      value: totalClaims,
      icon: AssignmentIcon,
      bgColor: '#1976d2',
      textColor: '#1976d2',
    },
    {
      label: 'Approved',
      value: approvedClaims,
      icon: CheckCircleIcon,
      bgColor: '#2e7d32',
      textColor: '#2e7d32',
    },
    {
      label: 'Needs Review',
      value: reviewClaims,
      icon: PendingActionsIcon,
      bgColor: '#e65100',
      textColor: '#e65100',
    },
    {
      label: 'Rejected',
      value: rejectedClaims,
      icon: CancelIcon,
      bgColor: '#c62828',
      textColor: '#c62828',
    },
  ];

  return (
    <Box sx={{ mb: 4 }}>
      <Typography
        variant="h6"
        sx={{
          fontWeight: 700,
          mb: 2.5,
          color: '#333',
          fontSize: '1.1rem',
        }}
      >
        Claims Overview
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: 2.5,
        }}
      >
        {kpis.map((kpi, index) => (
          <KPICard
            key={index}
            label={kpi.label}
            value={loading ? '...' : kpi.value}
            icon={kpi.icon}
            bgColor={kpi.bgColor}
            textColor={kpi.textColor}
          />
        ))}
      </Box>
    </Box>
  );
});

KPISummary.displayName = 'KPISummary';
