const { Pool, types } = require('pg');
const config = require('./config.json')

// Override the default parsing for BIGINT (PostgreSQL type ID 20)
types.setTypeParser(20, val => parseInt(val, 10)); //DO NOT DELETE THIS

// Create PostgreSQL connection using database credentials provided in config.json
// Do not edit. If the connection fails, make sure to check that config.json is filled out correctly
const connection = new Pool({
  host: config.rds_host,
  user: config.rds_user,
  password: config.rds_password,
  port: config.rds_port,
  database: config.rds_db,
  ssl: {
    rejectUnauthorized: false,
  },
});
connection.connect((err) => err && console.log(err));

/******************
 * Search Helpers *
 ******************/

// Route: GET /api/search/songs
// Find songs by title or artist name
const searchSongs = async function(req, res) {
  const query = req.query.q;

  if (!query) {
    return res.status(400).json({ error: 'Query parameter q is required' });
  }

  connection.query(`
    SELECT 
      s.song_id,
      s.title,
      s.genre,
      s.popularity,
      a.artist_id,
      a.artist_name
    FROM songs s
    JOIN artists a ON s.artist_id = a.artist_id
    WHERE LOWER(s.title) LIKE LOWER($1)
       OR LOWER(a.artist_name) LIKE LOWER($1)
    ORDER BY s.popularity DESC
    LIMIT 25
  `, [`%${query}%`], (err, data) => {
    if (err) {
      console.log(err);
      res.status(500).json({ error: 'Failed to search songs' });
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/search/artists
// Find artists by name (with basic location/event context from events table)
const searchArtists = async function(req, res) {
  const query = req.query.q;

  if (!query) {
    return res.status(400).json({ error: 'Query parameter q is required' });
  }

  connection.query(`
    SELECT 
      a.artist_id,
      a.artist_name,
      MIN(e.city) as city,
      MIN(e.state) as state,
      MIN(e.country) as country,
      MIN(e.genre) as event_genre,
      COUNT(DISTINCT e.event_id) as upcoming_events
    FROM artists a
    LEFT JOIN events e ON LOWER(a.artist_name) = LOWER(e.artist_name) AND e.time > CURRENT_DATE
    WHERE LOWER(a.artist_name) LIKE LOWER($1)
    GROUP BY a.artist_id, a.artist_name
    ORDER BY a.artist_name ASC
    LIMIT 25
  `, [`%${query}%`], (err, data) => {
    if (err) {
      console.log(err);
      res.status(500).json({ error: 'Failed to search artists' });
    } else {
      res.json(data.rows);
    }
  });
}

/********************************
 * API Routes *
 ********************************/

// Route: GET /api/search/events
// Event Search - Finds upcoming events by matching artist name, song title, or genre
const searchEvents = async function(req, res) {
  const searchTerm = req.query.q;
  const artist = req.query.artist;
  const song = req.query.song;
  const genre = req.query.genre;
  const venue = req.query.venue;
  const location = req.query.location;
  const date = req.query.date;
  const city = req.query.city;
  const country = req.query.country;
  
  if (!searchTerm && !artist && !song && !genre && !venue && !location && !date) {
    return res.status(400).json({ error: 'At least one search parameter is required' });
  }

  let query = `
    SELECT DISTINCT
      e.event_id,
      e.artist_name,
      e.venue_name,
      e.time as event_time,
      e.city,
      e.state,
      e.country,
      e.genre as event_genre,
      COUNT(DISTINCT s.song_id) as num_songs,
      AVG(s.popularity) as avg_song_popularity
    FROM events e
    LEFT JOIN artists a ON LOWER(a.artist_name) = LOWER(e.artist_name)
    LEFT JOIN songs s ON a.artist_id = s.artist_id
    WHERE e.time > CURRENT_DATE
  `;

  const params = [];
  let paramIndex = 1;
  const filters = [];

  if (searchTerm) {
    filters.push(`(LOWER(e.artist_name) LIKE LOWER($${paramIndex}) OR LOWER(s.title) LIKE LOWER($${paramIndex}) OR LOWER(e.genre) LIKE LOWER($${paramIndex}) OR LOWER(e.venue_name) LIKE LOWER($${paramIndex}))`);
    params.push(`%${searchTerm}%`);
    paramIndex++;
  }
  if (artist) {
    filters.push(`LOWER(e.artist_name) LIKE LOWER($${paramIndex})`);
    params.push(`%${artist}%`);
    paramIndex++;
  }
  if (song) {
    filters.push(`LOWER(s.title) LIKE LOWER($${paramIndex})`);
    params.push(`%${song}%`);
    paramIndex++;
  }
  if (genre) {
    filters.push(`LOWER(e.genre) LIKE LOWER($${paramIndex})`);
    params.push(`%${genre}%`);
    paramIndex++;
  }
  if (venue) {
    filters.push(`LOWER(e.venue_name) LIKE LOWER($${paramIndex})`);
    params.push(`%${venue}%`);
    paramIndex++;
  }
  if (location) {
    filters.push(`(LOWER(e.city) LIKE LOWER($${paramIndex}) OR LOWER(e.country) LIKE LOWER($${paramIndex}))`);
    params.push(`%${location}%`);
    paramIndex++;
  }

  if (filters.length > 0) {
    query += ` AND ${filters.join(' AND ')}`;
  }

  if (city) {
    query += ` AND LOWER(e.city) = LOWER($${paramIndex})`;
    params.push(city);
    paramIndex++;
  }

  if (country) {
    query += ` AND LOWER(e.country) = LOWER($${paramIndex})`;
    params.push(country);
    paramIndex++;
  }

  if (date) {
    query += ` AND DATE(e.time) = DATE($${paramIndex})`;
    params.push(date);
    paramIndex++;
  }

  query += `
    GROUP BY e.event_id, e.artist_name, e.venue_name, e.time, e.city, e.state, e.country, e.genre
    ORDER BY e.time ASC
  `;

  connection.query(query, params, (err, data) => {
    if (err) {
      console.error('Error in searchEvents:', err.message);
      console.error('Full error:', err);
      return res.status(500).json({ error: err.message, details: err });
    } else {
      console.log(`searchEvents query returned ${data.rows.length} results`);
      res.json(data.rows);
    }
  });
}

// Route: GET /api/recommendations/events-by-genre
// Event Recommendations by Song Genre
const eventsByGenre = async function(req, res) {
  const songId = req.query.song_id;
  const city = req.query.city;
  const state = req.query.state;

  if (!songId) {
    return res.status(400).json({ error: 'song_id is required' });
  }

  let query = `
    SELECT DISTINCT
      e.event_id,
      e.artist_name,
      e.venue_name,
      e.time,
      e.city,
      e.state,
      e.genre
    FROM songs s
    JOIN events e ON LOWER(TRIM(s.genre)) = LOWER(TRIM(e.genre))
    WHERE s.song_id = $1
      AND e.time > CURRENT_DATE
  `;
  
  const params = [songId];
  let paramIndex = 2;

  if (city) {
    query += ` AND LOWER(e.city) = LOWER($${paramIndex})`;
    params.push(city);
    paramIndex++;
  }

  if (state) {
    query += ` AND LOWER(e.state) = LOWER($${paramIndex})`;
    params.push(state);
    paramIndex++;
  }

  query += ` ORDER BY e.time ASC`;

  connection.query(query, params, (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/events/:id/top-songs
// Artist Top Songs at Event
const eventTopSongs = async function(req, res) {
  const eventId = req.params.id;
  const k = req.query.k || 5;

  connection.query(`
    WITH ArtistSongs AS (
      SELECT 
        a.artist_id,
        e.artist_name,
        s.song_id,
        s.title,
        s.genre,
        s.emotion,
        s.tempo,
        s.popularity,
        s.danceability,
        s.energy,
        ROW_NUMBER() OVER (PARTITION BY a.artist_id ORDER BY s.popularity DESC) as rn
      FROM events e
      JOIN artists a ON LOWER(a.artist_name) = LOWER(e.artist_name)
      JOIN songs s ON a.artist_id = s.artist_id
      WHERE e.event_id = $1
    )
    SELECT 
      artist_name,
      song_id,
      title,
      genre,
      emotion,
      tempo,
      popularity,
      danceability,
      energy
    FROM ArtistSongs
    WHERE rn <= $2
    ORDER BY artist_name, popularity DESC
  `, [eventId, k], (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/artists/:id/top-songs
// Top songs for a specific artist
const artistTopSongs = async function(req, res) {
  const artistId = req.params.id;
  const k = req.query.k || 10;

  connection.query(`
    SELECT 
      s.song_id,
      s.title,
      s.genre,
      s.emotion,
      s.popularity,
      s.danceability,
      s.energy,
      a.artist_id,
      a.artist_name
    FROM songs s
    JOIN artists a ON s.artist_id = a.artist_id
    WHERE s.artist_id = $1
    ORDER BY s.popularity DESC
    LIMIT $2
  `, [artistId, k], (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/songs/:id/similar
// Similar Songs
const similarSongs = async function(req, res) {
  const songId = req.params.id;

  connection.query(`
    SELECT 
      s2.song_id,
      s2.title,
      a.artist_name,
      s2.genre,
      s2.tempo,
      s2.loudness,
      s2.popularity,
      s2.danceability,
      s2.energy,
      ss.score as similarity_score
    FROM songs s1
    JOIN similarsongs ss ON s1.song_id = ss.song_id1
    JOIN songs s2 ON ss.song_id2 = s2.song_id
    JOIN artists a ON s2.artist_id = a.artist_id
    WHERE s1.song_id = $1
    ORDER BY ss.score DESC
  `, [songId], (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/recommendations/events-by-vibe
// Event Recommendations by Song Vibe
const eventsByVibe = async function(req, res) {
  const songId = req.query.song_id;
  const city = req.query.city;
  const state = req.query.state;

  if (!songId) {
    return res.status(400).json({ error: 'song_id is required' });
  }

  let query = `
    WITH SongVibe AS (
      SELECT tempo, energy, danceability, title
      FROM songs
      WHERE song_id = $1
    ),
    EventVibes AS (
      SELECT 
        e.event_id,
        AVG(s.tempo) as avg_tempo,
        AVG(s.energy) as avg_energy,
        AVG(s.danceability) as avg_danceability
      FROM events e
      JOIN artists a ON LOWER(a.artist_name) = LOWER(e.artist_name)
      JOIN songs s ON a.artist_id = s.artist_id
      WHERE e.time > CURRENT_DATE
      GROUP BY e.event_id
    )
    SELECT 
      e.event_id,
      e.artist_name,
      e.venue_name,
      e.time as event_time,
      e.city,
      e.state,
      e.country,
      e.genre as event_genre,
      NULL as min_price,
      NULL as max_price,
      ev.avg_tempo,
      ev.avg_energy,
      ev.avg_danceability,
      sv.title as reference_song_title,
      SQRT(
        POWER(ev.avg_tempo - sv.tempo, 2) + 
        POWER(ev.avg_energy - sv.energy, 2) + 
        POWER(ev.avg_danceability - sv.danceability, 2)
      ) as distance_score
    FROM SongVibe sv
    CROSS JOIN EventVibes ev
    JOIN events e ON ev.event_id = e.event_id
    WHERE 1=1
  `;

  const params = [songId];
  let paramIndex = 2;

  if (city) {
    query += ` AND LOWER(e.city) = LOWER($${paramIndex})`;
    params.push(city);
    paramIndex++;
  }

  if (state) {
    query += ` AND LOWER(e.state) = LOWER($${paramIndex})`;
    params.push(state);
    paramIndex++;
  }

  query += ` ORDER BY distance_score ASC`;

  connection.query(query, params, (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/events/by-vibe
// Events by Vibe Filter
const eventsByVibeFilter = async function(req, res) {
  const vibe = req.query.vibe;
  const city = req.query.city;
  const country = req.query.country;
  const minEnergy = req.query.min_energy;
  const minDance = req.query.min_dance;
  const minEnergyVal = minEnergy !== undefined ? Number(minEnergy) : null;
  const minDanceVal = minDance !== undefined ? Number(minDance) : null;
  const singleEventId = req.query.event_id;

  if (!vibe || (vibe !== 'hype' && vibe !== 'chill')) {
    return res.status(400).json({ error: 'vibe must be either "hype" or "chill"' });
  }

  let query = `
    SELECT 
      e.event_id,
      e.artist_name,
      e.venue_name,
      e.city,
      e.state,
      e.country,
      e.genre,
      e.time,
      e.num_attending,
      AVG(s.energy) as avg_energy,
      AVG(s.danceability) as avg_danceability
    FROM events e
    LEFT JOIN artists a ON LOWER(a.artist_name) = LOWER(e.artist_name)
    LEFT JOIN songs s ON a.artist_id = s.artist_id
    WHERE e.time > CURRENT_DATE
  `;

  const params = [];
  let paramIndex = 1;

  if (singleEventId) {
    query += ` AND e.event_id = $${paramIndex}`;
    params.push(singleEventId);
    paramIndex++;
  }

  if (city) {
    query += ` AND LOWER(e.city) = LOWER($${paramIndex})`;
    params.push(city);
    paramIndex++;
  }

  if (country) {
    query += ` AND LOWER(e.country) = LOWER($${paramIndex})`;
    params.push(country);
    paramIndex++;
  }

  query += `
    GROUP BY e.event_id, e.artist_name, e.venue_name, e.city, e.state, e.country, e.genre, e.time, e.num_attending
    HAVING 1=1
  `;

  const havingClauses = [];
  if (minEnergyVal !== null && !Number.isNaN(minEnergyVal)) {
    if (vibe === 'chill') {
      havingClauses.push(`AVG(s.energy) <= $${paramIndex}`);
    } else {
      havingClauses.push(`AVG(s.energy) >= $${paramIndex}`);
    }
    params.push(minEnergyVal);
    paramIndex++;
  }
  if (minDanceVal !== null && !Number.isNaN(minDanceVal)) {
    if (vibe === 'chill') {
      havingClauses.push(`AVG(s.danceability) <= $${paramIndex}`);
    } else {
      havingClauses.push(`AVG(s.danceability) >= $${paramIndex}`);
    }
    params.push(minDanceVal);
    paramIndex++;
  }

  if (havingClauses.length > 0) {
    query += ` AND ${havingClauses.join(' AND ')}`;
  }

  query += `
    ORDER BY 
  `;

  if (vibe === 'hype') {
    query += `((AVG(s.energy) + AVG(s.danceability)) / 2.0) DESC`;
  } else {
    query += `((AVG(s.energy) + AVG(s.danceability)) / 2.0) ASC`;
  }

  connection.query(query, params, (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/artists/:id/vibe-profile
// Artist Vibe Profile
const artistVibeProfile = async function(req, res) {
  const artistId = req.params.id;

  connection.query(`
    WITH GenreEmotionCounts AS (
      SELECT 
        a.artist_id,
        a.artist_name,
        s.genre,
        s.emotion,
        COUNT(*) as song_count,
        SUM(COUNT(*)) OVER (PARTITION BY a.artist_id) as total_songs
      FROM artists a
      JOIN songs s ON a.artist_id = s.artist_id
      WHERE a.artist_id = $1
      GROUP BY a.artist_id, a.artist_name, s.genre, s.emotion
    ),
    RankedCombos AS (
      SELECT 
        artist_name,
        genre,
        emotion,
        song_count,
        total_songs as total_songs_in_top3,
        ROW_NUMBER() OVER (ORDER BY song_count DESC) as rn
      FROM GenreEmotionCounts
    )
    SELECT 
      artist_name,
      genre,
      emotion,
      song_count,
      total_songs_in_top3
    FROM RankedCombos
    WHERE rn <= 3
    ORDER BY song_count DESC
  `, [artistId], (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/events/hidden-gems
// Hidden Gem Events
const hiddenGemEvents = async function(req, res) {
  const city = req.query.city;
  const country = req.query.country;
  const minEnergy = req.query.min_energy;
  const minDance = req.query.min_dance;
  const minEnergyVal = minEnergy !== undefined ? Number(minEnergy) : null;
  const minDanceVal = minDance !== undefined ? Number(minDance) : null;

  let query = `
    SELECT 
      e.event_id,
      e.artist_name,
      e.venue_name,
      e.city,
      e.state,
      e.country,
      e.genre,
      e.time,
      e.num_attending,
      AVG(s.popularity) as avg_popularity,
      AVG(s.energy) as avg_energy,
      AVG(s.danceability) as avg_danceability
    FROM events e
    LEFT JOIN artists a ON LOWER(a.artist_name) = LOWER(e.artist_name)
    LEFT JOIN songs s ON a.artist_id = s.artist_id
    WHERE e.time > CURRENT_DATE
  `;

  const params = [];
  let paramIndex = 1;

  if (city) {
    query += ` AND LOWER(e.city) = LOWER($${paramIndex})`;
    params.push(city);
    paramIndex++;
  }

  if (country) {
    query += ` AND LOWER(e.country) = LOWER($${paramIndex})`;
    params.push(country);
    paramIndex++;
  }

  query += `
    GROUP BY e.event_id, e.artist_name, e.venue_name, e.city, e.state, e.country, e.genre, e.time, e.num_attending
    HAVING AVG(s.popularity) < 50
  `;

  if (minEnergyVal !== null && !Number.isNaN(minEnergyVal)) {
    query += ` AND AVG(s.energy) >= $${paramIndex}`;
    params.push(minEnergyVal);
    paramIndex++;
  } else {
    query += ` AND AVG(s.energy) >= 50`;
  }

  if (minDanceVal !== null && !Number.isNaN(minDanceVal)) {
    query += ` AND AVG(s.danceability) >= $${paramIndex}`;
    params.push(minDanceVal);
    paramIndex++;
  }

  query += ` ORDER BY AVG(s.energy) DESC, e.time ASC`;

  connection.query(query, params, (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/recommendations/songs-by-event
// Post-Event Song Recommendations
const songsByEvent = async function(req, res) {
  const eventId = req.query.event_id;

  if (!eventId) {
    return res.status(400).json({ error: 'event_id is required' });
  }

  connection.query(`
    WITH EventSongs AS (
      SELECT DISTINCT s.song_id
      FROM events e
      JOIN artists a ON LOWER(a.artist_name) = LOWER(e.artist_name)
      JOIN songs s ON a.artist_id = s.artist_id
      WHERE e.event_id = $1
    ),
    SimilarSongs AS (
      SELECT 
        ss.song_id2 as rec_song_id,
        COUNT(*) as num_base_songs_matched,
        SUM(ss.score) as total_similarity_score
      FROM EventSongs es
      JOIN similarsongs ss ON es.song_id = ss.song_id1
      WHERE ss.song_id2 NOT IN (SELECT song_id FROM EventSongs)
      GROUP BY ss.song_id2
    )
    SELECT 
      s.song_id,
      s.title as song_title,
      a.artist_id as rec_artist_id,
      a.artist_name as rec_artist_name,
      s.genre as rec_genre,
      s.popularity as rec_popularity,
      ss.total_similarity_score,
      ss.num_base_songs_matched
    FROM SimilarSongs ss
    JOIN songs s ON ss.rec_song_id = s.song_id
    JOIN artists a ON s.artist_id = a.artist_id
    ORDER BY ss.total_similarity_score DESC, ss.num_base_songs_matched DESC
  `, [eventId], (err, data) => {
    if (err) {
      console.log(err);
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route: GET /api/events/details/:id
// Simple event lookup by id
const eventDetails = async function(req, res) {
  const eventId = req.params.id;
  connection.query(`
    SELECT 
      event_id,
      artist_name,
      venue_name,
      city,
      state,
      country,
      genre,
      time
    FROM events
    WHERE event_id = $1
  `, [eventId], (err, data) => {
    if (err) {
      console.log(err);
      res.status(500).json([]);
    } else {
      res.json(data.rows);
    }
  });
}

module.exports = {
  searchEvents,
  eventsByGenre,
  eventTopSongs,
  artistTopSongs,
  // similarArtistPairs, // currently unused
  similarSongs,
  eventsByVibe,
  eventsByVibeFilter,
  artistVibeProfile,
  hiddenGemEvents,
  songsByEvent,
  searchSongs,
  searchArtists,
  eventDetails,
}
