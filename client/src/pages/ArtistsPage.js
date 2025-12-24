import { useState, useEffect } from 'react';
import { Box, Typography, Chip, Stack, Alert, Tabs, Tab, CircularProgress, Button, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import GroupIcon from '@mui/icons-material/Group';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import PageWrapper from '../components/common/PageWrapper';
import PageHeader from '../components/common/PageHeader';
import GlassCard from '../components/common/GlassCard';
import ArtistSearchModal from '../components/ArtistSearchModal';
const config = require('../config.json');

export default function ArtistsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [vibeProfile, setVibeProfile] = useState([]);
  const [topSongs, setTopSongs] = useState([]);
  const [similarSongs, setSimilarSongs] = useState([]);
  const [similarBaseSongId, setSimilarBaseSongId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const initialArtistQuery = searchParams.get('artist') || '';

  useEffect(() => {
    if (!initialArtistQuery || selectedArtist) return;
    const autoSelect = async () => {
      try {
        const res = await fetch(`http://${config.server_host}:${config.server_port}/api/search/artists?q=${encodeURIComponent(initialArtistQuery)}`);
        const artists = await res.json();
        const match = artists.find((a) => a.artist_name?.toLowerCase() === initialArtistQuery.toLowerCase()) || artists[0];
        if (match) {
          await handleArtistSelect(match);
        }
      } catch (err) {
        console.error(err);
      }
    };
    autoSelect();
  }, [initialArtistQuery, selectedArtist]);

  const handleArtistSelect = async (artist) => {
    setSelectedArtist(artist);
    setLoading(true);
    setError('');
    setVibeProfile([]);
    setTopSongs([]);
    setSimilarSongs([]);
    setSimilarBaseSongId('');

    try {
      const [songsRes, profileRes] = await Promise.all([
        fetch(`http://${config.server_host}:${config.server_port}/api/artists/${artist.artist_id}/top-songs?k=15`),
        fetch(`http://${config.server_host}:${config.server_port}/api/artists/${artist.artist_id}/vibe-profile`),
      ]);

      const songs = await songsRes.json();
      const profile = await profileRes.json();
      setTopSongs(songs);
      setVibeProfile(profile);

      if (songs.length > 0) {
        setSimilarBaseSongId(songs[0].song_id);
        await fetchSimilarSongs(songs[0].song_id);
      } else {
        setError('No songs found for this artist.');
      }
    } catch (err) {
      console.error(err);
      setError('Unable to load artist details right now.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSimilarSongs = async (songId) => {
    if (!songId) return;
    try {
      const similarRes = await fetch(`http://${config.server_host}:${config.server_port}/api/songs/${songId}/similar`);
      const similar = await similarRes.json();
      setSimilarSongs(similar);
    } catch (err) {
      console.error(err);
      setError('Unable to load similar songs.');
    }
  };

  return (
    <PageWrapper>
      <PageHeader 
        icon={GroupIcon}
        title="Artist Explorer"
        subtitle="search for an artist to see their profile, top songs, and similar music"
        iconColor="secondary.main"
      />

      {/* search section */}
      <Box sx={{ maxWidth: 600, mx: 'auto', mb: 6 }}>
        <ArtistSearchModal onSelectArtist={handleArtistSelect} initialQuery={initialArtistQuery} autoSearch={!!initialArtistQuery} />
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* artist profile section */}
      {selectedArtist && (
        <Box>
          {/* artist header */}
          <GlassCard sx={{ p: 4, mb: 4, textAlign: 'center' }}>
            <Typography variant="h3" sx={{ mb: 1, color: 'primary.main' }}>
              {selectedArtist.artist_name}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', flexWrap: 'wrap', gap: 1 }}>
              {selectedArtist.event_genre && <Chip label={selectedArtist.event_genre} />}
            </Stack>
            <Button
              variant="outlined"
              sx={{ mt: 2 }}
              onClick={() => navigate(`/events?artist=${encodeURIComponent(selectedArtist.artist_name)}`)}
            >
              Search events for this artist
            </Button>
          </GlassCard>

          {loading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
              <CircularProgress />
            </Box>
          )}

          {/* tabs */}
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
            <Tabs 
              value={activeTab} 
              onChange={(e, v) => setActiveTab(v)}
              centered
              sx={{
                '& .MuiTab-root': { color: 'text.secondary' },
                '& .Mui-selected': { color: 'primary.main' },
              }}
            >
              <Tab label="Vibe Profile" />
              <Tab label="Top Songs" />
              <Tab label="Similar Songs" />
            </Tabs>
          </Box>

          {/* tab content */}
          {activeTab === 0 && (
            <Box>
              <Typography variant="h5" sx={{ mb: 3, textAlign: 'center' }}>
                musical profile
              </Typography>
              <Typography variant="body2" sx={{ mb: 3, textAlign: 'center', color: 'text.secondary' }}>
                top 3 genre-emotion combinations that define this artist
              </Typography>
              {vibeProfile.length > 0 ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
                  {vibeProfile.map((profile, idx) => (
                    <GlassCard key={idx} sx={{ p: 3, textAlign: 'center' }}>
                      <Stack spacing={1} alignItems="center" sx={{ mb: 2 }}>
                        <Chip label={profile.genre} sx={{ background: 'rgba(99, 102, 241, 0.2)', fontWeight: 600 }} />
                        <Chip label={profile.emotion} sx={{ background: 'rgba(236, 72, 153, 0.2)', fontWeight: 600 }} />
                      </Stack>
                      <Typography variant="h4" sx={{ color: 'secondary.main', mb: 1 }}>
                        {profile.song_count}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        songs in this vibe
                      </Typography>
                    </GlassCard>
                  ))}
                </Box>
              ) : (
                <Alert severity="info">No vibe profile data available</Alert>
              )}
            </Box>
          )}

          {activeTab === 1 && (
            <Box>
              <Typography variant="h5" sx={{ mb: 3, textAlign: 'center' }}>
                top songs
              </Typography>
              <Typography variant="body2" sx={{ mb: 3, textAlign: 'center', color: 'text.secondary' }}>
                most popular tracks by this artist
              </Typography>
              {topSongs.length > 0 ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2 }}>
                  {topSongs.map((song) => (
                    <GlassCard key={song.song_id} sx={{ p: 2 }}>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <MusicNoteIcon sx={{ color: 'primary.main', fontSize: 40 }} />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {song.title}
                          </Typography>
                          <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}>
                            <Chip label={song.genre} size="small" sx={{ background: 'rgba(99, 102, 241, 0.15)' }} />
                            <Chip label={`${song.popularity}% popular`} size="small" sx={{ background: 'rgba(236, 72, 153, 0.15)' }} />
                            {song.emotion && <Chip label={song.emotion} size="small" sx={{ background: 'rgba(139, 92, 246, 0.15)' }} />}
                          </Stack>
                        </Box>
                      </Stack>
                    </GlassCard>
                  ))}
                </Box>
              ) : (
                <Alert severity="info">No top songs data available</Alert>
              )}
            </Box>
          )}

          {activeTab === 2 && (
            <Box>
              <Typography variant="h5" sx={{ mb: 3, textAlign: 'center' }}>
                similar songs
              </Typography>
              <Typography variant="body2" sx={{ mb: 2, textAlign: 'center', color: 'text.secondary' }}>
                pick one of the artist's songs to find similar tracks
              </Typography>
              {topSongs.length > 0 && (
                <Box sx={{ maxWidth: 320, mx: 'auto', mb: 3 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="similar-song-select-label">Song</InputLabel>
                    <Select
                      labelId="similar-song-select-label"
                      value={similarBaseSongId}
                      label="Song"
                      onChange={(e) => {
                        const newId = e.target.value;
                        setSimilarBaseSongId(newId);
                        fetchSimilarSongs(newId);
                      }}
                    >
                      {topSongs.map((song) => (
                        <MenuItem key={song.song_id} value={song.song_id}>
                          {song.title}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
              )}
              {similarSongs.length > 0 ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2 }}>
                  {similarSongs.slice(0, 20).map((song) => (
                    <GlassCard key={song.song_id} sx={{ p: 2 }}>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <MusicNoteIcon sx={{ color: 'secondary.main' }} />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>
                            {song.title}
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                            {song.artist_name}
                          </Typography>
                          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                            <Chip label={song.genre} size="small" sx={{ background: 'rgba(99, 102, 241, 0.15)' }} />
                            <Chip label={`${song.popularity}% popular`} size="small" sx={{ background: 'rgba(236, 72, 153, 0.15)' }} />
                          </Stack>
                        </Box>
                      </Stack>
                    </GlassCard>
                  ))}
                </Box>
              ) : (
                <Alert severity="info">No similar songs data available</Alert>
              )}
            </Box>
          )}
        </Box>
      )}

      {!selectedArtist && null}
    </PageWrapper>
  );
}
