import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, CircularProgress, Typography, Chip, Stack, Divider } from '@mui/material';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import PageWrapper from '../components/common/PageWrapper';
import GlassCard from '../components/common/GlassCard';
const config = require('../config.json');

export default function EventDetailsPage() {
  const { id } = useParams();
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`http://${config.server_host}:${config.server_port}/api/events/${id}/top-songs?k=10`)
      .then(res => res.json())
      .then(data => {
        setSongs(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <PageWrapper>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
          <CircularProgress />
        </Box>
      </PageWrapper>
    );
  }

  const groupedByArtist = songs.reduce((acc, song) => {
    if (!acc[song.artist_name]) acc[song.artist_name] = [];
    acc[song.artist_name].push(song);
    return acc;
  }, {});

  return (
    <PageWrapper>
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Typography variant="h2" sx={{ mb: 2, color: 'primary.main' }}>
          Top Songs
        </Typography>
        <Typography variant="body1" sx={{ color: 'text.secondary' }}>
          popular tracks from artists at this event
        </Typography>
      </Box>

      {Object.entries(groupedByArtist).map(([artist, artistSongs]) => (
        <Box key={artist} sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ mb: 2, color: 'text.primary' }}>
            {artist}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2 }}>
            {artistSongs.map((song) => (
              <GlassCard key={song.song_id} sx={{ p: 2 }}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <MusicNoteIcon sx={{ color: 'primary.main' }} />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {song.title}
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}>
                      <Chip label={song.genre} size="small" sx={{ background: 'rgba(99, 102, 241, 0.15)' }} />
                      <Chip label={`${song.popularity}% popular`} size="small" sx={{ background: 'rgba(236, 72, 153, 0.15)' }} />
                    </Stack>
                  </Box>
                </Stack>
              </GlassCard>
            ))}
          </Box>
        </Box>
      ))}
    </PageWrapper>
  );
}
