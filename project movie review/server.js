const express = require('express');
const path = require('path');
const { db, getMultiSourceSyncCandidates } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function getMovieWithStats(movieId) {
  return db.prepare(`
    SELECT
      m.*,
      COALESCE(ROUND(AVG(r.rating), 2), 0) AS average_rating,
      COUNT(r.id) AS review_count
    FROM movies m
    LEFT JOIN reviews r ON r.movie_id = m.id
    WHERE m.id = ?
    GROUP BY m.id
  `).get(movieId);
}

// Fetch from IMDb public suggestion endpoint for any movie ever made
async function searchImdbSuggestions(query) {
  const clean = query.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '');
  if (!clean) return [];
  const firstChar = clean[0] || 'a';
  const url = `https://v3.sg.media-imdb.com/suggestion/${firstChar}/${encodeURIComponent(clean)}.json`;

  const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
  if (!res.ok) return [];
  const data = await res.json();
  const items = Array.isArray(data.d) ? data.d : [];

  return items
    .filter((item) => item.qid === 'movie' || item.q === 'feature' || item.qid === 'tvSeries' || !item.qid)
    .filter((item) => item.l && item.y)
    .slice(0, 12)
    .map((item) => ({
      title: item.l,
      release_year: Number(item.y) || null,
      director: item.s || '',
      genre: 'Drama',
      description: item.s ? `Starring / featuring: ${item.s}` : '',
      poster_url: item.i && item.i.imageUrl ? item.i.imageUrl : '',
      imdb_id: item.id || ''
    }));
}

