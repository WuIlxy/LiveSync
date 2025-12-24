import { Typography, Box, Fade } from '@mui/material';

export default function PageHeader({ icon: Icon, title, subtitle, iconColor = 'primary.main' }) {
  return (
    <Fade in timeout={800}>
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        {Icon && (
          <Box
            sx={{
              display: 'inline-block',
              mb: 3,
              p: 2,
              background: 'rgba(99, 102, 241, 0.1)',
              borderRadius: '50%',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              animation: 'pulse 2s ease-in-out infinite',
              '@keyframes pulse': {
                '0%, 100%': { transform: 'scale(1)' },
                '50%': { transform: 'scale(1.05)' },
              },
            }}
          >
            <Icon sx={{ fontSize: 60, color: iconColor }} />
          </Box>
        )}
        <Typography
          variant="h1"
          sx={{
            mb: 2,
            background: 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="h5" sx={{ color: 'text.secondary', fontWeight: 400 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
    </Fade>
  );
}
