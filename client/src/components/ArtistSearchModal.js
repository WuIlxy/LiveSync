import { useState, useEffect, useRef } from 'react';
import { Box, TextField, Button, List, ListItem, ListItemButton, Typography, CircularProgress } from '@mui/material';
const config = require('../config.json');

export default function ArtistSearchModal({ onSelectArtist, initialQuery = '', autoSearch = false }) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const hasAutoSearched = useRef(false);

  useEffect(() => {
    if (initialQuery && autoSearch && !hasAutoSearched.current) {
      hasAutoSearched.current = true;
      setSearchQuery(initialQuery);
      searchArtists(initialQuery);
    }
  }, [initialQuery, autoSearch]);

  const searchArtists = async (queryOverride) => {
    const query = queryOverride !== undefined ? queryOverride : searchQuery;
    if (!query) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`http://${config.server_host}:${config.server_port}/api/search/artists?q=${encodeURIComponent(query)}`);
      const artistData = await res.json();
      setArtists(artistData);
      if (!artistData.length) {
        setError('No artists found');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to search artists');
    }
    setLoading(false);
  };

  return (
    <Box sx={{ mb: 4, p: 3, background: 'rgba(30, 41, 59, 0.6)', borderRadius: 2 }}>
      <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
        search for an artist
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField
          fullWidth
          size="small"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && searchArtists()}
          placeholder="artist name..."
        />
        <Button variant="contained" onClick={() => searchArtists()}>
          Search
        </Button>
      </Box>

      {loading && <CircularProgress size={24} />}
      {error && (
        <Typography variant="body2" sx={{ color: 'error.main', mb: 1 }}>
          {error}
        </Typography>
      )}

      {artists.length > 0 && (
        <List sx={{ maxHeight: 300, overflow: 'auto' }}>
          {artists.map((artist, idx) => (
            <ListItemButton
              key={idx}
              onClick={() => onSelectArtist(artist)}
              sx={{
                background: 'rgba(99, 102, 241, 0.1)',
                mb: 1,
                borderRadius: 1,
                '&:hover': { background: 'rgba(99, 102, 241, 0.2)' },
              }}
            >
              <Box>
                <Typography sx={{ fontWeight: 600 }}>{artist.artist_name}</Typography>
                {artist.event_genre && (
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Genre: {artist.event_genre}
                  </Typography>
                )}
              </Box>
            </ListItemButton>
          ))}
        </List>
      )}
    </Box>
  );
}