// Fetch from iTunes Movie Search API for genres & full descriptions
async function searchItunesMovies(query) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query.trim())}&media=movie&limit=10`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
  if (!res.ok) return [];
  const data = await res.json();
  const items = Array.isArray(data.results) ? data.results : [];

  return items.map((item) => ({
    title: item.trackName || '',
    release_year: item.releaseDate ? Number(item.releaseDate.slice(0, 4)) : null,
    director: item.artistName || '',
    genre: item.primaryGenreName || 'Drama',
    description: item.longDescription || item.shortDescription || '',
    poster_url: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb', '600x900bb') : '',
    imdb_id: ''
  })).filter((m) => m.title);
}

// Lazily hydrate missing poster_url on existing seeded movies
async function hydrateMissingPosters() {
  const missing = db.prepare("SELECT id, title, release_year FROM movies WHERE poster_url IS NULL OR poster_url = ''").all();
  if (!missing.length) return;

  const updatePoster = db.prepare('UPDATE movies SET poster_url = ? WHERE id = ?');
  for (const movie of missing) {
    try {
      const results = await searchImdbSuggestions(movie.title);
      const match = results.find((r) => r.poster_url && (!movie.release_year || r.release_year === movie.release_year)) || results.find((r) => r.poster_url);
      if (match && match.poster_url) {
        updatePoster.run(match.poster_url, movie.id);
      }
    } catch {
      // Offline or rate-limited; fallback poster endpoint handles rendering cleanly
    }
  }
}

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Movie Review Collector API' });
});

// GET /api/profile - Personal profile stats, bio & recent user reviews
app.get('/api/profile', (req, res) => {
  const profileRow = db.prepare('SELECT * FROM profile WHERE id = 1').get() || {
    name: 'Priyanshu Rawat',
    tagline: 'CSE-DS • Cinema Log',
    bio: 'Tracking favorite films, comparing critics vs. public scores, and logging personal ratings.',
    favorite_era: '',
    favorite_genre: ''
  };

  const reviewedStats = db.prepare(`
    SELECT
      COUNT(DISTINCT movie_id) AS movies_reviewed,
      COALESCE(ROUND(AVG(rating), 2), 0) AS average_rating
    FROM reviews
  `).get();

  const eraRows = db.prepare(`
    SELECT
      (CAST(m.release_year / 10 AS INTEGER) * 10) AS decade,
      COUNT(r.id) AS rev_count,
      AVG(r.rating) AS avg_rating
    FROM movies m
    JOIN reviews r ON r.movie_id = m.id
    WHERE m.release_year IS NOT NULL
    GROUP BY decade
    ORDER BY rev_count DESC, avg_rating DESC, decade DESC
    LIMIT 1
  `).get();

  const genreRows = db.prepare(`
    SELECT
      m.genre,
      COUNT(r.id) AS rev_count,
      AVG(r.rating) AS avg_rating
    FROM movies m
    JOIN reviews r ON r.movie_id = m.id
    GROUP BY m.genre
    ORDER BY rev_count DESC, avg_rating DESC
    LIMIT 1
  `).get();

  const recentReviews = db.prepare(`
    SELECT r.*, m.title AS movie_title, m.release_year, m.genre
    FROM reviews r
    JOIN movies m ON m.id = r.movie_id
    WHERE LOWER(r.source) = 'user'
    ORDER BY r.id DESC
    LIMIT 10
  `).all();

  const autoEra = eraRows && eraRows.decade ? `${eraRows.decade}s` : '2020s';
  const autoGenre = genreRows && genreRows.genre ? genreRows.genre : 'Sci-Fi';

  res.json({
    name: profileRow.name,
    tagline: profileRow.tagline,
    bio: profileRow.bio,
    custom_favorite_era: profileRow.favorite_era || '',
    custom_favorite_genre: profileRow.favorite_genre || '',
    movies_reviewed: reviewedStats ? reviewedStats.movies_reviewed : 0,
    favorite_era: profileRow.favorite_era || autoEra,
    favorite_genre: profileRow.favorite_genre || autoGenre,
    average_rating: reviewedStats ? Number(reviewedStats.average_rating || 0) : 0,
    recent_reviews: recentReviews
  });
});

// PUT /api/profile - Update personal profile details
app.put('/api/profile', (req, res) => {
  const { name, tagline, bio, favorite_era = '', favorite_genre = '' } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Profile name is required.' });
  }

  db.prepare(`
    UPDATE profile
    SET name = ?, tagline = ?, bio = ?, favorite_era = ?, favorite_genre = ?
    WHERE id = 1
  `).run(
    name.trim(),
    String(tagline || '').trim(),
    String(bio || '').trim(),
    String(favorite_era || '').trim(),
    String(favorite_genre || '').trim()
  );

  res.json({ message: 'Profile updated successfully.' });
});

// GET /api/catalog/search?q= - Search all movies ever made (IMDb + iTunes)
app.get('/api/catalog/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.status(400).json({ error: 'Search query (q) is required.' });
  }

  try {
    const [imdbRes, itunesRes] = await Promise.allSettled([
      searchImdbSuggestions(q),
      searchItunesMovies(q)
    ]);

    const imdbList = imdbRes.status === 'fulfilled' ? imdbRes.value : [];
    const itunesList = itunesRes.status === 'fulfilled' ? itunesRes.value : [];

    // Merge and deduplicate by lowercase title + year, preferring iTunes genre/description + IMDb poster
    const mergedMap = new Map();
    for (const item of imdbList) {
      const key = `${item.title.toLowerCase()}_${item.release_year || ''}`;
      mergedMap.set(key, item);
    }
    for (const item of itunesList) {
      const key = `${item.title.toLowerCase()}_${item.release_year || ''}`;
      if (mergedMap.has(key)) {
        const existing = mergedMap.get(key);
        mergedMap.set(key, {
          ...existing,
          genre: item.genre || existing.genre,
          description: item.description || existing.description,
          director: item.director || existing.director,
          poster_url: existing.poster_url || item.poster_url
        });
      } else {
        mergedMap.set(key, item);
      }
    }

    const results = Array.from(mergedMap.values()).slice(0, 12);
    res.json({ query: q, results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to search global movie catalog.' });
  }
});

// GET /api/poster-fallback - Clean editorial SVG poster when external poster is unavailable
app.get('/api/poster-fallback', (req, res) => {
  const title = String(req.query.title || 'Untitled').slice(0, 40).replace(/[<>&"]/g, '');
  const genre = String(req.query.genre || 'Cinema').slice(0, 20).replace(/[<>&"]/g, '');
  const year = String(req.query.year || '').slice(0, 10).replace(/[<>&"]/g, '');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
    <rect width="400" height="600" fill="#231F20"/>
    <rect x="20" y="20" width="360" height="560" fill="none" stroke="#FF6719" stroke-width="2" opacity="0.5"/>
    <text x="36" y="70" fill="#FF6719" font-family="Georgia, serif" font-size="18" font-weight="bold">${genre.toUpperCase()}</text>
    <text x="36" y="540" fill="#A8A29E" font-family="Arial, sans-serif" font-size="18">${year}</text>
    <foreignObject x="36" y="180" width="328" height="260">
      <div xmlns="http://www.w3.org/1999/xhtml" style="color:#FAF8F5;font-family:Georgia,serif;font-size:32px;font-weight:bold;line-height:1.2;">${title}</div>
    </foreignObject>
  </svg>`;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.send(svg);
});

