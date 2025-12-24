import { useEffect, useState, memo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, CircularProgress, Typography, ToggleButtonGroup, ToggleButton, TextField, Alert, Button, Paper, Stack, Divider } from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import PageWrapper from '../components/common/PageWrapper';
import PageHeader from '../components/common/PageHeader';
import EventCard from '../components/EventCard';
import SongSearchModal from '../components/SongSearchModal';
const config = require('../config.json');

const vibes = [
  { value: 'all', label: 'Search', desc: 'Search by artist, song, or genre' },
  { value: 'hype', label: 'Hype', desc: 'Upbeat, danceable concerts' },
  { value: 'chill', label: 'Chill', desc: 'Relaxed, mellow shows' },
  { value: 'hidden', label: 'Hidden Gems', desc: 'High-energy shows from lesser-known artists' },
];

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState({
    artist: searchParams.get('artist') || '',
    song: searchParams.get('song') || '',
    genre: searchParams.get('genre') || '',
  });
  const [selectedVibe, setSelectedVibe] = useState('all');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [resultsDescription, setResultsDescription] = useState('');
  const [discoverMode, setDiscoverMode] = useState('genre'); // for similarity section
  const [discoverDesc, setDiscoverDesc] = useState('');
  const [energyCutoff, setEnergyCutoff] = useState(50);
  const [danceCutoff, setDanceCutoff] = useState(50);

  useEffect(() => {
    const artist = searchParams.get('artist') || '';
    const song = searchParams.get('song') || '';
    const genre = searchParams.get('genre') || '';
    if (artist || song || genre) {
      setSelectedVibe('all');
      setSearchTerm({ artist, song, genre });
      fetchEvents({ artist, song, genre });
    }
  }, [searchParams]);

  const buildSearchString = (input) => {
    if (!input) return '';
    return [input.artist, input.song, input.genre].filter(Boolean).join(' ').trim();
  };

  const fetchEvents = async (searchQuery = searchTerm) => {
    const { artist = '', song = '', genre = '' } = searchQuery;
    const combined = buildSearchString(searchQuery);
    const cityTrimmed = city.trim();
    const countryTrimmed = country.trim();
    if (!combined) {
      setEvents([]);
      setResultsDescription('');
      return;
    }
    setLoading(true);
    setDiscoverDesc('');
    setResultsDescription(`Searching for "${combined}"...`);
    try {
      let url = `http://${config.server_host}:${config.server_port}/api/search/events?`;
      const params = [];
      if (artist) params.push(`artist=${encodeURIComponent(artist)}`);
      if (song) params.push(`song=${encodeURIComponent(song)}`);
      if (genre) params.push(`genre=${encodeURIComponent(genre)}`);
      if (cityTrimmed) params.push(`city=${encodeURIComponent(cityTrimmed)}`);
      if (countryTrimmed) params.push(`country=${encodeURIComponent(countryTrimmed)}`);
      url += params.join('&');
      const res = await fetch(url);
      const data = await res.json();
      setEvents(data.slice(0, 50));
      const locationSuffix = city || country ? ` near ${[city, country].filter(Boolean).join(', ')}` : '';
      const showingText = data.length > 50 ? ` (showing first 50)` : '';
      setResultsDescription(`Found ${data.length} events matching "${combined}"${locationSuffix}${showingText}`);
    } catch (err) {
      console.error(err);
      setResultsDescription('Error searching for events');
    }
    setLoading(false);
  };

  const fetchByVibe = async (vibe) => {
    setLoading(true);
    setDiscoverDesc('');
    const vibeInfo = vibes.find(v => v.value === vibe);
    setResultsDescription(`Loading ${vibeInfo.label.toLowerCase()} events${city || country ? ` near ${[city, country].filter(Boolean).join(', ')}` : ''}...`);
    
    try {
      let url;
      if (vibe === 'hidden') {
        url = `http://${config.server_host}:${config.server_port}/api/events/hidden-gems?`;
        if (city) url += `city=${encodeURIComponent(city)}`;
        if (country) url += `${city ? '&' : ''}country=${encodeURIComponent(country)}`;
        url += `${url.includes('?') ? '&' : '?'}min_energy=${energyCutoff}&min_dance=${danceCutoff}`;
      } else {
        url = `http://${config.server_host}:${config.server_port}/api/events/by-vibe?vibe=${vibe}`;
        if (city) url += `&city=${encodeURIComponent(city)}`;
        if (country) url += `&country=${encodeURIComponent(country)}`;
        url += `&min_energy=${energyCutoff}&min_dance=${danceCutoff}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      setEvents(data.slice(0, 50));
      const showingText = data.length > 50 ? ' (showing first 50)' : '';
      setResultsDescription(`Found ${data.length} ${vibeInfo.label.toLowerCase()} events${city || country ? ` near ${[city, country].filter(Boolean).join(', ')}` : ''}${showingText}`);
    } catch (err) {
      console.error(err);
      setResultsDescription('Error loading events');
    }
    setLoading(false);
  };

  const handleVibeChange = (e, newVibe) => {
    if (newVibe) {
      setSelectedVibe(newVibe);
      setSearchParams({});
      setDiscoverDesc('');
      setResultsDescription('');
      if (newVibe !== 'all') {
        fetchByVibe(newVibe);
      } else {
        setEvents([]);
        setResultsDescription('');
      }
    }
  };

  const handleSearch = () => {
    setSelectedVibe('all');
    const combined = buildSearchString(searchTerm);
    if (!combined) {
      setResultsDescription('');
      setDiscoverDesc('');
      return;
    }
    const cityTrimmed = city.trim();
    const countryTrimmed = country.trim();
    const params = {};
    if (searchTerm.artist) params.artist = searchTerm.artist;
    if (searchTerm.song) params.song = searchTerm.song;
    if (searchTerm.genre) params.genre = searchTerm.genre;
    if (cityTrimmed) params.city = cityTrimmed;
    if (countryTrimmed) params.country = countryTrimmed;
    setSearchParams(params);
    fetchEvents({ ...searchTerm, city: cityTrimmed, country: countryTrimmed });
  };

  const hasSearchInput = Boolean(buildSearchString(searchTerm));

  const handleDiscoverSongSelect = (song) => {
    setResultsDescription('');
    if (discoverMode === 'genre') {
      setDiscoverDesc(`Searching events matching the genre of "${song.title}"...`);
      let url = `http://${config.server_host}:${config.server_port}/api/recommendations/events-by-genre?song_id=${song.song_id}`;
      if (city) url += `&city=${encodeURIComponent(city)}`;
      if (country) url += `&country=${encodeURIComponent(country)}`;
      setLoading(true);
      fetch(url)
        .then(res => res.json())
        .then(data => {
          setEvents(data.slice(0, 50));
          const locationSuffix = city || country ? ` near ${[city, country].filter(Boolean).join(', ')}` : '';
          const showingText = data.length > 50 ? ' (showing first 50)' : '';
          setDiscoverDesc(`Found ${data.length} events matching the genre of "${song.title}"${locationSuffix}${showingText}`);
        })
        .catch(() => setDiscoverDesc('Error fetching recommendations'))
        .finally(() => setLoading(false));
    } else {
      setDiscoverDesc(`Finding events with similar vibe to "${song.title}"...`);
      let url = `http://${config.server_host}:${config.server_port}/api/recommendations/events-by-vibe?song_id=${song.song_id}`;
      if (city) url += `&city=${encodeURIComponent(city)}`;
      if (country) url += `&country=${encodeURIComponent(country)}`;
      setLoading(true);
      fetch(url)
        .then(res => res.json())
        .then(data => {
          setEvents(data.slice(0, 50));
          const locationSuffix = city || country ? ` near ${[city, country].filter(Boolean).join(', ')}` : '';
          const showingText = data.length > 50 ? ' (showing first 50)' : '';
          setDiscoverDesc(`Found ${data.length} events ranked by vibe similarity to "${song.title}"${locationSuffix}${showingText}`);
        })
        .catch(() => setDiscoverDesc('Error fetching recommendations'))
        .finally(() => setLoading(false));
    }
  };

  return (
    <PageWrapper>
      <PageHeader 
        icon={EventIcon}
        title="Find Events"
        subtitle="search, browse by energy, or discover by song/artist similarity"
      />

      {/* Global location filters */}
      <Paper sx={{ mb: 3, p: 2, background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(99,102,241,0.2)' }}>
        <Typography variant="subtitle1" sx={{ mb: 1, color: 'primary.main' }}>
          Optional location filter (applies to all sections)
        </Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            size="small"
            placeholder="e.g. Los Angeles"
            fullWidth
          />
          <TextField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            size="small"
            placeholder="e.g. US"
            fullWidth
          />
        </Stack>
      </Paper>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3, alignItems: 'stretch', mb: 4 }}>
        {/* Section 1: Search events */}
        <Paper sx={{ p: 3, background: 'rgba(30, 41, 59, 0.9)', border: '1px solid rgba(99, 102, 241, 0.2)', height: '100%' }}>
          <Stack spacing={2} alignItems="center">
            <Typography variant="h5" sx={{ color: 'primary.main' }}>Search events</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              search by artist, song, or genre
            </Typography>
            <TextField
              label="Artist"
              value={searchTerm.artist || ''}
              onChange={(e) => setSearchTerm({ ...searchTerm, artist: e.target.value })}
              placeholder="e.g. Taylor Swift"
              fullWidth
            />
            <TextField
              label="Song"
              value={searchTerm.song || ''}
              onChange={(e) => setSearchTerm({ ...searchTerm, song: e.target.value })}
              placeholder="e.g. Love Story"
              fullWidth
            />
            <TextField
              label="Genre"
              value={searchTerm.genre || ''}
              onChange={(e) => setSearchTerm({ ...searchTerm, genre: e.target.value })}
              placeholder="e.g. Rock"
              fullWidth
            />
            <Button
              variant="contained"
              size="large"
              onClick={handleSearch}
              sx={{ px: 6 }}
              disabled={!buildSearchString(searchTerm)}
            >
              Search
            </Button>
          </Stack>
        </Paper>

        {/* Section 2: Browse by energy */}
        <Paper sx={{ textAlign: 'center', p: 3, background: 'rgba(15, 23, 42, 0.8)', borderRadius: 2, border: '1px solid rgba(99,102,241,0.2)', height: '100%' }}>
          <Typography variant="h5" sx={{ mb: 1, color: 'secondary.main' }}>Browse by energy</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            high energy, chill, or hidden gems
          </Typography>
          <ToggleButtonGroup
            value={selectedVibe}
            exclusive
            onChange={handleVibeChange}
            sx={{ mb: 2, flexWrap: 'wrap' }}
          >
            {vibes.filter(v => v.value !== 'all').map(({ value, label }) => (
              <ToggleButton 
                key={value} 
                value={value}
                sx={{
                  '&.Mui-selected': {
                    background: 'rgba(99, 102, 241, 0.3)',
                    color: 'primary.main',
                  },
                }}
              >
                {label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          {selectedVibe !== 'all' && (
            <Box>
              <Alert severity="info" sx={{ maxWidth: 800, mx: 'auto', mb: 2 }}>
                {vibes.find(v => v.value === selectedVibe)?.desc}
              </Alert>
              <Box sx={{ mt: 2, px: { xs: 1, sm: 4 } }}>
                <Typography variant="subtitle2" sx={{ mb: 1, color: 'text.secondary' }}>
                  Energy/danceability cutoffs (minimum for high energy/hidden gems, maximum for chill)
                </Typography>
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="body2" sx={{ mb: 0.5 }}>Energy cutoff: {energyCutoff}</Typography>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={energyCutoff}
                      onChange={(e) => setEnergyCutoff(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </Box>
                  <Box>
                    <Typography variant="body2" sx={{ mb: 0.5 }}>Danceability cutoff: {danceCutoff}</Typography>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={danceCutoff}
                      onChange={(e) => setDanceCutoff(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </Box>
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2, justifyContent: 'center' }}>
                  <Button variant="contained" onClick={() => fetchByVibe(selectedVibe)}>
                    Search with these cutoffs
                  </Button>
                </Stack>
              </Box>
            </Box>
          )}
      </Paper>

        {/* Section 3: Discover by similarity */}
        <Paper sx={{ textAlign: 'center', p: 3, background: 'rgba(17, 24, 39, 0.9)', borderRadius: 2, border: '1px solid rgba(236, 72, 153, 0.2)', height: '100%' }}>
          <Typography variant="h5" sx={{ mb: 1, color: 'primary.main' }}>Discover by song similarity</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
            pick a song to find events matching its genre or song characteristics
          </Typography>
          <ToggleButtonGroup
            value={discoverMode}
            exclusive
            onChange={(e, v) => {
              if (v) {
                setDiscoverMode(v);
                setResultsDescription('');
                setDiscoverDesc('');
                setEvents([]);
              }
            }}
            sx={{ mb: 2 }}
          >
            <ToggleButton value="genre">By Genre</ToggleButton>
            <ToggleButton value="vibe">By Song Characteristics</ToggleButton>
          </ToggleButtonGroup>

          {discoverMode === 'genre' && (
            <Alert severity="info" sx={{ mb: 2 }}>
              We match your song&rsquo;s genre to upcoming events, apply city/country filters, and sort by event date.
            </Alert>
          )}
          {discoverMode === 'vibe' && (
            <Alert severity="info" sx={{ mb: 2 }}>
              We compare your song&rsquo;s tempo, energy, and danceability to each event&rsquo;s averaged characteristics and rank by closest match; filters apply before ranking.
            </Alert>
          )}
          <SongSearchModal onSelectSong={handleDiscoverSongSelect} hideArtists />
        </Paper>
      </Box>

      {/* status message */}
      {(discoverDesc || resultsDescription) && (
        <Alert severity="info" sx={{ maxWidth: 900, mx: 'auto', mb: 3 }}>
          {discoverDesc || resultsDescription}
        </Alert>
      )}

      {/* results */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
          <CircularProgress />
        </Box>
      ) : events.length > 0 ? (
        <EventsGrid events={events.slice(0, 50)} />
      ) : (hasSearchInput || selectedVibe !== 'all') ? (
        <Box sx={{ textAlign: 'center', mt: 8 }}>
          <Typography sx={{ color: 'text.secondary', mb: 2 }}>
            no events found
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            try a different search term or vibe filter
          </Typography>
        </Box>
      ) : null}
    </PageWrapper>
  );
}

const EventsGrid = memo(({ events }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 3, mt: 6 }}>
    {events.slice(0, 50).map((event) => (
      <EventCard key={event.event_id} event={event} />
    ))}
  </Box>
));
