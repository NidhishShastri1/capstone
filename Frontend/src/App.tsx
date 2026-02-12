import { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { Upload } from './pages/Upload';

function AppContent() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerExpanded, setDrawerExpanded] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const navigate = useNavigate();
  const location = useLocation();

  const DRAWER_COLLAPSED_WIDTH = 80;
  const DRAWER_EXPANDED_WIDTH = 260;

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const navigationItems = [
    {
      label: 'Dashboard',
      path: '/dashboard',
      icon: DashboardIcon,
    },
    {
      label: 'Upload Claim',
      path: '/upload',
      icon: CloudUploadIcon,
    },
  ];

  const handleNavigation = (path: string) => {
    navigate(path);
    if (isMobile) {
      setMobileOpen(false);
    }
  };

  const drawerContent = (
    <Box
      sx={{
        p: drawerExpanded ? 2 : 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: drawerExpanded ? 'flex-start' : 'center',
      }}
      onMouseEnter={() => !isMobile && setDrawerExpanded(true)}
      onMouseLeave={() => !isMobile && setDrawerExpanded(false)}
    >
      {drawerExpanded && (
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            mb: 3,
            color: '#1976d2',
            width: '100%',
          }}
        >
          Navigation
        </Typography>
      )}

      <List sx={{ flex: 1, width: '100%' }}>
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 2, justifyContent: 'center' }}>
              <ListItemButton
                onClick={() => handleNavigation(item.path)}
                sx={{
                  borderRadius: '8px',
                  backgroundColor: isActive ? '#e3f2fd' : 'transparent',
                  color: isActive ? '#1976d2' : 'inherit',
                  fontWeight: isActive ? 600 : 400,
                  width: drawerExpanded ? '100%' : '56px',
                  justifyContent: drawerExpanded ? 'flex-start' : 'center',
                  p: 1.5,
                  '&:hover': {
                    backgroundColor: '#f5f5f5',
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    color: isActive ? '#1976d2' : 'inherit',
                    minWidth: drawerExpanded ? 40 : 'auto',
                    justifyContent: 'center',
                  }}
                >
                  <Icon />
                </ListItemIcon>
                {drawerExpanded && <ListItemText primary={item.label} sx={{ ml: 2 }} />}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      {/* AppBar */}
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: '#fff',
          color: '#000',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        }}
      >
        <Toolbar sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {isMobile && (
              <IconButton
                color="inherit"
                aria-label="open drawer"
                edge="start"
                onClick={handleDrawerToggle}
                sx={{ mr: 2 }}
              >
                <MenuIcon />
              </IconButton>
            )}
            <Typography
              variant="h6"
              noWrap
              component="div"
              sx={{
                fontWeight: 700,
                color: '#1976d2',
                fontSize: { xs: '1.1rem', sm: '1.3rem' },
              }}
            >
              TPA Claim Management System
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Desktop Drawer */}
      {!isMobile && (
        <Drawer
          variant="permanent"
          sx={{
            width: drawerExpanded ? DRAWER_EXPANDED_WIDTH : DRAWER_COLLAPSED_WIDTH,
            flexShrink: 0,
            transition: 'width 0.3s ease',
            '& .MuiDrawer-paper': {
              width: drawerExpanded ? DRAWER_EXPANDED_WIDTH : DRAWER_COLLAPSED_WIDTH,
              boxSizing: 'border-box',
              marginTop: '64px',
              height: 'calc(100vh - 64px)',
              backgroundColor: '#fafafa',
              borderRight: '1px solid #e0e0e0',
              transition: 'width 0.3s ease',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      {/* Mobile Drawer */}
      {isMobile && (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          sx={{
            '& .MuiDrawer-paper': {
              width: DRAWER_EXPANDED_WIDTH,
              boxSizing: 'border-box',
              marginTop: '64px',
              backgroundColor: '#fafafa',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flex: 1,
          marginTop: '64px',
          marginLeft: !isMobile ? (drawerExpanded ? `${DRAWER_EXPANDED_WIDTH}px` : `${DRAWER_COLLAPSED_WIDTH}px`) : 0,
          width: { xs: '100%', sm: !isMobile ? `calc(100% - ${drawerExpanded ? DRAWER_EXPANDED_WIDTH : DRAWER_COLLAPSED_WIDTH}px)` : '100%' },
          backgroundColor: '#f5f5f5',
          transition: 'margin-left 0.3s ease, width 0.3s ease',
        }}
      >
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/" element={<Dashboard />} />
        </Routes>
      </Box>
    </Box>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