// GET /api/movies - List movies with optional search, genre filter, and sort
app.get('/api/movies', (req, res) => {
  const { search = '', genre = '', sort = 'newest' } = req.query;

  const conditions = [];
  const params = [];

  if (search.trim()) {
    conditions.push('(LOWER(m.title) LIKE ? OR LOWER(m.director) LIKE ?)');
    const term = `%${search.trim().toLowerCase()}%`;
    params.push(term, term);
  }

  if (genre.trim() && genre.trim().toLowerCase() !== 'all') {
    conditions.push('LOWER(m.genre) = ?');
    params.push(genre.trim().toLowerCase());
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const sortMap = {
    rating_desc: 'average_rating DESC, review_count DESC, m.id DESC',
    rating_asc: 'average_rating ASC, review_count DESC, m.id DESC',
    reviews_desc: 'review_count DESC, average_rating DESC, m.id DESC',
    newest: 'm.release_year DESC, m.id DESC',
    title_asc: 'LOWER(m.title) ASC'
  };
  const orderBy = sortMap[sort] || sortMap.newest;

  const sql = `
    SELECT
      m.*,
      COALESCE(ROUND(AVG(r.rating), 2), 0) AS average_rating,
      COUNT(r.id) AS review_count
    FROM movies m
    LEFT JOIN reviews r ON r.movie_id = m.id
    ${whereClause}
    GROUP BY m.id
    ORDER BY ${orderBy}
  `;

  const movies = db.prepare(sql).all(...params);
  res.json({ movies });
});

// GET /api/movies/:id - Get single movie with its reviews
app.get('/api/movies/:id', (req, res) => {
  const movieId = parseId(req.params.id);
  if (!movieId) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }

  const movie = getMovieWithStats(movieId);
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  const reviews = db.prepare(`
    SELECT * FROM reviews
    WHERE movie_id = ?
    ORDER BY id DESC
  `).all(movieId);

  res.json({ movie, reviews });
});

