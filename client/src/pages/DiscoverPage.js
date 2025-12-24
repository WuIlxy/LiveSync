import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, Typography, TextField, Button, Alert, Paper, Stack, Chip } from '@mui/material';
import ExploreIcon from '@mui/icons-material/Explore';
import PageWrapper from '../components/common/PageWrapper';
import PageHeader from '../components/common/PageHeader';
import GlassCard from '../components/common/GlassCard';
const config = require('../config.json');

export default function DiscoverPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [eventFilters, setEventFilters] = useState({
    artist: '',
    venue: '',
    location: '',
    genre: '',
    date: '',
  });
  const [eventResults, setEventResults] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [songs, setSongs] = useState([]);
  const [topSongs, setTopSongs] = useState([]);
  const [recommendedArtists, setRecommendedArtists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [explanation, setExplanation] = useState('');
  const eventIdParam = searchParams.get('event_id');

  useEffect(() => {
    if (eventIdParam) {
      const autoLoad = async () => {
        try {
          const detailRes = await fetch(`http://${config.server_host}:${config.server_port}/api/events/details/${eventIdParam}`);
          const details = await detailRes.json();
          if (details && details.length > 0) {
            const first = details[0];
            setEventFilters({
              artist: first.artist_name || '',
              venue: first.venue_name || '',
              location: first.city || first.country || '',
              genre: first.genre || '',
              date: first.time ? first.time.split('T')[0] : '',
            });
            await loadEventRecommendations(first);
          }
        } catch (err) {
          console.error(err);
        }
      };
      autoLoad();
    }
  }, [eventIdParam]);

  const searchEvents = async () => {
    if (!Object.values(eventFilters).some((v) => v && v.trim())) {
      setMessage('Enter at least one filter to search events');
      return;
    }
    setLoading(true);
    setMessage('Searching events...');
    try {
      const params = [];
      const artist = eventFilters.artist.trim();
      const venue = eventFilters.venue.trim();
      const location = eventFilters.location.trim();
      const genre = eventFilters.genre.trim();
      const date = eventFilters.date;
      if (artist) params.push(`artist=${encodeURIComponent(artist)}`);
      if (venue) params.push(`venue=${encodeURIComponent(venue)}`);
      if (location) params.push(`location=${encodeURIComponent(location)}`);
      if (genre) params.push(`genre=${encodeURIComponent(genre)}`);
      if (date) params.push(`date=${encodeURIComponent(date)}`);
      const queryString = params.join('&');
      const res = await fetch(`http://${config.server_host}:${config.server_port}/api/search/events${queryString ? `?${queryString}` : ''}`);
      const data = await res.json();
      setEventResults(data.slice(0, 50));
      setSelectedEvent(null);
      setSongs([]);
      setTopSongs([]);
      setRecommendedArtists([]);
      setExplanation('');
      const showingText = data.length > 50 ? ' (showing first 50)' : '';
      setMessage(`Found ${data.length} events${showingText}`);
    } catch (err) {
      console.error(err);
      setMessage('Error searching events');
    }
    setLoading(false);
  };

  const loadEventRecommendations = async (event) => {
    setSelectedEvent(event);
    setEventResults([]);
    setLoading(true);
    setMessage(`Finding top songs and related music for ${event.artist_name || 'this event'}...`);
    try {
      const [topRes, recRes] = await Promise.all([
        fetch(`http://${config.server_host}:${config.server_port}/api/events/${event.event_id}/top-songs?k=3`),
        fetch(`http://${config.server_host}:${config.server_port}/api/recommendations/songs-by-event?event_id=${event.event_id}`),
      ]);
      const topData = await topRes.json();
      const recData = await recRes.json();
      setTopSongs(topData.slice(0, 3));
      setSongs(recData);
      const artists = Array.from(new Set(recData.map((s) => s.rec_artist_name).filter(Boolean)));
      setRecommendedArtists(artists);
      setExplanation(`Top songs show the most popular tracks from ${event.artist_name}. Additional songs and artists are recommended based on similar tracks to performers at ${event.artist_name} • ${event.venue_name}.`);
      setMessage('');
    } catch (err) {
      console.error(err);
      setMessage('Error loading recommendations for this event');
    }
    setLoading(false);
  };

  return (
    <PageWrapper>
      <PageHeader 
        icon={ExploreIcon}
        title="Discover by Event"
        subtitle="pick an event to find similar songs and artists"
        iconColor="#a78bfa"
      />

      <Paper sx={{ p: 3, mb: 4, background: 'rgba(30, 41, 59, 0.6)' }}>
        <Typography variant="h6" sx={{ mb: 1 }}>Search for an event</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          search by artist, venue, location, genre, or date; then pick an event to see related music
        </Typography>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth
              label="Artist"
              value={eventFilters.artist}
              onChange={(e) => setEventFilters({ ...eventFilters, artist: e.target.value })}
              placeholder="e.g. Conan Gray"
            />
            <TextField
              fullWidth
              label="Venue"
              value={eventFilters.venue}
              onChange={(e) => setEventFilters({ ...eventFilters, venue: e.target.value })}
              placeholder="e.g. Madison Square Garden"
            />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth
              label="Location (city or country)"
              value={eventFilters.location}
              onChange={(e) => setEventFilters({ ...eventFilters, location: e.target.value })}
              placeholder="e.g. Philadelphia or US"
            />
            <TextField
              fullWidth
              label="Genre"
              value={eventFilters.genre}
              onChange={(e) => setEventFilters({ ...eventFilters, genre: e.target.value })}
              placeholder="e.g. Pop"
            />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
            <TextField
              sx={{ flex: { xs: '1 1 100%', sm: '1 1 50%' } }}
              type="date"
              label="Date"
              InputLabelProps={{ shrink: true }}
              value={eventFilters.date}
              onChange={(e) => setEventFilters({ ...eventFilters, date: e.target.value })}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ flex: { xs: '1 1 100%', sm: '1 1 50%' } }}>
              <Button
                variant="contained"
                onClick={searchEvents}
                disabled={!Object.values(eventFilters).some((v) => v && v.trim())}
                sx={{ flex: 1 }}
              >
                Search
              </Button>
              <Button
                variant="outlined"
                onClick={() => {
                  setEventFilters({ artist: '', venue: '', location: '', genre: '', date: '' });
                  setEventResults([]);
                  setSelectedEvent(null);
                  setSongs([]);
                  setTopSongs([]);
                  setRecommendedArtists([]);
                  setExplanation('');
                  setMessage('');
                }}
                sx={{ flex: 1 }}
              >
                Clear
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Paper>

      {message && (
        <Typography variant="h6" sx={{ textAlign: 'center', mb: 3, color: 'secondary.main' }}>
          {message}
        </Typography>
      )}

      {eventResults.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>Select an event</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 2 }}>
            {eventResults.map((event) => (
              <GlassCard key={event.event_id} onClick={() => loadEventRecommendations(event)} sx={{ cursor: 'pointer' }}>
                <Typography variant="h6" sx={{ mb: 1 }}>{event.artist_name}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>{event.venue_name}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {event.city}, {event.state} • {new Date(event.event_time || event.time).toLocaleDateString()}
                </Typography>
              </GlassCard>
            ))}
          </Box>
        </Box>
      )}

      {selectedEvent && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ mb: 1, color: 'primary.main' }}>
            Based on event
          </Typography>
          <Typography variant="h6" sx={{ mb: 0.5 }}>
            {selectedEvent.artist_name} at {selectedEvent.venue_name}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {selectedEvent.city}, {selectedEvent.state} • {selectedEvent.time ? new Date(selectedEvent.time).toLocaleDateString() : ''}
          </Typography>
        </Box>
      )}

      {explanation && (
        <Alert severity="info" sx={{ mb: 3 }}>
          {explanation}
        </Alert>
      )}

      {/* Top songs for performing artist */}
      {topSongs.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>Top songs of performing artist</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
            {topSongs.map((song) => (
              <GlassCard key={song.song_id} sx={{ p: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {song.title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                  {song.artist_name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip label={song.genre} size="small" sx={{ background: 'rgba(99, 102, 241, 0.15)' }} />
                  <Chip label={`${song.popularity}% popular`} size="small" sx={{ background: 'rgba(236, 72, 153, 0.15)' }} />
                  <Chip label={`energy: ${song.energy}`} size="small" sx={{ background: 'rgba(139, 92, 246, 0.15)' }} />
                </Box>
              </GlassCard>
            ))}
          </Box>
        </Box>
      )}

      {/* Songs */}
      {songs.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>Songs to explore</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2 }}>
            {songs.slice(0, 20).map((song) => (
              <GlassCard key={song.song_id} sx={{ p: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {song.song_title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                  {song.rec_artist_name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip label={song.rec_genre} size="small" sx={{ background: 'rgba(99, 102, 241, 0.15)' }} />
                  <Chip label={`${song.rec_popularity}% popular`} size="small" sx={{ background: 'rgba(236, 72, 153, 0.15)' }} />
                  <Chip label={`similarity: ${(song.total_similarity_score / 10).toFixed(1)}`} size="small" sx={{ background: 'rgba(139, 92, 246, 0.15)' }} />
                </Box>
              </GlassCard>
            ))}
          </Box>
        </Box>
      )}

      {/* Artists */}
      {recommendedArtists.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>Artists to discover</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            {recommendedArtists.map((artist) => (
              <Chip
                key={artist}
                label={artist}
                sx={{ background: 'rgba(99, 102, 241, 0.2)', cursor: 'pointer' }}
                onClick={() => navigate(`/artists?artist=${encodeURIComponent(artist)}`)}
              />
            ))}
          </Stack>
        </Box>
      )}

      {loading && (
        <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary' }}>
          Loading...
        </Typography>
      )}
    </PageWrapper>
  );
}
