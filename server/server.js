const express = require('express');
const cors = require('cors');
const config = require('./config');
const routes = require('./routes');

const app = express();
app.use(cors({
  origin: '*',
}));
app.use(express.json()); // Parse JSON request bodies

// We use express to define our various API endpoints and
// provide their handlers that we implemented in routes.js
app.get('/api/search/songs', routes.searchSongs);
app.get('/api/search/artists', routes.searchArtists);

// API Routes
app.get('/api/search/events', routes.searchEvents);
app.get('/api/recommendations/events-by-genre', routes.eventsByGenre);
app.get('/api/events/:id/top-songs', routes.eventTopSongs);
app.get('/api/artists/:id/top-songs', routes.artistTopSongs);
// app.get('/api/artists/similar-pairs', routes.similarArtistPairs); // unused
app.get('/api/songs/:id/similar', routes.similarSongs);
app.get('/api/recommendations/events-by-vibe', routes.eventsByVibe);
app.get('/api/events/by-vibe', routes.eventsByVibeFilter);
app.get('/api/events/details/:id', routes.eventDetails);
app.get('/api/artists/:id/vibe-profile', routes.artistVibeProfile);
app.get('/api/events/hidden-gems', routes.hiddenGemEvents);
app.get('/api/recommendations/songs-by-event', routes.songsByEvent);

app.listen(config.server_port, () => {
  console.log(`Server running at http://${config.server_host}:${config.server_port}/`)
});

module.exports = app;
