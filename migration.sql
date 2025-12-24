-- ============================================================================
-- Query Optimization Migration
-- ============================================================================
-- This migration creates materialized views and indexes to optimize
-- query performance.
-- ============================================================================

-- ============================================================================
-- QUERY 1 OPTIMIZATION: Event Search with Filters
-- ============================================================================
-- Materialized view for events table (allows indexing on computed columns)
-- Index supports filtering by city, country, and time with case-insensitive matching

CREATE MATERIALIZED VIEW IF NOT EXISTS events_user_mv AS
SELECT *
FROM events;

CREATE INDEX IF NOT EXISTS idx_events_user_mv_city_country_time_lower
    ON events_user_mv (LOWER(city), LOWER(country), "time");

-- Optimized Query 1: Search events by artist, song, genre, venue with location filters
EXPLAIN (ANALYZE, BUFFERS)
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
FROM events_user_mv e
         LEFT JOIN artists a ON LOWER(a.artist_name) = LOWER(e.artist_name)
         LEFT JOIN songs s ON a.artist_id = s.artist_id
WHERE e.time > CURRENT_DATE
  AND (LOWER(e.artist_name) LIKE '%taylor' OR LOWER(s.title) LIKE '%taylor'
    OR LOWER(e.genre) LIKE '%pop' OR LOWER(e.venue_name) LIKE '%garden')
  AND LOWER(e.city) = 'new york'
  AND LOWER(e.country) = 'us'
GROUP BY e.event_id, e.artist_name, e.venue_name, e.time, e.city, e.state, e.country, e.genre
ORDER BY e.time ASC;


-- ============================================================================
-- QUERY 2 OPTIMIZATION: Event Vibe Matching
-- ============================================================================
-- Materialized view pre-computes average tempo, energy, and danceability per event
-- Index on event_id enables fast lookups

CREATE MATERIALIZED VIEW IF NOT EXISTS event_vibes_mv AS
SELECT
    e.event_id,
    AVG(s.tempo)        AS avg_tempo,
    AVG(s.energy)       AS avg_energy,
    AVG(s.danceability) AS avg_danceability
FROM events e
JOIN artists a
    ON LOWER(a.artist_name) = LOWER(e.artist_name)
JOIN songs s
    ON a.artist_id = s.artist_id
WHERE e."time" > CURRENT_DATE
GROUP BY e.event_id;

CREATE INDEX IF NOT EXISTS idx_event_vibes_mv_event_id
ON event_vibes_mv (event_id);

-- Optimized Query 2: Find events with similar vibes to a given song
EXPLAIN (ANALYZE, BUFFERS)
WITH SongVibe AS (
    SELECT tempo, energy, danceability
    FROM songs
    WHERE song_id = '1388552384'
)
SELECT
    e.event_id,
    e.artist_name,
    e.venue_name,
    e."time" AS event_time,
    e.city,
    e.state,
    e.country,
    SQRT(
            POWER(ev.avg_tempo        - sv.tempo,        2) +
            POWER(ev.avg_energy       - sv.energy,       2) +
            POWER(ev.avg_danceability - sv.danceability, 2)
    ) AS distance_score
FROM SongVibe sv
         CROSS JOIN event_vibes_mv ev
         JOIN events e ON e.event_id = ev.event_id
WHERE LOWER(e.city) = 'los angeles'
ORDER BY distance_score
LIMIT 50;


-- ============================================================================
-- QUERY 3 OPTIMIZATION: Similar Song Recommendations
-- ============================================================================
-- Materialized view for similar songs table (allows indexing for faster lookups)
-- Index on song_id1 supports efficient joins in recommendation queries

CREATE MATERIALIZED VIEW IF NOT EXISTS similarsongs_mv AS
SELECT *
FROM similarsongs;

CREATE INDEX IF NOT EXISTS idx_similarsongs_mv_song1
    ON similarsongs_mv (song_id1);

-- Optimized Query 3: Get song recommendations based on event songs
EXPLAIN (ANALYZE, BUFFERS)
WITH EventSongs AS (
    SELECT DISTINCT s.song_id
    FROM events e
             JOIN artists a ON LOWER(a.artist_name) = LOWER(e.artist_name)
             JOIN songs s   ON a.artist_id = s.artist_id
    WHERE e.event_id = '7354'
),
     SimilarSongs AS (
         SELECT
             ss.song_id2 AS rec_song_id,
             COUNT(*)    AS num_base_songs_matched,
             SUM(ss.score) AS total_similarity_score
         FROM EventSongs es
                  JOIN similarsongs_mv ss ON es.song_id = ss.song_id1
         WHERE ss.song_id2 NOT IN (SELECT song_id FROM EventSongs)
         GROUP BY ss.song_id2
     )
SELECT
    s.song_id,
    s.title    AS song_title,
    a.artist_id  AS rec_artist_id,
    a.artist_name AS rec_artist_name,
    s.genre    AS rec_genre,
    s.popularity AS rec_popularity,
    ss.total_similarity_score,
    ss.num_base_songs_matched
FROM SimilarSongs ss
         JOIN songs s   ON ss.rec_song_id = s.song_id
         JOIN artists a ON s.artist_id = a.artist_id
ORDER BY ss.total_similarity_score DESC, ss.num_base_songs_matched DESC
LIMIT 20;


-- ============================================================================
-- QUERY 4 OPTIMIZATION: Top Songs by Event Artists
-- ============================================================================
-- Materialized view mapping events to their artists (for faster lookups)

CREATE MATERIALIZED VIEW IF NOT EXISTS event_artists_mv AS
SELECT DISTINCT 
    e.event_id,
    a.artist_id, 
    e.artist_name
FROM events e
         JOIN artists a
              ON LOWER(a.artist_name) = LOWER(e.artist_name);

CREATE INDEX IF NOT EXISTS idx_event_artists_mv_event_id
    ON event_artists_mv (event_id);

CREATE INDEX IF NOT EXISTS idx_event_artists_mv_artist_id
    ON event_artists_mv (artist_id);

-- Optimized Query 4: Get top 10 songs per artist for a specific event
EXPLAIN (ANALYZE, BUFFERS)
WITH ArtistSongs AS (
    SELECT
        ea.artist_id,
        ea.artist_name,
        s.song_id,
        s.title,
        s.genre,
        s.emotion,
        s.tempo,
        s.popularity,
        s.danceability,
        s.energy,
        ROW_NUMBER() OVER (
            PARTITION BY ea.artist_id
            ORDER BY s.popularity DESC
            ) AS rn
    FROM event_artists_mv ea
             JOIN songs s
                  ON s.artist_id = ea.artist_id
    WHERE ea.event_id = '7354'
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
WHERE rn <= 10
ORDER BY artist_name, popularity DESC;