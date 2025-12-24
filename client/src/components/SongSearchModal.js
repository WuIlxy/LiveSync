import { useState } from 'react';
import { Box, TextField, Button, List, ListItemButton, Typography, CircularProgress, Chip, Stack } from '@mui/material';
const config = require('../config.json');

export default function SongSearchModal({ onSelectSong, onSelectArtist, hideArtists = false }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [songs, setSongs] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const searchSongs = async () => {
    if (!searchQuery) return;
    setLoading(true);
    setError('');
    setArtists([]);
    try {
      const res = await fetch(`http://${config.server_host}:${config.server_port}/api/search/songs?q=${encodeURIComponent(searchQuery)}`);
      const songData = await res.json();
      setSongs(songData);
      if (!hideArtists) {
        const artistRes = await fetch(`http://${config.server_host}:${config.server_port}/api/search/artists?q=${encodeURIComponent(searchQuery)}`);
        const artistData = await artistRes.json();
        setArtists(artistData);
        if (!songData.length && !artistData.length) {
          setError('No songs or artists found. Try a different title or artist name.');
        }
      } else if (!songData.length) {
        setError('No songs found. Try a different title or artist name.');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to search songs');
    }
    setLoading(false);
  };

  return (
    <Box sx={{ mb: 4, p: 3, background: 'rgba(30, 41, 59, 0.6)', borderRadius: 2 }}>
      <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
        search for songs by title or artist name
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField
          fullWidth
          size="small"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && searchSongs()}
          placeholder="e.g. Love Story or Taylor Swift"
        />
        <Button variant="contained" onClick={searchSongs}>
          Search
        </Button>
      </Box>

      {loading && <CircularProgress size={24} />}
      {error && (
        <Typography variant="body2" sx={{ color: 'error.main', mb: 1 }}>
          {error}
        </Typography>
      )}

      {!hideArtists && artists.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1 }}>
            Artists
          </Typography>
          <List sx={{ maxHeight: 160, overflow: 'auto' }}>
            {artists.map((artist) => (
              <ListItemButton
                key={artist.artist_id}
                onClick={() => onSelectArtist && onSelectArtist(artist)}
                disabled={!onSelectArtist}
                sx={{
                  background: 'rgba(99, 102, 241, 0.08)',
                  mb: 1,
                  borderRadius: 1,
                  '&:hover': { background: 'rgba(99, 102, 241, 0.15)' },
                }}
              >
                <Box sx={{ width: '100%' }}>
                  <Typography>{artist.artist_name}</Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {artist.city || artist.state || artist.country ? [artist.city, artist.state, artist.country].filter(Boolean).join(', ') : 'No location listed'}
                  </Typography>
                </Box>
              </ListItemButton>
            ))}
          </List>
        </Box>
      )}

      {songs.length > 0 && (
        <Box>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1 }}>
            Songs
          </Typography>
          <List sx={{ maxHeight: 300, overflow: 'auto' }}>
            {songs.map((song) => (
              <ListItemButton
                key={song.song_id}
                onClick={() => onSelectSong(song)}
                sx={{
                  background: 'rgba(99, 102, 241, 0.1)',
                  mb: 1,
                  borderRadius: 1,
                  '&:hover': { background: 'rgba(99, 102, 241, 0.2)' },
                }}
              >
                <Box sx={{ width: '100%' }}>
                  <Typography>{song.title}</Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                    <Chip label={song.artist_name} size="small" sx={{ height: 20 }} />
                    <Chip label={song.genre} size="small" sx={{ height: 20 }} />
                  </Stack>
                </Box>
              </ListItemButton>
            ))}
          </List>
        </Box>
      )}
    </Box>
  );
}
