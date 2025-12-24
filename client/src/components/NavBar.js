import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material';
import { NavLink } from 'react-router-dom';
import MusicNoteIcon from '@mui/icons-material/MusicNote';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/events', label: 'Events' },
  { to: '/discover', label: 'Discover' },
  { to: '/artists', label: 'Artists' },
];

export default function NavBar() {
  return (
    <AppBar 
      position="fixed" 
      sx={{ 
        background: 'rgba(15, 23, 42, 0.8)',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)',
      }}
    >
      <Toolbar>
        <MusicNoteIcon sx={{ mr: 1, color: 'primary.main' }} />
        <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
          LiveSync
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {navLinks.map(({ to, label }) => (
            <Button
              key={to}
              component={NavLink}
              to={to}
              sx={{
                color: 'text.primary',
                '&.active': {
                  color: 'primary.main',
                  background: 'rgba(99, 102, 241, 0.1)',
                },
                '&:hover': {
                  background: 'rgba(99, 102, 241, 0.15)',
                },
              }}
            >
              {label}
            </Button>
          ))}
        </Box>
      </Toolbar>
    </AppBar>
  );
}