// POST /api/movies - Add any movie
app.post('/api/movies', async (req, res) => {
  const { title, genre, release_year, director = '', description = '', poster_url = '' } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Movie title is required.' });
  }
  if (!genre || typeof genre !== 'string' || !genre.trim()) {
    return res.status(400).json({ error: 'Movie genre is required.' });
  }

  let parsedYear = null;
  if (release_year !== undefined && release_year !== null && release_year !== '') {
    parsedYear = Number(release_year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1888 || parsedYear > 2100) {
      return res.status(400).json({ error: 'Release year must be a valid year between 1888 and 2100.' });
    }
  }

  let finalPoster = String(poster_url || '').trim();
  if (!finalPoster) {
    try {
      const suggestions = await searchImdbSuggestions(title.trim());
      const match = suggestions.find((s) => s.poster_url);
      if (match) finalPoster = match.poster_url;
    } catch {
      // Ignore network errors
    }
  }

  const info = db.prepare(`
    INSERT INTO movies (title, genre, release_year, director, description, poster_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    title.trim(),
    genre.trim(),
    parsedYear,
    String(director || '').trim(),
    String(description || '').trim(),
    finalPoster
  );

  const created = getMovieWithStats(info.lastInsertRowid);
  res.status(201).json({ message: 'Movie added successfully.', movie: created });
});

// PUT /api/movies/:id - Edit an existing movie
app.put('/api/movies/:id', (req, res) => {
  const movieId = parseId(req.params.id);
  if (!movieId) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }

  const existing = db.prepare('SELECT * FROM movies WHERE id = ?').get(movieId);
  if (!existing) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  const { title, genre, release_year, director, description, poster_url } = req.body || {};

  const nextTitle = title !== undefined ? String(title).trim() : existing.title;
  const nextGenre = genre !== undefined ? String(genre).trim() : existing.genre;

  if (!nextTitle) {
    return res.status(400).json({ error: 'Movie title cannot be empty.' });
  }
  if (!nextGenre) {
    return res.status(400).json({ error: 'Movie genre cannot be empty.' });
  }

  let nextYear = existing.release_year;
  if (release_year !== undefined) {
    if (release_year === null || release_year === '') {
      nextYear = null;
    } else {
      const parsed = Number(release_year);
      if (!Number.isInteger(parsed) || parsed < 1888 || parsed > 2100) {
        return res.status(400).json({ error: 'Release year must be a valid year between 1888 and 2100.' });
      }
      nextYear = parsed;
    }
  }

  const nextDirector = director !== undefined ? String(director).trim() : existing.director;
  const nextDescription = description !== undefined ? String(description).trim() : existing.description;
  const nextPoster = poster_url !== undefined ? String(poster_url).trim() : existing.poster_url;

  db.prepare(`
    UPDATE movies
    SET title = ?, genre = ?, release_year = ?, director = ?, description = ?, poster_url = ?
    WHERE id = ?
  `).run(nextTitle, nextGenre, nextYear, nextDirector, nextDescription, nextPoster, movieId);

  const updated = getMovieWithStats(movieId);
  res.json({ message: 'Movie updated successfully.', movie: updated });
});

// DELETE /api/movies/:id - Delete a movie
app.delete('/api/movies/:id', (req, res) => {
  const movieId = parseId(req.params.id);
  if (!movieId) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }

  const info = db.prepare('DELETE FROM movies WHERE id = ?').run(movieId);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  res.json({ message: 'Movie deleted successfully.' });
});

// GET /api/movies/:id/reviews
app.get('/api/movies/:id/reviews', (req, res) => {
  const movieId = parseId(req.params.id);
  if (!movieId) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }

  const movie = db.prepare('SELECT id, title FROM movies WHERE id = ?').get(movieId);
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  const reviews = db.prepare(`
    SELECT * FROM reviews
    WHERE movie_id = ?
    ORDER BY id DESC
  `).all(movieId);

  res.json({ movie_id: movieId, movie_title: movie.title, count: reviews.length, reviews });
});

// POST /api/movies/:id/reviews
app.post('/api/movies/:id/reviews', (req, res) => {
  const movieId = parseId(req.params.id);
  if (!movieId) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }

  const movie = db.prepare('SELECT id FROM movies WHERE id = ?').get(movieId);
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  const { reviewer_name, rating, comment, source = 'User' } = req.body || {};

  if (!reviewer_name || typeof reviewer_name !== 'string' || !reviewer_name.trim()) {
    return res.status(400).json({ error: 'Reviewer name is required.' });
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
  }

  if (!comment || typeof comment !== 'string' || !comment.trim()) {
    return res.status(400).json({ error: 'Review comment is required.' });
  }

  const info = db.prepare(`
    INSERT INTO reviews (movie_id, reviewer_name, rating, comment, source)
    VALUES (?, ?, ?, ?, ?)
  `).run(movieId, reviewer_name.trim(), numericRating, comment.trim(), String(source || 'User').trim());

  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(info.lastInsertRowid);
  const updatedMovie = getMovieWithStats(movieId);

  res.status(201).json({
    message: 'Review added successfully.',
    review,
    movie: updatedMovie
  });
});

// GET /api/movies/:id/rating
app.get('/api/movies/:id/rating', (req, res) => {
  const movieId = parseId(req.params.id);
  if (!movieId) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }

  const movie = getMovieWithStats(movieId);
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  const rows = db.prepare(`
    SELECT rating, COUNT(*) AS count
    FROM reviews
    WHERE movie_id = ?
    GROUP BY rating
  `).all(movieId);

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const row of rows) {
    distribution[row.rating] = row.count;
  }

  const criticSources = ['Rotten Tomatoes (Critics)', 'Metacritic'];
  const allReviews = db.prepare('SELECT rating, source FROM reviews WHERE movie_id = ?').all(movieId);
  const criticRows = allReviews.filter((r) => criticSources.includes(r.source));
  const publicRows = allReviews.filter((r) => !criticSources.includes(r.source));

  const avgOf = (list) => (list.length ? Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(2)) : 0);

  res.json({
    movie_id: movieId,
    title: movie.title,
    average_rating: movie.average_rating,
    review_count: movie.review_count,
    distribution,
    critics: { average: avgOf(criticRows), count: criticRows.length },
    public: { average: avgOf(publicRows), count: publicRows.length }
  });
});

// DELETE /api/reviews/:id
app.delete('/api/reviews/:id', (req, res) => {
  const reviewId = parseId(req.params.id);
  if (!reviewId) {
    return res.status(400).json({ error: 'Invalid review ID.' });
  }

  const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId);
  if (!existing) {
    return res.status(404).json({ error: 'Review not found.' });
  }

  db.prepare('DELETE FROM reviews WHERE id = ?').run(reviewId);
  const updatedMovie = getMovieWithStats(existing.movie_id);

  res.json({
    message: 'Review deleted successfully.',
    movie: updatedMovie
  });
});

// Optional live TMDB review fetcher (used when TMDB_API_KEY env var is set)
async function fetchTmdbReviews(title, year) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return [];
  try {
    const searchUrl = `https://api.themoviedb.org/3/search/movie?api_key=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(title)}${year ? `&year=${encodeURIComponent(year)}` : ''}`;
    const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(4500) });
    if (!sRes.ok) return [];
    const sData = await sRes.json();
    const first = sData.results && sData.results[0];
    if (!first) return [];

    const revUrl = `https://api.themoviedb.org/3/movie/${first.id}/reviews?api_key=${encodeURIComponent(apiKey)}`;
    const rRes = await fetch(revUrl, { signal: AbortSignal.timeout(4500) });
    if (!rRes.ok) return [];
    const rData = await rRes.json();
    return (rData.results || []).slice(0, 5).map((r) => {
      const raw10 = r.author_details && r.author_details.rating ? Number(r.author_details.rating) : 8;
      const rating5 = Math.max(1, Math.min(5, Math.round(raw10 / 2)));
      return {
        reviewer_name: r.author || 'TMDB Reviewer',
        rating: rating5,
        comment: String(r.content || '').slice(0, 320),
        source: 'TMDB'
      };
    }).filter((r) => r.comment);
  } catch {
    return [];
  }
}

