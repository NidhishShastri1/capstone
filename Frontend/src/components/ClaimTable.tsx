import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  CircularProgress,
  Box,
  Typography,
  Tooltip,
  Pagination,
  Checkbox,
  TableSortLabel,
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { memo, useState, useCallback, useMemo } from 'react';
import { StatusChip } from './StatusChip';
import type { Claim } from '../services/api';

interface ClaimTableProps {
  claims: Claim[];
  loading: boolean;
  currentPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onExport: (claimId: string) => void;
  onRowClick: (claim: Claim) => void;
  selectedRows: string[];
  onSelectRows: (claimIds: string[]) => void;
}

const ITEMS_PER_PAGE = 10;
type SortField = 'claimId' | 'customerName' | 'status' | 'createdDate';
type SortOrder = 'asc' | 'desc';

export const ClaimTable = memo(
  ({
    claims,
    loading,
    currentPage,
    onPageChange,
    totalItems,
    onExport,
    onRowClick,
    selectedRows,
    onSelectRows,
  }: ClaimTableProps) => {
    const [sortField, setSortField] = useState<SortField>('createdDate');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

    const handleSort = useCallback((field: SortField) => {
      if (sortField === field) {
        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
      } else {
        setSortField(field);
        setSortOrder('asc');
      }
    }, [sortField, sortOrder]);

    const sortedClaims = useMemo(() => {
      const sorted = [...claims];
      sorted.sort((a, b) => {
        let aVal: any = a[sortField];
        let bVal: any = b[sortField];

        if (sortField === 'createdDate' || sortField === 'status') {
          aVal = new Date(aVal).getTime();
          bVal = new Date(bVal).getTime();
        }

        if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
      return sorted;
    }, [claims, sortField, sortOrder]);

    const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
    const paginatedClaims = sortedClaims; // Already paginated from server

    const handleSelectAll = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.checked) {
        onSelectRows(paginatedClaims.map((c) => c.claimId));
      } else {
        onSelectRows([]);
      }
    }, [paginatedClaims, onSelectRows]);

    const handleSelectRow = useCallback(
      (claimId: string) => {
        if (selectedRows.includes(claimId)) {
          onSelectRows(selectedRows.filter((id) => id !== claimId));
        } else {
          onSelectRows([...selectedRows, claimId]);
        }
      },
      [selectedRows, onSelectRows]
    );

    const isAllSelected = paginatedClaims.length > 0 && paginatedClaims.every((c) => selectedRows.includes(c.claimId));

    if (loading) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      );
    }

    if (claims.length === 0) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <Typography variant="h6" color="text.secondary">
            No claims found
          </Typography>
        </Box>
      );
    }

    const formatDate = (dateString: string): string => {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    };

    return (
      <Box>
        <TableContainer
          component={Paper}
          sx={{
            mb: 3,
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
            borderRadius: '8px',
          }}
        >
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell
                  padding="checkbox"
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  <Checkbox
                    indeterminate={
                      paginatedClaims.length > 0 &&
                      selectedRows.some((id) => paginatedClaims.map((c) => c.claimId).includes(id)) &&
                      !isAllSelected
                    }
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    size="small"
                  />
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  <TableSortLabel
                    active={sortField === 'claimId'}
                    direction={sortField === 'claimId' ? sortOrder : 'asc'}
                    onClick={() => handleSort('claimId')}
                  >
                    Claim ID
                  </TableSortLabel>
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  Policy #
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  <TableSortLabel
                    active={sortField === 'customerName'}
                    direction={sortField === 'customerName' ? sortOrder : 'asc'}
                    onClick={() => handleSort('customerName')}
                  >
                    Customer
                  </TableSortLabel>
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  Carrier
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  Policy Name
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  <TableSortLabel
                    active={sortField === 'createdDate'}
                    direction={sortField === 'createdDate' ? sortOrder : 'asc'}
                    onClick={() => handleSort('createdDate')}
                  >
                    Created
                  </TableSortLabel>
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  Processed
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  <TableSortLabel
                    active={sortField === 'status'}
                    direction={sortField === 'status' ? sortOrder : 'asc'}
                    onClick={() => handleSort('status')}
                  >
                    Status
                  </TableSortLabel>
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  Reason
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 1.5,
                    px: 1.5,
                    textAlign: 'center',
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  Export
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedClaims.map((claim) => (
                <TableRow
                  key={claim.claimId}
                  selected={selectedRows.includes(claim.claimId)}
                  hover
                  sx={{
                    cursor: 'pointer',
                    '&:hover': {
                      backgroundColor: '#f8f9fa !important',
                    },
                    '&.Mui-selected': {
                      backgroundColor: '#e3f2fd',
                      '&:hover': {
                        backgroundColor: '#e3f2fd !important',
                      },
                    },
                  }}
                >
                  <TableCell padding="checkbox" sx={{ py: 1, px: 1.5 }}>
                    <Checkbox
                      checked={selectedRows.includes(claim.claimId)}
                      onChange={() => handleSelectRow(claim.claimId)}
                      size="small"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </TableCell>
                  <TableCell
                    sx={{
                      fontSize: '0.8rem',
                      fontWeight: 500,
                      py: 1,
                      px: 1.5,
                      color: '#1976d2',
                      cursor: 'pointer',
                    }}
                    onClick={() => onRowClick(claim)}
                  >
                    {claim.claimId}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.8rem', py: 1, px: 1.5 }}>
                    {claim.policyNumber}
                  </TableCell>
                  <TableCell
                    sx={{ fontSize: '0.8rem', py: 1, px: 1.5, cursor: 'pointer' }}
                    onClick={() => onRowClick(claim)}
                  >
                    {claim.customerName}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.8rem', py: 1, px: 1.5 }}>
                    {claim.carrierName}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.8rem', py: 1, px: 1.5, maxWidth: 150 }}>
                    {claim.policyName}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.8rem', py: 1, px: 1.5 }}>
                    {formatDate(claim.createdDate)}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.8rem', py: 1, px: 1.5 }}>
                    {formatDate(claim.processedDate)}
                  </TableCell>
                  <TableCell sx={{ py: 1, px: 1.5 }}>
                    <StatusChip status={claim.status} />
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.75rem', maxWidth: 180, py: 1, px: 1.5 }}>
                    <Tooltip title={claim.reason}>
                      <span>{claim.reason.length > 25 ? `${claim.reason.substring(0, 25)}...` : claim.reason}</span>
                    </Tooltip>
                  </TableCell>
                  <TableCell align="center" sx={{ py: 1, px: 1.5 }}>
                    <Tooltip title="Download PDF">
                      <Button
                        variant="text"
                        size="small"
                        startIcon={<FileDownloadIcon sx={{ fontSize: '1rem' }} />}
                        onClick={(e) => {
                          e.stopPropagation();
                          onExport(claim.claimId);
                        }}
                        sx={{
                          color: '#1976d2',
                          fontSize: '0.75rem',
                          p: 0.5,
                          minWidth: 'auto',
                          '&:hover': {
                            backgroundColor: '#e3f2fd',
                          },
                        }}
                      >
                        PDF
                      </Button>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box display="flex" justifyContent="center">
          <Pagination
            count={totalPages}
            page={currentPage}
            onChange={(_, page) => onPageChange(page)}
            color="primary"
            size="small"
          />
        </Box>
      </Box>
    );
  }
);

ClaimTable.displayName = 'ClaimTable';
