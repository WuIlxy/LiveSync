import { Typography, Box, Chip, Stack } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { useNavigate } from 'react-router-dom';
import GlassCard from './common/GlassCard';

export default function EventCard({ event }) {
  const navigate = useNavigate();

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  return (
    <GlassCard
      onClick={() => navigate(`/discover?event_id=${encodeURIComponent(event.event_id)}`)}
      sx={{ p: 3 }}
    >
      <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
        {event.artist_name}
      </Typography>
      
      <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Chip 
          icon={<LocationOnIcon sx={{ fontSize: 16 }} />}
          label={`${event.city}, ${event.state}`}
          size="small"
          sx={{ background: 'rgba(99, 102, 241, 0.15)' }}
        />
        <Chip 
          icon={<CalendarTodayIcon sx={{ fontSize: 16 }} />}
          label={formatDate(event.time || event.event_time)}
          size="small"
          sx={{ background: 'rgba(236, 72, 153, 0.15)' }}
        />
      </Stack>

      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
        {event.venue_name}
      </Typography>

      {event.genre && (
        <Chip 
          label={event.genre}
          size="small"
          sx={{ background: 'rgba(139, 92, 246, 0.15)', mt: 1 }}
        />
      )}
    </GlassCard>
  );
}
