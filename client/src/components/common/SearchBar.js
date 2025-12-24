import { useState } from 'react';
import { TextField, Button, Box, InputAdornment } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

export default function SearchBar({ onSearch, placeholder = "search..." }) {
  const [query, setQuery] = useState('');

  const handleSubmit = () => {
    if (query.trim()) onSearch(query);
  };

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto' }}>
      <TextField
        fullWidth
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
        placeholder={placeholder}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: 'primary.main' }} />
            </InputAdornment>
          ),
          sx: {
            background: 'rgba(30, 41, 59, 0.8)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(99, 102, 241, 0.2)',
            '&:hover': { border: '1px solid rgba(99, 102, 241, 0.4)' },
            '&.Mui-focused': { border: '1px solid rgba(99, 102, 241, 0.6)' },
          },
        }}
      />
      <Button
        variant="contained"
        size="large"
        onClick={handleSubmit}
        sx={{
          mt: 2,
          px: 5,
          py: 1.5,
          background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
            transform: 'translateY(-2px)',
            boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
          },
          transition: 'all 0.3s ease',
        }}
      >
        Search
      </Button>
    </Box>
  );
}
