import { Chip, Stack, Typography, Box } from '@mui/material';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import EventIcon from '@mui/icons-material/Event';
import ExploreIcon from '@mui/icons-material/Explore';
import GroupIcon from '@mui/icons-material/Group';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../components/common/PageWrapper';
import PageHeader from '../components/common/PageHeader';
import GlassCard from '../components/common/GlassCard';

const featureCards = [
  { icon: EventIcon, title: 'browse events', desc: 'search concerts or filter by vibe and location', path: '/events', color: 'rgba(99, 102, 241, 0.2)' },
  { icon: ExploreIcon, title: 'discover', desc: 'get personalized event and song recommendations', path: '/discover', color: 'rgba(139, 92, 246, 0.2)' },
  { icon: GroupIcon, title: 'explore artists', desc: 'find similar artists and explore music profiles', path: '/artists', color: 'rgba(236, 72, 153, 0.2)' },
];

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <PageWrapper>
      <PageHeader 
        icon={MusicNoteIcon}
        title="Discover Live Music"
        subtitle="find concerts that match your vibe"
      />

      {/* feature cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3, mt: 8 }}>
        {featureCards.map(({ icon: Icon, title, desc, path, color }) => (
          <GlassCard key={title} onClick={() => navigate(path)} borderColor={color} hoverColor={color.replace('0.2', '0.5')}>
            <Icon sx={{ fontSize: 48, color: color.replace('0.2', '1'), mb: 2 }} />
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>{title}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>{desc}</Typography>
          </GlassCard>
        ))}
      </Box>
    </PageWrapper>
  );
}
