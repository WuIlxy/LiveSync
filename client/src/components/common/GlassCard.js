import { Box } from '@mui/material';

export default function GlassCard({ children, onClick, borderColor = 'rgba(99, 102, 241, 0.2)', hoverColor = 'rgba(99, 102, 241, 0.5)', sx = {} }) {
  return (
    <Box
      onClick={onClick}
      sx={{
        p: 4,
        background: 'rgba(30, 41, 59, 0.6)',
        backdropFilter: 'blur(10px)',
        border: `1px solid ${borderColor}`,
        borderRadius: 3,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.3s ease',
        '&:hover': onClick ? {
          transform: 'translateY(-8px)',
          border: `1px solid ${hoverColor}`,
          boxShadow: `0 12px 32px ${hoverColor.replace('0.5', '0.2')}`,
        } : {},
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
