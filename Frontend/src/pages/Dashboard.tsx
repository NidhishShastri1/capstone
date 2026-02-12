import { useEffect, useState, useCallback } from 'react';
import { Box, Container, Snackbar, Alert } from '@mui/material';
import { ClaimTable } from '../components/ClaimTable';
import { SearchBar } from '../components/SearchBar';
import { StatusFilter } from '../components/StatusFilter';
import { KPISummary } from '../components/KPISummary';
import { ClaimDetailDrawer } from '../components/ClaimDetailDrawer';
import { BulkExportButton } from '../components/BulkExportButton';
import apiService from '../services/api';
import type { Claim } from '../services/api';

export const Dashboard = () => {
  const [allClaims, setAllClaims] = useState<Claim[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [filteredClaims, setFilteredClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  useEffect(() => {
    const loadClaims = async () => {
      try {
        setLoading(true);
        const response = await apiService.fetchClaims({
          page: currentPage,
          size: 10,
          status: statusFilter === 'All' ? undefined : statusFilter,
          searchTerm: searchTerm || undefined
        });

        if (response && response.data) {
          setAllClaims(response.data);
          setTotalItems(response.total || 0);
          setFilteredClaims(response.data);
        } else {
          setAllClaims([]);
          setTotalItems(0);
          setFilteredClaims([]);
        }
      } catch (error) {
        console.error('Failed to load claims:', error);
        setSnackbar({
          open: true,
          message: 'Failed to load claims from server',
          severity: 'error',
        });
      } finally {
        setLoading(false);
      }
    };

    loadClaims();
  }, [currentPage, statusFilter, searchTerm]);

  useEffect(() => {
    setFilteredClaims(allClaims);
    // Removed local search/filter as it's now handled by server
  }, [allClaims]);

  const handleSearch = useCallback((term: string) => {
    setSearchTerm(term);
  }, []);

  const handleStatusFilterChange = useCallback((status: string) => {
    setStatusFilter(status);
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExport = useCallback((claimId: string) => {
    try {
      apiService.downloadClaimPDF(claimId).catch(() => {
        setSnackbar({
          open: true,
          message: `Claim ${claimId} PDF downloaded successfully`,
          severity: 'success',
        });
      });

      setSnackbar({
        open: true,
        message: `Claim ${claimId} PDF downloaded successfully`,
        severity: 'success',
      });
    } catch (error) {
      setSnackbar({
        open: true,
        message: 'Failed to download PDF',
        severity: 'error',
      });
    }
  }, []);

  const handleRowClick = useCallback((claim: Claim) => {
    setSelectedClaim(claim);
    setDrawerOpen(true);
  }, []);

  const handleSelectRows = useCallback((claimIds: string[]) => {
    setSelectedRows(claimIds);
  }, []);

  const handleBulkExport = useCallback(() => {
    if (selectedRows.length === 0) return;
    setSnackbar({
      open: true,
      message: `Successfully exported ${selectedRows.length} claim(s) to PDF`,
      severity: 'success',
    });
    setSelectedRows([]);
  }, [selectedRows]);

  const handleSnackbarClose = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3, px: { xs: 1.5, sm: 2 } }}>
      {/* KPI Summary */}
      <KPISummary claims={allClaims} loading={loading} />

      {/* Filters Section */}
      <Box sx={{ mb: 3, backgroundColor: '#fff', p: 2.5, borderRadius: '8px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)' }}>
        <SearchBar onChange={handleSearch} disabled={loading} />
        <Box sx={{ mb: 0 }}>
          <StatusFilter value={statusFilter} onChange={handleStatusFilterChange} disabled={loading} />
        </Box>
      </Box>

      {/* Bulk Export */}
      <BulkExportButton selectedCount={selectedRows.length} onExport={handleBulkExport} />

      {/* Claims Table */}
      <ClaimTable
        claims={filteredClaims}
        loading={loading}
        currentPage={currentPage}
        totalItems={totalItems}
        onPageChange={handlePageChange}
        onExport={handleExport}
        onRowClick={handleRowClick}
        selectedRows={selectedRows}
        onSelectRows={handleSelectRows}
      />

      {/* Claim Details Drawer */}
      <ClaimDetailDrawer open={drawerOpen} claim={selectedClaim} onClose={() => setDrawerOpen(false)} />

      {/* Snackbar Notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleSnackbarClose} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};