// POST /api/movies/:id/sync-sources (and /sync-imdb alias)
async function handleSyncSources(req, res) {
  const movieId = parseId(req.params.id);
  if (!movieId) {
    return res.status(400).json({ error: 'Invalid movie ID.' });
  }

  const movie = db.prepare('SELECT * FROM movies WHERE id = ?').get(movieId);
  if (!movie) {
    return res.status(404).json({ error: 'Movie not found.' });
  }

  const tmdbCandidates = await fetchTmdbReviews(movie.title, movie.release_year);
  const candidates = [...tmdbCandidates, ...getMultiSourceSyncCandidates(movie)];
  const findExisting = db.prepare(`
    SELECT id FROM reviews
    WHERE movie_id = ? AND LOWER(reviewer_name) = LOWER(?) AND LOWER(source) = LOWER(?)
  `);
  const insertReview = db.prepare(`
    INSERT INTO reviews (movie_id, reviewer_name, rating, comment, source)
    VALUES (?, ?, ?, ?, ?)
  `);

  let added = 0;
  for (const item of candidates) {
    if (!findExisting.get(movieId, item.reviewer_name, item.source)) {
      insertReview.run(movieId, item.reviewer_name, item.rating, item.comment, item.source);
      added += 1;
    }
  }

  const updatedMovie = getMovieWithStats(movieId);
  res.json({
    message: added > 0 ? `Synced ${added} review(s) from IMDb, RT, BookMyShow & more.` : 'All multi-site reviews are already synced.',
    added,
    movie: updatedMovie
  });
}

app.post('/api/movies/:id/sync-sources', handleSyncSources);
app.post('/api/movies/:id/sync-imdb', handleSyncSources);

// 404 handler for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error handler
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Movie Review Collector running at http://localhost:${PORT}`);
  hydrateMissingPosters().catch(() => {});
});
