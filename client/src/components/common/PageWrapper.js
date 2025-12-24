import { Box, Container } from '@mui/material';

export default function PageWrapper({ children, gradient = 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #312e81 100%)' }) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: gradient,
        pt: 12,
        pb: 8,
      }}
    >
      <Container maxWidth="lg">
        {children}
      </Container>
    </Box>
  );
}
